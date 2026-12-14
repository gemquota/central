# dreaming — recreation spec

## Purpose
NOT-FACT dream records, proposed actions, acted log. Dreams may act if logged + Dayne notified.

## Data model (inferred from action schemas + records)
`dreams(key,kind,title,body,tags,source,proposed_action,action_log,outcome,status)`

## Actions
- `deletedream`
- `getdream`
- `getstats`
- `listauditlog`
- `listdreams`
- `searchdreams`
- `upsertdream`

## Behaviour
- Fullstack space, dark phone-first UI, filter/search/stats/audit-log patterns common to organ spaces.
- Writes audit-logged; upserts by stable key; findings append-only where applicable; deletes require confirm:true.
- Seed: restore from content.json records where present; otherwise seed empty and re-log.

## Recreation prompt
Build a private fullstack space slug `dreaming`: NOT-FACT dream records, proposed actions, acted log. Dreams may act if logged + Dayne notified. Implement tables `dreams(key,kind,title,body,tags,source,proposed_action,action_log,outcome,status)`, actions deletedream, getdream, getstats, listauditlog, listdreams, searchdreams, upsertdream with the semantics above, stats endpoint matching `{"total": 3, "acted": 0}` shape, audit log on every write, phone-first dark UI with list/search/filter/stats. Verify: create+read-back one record, stats counts match, audit entry appears, 390px+1440px render clean.
