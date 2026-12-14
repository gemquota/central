# Gang Organ Export v2 — full record-level export

Exported 2026-12-15 (Australia/Brisbane) via `artifact.invoke_action` with
normalised lowercase action names. Published to `gemquota/central` `organs/`
2026-12-15 at Dayne's direction (static organ viewers).

## Export contract

Each exported space has `<slug>/content.json` containing:

- `schema_version: 2`
- `exported_at` (UTC)
- `source_slug`
- `record_count`
- `records` — full records. Multi-collection organs (Meta, Heartbeat) use an
  object keyed by collection name; `record_count` sums the collections.
- `export_method` — exact actions used
- `known_omissions`
- `sha256_records` — SHA-256 of the canonical JSON of `records`
  (`json.dumps(records, sort_keys=True, ensure_ascii=False, separators=(',',':'))`, UTF-8)
- `source_stats` where `getstats`/`getvitals` was available

Top-level `manifest.json` lists all 16 declared registry components with
classification (cognitive | infrastructure | integration | presentation |
experimental | principal-workspace), space slug or null, export status
(full | partial | unavailable | not-a-space), counts and checksums.
Research is exported as an additional principal-workspace entry; it is not
counted in the 16.

## Contents and counts (verified against getstats/getvitals at pull time)

| Space | Records | Breakdown |
|---|---:|---|
| meta | 29 | 16 organs, 3 observations, 10 snapshots, 0 intents |
| interiority | 25 | state 20, curiosity 2, self-question 2, taste 1 |
| lore | 7 | all canon |
| curiosity | 4 | all active |
| dreaming | 3 | dreamed 2, proposed 1, acted 0 |
| dissent | 3 | Gang 0 / Dayne 2 / unresolved 1 |
| heartbeat | 98 | 51 breaths, 39 arrhythmias, 3 daily, 3 sleeps, 1 report, 1 config |
| vitals | 55 | breath 49, sleep 2, siesta 1, pulse-event 1, pulse-hour 1, system 1 |
| gang-kb | 401 | active 397, superseded 4 |
| research | 4 | active 2, open 2 |

All checksums recomputed and verified after assembly.

## Known omissions and mismatches (honest list)

- Audit logs were not exported for any space.
- Console directive records were not exported (Nervous system = unavailable).
- Raw pulse JSONL (`~/workspace/kb/pulse-log.jsonl`) not included.
- Core files (SOUL/IDENTITY/MEMORY/HEARTBEAT) not included.
- Meta snapshots are stale captures from 2026-12-14T18:32:19Z, not live state
  (e.g. snapshot says KB 400; live export is 401 — drift from writes, and
  Heartbeat snapshot says 38 unresolved arrhythmias; dedupe since resolved
  older duplicates, leaving 2 unresolved at getvitals pull).
- Heartbeat config in-space is unsynced with the operating salience-only +
  2h-floor design (still 2/hr, overdue 40m).
- Heartbeat breath semantics differ by source: 51 breath records here,
  49 breath-kind Vitals entries, breath epochs on disk differ again.
  Not forced to reconcile.
- Interiority `listentries` first returned 24 entries against total 25
  (id 12 missing); fetched via offset and inserted — final 25 verified.
- Small-organ records were transcribed from tool results into `raw/`;
  large collections came from saved tool-output files. `raw/` is retained
  for provenance; `assemble.py` rebuilds all `content.json` files from it.
- Dreaming space was being edited concurrently (approval-boundary
  enforcement); records here are as pulled, schema may since have changed.

## Publication governance

- A full organ export was published to the public `gemquota/central`
  repository on 2026-12-15 at Dayne's explicit direction, commit `7003aa0`
  (under `organs/`; the KB in that export held 398 records at publish time).
- That was a **one-time approval for that export**. It does not generally
  lift Gang KB privacy.
- **Future publication requires Dayne's explicit call** for that specific
  publication. Identifying/intimate personal records never go in the KB.
- This v2 full-record export was published to `gemquota/central` `organs/`
  on 2026-12-15 at Dayne's explicit direction, to feed static organ viewers
  embedded in Meta. That approval covers this export; future publication
  still requires Dayne's explicit call.
