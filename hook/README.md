# Integration mailbox

Public bidirectional mailbox for the Muse Space external integration bridge. See PROTOCOL.md. Layout: inbox/ outbox/ acks/ snapshots/ health/. Everything here is world-readable: authorised integration records only, never private data or secrets. Commands are allowlisted and executed only in the authenticated Muse runtime.
