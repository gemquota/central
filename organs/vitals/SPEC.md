# vitals — recreation spec

## Purpose
Full-detail vitals entries per breath/sleep/system event.

## Data model (inferred from action schemas + records)
`entries(key,kind,title,detail,tags,occurred_at,triggered_breath)`

## Actions
- `deleteentry`
- `getentry`
- `getstats`
- `importentries`
- `listauditlog`
- `listentries`
- `logentry`
- `searchentries`

## Behaviour
- Fullstack space, dark phone-first UI, filter/search/stats/audit-log patterns common to organ spaces.
- Writes audit-logged; upserts by stable key; findings append-only where applicable; deletes require confirm:true.
- Seed: restore from content.json records where present; otherwise seed empty and re-log.

## Recreation prompt
Build a private fullstack space slug `vitals`: Full-detail vitals entries per breath/sleep/system event. Implement tables `entries(key,kind,title,detail,tags,occurred_at,triggered_breath)`, actions deleteentry, getentry, getstats, importentries, listauditlog, listentries, logentry, searchentries with the semantics above, stats endpoint matching `{"total": 54, "byKind": {"breath": 48, "sleep": 2, "siesta": 1, "pulse-event": 1, "pulse-hour": 1, "system": 1}}` shape, audit log on every write, phone-first dark UI with list/search/filter/stats. Verify: create+read-back one record, stats counts match, audit entry appears, 390px+1440px render clean.
