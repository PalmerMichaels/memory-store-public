# memory-store-public

Clean-room TypeScript demo of a shared context store for a team's agents. The app shows how synthetic agents and team members can onboard, connect mocked workspace sources, collect/index memories, retrieve context, create context cards, replay handoffs, enforce permissions/policies, and inspect audit trails.

This repository is an original public demonstration for the Memory Store company concept described at a high level in public sources. It is not affiliated with, endorsed by, or built from any proprietary Memory Store source code, data, design, assets, branding, or copy.

## What It Demonstrates

- Agent and member onboarding into a shared workspace.
- Mocked IDE, agent, docs, repo, and chat source setup.
- Synthetic memory collection from mocked integration events.
- In-memory keyword indexing and scored retrieval.
- Permission filtering by groups, clearances, and memory sensitivity.
- Policy blocking for unsafe secret/credential/token requests.
- Context-card generation with matched memory IDs and playback steps.
- Agent handoff playback with visible and blocked memories.
- Audit trail events for onboarding, collection, retrieval, cards, and handoffs.

## Clean-Room And Safety Limits

- All people, teams, agents, memories, sources, integration events, handoffs, and audit events are synthetic.
- All integrations are mocked; the app does not call live third-party services, real agent systems, IDE APIs, vector databases, document stores, chat systems, or repositories.
- No real secrets, credentials, private documents, customer records, regulated data, logos, trademarks, marketing copy, proprietary assets, or private Memory Store materials are included.
- The permission and policy logic is for demonstration only and is not production access control.
- The app does not bypass access controls and does not attempt GitHub Project field sync.

## Requirements

- Node.js 20 or newer.
- npm.

## Install

```bash
npm install
```

## Run

```bash
npm run demo
```

Other CLI commands after `npm run build`:

```bash
node dist/cli.js onboard member-bo
node dist/cli.js sources member-bo
node dist/cli.js collect member-ava
node dist/cli.js retrieve member-bo "agent handoff repository onboarding validation"
node dist/cli.js card member-bo "context card naming docs"
node dist/cli.js handoff handoff-agent-to-agent-release member-bo
node dist/cli.js audit member-bo "agent handoff"
```

## Validate

```bash
npm run validate
```

The validation script checks onboarding, mocked source setup, integration collection, retrieval scoring, permission filtering, policy blocking, context cards, handoff playback, and audit trail coverage.

## Project Structure

- `PLAN.md`: clean-room implementation plan.
- `data/seed.json`: synthetic workspace, team, source, memory, policy, integration, and handoff data.
- `src/types.ts`: TypeScript domain types.
- `src/seed.ts`: seed-data loader.
- `src/store.ts`: in-memory context store, indexing, policies, retrieval, cards, handoffs, and audit trail.
- `src/cli.ts`: runnable command-line demo.
- `src/validate.ts`: assertion-based validation script.

## Example

```bash
npm run demo
```

The demo prints a complete synthetic flow: onboarding an agent operator, listing mocked source setup, collecting mocked integration memories, retrieving context, generating a context card, blocking an unsafe external request, replaying an agent handoff, and showing the resulting audit trail.
