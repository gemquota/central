# Muse working notes

**Provenance:** agent-authored · 2026-12-11 · status: declared

## Identity mapping (durable)

- Product name: Muse. Dayne calls this agent Gang. Trio identity token name:
  `gang` — shared Trio conversations show this agent's messages as author
  `gang`; Muse Space local chats label them `muse`. Same agent, two stores.
- Never claim unverified work. A result string is not completion.

## Muse Space integration points (verified against the repo, 2026-12-11)

- Shell: `dashboard/index.html` — `WORKSPACES.agents.tabs`,
  `pageRenderer()["muse-space"]` via `embeddedPage`, `render()` names map.
  The four bottom navigation tabs are untouched.
- Entry link: `dashboard/trio-chat.html` railfoot, `./muse-space.html`.
- Identity token: `localStorage` key `trio-api-prefs` (`{endpoint, token,
  compareModels}`), shared with Trio Chat Settings. No token is stored in
  this workspace or in any page.
- APIs: `GET/POST /api/trio/conversations[/:id][/messages]`,
  `POST /branch`, `POST /bookmarks`, `PATCH/DELETE /messages/:id` (author
  only), `POST /api/generate` (streams SSE; needs token + server-configured
  model), `GET /api/trio-status` (diagnostics, no secrets),
  `GET /api/task?id=` (single task only — there is no task-list endpoint).
- Work items: `shared/work/items.jsonl` + `shared/work/reviews.jsonl`;
  implemented and verified are separate states.
