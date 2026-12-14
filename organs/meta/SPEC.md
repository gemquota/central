# meta — recreation spec

## Purpose
Organ registry hub: 16 organs, health states, observations. Menu folds to arrow tab; embedded sub-space views (broken 2026-12-15, repair dispatched).

## Data model (inferred from action schemas + records)
`organs(name,state,scope,expiry,dependencies,recovery_notes,updated_at); observations(id,organ,kind,severity,detail,resolved_at); audit_log`

## Actions
- `getstats`
- `listauditlog`
- `listobservations`
- `listorgans`
- `logobservation`
- `resolveobservation`
- `upsertorgan`

## Behaviour
- Fullstack space, dark phone-first UI, filter/search/stats/audit-log patterns common to organ spaces.
- Writes audit-logged; upserts by stable key; findings append-only where applicable; deletes require confirm:true.
- Seed: restore from content.json records where present; otherwise seed empty and re-log.

## Recreation prompt
Build a private fullstack space slug `meta`: Organ registry hub: 16 organs, health states, observations. Menu folds to arrow tab; embedded sub-space views (broken 2026-12-15, repair dispatched). Implement tables `organs(name,state,scope,expiry,dependencies,recovery_notes,updated_at); observations(id,organ,kind,severity,detail,resolved_at); audit_log`, actions getstats, listauditlog, listobservations, listorgans, logobservation, resolveobservation, upsertorgan with the semantics above, stats endpoint matching `{"total_organs": 16, "by_state": {"degraded": 1, "observed": 13, "verified": 2}, "unresolved_observations": 3}` shape, audit log on every write, phone-first dark UI with list/search/filter/stats. Verify: create+read-back one record, stats counts match, audit entry appears, 390px+1440px render clean.
