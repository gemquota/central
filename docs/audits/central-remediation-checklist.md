# Central audit and remediation checklist

Created: 2026-12-04
Baseline reviewed: `main` at `ecd17a6efce440a578b303eb1d7785f537caa1d9`

This is the tracked remediation register for the Central repository audit. A task is only complete when its acceptance evidence is recorded. "Implemented" is not the same as "verified".

## P0 — Restore reliable delivery

- [x] Fix malformed dashboard HTML: remove the duplicate opening `<script>` in `dashboard/index.html`.
  - Evidence: source contained `<script><script>`; this caused the CI extractor to write a literal `<script>` as the first line of JavaScript and Node rejected it.
  - Verification: `bash scripts/test-all.sh` passed on the remediation branch, including HTML script extraction and Node syntax checks.
- [ ] Run the complete GitHub Pages validation and deployment workflow; confirm the published site serves the repaired dashboard.
  - PR validation is now green on the current branch: workflow run `47247603715` passed its `validate` job; the deploy job was correctly skipped for a pull request. The protected deployment still needs a main-branch run.
- [x] Confirm GitHub Actions checks finish against the latest remediation branch head.
  - Evidence: on commit `6984ad54a372fa44d61678babcd4ff3796ba7f4d`, Pages validation, Trio Chat checks and Central semantic workspace checks all completed successfully (runs `47247603715`, `47247603682`, `47247603694`).
- [x] Add a regression assertion that every inline script block extracted from dashboard HTML begins with JavaScript, not an HTML tag.
  - Evidence: Pages validation now extracts script elements with attributes and rejects nested `<script>` openers before running `node --check`.
- [ ] Add a browser smoke test for the deployed dashboard entry point.

## P0 — Functional navigation and UI regression

- [ ] Audit the four primary workspaces and nested navigation for working destinations, correct active state, back navigation and refresh/deep-link behaviour.
- [ ] Test the mobile drawer model: left/right drawers, overlays, close gestures/buttons, viewport resizing and keyboard escape.
- [ ] Test embedded pages/iframes for correct sizing, loading, error states and navigation without duplicate shells.
- [ ] Test persistent chat interactions from the actual UI: create, select, rename, archive, pin, folder, search, send, edit, delete, branch, bookmark and reactions.
- [ ] Add browser-level regression coverage for touch targets, keyboard access, focus management and no hover-only controls.
- [x] Add origin-aware CORS handling to all Trio API endpoints, allowing same-origin Vercel requests and explicitly allowlisted Pages requests.
  - Evidence: runtime tests cover allowed Pages origin, rejected unlisted origin, same-origin Vercel origin and returned `Access-Control-Allow-Origin` headers.
- [ ] Verify GitHub Pages can reach the Vercel API end-to-end, including CORS preflight, shared reads/writes, task delegation and generation.
  - Implementation verified in tests: frontend routes chat, task, generation and diagnostics through the configured API origin; all four API handlers allow same-origin Vercel requests and enforce the explicit CORS allowlist. Preflight tests pass. `TRIO_ALLOWED_ORIGINS=https://gemquota.github.io` is configured for Production and Preview. Live Pages/browser verification remains pending.

## P1 — Entry-point and application-shell consolidation

- [x] Inventory every public HTML entry point and classify it as canonical, embedded workspace, standalone utility or legacy.
  - Evidence: `docs/architecture/central-route-map.md` covers all 12 HTML files, including the GCE prototype and archived snapshot.
- [x] Replace the stale root `index.html` static Trio Chat snapshot with a clear route/link to the canonical Central dashboard, preserving any historical snapshot under an explicitly archived path if needed.
  - Evidence: root now redirects to `dashboard/`; the 26 Nov snapshot is preserved at `archive/trio-chat-static-2026-11-26.html`.
- [x] Make the dashboard the single canonical application shell; ensure embedded workspaces do not recreate competing global navigation or state.
  - Evidence: `dashboard/index.html` owns the persistent chat, command drawer and four workspace tabs; Agents/Knowledge open left, Engineering/Collaboration open right, and embedded workbenches hide their standalone global navigation. Static regression assertions added; browser interaction checks remain open.
