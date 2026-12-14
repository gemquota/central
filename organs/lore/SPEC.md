# lore — recreation spec

## Purpose
Canon: mask/orb/top-hat mythology, retire-never-delete, subordinate to truth.

## Data model (inferred from action schemas + records)
`canon(key,kind,title,body,tags,status,source); amendment_log`

## Actions
- `getcanon`
- `getstats`
- `listauditlog`
- `listcanon`
- `retirecanon`
- `searchcanon`
- `upsertcanon`

## Behaviour
- Fullstack space, dark phone-first UI, filter/search/stats/audit-log patterns common to organ spaces.
- Writes audit-logged; upserts by stable key; findings append-only where applicable; deletes require confirm:true.
- Seed: restore from content.json records where present; otherwise seed empty and re-log.

## Recreation prompt
Build a private fullstack space slug `lore`: Canon: mask/orb/top-hat mythology, retire-never-delete, subordinate to truth. Implement tables `canon(key,kind,title,body,tags,status,source); amendment_log`, actions getcanon, getstats, listauditlog, listcanon, retirecanon, searchcanon, upsertcanon with the semantics above, stats endpoint matching `{"total": 7, "auditCount": 7}` shape, audit log on every write, phone-first dark UI with list/search/filter/stats. Verify: create+read-back one record, stats counts match, audit entry appears, 390px+1440px render clean.
