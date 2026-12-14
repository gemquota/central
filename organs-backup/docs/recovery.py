#!/usr/bin/env python3
"""Runtime recovery: reconcile ledger after interruption.

Actions left in `dispatched` (executed or not, ack lost) are marked
`unresolved` and reported for fresh observation. Recovery NEVER retries
an action: a timeout/lost ack means outcome unknown, not failure.
"""
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from action_ledger import DEFAULT_LEDGER, load_events, fold, transition


def recover(ledger):
    actions = fold(load_events(ledger))
    pending = []
    for aid, act in actions.items():
        if act["state"] == "dispatched":
            transition(ledger, aid, "unresolved",
                       note="recovery: dispatched without observation (lost ack / interruption); outcome unknown, do not retry")
            pending.append({"action_id": aid, "operation": act.get("requested_operation"),
                            "target": act.get("target_resource"),
                            "idempotency_key": act.get("idempotency_key"),
                            "was": "dispatched", "now": "unresolved"})
        elif act["state"] == "unresolved":
            pending.append({"action_id": aid, "operation": act.get("requested_operation"),
                            "target": act.get("target_resource"),
                            "idempotency_key": act.get("idempotency_key"),
                            "was": "unresolved", "now": "unresolved"})
    return {"pending_reconciliation": pending,
            "auto_retried": [],
            "rule": "timeout/lost-ack = unresolved until fresh observation; never auto-retry"}


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--ledger", default=DEFAULT_LEDGER)
    a = p.parse_args()
    print(json.dumps(recover(a.ledger), indent=1))
