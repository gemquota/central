# curiosity — recreation spec

## Purpose
Gang's OWN research threads (never Dayne project work). Breaths check all, mark finished concluded, advance >=1 rotating.

## Data model (inferred from action schemas + records)
`threads(key,title,question,body,findings[append-only],status,territory,tags,source)`

## Actions
- `deletethread`
- `getstats`
- `getthread`
- `listauditlog`
- `listthreads`
- `searchthreads`
- `seedthreads`
- `upsertthread`

## Behaviour
- Fullstack space, dark phone-first UI, filter/search/stats/audit-log patterns common to organ spaces.
- Writes audit-logged; upserts by stable key; findings append-only where applicable; deletes require confirm:true.
- Seed: restore from content.json records where present; otherwise seed empty and re-log.

## Recreation prompt
Build a private fullstack space slug `curiosity`: Gang's OWN research threads (never Dayne project work). Breaths check all, mark finished concluded, advance >=1 rotating. Implement tables `threads(key,title,question,body,findings[append-only],status,territory,tags,source)`, actions deletethread, getstats, getthread, listauditlog, listthreads, searchthreads, seedthreads, upsertthread with the semantics above, stats endpoint matching `{"total": 4, "active": 4}` shape, audit log on every write, phone-first dark UI with list/search/filter/stats. Verify: create+read-back one record, stats counts match, audit entry appears, 390px+1440px render clean.
