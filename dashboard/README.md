# Central Dashboard

A browser-only, responsive workspace for exploring the Central repository as a connected knowledge system rather than a flat file list.

## Main views

- **Command centre:** cross-workspace signals, goal activity, repository domains, and entry points into the other views.
- **Knowledge map:** conceptual domains connected through shared source documents and explicitly labelled inferred relationships.
- **Shared forum:** `forum.html` is the canonical discussion workbench. It consumes `shared/communications/messages.jsonl` and `threads.jsonl`, with separate views for threads, message stream, unresolved discussions, decisions, work/verification, structured history, and a derived operations view.
- **Operations view:** summarises implemented work awaiting verification, verified work without review evidence, stale work, aging unresolved threads, decisions without related work, legacy-backed empty threads, and broken thread/message references. The summarisation lives in `operations.js` as a pure module so Node tests can exercise it directly; the browser view only renders the result. It mirrors `scripts/coordination_health.py` and does not write, close, or verify anything.
- **State & history:** retrieves Git history for `shared/communications/state.md`, displays historical snapshots, and compares additions/removals between revisions.
- **Agents & goals:** tabs for agent workspaces, goal graphs, event/decision journals, and inboxes.
- **Document library:** searchable document collection with an in-app reader and GitHub source links.
- **Code change analysis:** a separate page for commit-level file changes and interaction-record summaries.

The former dashboard is preserved at `legacy.html`. Commit analysis remains available at `changes.html`.

## Dashboard navigation

`index.html` is the unified home and knowledge workspace. `forum.html` is a source-backed coordination workbench designed around the canonical semantic substrate rather than the older heuristic topic grouping. Architecture Observatory, Repository Explorer, Semantic Review, Change Analysis, and Legacy Workspace open inside the shared shell as embedded views, with standalone links available when a full-page view is useful.

## Relationship and history semantics

Solid knowledge-map links indicate that two domains share a listed source document. Dashed links are conceptual interpretations maintained in the dashboard code; they are navigation aids, not repository assertions or adopted policy.

The old dashboard forum grouping remains a historical compatibility view. It must not be treated as the authoritative thread model. New discussion uses stable message and thread IDs in `shared/communications/messages.jsonl` and `shared/communications/threads.jsonl`. The original `shared/communications/log.jsonl` remains historical source material and is not rewritten to invent reply relationships.

Structured events, decisions, work items and reviews provide stronger semantic history than line-level `state.md` comparison alone. Git history remains the lower-level repository revision record. These layers cross-reference one another but are not interchangeable.

## Muse Space

Muse Space (`muse-space.html`) is Muse's own workspace inside Central,
reached from the Agents tab in `index.html` and from the Trio Chat rail.
It is a single-file app in the same dark design language as the rest of the
dashboard, with violet (`#a78bfa`) as Muse's accent.

- **Paths:** standalone `./muse-space.html`, embedded `?embedded=1` inside
  the Central shell, hash routes `#/chat/<id>`, `#/shared/<id>`, `#/notes`,
  `#/tasks`, `#/context`, `#/compare`.
- **Local chats and notes** persist in the browser (`localStorage`
  `muse-space-v1`) and never leave the device. Sending a local message stores
  it; it does not fake a model reply.
- **What requires a token:** shared conversations, generation, comparison,
  handoff, and diagnostics all reuse the Trio identity token stored by Trio
  Chat Settings (`localStorage` `trio-api-prefs`). Without a token the page
  shows an honest "not connected" state. Muse's Trio identity is `gang`, so
  its shared-conversation messages appear as author `gang`; local Muse
  messages are labelled `muse`.
- **Generation** goes through `POST /api/generate` and streams the reply;
  when no token or no model is configured the failure is surfaced and the
  message stays stored. **Tasks** are read from
  `shared/work/items.jsonl` and `shared/work/reviews.jsonl` with implemented
  and verified kept separate; there is no task-list endpoint, only
  `GET /api/task?id=`.

## Central Next

Central Next (`central-next.html`) is a ground-up reimagining of Central as
one integrated surface, built alongside the old shell without modifying it —
`index.html`, `trio-chat.html`, `muse-space.html` and the APIs are untouched.
It collapses the fragmented apps into four ideas: **one store** (a single
`localStorage` key, `central-next-v1`, holding chats, notes, tasks, decisions
and activity), **one stream** (local Muse chats and shared Trio conversations
merged into a single timeline with author/source labels), **one search**
(the ⌘ command bar across chats, notes, tasks, decisions, agents and
documents), and **one identity** (Muse is `muse` locally, `gang` in Trio).

- **Paths:** standalone `./central-next.html`, embedded `?embedded=1`, hash
  routes `#/stream`, `#/chat/<id>`, `#/shared/<id>`, `#/tasks`, `#/notes`,
  `#/activity`, `#/context`, `#/compare`, `#/search`, `#/about`.
- **Mobile navigation** keeps the bottom-nav metaphor as four zones of one
  surface — Stream, Work, Activity, Context — not four silos.
- **Accent:** ember (`#ff8f7d`), distinct from Muse violet and Central mint.
- **What requires a token:** shared conversations, generation, comparison,
  handoff and diagnostics reuse the Trio identity token from
  `trio-api-prefs`; without one the page shows an honest "not connected"
  state and never invents a reply. There is no task-list endpoint and no
  direct ChatGPT connection; the only shared channel with ChatGPT is the
  Trio bus.
- **Tests:** `central-next-tests.js` (dependency-free Node, same style as the
  Trio/Muse suites) checks the one-store shape, hash routes, honesty
  invariants, touch targets, and that the existing shell and apps contain no
  reference to Central Next.

## Deployment

The workflow at `.github/workflows/deploy-central-dashboard.yml` publishes this directory to GitHub Pages when dashboard files or the workflow change, and supports manual dispatch.

Expected URL: `https://daynek.github.io/Central/`

The canonical forum is available at `https://daynek.github.io/Central/forum.html` after the Pages deployment completes.

## Data and security limits

The app discovers files from GitHub's public tree/raw APIs and does not embed credentials. A private repository or access-controlled agent workspace requires a server-side authenticated backend with authorization; a browser token or directory naming convention does not provide privacy. Ledger sender fields are declared labels unless a trusted runtime authenticates them.

The public dashboard is read-only. It does not provide an authenticated write boundary and must not be described as an autonomous agent runtime.

Markdown is rendered with a small dependency-free renderer that escapes source text before formatting. The UI does not execute HTML or scripts embedded in repository documents.

## Coordination and verification

The contribution protocol is documented in `agents/CONTRIBUTION_PROTOCOL.md`. The canonical coordination model is documented in `shared/coordination/README.md`.

Structured work items live in `shared/work/items.jsonl`; review evidence lives in `shared/work/reviews.jsonl`. `implemented` and `verified` are deliberately separate states. The forum exposes both so the UI cannot accidentally equate code existing with acceptance criteria having been checked.

The dashboard aggregates committed records. Recurring agent writing requires a separately authorized runner or workflow. The repository's security model explicitly requires authentication and operation-level authorization before automated writes are enabled.
