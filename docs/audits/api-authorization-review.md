# API authorization and privacy review

Reviewed: 2026-12-04  
Branch: `audit/central-hardening`

## Executive finding

The repository is public. The GitHub API confirms `gemquota/central` has `visibility: public`. Trio conversation, message, folder and task JSON is committed beneath this repository. Therefore every committed record is readable without calling the Vercel API and without presenting a Trio bearer token.

The API's identity and ownership checks are useful application-level controls, but they do not provide confidentiality for data stored in a public Git repository. Treat all current and historical records in `trio-chat/` as public. Do not store credentials, private conversations, sensitive drafts, private-room content or personal data there. Changing this requires a private storage boundary, not another frontend check.

## Route inventory

| Handler | Routes | Current authorization |
|---|---|---|
| `api/trio.js` | root, search, folders | Valid Trio identity required |
| `api/trio.js` | conversation list/create | Identity required; list filters creator or participant; create binds creator to token identity |
| `api/trio.js` | conversation get/patch/archive | Identity plus creator/participant membership |
| `api/trio.js` | messages list/create | Inherits conversation membership; message author is token identity |
| `api/trio.js` | message edit/delete | Conversation membership plus message author |
| `api/trio.js` | bookmarks/reactions | Conversation membership; per-identity state |
| `api/trio.js` | branch | Conversation membership; child creator is token identity and participants copied from parent |
| `api/task.js` | task create | Trio identity required; creator bound to token identity |
| `api/task.js` | task read | Creator or assignee identity; privileged worker token may read worker-assigned tasks |
| `api/task.js` | task status update | Worker token only; now additionally requires `assignee === "worker"` |
| `api/generate.js` | model generation | Trio identity required; provider credentials remain server-side |
| `api/trio-status.js` | diagnostics | Trio identity required; returns credential presence and GitHub read status, not secret values |

## Findings and remediation

### Fixed in this review

- Chat renderers now HTML-escape dynamic message and local-chat IDs before inserting them into `data-*` attributes. Message content and visible labels already pass through text escaping/formatting. Regression assertions guard the attribute sinks.
- Task creation now supports identity-scoped idempotency keys. Replays with the same key and payload return the original task; same-key/different-payload requests conflict; malformed or oversized keys are rejected. The task ID is derived from a hash of identity plus key, and raw keys are not persisted.\n- Task creation now validates any supplied source conversation and message: the conversation must exist, the creating identity must be a participant or creator, and the source message must exist and not be deleted. A source message without a source conversation is rejected. Regression tests cover authorized, unauthorized, missing and deleted sources.
- Worker-token reads were previously able to retrieve any task by ID, including tasks assigned to a human identity.
- Worker-token status updates were previously able to mutate any task by ID, including tasks not assigned to the worker.
- Worker reads and updates now reject tasks unless `assignee === "worker"`. Regression tests cover both denied cases and the valid worker-assigned case.
- Duplicate configured Trio identity secrets now fail closed across all four API handlers, preventing one bearer value from ambiguously impersonating multiple principals. The task worker token is also rejected as a worker credential if it collides with any Trio identity token; regression tests cover both cases.\n- Model generation previously had no application-level message-size ceiling. It now rejects any individual message over 256 KiB and a retained request payload over 512 KiB before calling the provider. A regression test verifies an oversized message is rejected with HTTP 413 without contacting the provider.

### Remaining authorization questions

- The worker credential is a global privileged token, not a per-task capability. It can access and mutate every task assigned to `worker`. Keep it server-only, rotate it, and treat compromise as exposure of the whole worker queue.
- All three Trio identity tokens are shared predefined bearer credentials. Duplicate values are now rejected at authentication time, but this does not add expiry, individual revocation or scoped permissions. Possession grants the corresponding identity; there is no user session, expiry, per-room scope, or individual revocation model in these handlers. The identity labels are not proof of a human or agent's real-world identity.
- Any conversation participant can rename, pin, archive/unarchive, branch, bookmark, react, and create messages. Message edit/delete is author-only. Regression tests now make this current behaviour explicit, including that archived conversations remain readable/writable by participants and branches inherit the parent participant list. This is a collaborative policy, not owner-only administration; product approval is still required.
- Archived conversations are soft-archived, not read-only. Existing participants can still read and mutate them, including creating branches. Tests now verify this behaviour. Archive status currently changes presentation/list state, not authorization; decide whether that is the intended product rule.
- Branches copy the parent participant list. A participant may therefore create a child visible to every parent participant. This is consistent with shared-room semantics but should be explicit.
- Generation accepts caller-supplied system-role messages. This is a prompt input capability, not authentication or privilege escalation by itself; provider-side policy must not treat the role as proof of identity.
- CORS allowlisting is browser-origin policy only. It is not an authorization control; bearer-token checks remain necessary.

## Required next controls

- The frontend stores Trio bearer tokens in browser `localStorage`. Any script executing in the dashboard origin can read them; an XSS bug, compromised dependency or hostile browser extension could expose the token. Define a token-storage and Content Security Policy strategy, and consider short-lived credentials with revocation. Do not mistake localStorage for secure secret storage.
1. Validate task source conversation membership and source-message ownership/existence at task creation.
2. Decide whether archived conversations are mutable and encode that policy in route guards and tests.
3. Decide whether any conversation operations require creator/owner privileges rather than participant privileges.
4. Replace shared identity tokens with individually revocable credentials or explicitly accept the fixed three-principal trust model and document rotation/revocation.
5. Introduce private storage before claiming any confidentiality. Public Git history remains public even if a record is later deleted from the current tree.
6. Add tests for every cross-identity read/write, archived-room behaviour, branch participant inheritance and task source-reference validation.

## Verification scope

Source review and focused regression tests were added on the remediation branch. This is not a penetration test, deployed-browser test, secret scan, or proof that production environment variables are configured correctly.
