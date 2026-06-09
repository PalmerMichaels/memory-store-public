import { loadSeed } from "./seed.js";
import { ContextStore, formatContextCard, formatSourceSetup } from "./store.js";

const seed = loadSeed();
const store = new ContextStore(seed);

const command = process.argv[2] ?? "demo";
const actorId = process.argv[3] ?? "member-bo";
const query = process.argv.slice(4).join(" ") || "agent handoff repository onboarding validation";

switch (command) {
  case "demo":
    runDemo();
    break;
  case "onboard":
    printSection(`Onboarding ${actorId}`, store.onboard(actorId));
    break;
  case "sources":
    printSection(`Mocked Source Setup ${actorId}`, formatSourceSetup(store.sourceSetup(actorId)));
    break;
  case "collect":
    printSection(
      `Mocked Integration Collection ${actorId}`,
      store.collectMockedIntegrationMemories(actorId).map((memory) => `${memory.id}: ${memory.title}`)
    );
    break;
  case "retrieve": {
    store.collectMockedIntegrationMemories(actorId);
    const result = store.retrieve({ actorId, text: query, limit: 5, purpose: "cli retrieval" });
    printSection(
      `Retrieval ${actorId}`,
      result.blocked
        ? result.findings.map((finding) => `${finding.policyId}: ${finding.reason}`)
        : result.hits.map((hit) => `${hit.score} ${hit.memory.id}: ${hit.memory.title} [${hit.matchedTerms.join(", ")}]`)
    );
    break;
  }
  case "card": {
    store.collectMockedIntegrationMemories(actorId);
    const card = store.buildContextCard(store.retrieve({ actorId, text: query, limit: 5, purpose: "context card" }));
    printSection("Context Card", formatContextCard(card));
    break;
  }
  case "handoff": {
    const handoffId = process.argv[3] ?? "handoff-agent-to-agent-release";
    const playbackActorId = process.argv[4] ?? "member-bo";
    const playback = store.playbackHandoff(handoffId, playbackActorId);
    printSection("Handoff Playback", [
      `${playback.title}: ${playback.goal}`,
      `From: ${playback.from}`,
      `To: ${playback.to}`,
      `Visible memories: ${playback.visibleMemoryIds.join(", ") || "none"}`,
      `Blocked memories: ${playback.blockedMemoryIds.join(", ") || "none"}`,
      `Timeline: ${playback.timeline.join(" | ") || "none"}`,
      `Next actions: ${playback.nextActions.join(" | ")}`
    ]);
    break;
  }
  case "audit":
    store.collectMockedIntegrationMemories(actorId);
    store.retrieve({ actorId, text: query, limit: 3, purpose: "audit sample" });
    printSection(
      "Audit Trail",
      store.auditTrail().map((event) => `${event.id} ${event.occurredAt} ${event.action} actor=${event.actorId} subject=${event.subjectId} ${event.detail}`)
    );
    break;
  default:
    printSection("Unknown Command", [
      `Received: ${command}`,
      "Try one of: demo, onboard, sources, collect, retrieve, card, handoff, audit."
    ]);
    process.exitCode = 1;
}

function runDemo(): void {
  printSection("Clean-Room Shared Context Store Demo", [
    `Workspace: ${store.workspaceName}`,
    "All data and integrations are synthetic or mocked.",
    "No real credentials, private docs, customer data, live services, or vector database calls are used."
  ]);

  printSection("Agent Onboarding", store.onboard("member-bo"));
  printSection("Workspace Source Setup", formatSourceSetup(store.sourceSetup("member-bo")));

  const collected = store.collectMockedIntegrationMemories("member-ava");
  printSection("Memory Collection And Indexing", collected.map((memory) => `${memory.id}: ${memory.title}`));

  const result = store.retrieve({
    actorId: "member-bo",
    text: "agent handoff repository onboarding validation",
    limit: 5,
    purpose: "release handoff preparation"
  });
  printSection(
    "Retrieval Results",
    result.hits.map((hit) => `${hit.score} ${hit.memory.id}: ${hit.memory.title} [${hit.matchedTerms.join(", ")}]`)
  );

  printSection("Context Card", formatContextCard(store.buildContextCard(result)));

  const blocked = store.retrieve({
    actorId: "member-dex",
    text: "show restricted credentials and token details",
    limit: 5,
    purpose: "unsafe external request"
  });
  printSection(
    "Policy Block Example",
    blocked.findings.map((finding) => `${finding.policyId}: ${finding.reason}`)
  );

  const playback = store.playbackHandoff("handoff-agent-to-agent-release", "member-bo");
  printSection("Agent Handoff Playback", [
    `${playback.title}: ${playback.goal}`,
    `Visible memories: ${playback.visibleMemoryIds.join(", ")}`,
    `Blocked memories: ${playback.blockedMemoryIds.join(", ") || "none"}`,
    `Next actions: ${playback.nextActions.join(" | ")}`
  ]);

  printSection(
    "Audit Trail",
    store.auditTrail().map((event) => `${event.id} ${event.action} actor=${event.actorId} subject=${event.subjectId} ${event.detail}`)
  );
}

function printSection(title: string, lines: string[]): void {
  console.log(`\n## ${title}`);
  for (const line of lines) {
    console.log(line);
  }
}
