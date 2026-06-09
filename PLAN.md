# Clean-Room Implementation Plan

## Scope

Build an original TypeScript command-line demo for a shared context store that helps a team of synthetic agents onboard, connect mocked workspace sources, collect memories, create context cards, retrieve relevant context, play back handoffs, enforce policies, and emit audit trails.

## Clean-Room Rules

- Use only public high-level descriptions and observable product-category behavior.
- Do not copy proprietary source, private data, credentials, customer data, designs, logos, trademarks, marketing copy, or assets.
- Use synthetic people, teams, workspaces, context, memories, and integration events.
- Mock all IDE, agent, docs, repo, chat, and source integrations.
- Do not call real third-party services or vector database services.
- Do not implement access-control bypasses or handle regulated data.
- Do not attempt GitHub Project field sync.

## Deliverables

- Runnable TypeScript CLI app demonstrating the public product concept.
- Synthetic seed data that drives the demo.
- Retrieval, context-card, handoff, permission, policy, and audit modules.
- Validation script with assertions for core behavior.
- README with run instructions and clean-room/non-regulated disclaimers.
- Git commit on `main` pushed to `origin` after validation passes.

## Implementation Steps

1. Create a minimal Node/TypeScript project with build, demo, and validation scripts.
2. Add synthetic seed data for team members, agents, sources, memories, policies, integration events, and handoff workflows.
3. Implement an in-memory context store with keyword indexing, simple scoring, permission filtering, policy checks, context cards, playback, and audit logging.
4. Implement a CLI that can show onboarding, source setup, memory collection/indexing, retrieval, context cards, handoffs, policies, audits, and mocked integrations.
5. Add validation coverage for retrieval permissions, policy blocking, audit trails, and handoff playback.
6. Document clean-room limitations and run commands.
7. Run validation, commit, push, and verify `HEAD` matches `origin/main` with a clean worktree.
