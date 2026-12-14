# dissent — recreation spec

## Purpose
Adversarial second mind: formal dissent cases, honest scoreboard Gang 0 / Dayne 2 / unresolved 1.

## Data model (inferred from action schemas + records)
`dissents(key,title,claim,dissent,evidence,outcome,verdict,decision,tags,source)`

## Actions
- `deletedissent`
- `getdissent`
- `getstats`
- `listauditlog`
- `listdissents`
- `searchdissents`
- `upsertdissent`

## Behaviour
- Fullstack space, dark phone-first UI, filter/search/stats/audit-log patterns common to organ spaces.
- Writes audit-logged; upserts by stable key; findings append-only where applicable; deletes require confirm:true.
- Seed: restore from content.json records where present; otherwise seed empty and re-log.

## Recreation prompt
Build a private fullstack space slug `dissent`: Adversarial second mind: formal dissent cases, honest scoreboard Gang 0 / Dayne 2 / unresolved 1. Implement tables `dissents(key,title,claim,dissent,evidence,outcome,verdict,decision,tags,source)`, actions deletedissent, getdissent, getstats, listauditlog, listdissents, searchdissents, upsertdissent with the semantics above, stats endpoint matching `{"total": 3, "scoreboard": {"gangRight": 0, "dayneRight": 2, "unresolved": 1}}` shape, audit log on every write, phone-first dark UI with list/search/filter/stats. Verify: create+read-back one record, stats counts match, audit entry appears, 390px+1440px render clean.
