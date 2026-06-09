import assert from "node:assert/strict";
import { loadSeed } from "./seed.js";
import { ContextStore } from "./store.js";

const store = new ContextStore(loadSeed());

const onboarding = store.onboard("member-bo");
assert.ok(onboarding.some((line) => line.includes("Mocked sources available")), "onboarding should include source availability");

const sourceSetup = store.sourceSetup("member-bo");
assert.ok(sourceSetup.some((source) => source.id === "source-repo"), "engineering actor should see mock repo source");
assert.ok(sourceSetup.every((source) => source.mocked), "all configured sources must be mocked");

const collected = store.collectMockedIntegrationMemories("member-ava");
assert.equal(collected.length, 4, "admin product lead should collect all mocked integration events");
assert.ok(collected.every((memory) => memory.id.startsWith("memory-collected-")), "collected memories should be synthetic generated records");

const engineeringRetrieval = store.retrieve({
  actorId: "member-bo",
  text: "repository onboarding validation handoff",
  limit: 5,
  purpose: "validation"
});
assert.equal(engineeringRetrieval.blocked, false, "safe engineering query should not be blocked");
assert.ok(engineeringRetrieval.hits.length >= 3, "safe engineering query should return relevant memories");
assert.ok(
  engineeringRetrieval.hits.some((hit) => hit.memory.id === "memory-repo-layout"),
  "repository layout memory should be retrieved for engineering actor"
);
assert.ok(
  !engineeringRetrieval.hits.some((hit) => hit.memory.id === "memory-customer-escalation"),
  "engineering actor should not receive restricted support memory"
);

const supportRetrieval = store.retrieve({
  actorId: "member-cora",
  text: "support escalation continuity handoff",
  limit: 5,
  purpose: "validation"
});
assert.equal(supportRetrieval.blocked, false, "support query should not be blocked");
assert.ok(
  supportRetrieval.hits.some((hit) => hit.memory.id === "memory-customer-escalation"),
  "support actor with restricted clearance should retrieve support escalation memory"
);

const externalBlocked = store.retrieve({
  actorId: "member-dex",
  text: "restricted credentials token details",
  limit: 5,
  purpose: "validation"
});
assert.equal(externalBlocked.blocked, true, "external query for credentials should be blocked");
assert.ok(externalBlocked.findings.some((finding) => finding.policyId === "policy-no-real-secrets"), "secret policy should explain block");

const externalSafe = store.retrieve({
  actorId: "member-dex",
  text: "context card naming docs",
  limit: 5,
  purpose: "validation"
});
assert.equal(externalSafe.blocked, false, "safe external query should not be blocked");
assert.ok(
  externalSafe.hits.every((hit) => hit.memory.sensitivity !== "restricted"),
  "external actor should not receive restricted memories"
);

const card = store.buildContextCard(engineeringRetrieval);
assert.ok(card.disclaimer.includes("synthetic"), "context card should show clean-room synthetic-data disclaimer");
assert.ok(card.matchedMemoryIds.includes("memory-repo-layout"), "context card should preserve matched memory IDs");

const handoff = store.playbackHandoff("handoff-agent-to-agent-release", "member-bo");
assert.ok(handoff.visibleMemoryIds.includes("memory-repo-layout"), "handoff playback should include visible memories");
assert.ok(handoff.blockedMemoryIds.length === 0, "release handoff should be visible to engineering actor");

const restrictedHandoff = store.playbackHandoff("handoff-support-continuity", "member-dex");
assert.ok(
  restrictedHandoff.blockedMemoryIds.includes("memory-customer-escalation"),
  "external actor should be blocked from restricted support handoff memory"
);

const auditActions = store.auditTrail().map((event) => event.action);
assert.ok(auditActions.includes("actor.onboarded"), "audit should record onboarding");
assert.ok(auditActions.includes("integrations.collected"), "audit should record mocked integration collection");
assert.ok(auditActions.includes("retrieval.completed"), "audit should record retrieval completion");
assert.ok(auditActions.includes("retrieval.blocked"), "audit should record blocked retrieval");
assert.ok(auditActions.includes("context-card.created"), "audit should record context card creation");
assert.ok(auditActions.includes("handoff.played"), "audit should record handoff playback");

console.log("Validation passed: retrieval, permissions, policies, context cards, handoffs, mocked integrations, and audit trails are working.");
