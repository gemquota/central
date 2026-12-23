# Muse Space integration mailbox protocol v1

Transport: public repo `gemquota/central`, mailbox path `hook/` (Dayne's call 2026-12-24, so a credential-less hook can poll it). WARNING: everything in this mailbox is world-readable — commands, acks, events, snapshots, health. Only explicitly authorised integration records may pass through it; never chat content, files, secrets, or private data. Writing still requires GitHub write access to central; reading requires none. The external
app authenticates to GitHub with its own scoped credential (fine-grained PAT or
GitHub App installation limited to this one repo, Contents read/write). It never
receives Muse credentials and never calls Space actions directly. Muse's agent
is woken by a hook polling the public mailbox inbox, with a 30m scheduled
fallback (no public webhook exists in the runtime), validates each command, executes allowlisted operations in the Space's
authenticated runtime, and writes evidence back.

## Layout

- `inbox/<commandId>.json` — commands from the external app (one file each, append-only)
- `outbox/<eventId>.json` — events emitted by Muse
- `acks/<commandId>.json` — execution acknowledgement with evidence
- `snapshots/<revision>.json` — versioned authorised-state snapshots
- `health/latest.json` — connectivity, queue depth, last successful sync

## Command envelope (inbox)

```json
{
  "commandId": "cmd-2026-12-24-001",
  "idempotencyKey": "ext-app:order-42:v1",
  "origin": "external-app",
  "identity": "external-app-prod",
  "operation": "record.upsert",
  "payload": { "recordId": "order-42", "data": { "state": "open" } },
  "expectedRevision": 7,
  "correlationId": "req-abc",
  "createdAt": "2026-12-24T04:00:00.000Z",
  "expiresAt": "2026-12-24T05:00:00.000Z"
}
```

Rules: `expectedRevision: null` means "any current revision" and must be
explicit. Unknown operations, unknown origins, expired commands, invalid
payloads and revision conflicts are rejected with a FAILED/BLOCKED ack, never
executed. Duplicate `commandId` or `idempotencyKey` returns the existing
outcome without re-executing. No arbitrary code or repository instructions are
ever executed; operations are a fixed allowlist over explicitly authorised
integration records only (no chat content, no files, no hub nodes by default).

Allowlisted operations v1: `record.upsert`, `record.delete`,
`snapshot.request`, `health.ping`.

## Ack (acks/<commandId>.json)

States: `QUEUED -> ACCEPTED -> RUNNING -> COMPLETED`, plus `BLOCKED`,
`FAILED`, `EXPIRED`. Receipt is not completion. Terminal acks include
`evidence`, `error`, `resultingRevision`, and status `history`,
and timestamps for each transition observed.

## Event (outbox/<eventId>.json)

```json
{
  "protocol": "muse-integration/1",
  "eventId": "evt_...", "seq": 2,
  "spaceId": "muse",
  "entity": "integration_record:example",
  "operation": "record.upsert",
  "revision": 1,
  "timestamp": "2026-12-24T04:01:00Z",
  "payload": {},
  "correlationId": "cmd-2026-12-24-001"
}
```

Replay: consumers dedupe by `eventId`/`seq`, track highest `revision` seen, and
recover gaps from `snapshots/<revision>.json` plus outbox events after it
(`integration.reconcile`).

## Authentication boundaries

- External app -> GitHub: its own scoped credential, this repo only.
- Muse agent -> GitHub: Muse GitHub connector (OAuth + App repo selection);
  central must be selected in the App installation for writes.
- Muse agent -> Space: authenticated runtime actions, owner-gated execution.
- Command origin is checked against the Space-side allowlist AND the GitHub
  commit author; a file appearing in `inbox/` is not by itself authority.

Payload constraints: `recordId` matches `[A-Za-z0-9][A-Za-z0-9._:-]{0,127}`;
`data` is a non-array JSON object, JSON length <=16384; whole payload <=32768 bytes.
`record.delete` payload: `{"recordId": "..."}`. `snapshot.request`/`health.ping`: `{}`.