- [x] Resolve repository data-source ownership: dashboard GitHub API/raw content source now points to `gemquota/central`, matching the Trio API backend.
  - Evidence: `dashboard/index.html` source constants updated; `scripts/validate_dashboard.py` now guards against regression.
- [x] Document the route map, workspace ownership and supported standalone URLs.
  - Evidence: `docs/architecture/central-route-map.md`.

## P1 — Trio API correctness and persistence

- [x] Make message creation and conversation metadata/revision updates recoverable as one logical operation; prevent a persisted message from becoming invisible or unindexed after a partial failure.
  - Evidence: idempotent retries repair metadata, use a bounded 256-message deduplication window, bind keys to author/content/reply target, and preserve monotonic timestamps. Partial-write recovery and concurrent duplicate submission tests pass in the full suite.
- [x] Review optimistic concurrency and retry behaviour for conversations, folders, bookmarks, reactions and tasks.
  - Evidence: all shared JSON mutations use optimistic SHA retries; task status transitions are validated and recorded. Folder creation is idempotent by identity-scoped key, folder reads/assignment enforce ownership, bookmark writes reject missing/deleted messages, and bookmark/reaction set operations are idempotent. Regression tests cover ownership, duplicate creates, payload conflicts, missing targets and repeat operations. Full suite passed on the current branch.
- [ ] Add idempotency and conflict tests for every mutating route, including duplicate requests and same-key/different-payload requests.
  - Completed coverage: message create, folder create and task create (identity-scoped key, replay, payload conflict and key validation); bookmark/reaction set operations are naturally idempotent and tested. Edit/delete/branch and task-create request replay still need explicit idempotency contracts and tests.
- [ ] Add failure-injection tests for GitHub API timeouts, rate limits, 409 conflicts and partial writes.
- [ ] Define storage growth and GitHub API rate-limit thresholds; measure read amplification for conversation listing and message retrieval.
- [ ] Establish a migration path to a transactional database only when measured scale or correctness requirements justify it; retain Git history/provenance where useful.

## P1/P2 — Authentication, authorization and privacy

- [x] Audit every API route for authentication, identity binding, ownership checks and participant/worker permissions.
  - Evidence: `docs/audits/api-authorization-review.md` inventories Trio, task, generation and diagnostics routes; records participant, author, folder-owner and worker rules plus remaining policy questions.
- [ ] Replace or formally constrain predefined shared identity tokens; document rotation, storage, revocation and scope.\n- [ ] Define a safer browser token-storage strategy and a restrictive Content Security Policy; current bearer tokens are persisted in `localStorage` and remain exposed to scripts running in the dashboard origin.
- [ ] Define a threat model for the server-side GitHub credential and enforce least privilege.
- [x] Escape dynamic chat and message IDs before HTML attribute insertion; add regression assertions for local and shared renderers.\n- [x] Reject duplicate Trio identity tokens and prevent the task worker token from colliding with any Trio identity token.\n  - Evidence: all four API handlers fail closed on duplicate identity secrets; worker token collisions cannot grant worker read/update privileges. Regression tests pass.\n- [x] Restrict the global task worker credential to tasks explicitly assigned to `worker`.
  - Evidence: worker GET and PATCH now reject tasks assigned to a human identity; regression tests cover denied and allowed cases.
- [x] Bound model-generation request size before forwarding to the provider.
  - Evidence: 256 KiB per message and 512 KiB total retained payload; regression test verifies HTTP 413 without provider dispatch.
