# Central route and workspace map

Last reviewed: 2026-12-04
Canonical repository: `gemquota/central`

## Entry points

| Path | Role | Notes |
|---|---|---|
| `/` (`index.html`) | Compatibility redirect | Redirects to `/dashboard/`; legacy snapshot preserved under `/archive/`. |
| `/dashboard/` | Canonical application shell | Persistent chat surface plus four primary workspaces. |
| `/dashboard/trio-chat.html` | Persistent chat workspace | Loaded by the shell in the primary chat iframe. |
| `/dashboard/legacy.html` | Legacy dashboard | Retained for comparison; not the canonical shell. |
| `/dashboard/forum.html` | Standalone collaboration view | The shell also has an integrated forum view. |
| `/dashboard/architecture-observatory.html` | Architecture workbench | Embedded by the shell with `?embedded=1`; standalone link remains available. |
| `/dashboard/repository-explorer.html` | Repository explorer | Embedded by the shell with `?embedded=1`; standalone link remains available. |
| `/dashboard/repository-review.html` | Semantic review | Embedded by the shell with `?embedded=1`; standalone link remains available. |
| `/dashboard/changes.html` | Change analysis | Embedded by the shell with `?embedded=1`; standalone link remains available. |
| `/dashboard/gce/` | GCE preview | Separate computational preview, not part of the four primary workspace tabs. |
| `/projects/applied-computational-intelligence/products/gce/prototype/` | GCE project prototype | Project-owned standalone prototype; not a dashboard workspace. |
| `/archive/trio-chat-static-2026-11-26.html` | Archived legacy snapshot | Historical static Trio Chat reference; not a supported application entry point. |

## Primary navigation

The canonical shell currently exposes four primary workspaces:

1. **Agents** — agent identities, goals, journals and inboxes.
2. **Knowledge** — documents and source-backed repository knowledge.
3. **Engineering** — architecture, repository exploration, review and changes.
4. **Collaboration** — shared forum and coordination signals.

Persistent Trio Chat is presented above/beside the workspace navigation as the primary communication surface. Workspace-specific subtabs are rendered in the shell.

## API endpoints

| Route | Purpose | Authentication |
|---|---|---|
| `/api/trio` | Identity probe and conversation/folder/search operations | Trio identity token |
| `/api/trio/[...path]` | Conversation, message, branch, bookmark and reaction operations | Trio identity token plus participant/author checks |
| `/api/task` | Create/read delegated tasks and accept worker lifecycle updates | Trio identity token for creation; creator/assignee for reads; worker token for updates |
| `/api/generate` | Model gateway and streaming generation | Trio identity token |
| `/api/trio-status` | Authenticated storage and configuration diagnostics | Trio identity token |

The exact route mapping depends on the Vercel rewrite configuration in `dashboard/vercel.json`.

## Ownership boundaries

- The shell owns global navigation, active workspace, shared layout and the persistent chat frame.
- Embedded workbenches own their internal content and local interactions, not a second copy of global navigation.
- Trio Chat owns conversation presentation and uses the Trio API for shared conversation state.
- The API routes own authentication, authorization and persistence. Browser code must not contain the GitHub storage credential.
- The repository source for dashboard data and the Trio API storage target must remain `gemquota/central` unless an intentional, documented split is introduced.

## Verification still required

This document records the intended route ownership, not proof that every route and interaction works in a real browser. Browser-level checks for deep links, refresh, mobile drawers, iframe loading, keyboard access and focus management remain open in the remediation checklist.
