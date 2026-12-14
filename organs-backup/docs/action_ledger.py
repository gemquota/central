#!/usr/bin/env python3
"""Append-only action accountability ledger.

Lifecycle: requested -> authorised -> dispatched -> observed -> verified
Terminal/side states: unresolved (timeout / lost ack), failed.
Timeout never becomes failure automatically; unresolved requires fresh
observation before any retry. Idempotency keys prevent duplicate execution.
"""
import argparse, hashlib, json, os, sys, time, uuid

DEFAULT_LEDGER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "action-ledger.jsonl")

# allowed transitions: current -> {next}
TRANSITIONS = {
    "requested": {"authorised", "failed"},
    "authorised": {"dispatched", "failed"},
    "dispatched": {"observed", "unresolved", "failed"},
    "unresolved": {"observed", "failed"},          # fresh observation resolves it
    "observed": {"verified", "unresolved", "failed"},
    "verified": set(),
    "failed": set(),
}

VERIFICATION_CLASSES = ["declared", "observed", "evidenced", "independently-verified", "disputed"]


def _now():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def load_events(path):
    events = []
    if os.path.exists(path):
        with open(path) as f:
            for line in f:
                line = line.strip()
                if line:
                    events.append(json.loads(line))
    return events


def fold(events):
    """Fold append-only events into current action states."""
    actions = {}
    for ev in events:
        aid = ev["action_id"]
        if ev["event"] == "requested":
            actions[aid] = {**ev, "state": "requested", "history": [ev]}
        elif aid in actions:
            actions[aid]["state"] = ev["event"]
            actions[aid]["history"].append(ev)
            for k in ("evidence_reference", "verification_class", "note"):
                if ev.get(k):
                    actions[aid][k] = ev[k]
    return actions


def _append(path, ev):
    with open(path, "a") as f:
        f.write(json.dumps(ev) + "\n")


def request(path, actor, operation, target, authority_scope, approval_reference, idempotency_key):
    actions = fold(load_events(path))
    for a in actions.values():
        if a.get("idempotency_key") == idempotency_key:
            return a["action_id"], False  # duplicate: return existing, never re-execute
    aid = "act_" + hashlib.sha256(idempotency_key.encode()).hexdigest()[:16]
    ev = {
        "event": "requested", "action_id": aid, "ts": _now(),
        "authenticated_actor": actor, "requested_operation": operation,
        "target_resource": target, "authority_scope": authority_scope,
        "approval_reference": approval_reference,
        "idempotency_key": idempotency_key,
        "verification_class": "declared",
    }
    _append(path, ev)
    return aid, True


def transition(path, action_id, to_state, evidence_reference=None, verification_class=None, note=None):
    actions = fold(load_events(path))
    if action_id not in actions:
        raise SystemExit(f"unknown action_id {action_id}")
    cur = actions[action_id]["state"]
    if to_state not in TRANSITIONS.get(cur, set()):
        raise SystemExit(f"illegal transition {cur} -> {to_state} for {action_id}")
    if to_state in ("observed", "verified") and not evidence_reference:
        raise SystemExit(f"{to_state} requires --evidence-reference (fresh observation, not a claim)")
    if verification_class and verification_class not in VERIFICATION_CLASSES:
        raise SystemExit(f"verification_class must be one of {VERIFICATION_CLASSES}")
    ev = {"event": to_state, "action_id": action_id, "ts": _now(),
          "evidence_reference": evidence_reference,
          "verification_class": verification_class, "note": note}
    _append(path, ev)
    return ev


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--ledger", default=DEFAULT_LEDGER)
    sub = p.add_subparsers(dest="cmd", required=True)

    r = sub.add_parser("request")
    r.add_argument("--actor", required=True); r.add_argument("--operation", required=True)
    r.add_argument("--target", required=True); r.add_argument("--authority-scope", required=True)
    r.add_argument("--approval-reference", required=True); r.add_argument("--idempotency-key", required=True)

    t = sub.add_parser("transition")
    t.add_argument("action_id"); t.add_argument("to_state",
                   choices=["authorised", "dispatched", "observed", "verified", "unresolved", "failed"])
    t.add_argument("--evidence-reference"); t.add_argument("--verification-class"); t.add_argument("--note")

    s = sub.add_parser("status"); s.add_argument("action_id")
    sub.add_parser("list")

    a = p.parse_args()
    if a.cmd == "request":
        aid, created = request(a.ledger, a.actor, a.operation, a.target,
                               a.authority_scope, a.approval_reference, a.idempotency_key)
        print(json.dumps({"action_id": aid, "created": created,
                          "note": None if created else "duplicate idempotency_key: existing action returned, no new execution"}))
    elif a.cmd == "transition":
        print(json.dumps(transition(a.ledger, a.action_id, a.to_state,
                                    a.evidence_reference, a.verification_class, a.note)))
    elif a.cmd == "status":
        actions = fold(load_events(a.ledger))
        if a.action_id not in actions:
            raise SystemExit(f"unknown action_id {a.action_id}")
        print(json.dumps(actions[a.action_id], indent=1))
    elif a.cmd == "list":
        for aid, act in fold(load_events(a.ledger)).items():
            print(json.dumps({"action_id": aid, "state": act["state"],
                              "operation": act.get("requested_operation"),
                              "target": act.get("target_resource"),
                              "idempotency_key": act.get("idempotency_key")}))


if __name__ == "__main__":
    main()
