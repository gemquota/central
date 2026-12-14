# heartbeat — recreation spec

## Purpose
Aggregate breath/pulse/sleep/arrhythmia ledger + weekly report card. Salience wakes, 2h floor (2026-12-14).

## Data model (inferred from action schemas + records)
`breaths(id,trigger,reasons,salience,status,summary,organs_checked,actions_taken,notified,triggered_at,completed_at); sleeps; arrhythmias; daily_vitals; reports; config; hourly_pulses`

## Actions
- `completesleep`
- `evaluatepulse`
- `generateweeklyreport`
- `getauditlog`
- `getconfig`
- `getvitals`
- `listarrhythmias`
- `listbreaths`
- `listdailyvitals`
- `listreports`
- `listsleeps`
- `logarrhythmia`
- `logbreath`
- `logsleep`
- `resolvearrhythmia`
- `updateconfig`
- `upsertdailyvitals`

## Behaviour
- Fullstack space, dark phone-first UI, filter/search/stats/audit-log patterns common to organ spaces.
- Writes audit-logged; upserts by stable key; findings append-only where applicable; deletes require confirm:true.
- Seed: restore from content.json records where present; otherwise seed empty and re-log.

## Recreation prompt
Build a private fullstack space slug `heartbeat`: Aggregate breath/pulse/sleep/arrhythmia ledger + weekly report card. Salience wakes, 2h floor (2026-12-14). Implement tables `breaths(id,trigger,reasons,salience,status,summary,organs_checked,actions_taken,notified,triggered_at,completed_at); sleeps; arrhythmias; daily_vitals; reports; config; hourly_pulses`, actions completesleep, evaluatepulse, generateweeklyreport, getauditlog, getconfig, getvitals, listarrhythmias, listbreaths, listdailyvitals, listreports, listsleeps, logarrhythmia, logbreath, logsleep, resolvearrhythmia, updateconfig, upsertdailyvitals with the semantics above, stats endpoint matching `{"breaths": 50, "acted": 38, "silent": 10, "notified": 2, "arrhythmias_unresolved": 38, "sleeps": 2, "siestas": 1, "reports": 1}` shape, audit log on every write, phone-first dark UI with list/search/filter/stats. Verify: create+read-back one record, stats counts match, audit entry appears, 390px+1440px render clean.