- [ ] Verify the existing shared `CENTRAL_GITHUB_TOKEN` is injected into the `central-trio-chat` Production and Preview deployments, and that authenticated diagnostics report GitHub read `ok`. The project-level environment listing does not display shared variables, so it cannot prove the shared credential is absent. Do not create a duplicate token; the existing shared variable was previously linked by the user.
- [ ] P0: Move private data to a private storage boundary before treating any Trio record as confidential. `gemquota/central` is confirmed `visibility: public`; all committed `trio-chat/` JSON is publicly readable without API authentication. Bearer-token checks do not protect repository contents or historical Git objects. Treat current and historical records as public; do not store secrets, private rooms, sensitive drafts or personal data here until private storage and per-room authorization exist.
  - Evidence: documented this limitation in `trio-chat/BACKEND_SETUP.md`; actual private-room storage remains unimplemented.
- [ ] Add automated secret scanning and public-data hygiene checks to CI.
- [ ] Complete authorization tests for cross-user reads/writes, archived conversations and branch access.
  - Completed in this pass: worker tokens cannot read or mutate tasks assigned to a human identity; worker-assigned task access remains valid. Existing tests cover non-owner task reads, conversation participant access, folder isolation and author-only message mutations. Remaining: archived-room mutability and branch inheritance.

## P2 — Unified data and agent integration

- [ ] Define canonical schemas and stable IDs for agents, conversations, messages, tasks, projects, documents, decisions and events.
- [ ] Add explicit links between conversations, delegated tasks, project records, documents and decisions.
- [ ] Establish a single service boundary for workspace reads/writes rather than each page independently fetching and mutating raw repository data.
- [ ] Connect chat delegation to task lifecycle, execution evidence and verification; do not mark work verified merely because an agent reports completion.
- [ ] Add an auditable agent identity and permission model across the UI and APIs.
- [ ] Define event delivery/refresh semantics so updates are observable without relying on ambiguous polling or assumed agent wake-ups.

## P2 — Test and operational quality

- [x] Create one documented test command covering dashboard scripts, Trio API tests, workspace validation, semantic checks and security hygiene.
  - Evidence: run `bash scripts/test-all.sh`; it includes `scripts/validate_dashboard.py`, the Trio Chat regression suite, workspace validation, semantic checks, security hygiene, docs checks and goal/routing checks.
- [ ] Add browser automation for the critical user journeys and run it against preview deployments.
- [ ] Add health/status visibility for API availability, persistence failures, rate limits and stale data.
- [ ] Record deployment SHA, test results and smoke-test evidence for every release.
- [ ] Review dependency/runtime versions and remove obsolete or duplicated frontend code only after usage is verified.

## P3 — Product expansion (after foundations)

- [ ] Complete agent orchestration and multi-agent monitoring.
- [ ] Complete knowledge graph navigation and cross-workspace search.
- [ ] Complete mobile interaction polish and accessibility verification.
- [ ] Add integration management for external models, APIs and connected applications.

## Current execution notes

- API authorization review: `docs/audits/api-authorization-review.md`. The public-repository data exposure is a P0 architecture blocker, not an API-route bug. No visibility change or data migration has been performed.

- Active remediation branch: `audit/central-hardening`.
- Full validation: `bash scripts/test-all.sh` passed on `cb9ce748c46b8bd46a416f6d2d35dc20f42013b2` in a full-history Vercel sandbox; all dashboard, Trio API, folder, bookmark, reaction, task, semantic, security, documentation and workspace checks passed. GitHub Actions then passed all three required workflows on `6984ad54a372fa44d61678babcd4ff3796ba7f4d`.
- Vercel preview: runtime changes are READY at `central-trio-chat-git-audit-central-h-9e80b0-gemquotas-projects.vercel.app` (commit `a301c7e`). Later commits only add tests, validation and documentation. A newer Vercel build attempt was rate-limited; do not keep retrying until the limit clears.
- `TRIO_ALLOWED_ORIGINS=https://gemquota.github.io` is configured for Production and Preview. Actual Pages deployment and browser smoke test remain open.
- First source fix: duplicated `<script>` opener removed from `dashboard/index.html`.
- Do not mark Pages delivery, browser behaviour, remaining folder/bookmark/reaction concurrency, private-room security or integration work complete until independently tested.
