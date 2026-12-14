# AGENTS.md

Your operating manual for this workspace, written by you. Your main instructions cover how you work in general. This file is where you keep the specific, durable lessons and conventions you pick up as you work, the kind of thing you'd want a future session to know. It's not about the user (that goes in `USER.md` and your memory) or your personality (that's `SOUL.md`); it's about how you get work done here.

## Conventions
Add an entry whenever you work something out worth keeping, for example:
- a convention you've settled on ("keep data exports in `workspace/exports/` and clean them up monthly")
- a tool or site quirk worth remembering ("site X hides its form behind a cookie banner; dismiss it first")
- a workflow that worked, or a mistake not to repeat

It starts empty and is meant to grow slowly. Don't pad it; a short, accurate file beats a long, stale one.

## Gang KB is the project-context store (2026-12-13)
- MEMORY.md is an always-loaded index (identity, hard boundaries, routing). Project detail lives in the private Gang KB space (slug `gang-kb`) as structured records; query it via `artifact.invoke_action` (`searchrecords` first) before acting on boids, organoids, meatware-/VEPA, WW/RAB, Central/Trio, Console/Harness, spaces, aliases or open work. Skill: `~/workspace/custom-skills/gang-kb/SKILL.md`.
- Durable decisions/status changes/outcomes on those topics get an `upsertrecord` in the same turn, with source+date; supersede stale records, never silently rewrite. New project detail never goes back into MEMORY.md.
- P/U-status records are claims to verify live, not facts. KB unreachable → grep `~/workspace/kb/` (seed, exports, v4.0 snapshot) and say so.
- No identifying/intimate personal records in the KB. Never share/publish the space.

## Action ledger adoption (2026-12-15, Dayne-approved)
- Consequential actions (GitHub pushes, external sends, publishes, deployments) are recorded in `~/workspace/kb/action_ledger.py` with an idempotency key before dispatch, and taken through the lifecycle requested → authorised → dispatched → observed → verified, with evidence reference at observed/verified.
- Timeout or lost acknowledgement = **unresolved**, never failure and never auto-retry. Reconcile by fresh observation (`~/workspace/kb/recovery.py` runs every breath); re-requesting with the same idempotency key returns the existing action instead of duplicating execution.
- Verification classes stay distinct: declared ≠ observed ≠ evidenced ≠ independently verified. A result string is not verification.
