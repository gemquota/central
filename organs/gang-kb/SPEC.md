# gang-kb — recreation spec

## Purpose
PRIVATE structured context store, 398 records/14 namespaces. DO NOT PUBLISH. Full content in content.json from local export 2026-12-14b (live getstats matches: 398, last_updated 2026-12-14T01:28Z).

## Data model (inferred from action schemas + records)
`records(key,namespace,section,type,status_code,epistemic_status,lifecycle_status,title,body,tags,source,supersedes,timestamps); audit_log`

## Actions
- `deleterecord`
- `exportrecords`
- `getrecord`
- `getstats`
- `importrecords`
- `listauditlog`
- `listrecords`
- `searchrecords`
- `upsertrecord`

## Behaviour
- Fullstack space, dark phone-first UI, filter/search/stats/audit-log patterns common to organ spaces.
- Writes audit-logged; upserts by stable key; findings append-only where applicable; deletes require confirm:true.
- Seed: restore from content.json records where present; otherwise seed empty and re-log.

## Recreation prompt
Build a private fullstack space slug `gang-kb`: PRIVATE structured context store, 398 records/14 namespaces. DO NOT PUBLISH. Full content in content.json from local export 2026-12-14b (live getstats matches: 398, last_updated 2026-12-14T01:28Z). Implement tables `records(key,namespace,section,type,status_code,epistemic_status,lifecycle_status,title,body,tags,source,supersedes,timestamps); audit_log`, actions deleterecord, exportrecords, getrecord, getstats, importrecords, listauditlog, listrecords, searchrecords, upsertrecord with the semantics above, stats endpoint matching `{"total": 398, "namespaces": 14}` shape, audit log on every write, phone-first dark UI with list/search/filter/stats. Verify: create+read-back one record, stats counts match, audit entry appears, 390px+1440px render clean.
