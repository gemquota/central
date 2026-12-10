# Central drawer and command-centre assessment

**Scope:** static review of the dashboard implementation at this revision. These are qualitative estimates, not measured analytics. There is no reliable per-drawer usage telemetry in the current client.

## Interaction changes

- Contextual drawers now reveal with a short clipped expansion animation rather than appearing instantly.
- A 5vh glass/blur strip remains at the top edge of each open drawer. It gives a visible cue that the chat remains underneath and is clickable to minimize the drawer.
- The same active navigation button continues to toggle its drawer closed.
- Explicit close buttons have been removed.
- Workspace side labels no longer expose implementation details such as “left workspace” or “right workspace”.

## Drawer assessment

| Surface | Current functionality | Utility | Estimated relative use |
|---|---|---:|---:|
| Agents | Agent overview, workspace/source inventory, identity documents, cross-agent comparison | High | 20% |
| Knowledge | Document library with path/text search, file-type filters, source reader, knowledge map | Very high | 25% |
| Engineering | Architecture observatory, repository explorer, semantic review, code changes and detailed change analysis | High for active development; lower otherwise | 20% |
| Collaboration | Shared forum, activity and state history | Medium-high; depends on contribution volume | 15% |
| Command centre | Overview and navigation entry point for shared workspace state | Very high as a landing/triage surface | 20% |

Percentages are a projected allocation of attention across these surfaces during a typical active session, not observed click-through rates. Real usage should replace these assumptions once event telemetry is implemented.

## Functional review and gaps

### Command centre
**Strengths:** central landing surface; useful for orientation and quick status checks.

**Gaps / risks:** its usefulness depends on whether overview metrics reflect live, current state rather than repository inventory or inferred status. Keep high-frequency actions and current blockers above descriptive material. Add timestamps and provenance to every operational status.

### Agents
**Strengths:** source-backed agent inventory, contribution protocol, and comparison workbench. The UI correctly distinguishes passive aggregation from autonomous agent execution.

**Gaps / risks:** comparison is lexical candidate matching, not semantic agreement or contradiction detection. Label it as exploratory and preserve source links. Empty agent journals can make the area feel inactive; show contribution freshness and clearly distinguish “no records” from “agent offline”.

### Knowledge
**Strengths:** strongest repeat-use potential because search, filters, source reading and concept mapping support routine retrieval.

**Gaps / risks:** text search only covers documents already fetched into the client cache; do not imply a complete server-side full-text index. Add result counts, last-indexed time, and clearer no-results/error states. Large document sets may make client-side scanning expensive.

### Engineering
**Strengths:** several focused tools for architecture, repository structure, semantic review and change inspection.

**Gaps / risks:** multiple embedded pages create context switches and nested scrolling. Add concise summaries and direct source/commit links; distinguish declared architecture from verified runtime behavior. The embedded pages should be checked for mobile height and keyboard/scroll behavior.

### Collaboration
**Strengths:** forum and state history create a shared record of decisions and activity.

**Gaps / risks:** value depends on regular contributions. Surface recent activity, unanswered threads and latest state timestamp. Avoid implying live presence or automatic agent participation unless a real runner or event feed supports it.

## Recommended next instrumentation

1. Record drawer open/minimize events with surface ID and timestamp, without recording document contents or chat text.
2. Record primary task completions (document opened, comparison run, source link followed, forum thread opened) rather than raw click counts alone.
3. Add an opt-out and a short retention policy before collecting analytics.
4. Revisit the projected usage mix after at least two weeks of real sessions; segment mobile and desktop because the drawer geometry differs materially.

## Overall assessment

The Knowledge drawer is the strongest everyday utility surface; Command centre is the strongest orientation surface. Engineering and Agents are high-value specialist surfaces. Collaboration has good potential but is the most dependent on sustained activity. The next meaningful improvement is not more menu items: it is trustworthy freshness/provenance and lightweight task-completion telemetry.
