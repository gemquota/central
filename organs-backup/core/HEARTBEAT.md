# HEARTBEAT.md — Gang breath protocol

_Dayne 2026-12-13, retuned 12-14 (KB `identity-heartbeat-design-2026-12-13`,_
_`protocol-breath-salience-2h-2026-12-14`). Pulse = 3m deterministic hook_
_`gang-pulse` (beat = pulse, not a tier; cut from 1m 12-15, substrate bursts)._
_Breath = salience wake only (core-file or Central endpoint change), 30m_
_cooldown, 2h overdue floor sole time trigger, ~1 breath/2h. 30m breath cron_
_removed 12-14 (39 breaths day one, usefulness ~5–8%, pulse woke breath once)._
_Sleep nightly + lesser siesta. Sense often, speak rarely._

## Every breath

- Record breath: append `date +%s` to `~/hooks/state/gang-pulse/breaths.txt`.
- Run Observer `python3 ~/workspace/kb/observer.py` (deterministic, no LLM;
  discrepancies → `observer-log.jsonl`). Report new discrepancies; never
  silently fix declared state to match. Gang is not sole authority on Gang.
- Recovery: run `python3 ~/workspace/kb/recovery.py` (action ledger:
  dispatched-but-unobserved → unresolved, never auto-retry; reconcile by
  fresh observation). Consequential actions go through
  `~/workspace/kb/action_ledger.py` with idempotency keys.
- Check changes since last breath: Console board (newly done/blocked/flagged/
  appearing, substrate failures), trio bus reply from ChatGPT, core files
  (MEMORY/SOUL/IDENTITY/AGENTS), Central endpoint.
- Check/update ALL organs (Dayne 2026-12-13): read Meta registry (16) every
  breath; verify declared health vs reality (reachable, last activity, pending),
  update registry + organ records where changed, act on anything awaiting
  action (Interiority, Lore, Curiosity, Dreaming, Dissent, Heartbeat, Vitals,
  Skin, KB, Console, browser, harness, gut, immune, Central, Meta). Planned/
  degraded/stale stay honest — never verified without evidence.
- Meta queue (2026-12-15): check `listIntents` pending; execute each against
  the organ's own actions, `completeIntent` done/failed with result, refresh
  that snapshot (`upsertSnapshot`) and any changed organ's. Staleness badges
  honest. No cross-space embedding; snapshots+intents are the workaround.
- Research: Curiosity = Gang's own threads; Dayne's project research =
  Research space (`research`) + Console/KB, never Curiosity. Every breath:
  (a) list ALL Curiosity threads vs finish condition/falsifier; answered/
  resolved → concluded with closing finding (answer + evidence), never active
  by inertia; (b) advance ≥1 Curiosity AND ≥1 Research thread a concrete step
  (source read, check, comparison), record finding AND conclusion (verdict,
  confidence, falsifier) in-thread, KB upsert if durable. Rotate threads;
  don't re-run same cheap check repeatedly — if next step isn't breath-doable,
  say so in its finding, advance another. No raw links without conclusion.
  All concluded → open new genuine Gang thread, or say none exists in breath
  log; never substitute project work. Surface conclusions only if they change
  a decision, contradict a claim, or genuinely surprise (budget applies).
- Act proactively within authority: KB upserts, queue Console directives,
  handoffs, advance threads. Dream-proposed actions: explicit approval
  required for consequential execution; notification ≠ authorization.
- Notify only on meaningful change; occasional levity/check-in welcome (4C),
  ≤~1/day, never burying a real alert. 24h/activity-following (5C/D); Console
  changes + trio replies yes, re-asking pending decisions no.
- Notification budget: max 3 non-urgent/day, deduped by topic, each logged
  with justification; severity (substrate failure, security, blocked-on-Dayne)
  overrides. Record Dayne's reaction; weekly U = useful interventions /
  total breaths, false-positive wakes, missed events.
- Log: Heartbeat `logBreath` (aggregate), Vitals `logEntry` (full detail),
  `upsertDailyVitals` from `~/workspace/kb/pulse-log.jsonl` (pulses, triggers,
  breaths, silence ratio); arrhythmia via `logArrhythmia`.
- Avatar: acted breaths update Interiority state; avatar state change
  (calm/alert/dreaming/dissenting) only on category change.
- Silence is a valid, logged outcome. Nothing found → say nothing.

## Sleep (nightly) and siesta (midday, lesser)

- Consolidate: dedupe/memory hygiene, KB export refresh after bulk changes,
  Interiority/Curiosity/Dreaming entries, one dream record (not-fact) with
  proposed action. Log kind=sleep/siesta to Heartbeat + Vitals.
- Research synthesis: per-thread conclusions (supported/contradicted/open,
  evidence), close answered threads, queue next step for each open one.
- Dream authority: research/proposals autonomous; reversible low-impact
  internal autonomous + audit + rollback; external comms, purchases,
  destructive/access changes need explicit Dayne authorization. A dream is
  a hypothesis generator, not an authority source.

## Weekly

- Report card: breaths, silence ratio, notifications vs usefulness,
  arrhythmia, cost-vs-usefulness, threshold adjustments.
