# Action accountability + runtime recovery

Built 2026-12-15 per architectural review gate: runtime recovery plus
universal action accountability, tested under induced interruption with
lost acknowledgement. Implementation ≠ verification: the test below is
evidence for the ledger mechanism, not proof every future action will
be ledgered — that requires wiring consequential paths through it.

## Files
- `action_ledger.py` — append-only JSONL ledger (`action-ledger.jsonl`),
  CLI: `request`, `transition`, `status`, `list`.
- `recovery.py` — post-interruption reconciliation.
- `test_action_accountability.py` — induced lost-ack test (temp ledger).

## Lifecycle
1. **requested** — authenticated actor, operation, target, authority
   scope, approval reference, idempotency key recorded.
2. **authorised** — scope/approval/preconditions checked. No dispatch
   before this state (enforced).
3. **dispatched** — stable action ID (derived from idempotency key),
   execution may now happen.
4. **observed** — fresh independent evidence of what happened;
   requires `--evidence-reference`. A claim is not observation.
5. **verified** — outcome independently confirmed; requires evidence.
   No verified before observed (enforced).

Side states: **unresolved**, **failed** (terminal).

## Timeout rule
A timeout or lost acknowledgement leaves the action **unresolved**
until fresh observation establishes what happened. It never becomes
failure automatically and never triggers duplicate execution.
`recovery.py` marks dispatched-but-unobserved actions unresolved,
reports the pending reconciliation list, and auto-retries nothing.
Re-requesting with the same idempotency key returns the existing
action (`created: false`) — the caller must not execute again.

## Verification classes
| Class | Meaning |
|---|---|
| declared | Gang says it happened |
| observed | An observer saw the event |
| evidenced | An artifact/trace supports the claim |
| independently-verified | An external check confirms the result |
| disputed | Evidence conflicts or is insufficient |

No promotion from declared to verified without passing through
observation with an evidence reference.

## Test evidence (2026-12-15)
`python3 test_action_accountability.py` — ALL PASS (11 checks):
lifecycle order enforced (verified-before-observed and
dispatched-before-authorised rejected); simulated execution with lost
ack → recovery marks unresolved, reports pending, retries nothing;
duplicate idempotency key returns same action_id, marker count stays
1; fresh marker observation → observed (evidenced) → verified
(independently-verified); observed without evidence rejected.

## Known limits
- Ledger is local JSONL; no locking for concurrent writers, no
  tamper-evidence chain yet (hash-chaining is the obvious next step).
- Not yet wired into consequential execution paths (GitHub pushes,
  external sends, organ writes) — mechanism exists, adoption pending.
- Recovery runs when invoked; breath protocol should call it after
  any substrate gap.
