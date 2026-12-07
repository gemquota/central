# Central integration architecture

## Purpose
Central's four workspaces are specialised views over shared entities. The Command Centre is the operational overview, and Trio Chat is the conversational interaction layer. Integration must preserve provenance: a link between two records is not proof that one caused, authored, approved, or verified the other.

## Workspace responsibilities
| Surface | Owns the view of | Must integrate with |
|---|---|---|
| Command Centre | Attention, priorities, health, recent events | All workspaces and chat |
| Agents | Agent identity, goals, contributions, assigned work | Knowledge, Collaboration, Engineering, chat |
| Knowledge | Documents, concepts, evidence, source revisions | Agents, Engineering, Collaboration, chat |
| Engineering | Architecture, repository, reviews, changes, tests, deployments | Knowledge, Agents, Collaboration, chat |
| Collaboration | Discussions, decisions, questions, shared activity | All workspaces and chat |
| Trio Chat | Conversation, context selection, delegation interface | Every workspace |

## Integration priorities
1. **Chat ↔ every workspace:** open a conversation with an explicit entity context; return a conversation to its originating document, agent, decision, task, or change.
2. **Agents ↔ Knowledge:** comparison reads the shared document index and produces source-backed findings. Agent documents become a filtered Knowledge view, not a second library.
3. **Knowledge ↔ Engineering:** architecture components link to implementing files; source files link back to declared components; reviews cite exact evidence and revision.
4. **Engineering ↔ Collaboration:** discussions reference changes; decisions reference discussions and commits; implementation states distinguish proposed, approved, implemented, tested, and deployed.
5. **Agents ↔ Collaboration:** goals, assignments, contributions, inbox items, and discussions share stable references.
6. **Command Centre ↔ all:** aggregate activity and unresolved work without pretending that cached or inferred data is live telemetry.

## Shared entity contract
The long-term shared model should use stable IDs for Agent, Document, Concept, Goal, Task, Discussion, Decision, Project, Change, Evidence, Event, and Relationship. Every evidence-bearing record should carry source, revision where applicable, observed timestamp, and a status such as declared, observed, inferred, or verified.

Relationships are typed, not guessed from matching words. Examples:
- Agent owns Goal
- Agent contributes_to Task
- Goal supported_by Document
- Discussion references Document
- Decision resolves Discussion
- Task implemented_by Change
- Change verified_by Test
- Change deployed_as Deployment

## First implementation: same-origin context bridge
`central-context.js` provides a deliberately small, versioned `postMessage` contract between the dashboard and the embedded Trio Chat iframe.
- Dashboard calls `CentralContext.publish({...})` when the user explicitly selects a source item.
- Chat receives `central:context` events and can display or attach the reference to a conversation.
- Chat can request the current context when it loads.
- Messages are accepted only from the same origin and with the expected channel/version.
- Context is bounded to references and a short optional excerpt. It must never carry API tokens, credentials, or entire documents.
- Context is in-memory only. It is not silently persisted or sent to a remote service.

Example:
```js
CentralContext.publish({
  kind: 'document',
  id: 'agents/muse/character/identity.md',
  title: 'Muse identity',
  workspace: 'knowledge',
  agent: 'muse',
  repository: 'gemquota/central',
  revision: 'commit-sha',
  url: 'https://github.com/gemquota/central/blob/main/agents/muse/character/identity.md'
});
```

The bridge is plumbing, not a claim that the full integration is complete. The next UI step is to add explicit “Ask Central” / “Use in chat” actions to document readers, comparison findings, architecture nodes, review findings, changes, decisions, and Command Centre cards.

## UI and data rules
- Context must be visible, removable, and attributable to a source revision.
- Do not auto-send a whole document or silently change the active conversation.
- Every cross-workspace link should preserve a stable entity ID and return path.
- Search should eventually span repository documents, discussions, decisions, agent records, and chat, while respecting each source's access rules.
- Comparison must distinguish lexical overlap from semantic agreement and cite evidence for each claim.
- “Connect everything” must reflect a real integration registry with provider, connection state, scopes, capabilities, and last successful check. A decorative list is not a connection.
- Command Centre summaries must label stale, cached, inferred, and unavailable data.

## Delivery sequence
1. Shared context contract and same-origin iframe bridge. **Foundation added.**
2. Explicit context actions and context indicator in Trio Chat.
3. Agent comparison over Knowledge's document index; merge agent documents into Knowledge with agent filters.
4. Typed links across Engineering, Collaboration, decisions, tests, and deployments.
5. Unified activity and task aggregation in Command Centre.
6. Cross-workspace search, evidence-backed semantic comparison, and conflict detection.

## Known limitations
The current dashboard, chat, and embedded workbenches still fetch and cache data independently. The bridge does not create a shared backend, authenticate integrations, synchronise records, or make local chat state server-shared. Those require a separate authorised data/API design.
