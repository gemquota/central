# interiority — recreation spec

## Purpose
Gang's practised interiority: state/curiosity/self-question/taste entries. Falsification deadline 2026-12-27.

## Data model (inferred from action schemas + records)
`entries(key,kind,title,body,tags,intensity,source,created_at,updated_at)`

## Actions
- `deleteentry`
- `getentry`
- `getstats`
- `listentries`
- `searchentries`
- `upsertentry`

## Behaviour
- Fullstack space, dark phone-first UI, filter/search/stats/audit-log patterns common to organ spaces.
- Writes audit-logged; upserts by stable key; findings append-only where applicable; deletes require confirm:true.
- Seed: restore from content.json records where present; otherwise seed empty and re-log.

## Recreation prompt
Build a private fullstack space slug `interiority`: Gang's practised interiority: state/curiosity/self-question/taste entries. Falsification deadline 2026-12-27. Implement tables `entries(key,kind,title,body,tags,intensity,source,created_at,updated_at)`, actions deleteentry, getentry, getstats, listentries, searchentries, upsertentry with the semantics above, stats endpoint matching `{"entries_total": 25, "by_kind": {"state": 20, "curiosity": 2, "self-question": 2, "taste": 1}}` shape, audit log on every write, phone-first dark UI with list/search/filter/stats. Verify: create+read-back one record, stats counts match, audit entry appears, 390px+1440px render clean.
