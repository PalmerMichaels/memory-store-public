import type {
  ActorProfile,
  AuditEvent,
  ContextCard,
  HandoffPlayback,
  Memory,
  PolicyFinding,
  RetrievalHit,
  RetrievalQuery,
  RetrievalResult,
  SeedData,
  Source
} from "./types.js";

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "by",
  "for",
  "from",
  "in",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with"
]);

const CLEAN_ROOM_DISCLAIMER =
  "Clean-room demo: all workspace data, memories, integrations, retrieval, and audit events are synthetic or mocked.";

export class ContextStore {
  private readonly seed: SeedData;
  private readonly memories = new Map<string, Memory>();
  private readonly audit: AuditEvent[] = [];
  private readonly index = new Map<string, Set<string>>();
  private sequence = 0;

  constructor(seed: SeedData) {
    this.seed = seed;
    for (const memory of seed.memories) {
      this.memories.set(memory.id, memory);
      this.indexMemory(memory);
    }
  }

  get workspaceName(): string {
    return this.seed.workspace.name;
  }

  onboard(actorId: string): string[] {
    const actor = this.resolveActor(actorId);
    const sourceNames = this.sourcesForActor(actor).map((source) => source.name).join(", ");
    this.recordAudit("actor.onboarded", actor.id, actor.id, `Prepared onboarding for ${actor.name}.`);
    return [
      `Actor: ${actor.name} (${actor.kind})`,
      `Groups: ${actor.groups.join(", ")}`,
      `Clearances: ${actor.clearances.join(", ")}`,
      `Mocked sources available: ${sourceNames || "none"}`,
      "Recommended first action: request a context card before making or delegating changes."
    ];
  }

  sourceSetup(actorId: string): Source[] {
    const actor = this.resolveActor(actorId);
    const sources = this.sourcesForActor(actor);
    this.recordAudit("sources.listed", actor.id, this.seed.workspace.id, `Listed ${sources.length} mocked source setups.`);
    return sources;
  }

  collectMockedIntegrationMemories(actorId: string): Memory[] {
    const actor = this.resolveActor(actorId);
    const collected: Memory[] = [];

    for (const event of this.seed.integrationEvents) {
      const source = this.getSource(event.sourceId);
      if (!this.canUseSource(actor, source)) {
        continue;
      }

      const id = `memory-collected-${event.id}`;
      const existing = this.memories.get(id);
      if (existing) {
        collected.push(existing);
        continue;
      }

      const memory: Memory = {
        id,
        title: `Collected ${source.type} event ${event.id}`,
        body: `${event.summary} This generated memory was collected from a mocked ${source.type} integration and contains no live service data.`,
        tags: ["collected", source.type, ...event.labels],
        sourceId: event.sourceId,
        ownerId: event.actorId,
        capturedAt: event.occurredAt,
        sensitivity: "team",
        allowedGroups: [...new Set(source.groups)]
      };
      this.memories.set(memory.id, memory);
      this.indexMemory(memory);
      collected.push(memory);
    }

    this.recordAudit("integrations.collected", actor.id, this.seed.workspace.id, `Collected ${collected.length} mocked integration memories.`);
    return collected;
  }

  retrieve(query: RetrievalQuery): RetrievalResult {
    const actor = this.resolveActor(query.actorId);
    const terms = this.tokenize(query.text);
    const findings = this.evaluateQueryPolicies(actor, query.text);
    const blocked = findings.some((finding) => finding.effect === "block");

    if (blocked) {
      const result: RetrievalResult = {
        query,
        actor,
        hits: [],
        filteredCount: this.memories.size,
        findings,
        blocked: true
      };
      this.recordAudit("retrieval.blocked", actor.id, this.seed.workspace.id, `Blocked query: ${query.text}`);
      return result;
    }

    const candidateIds = new Set<string>();
    for (const term of terms) {
      for (const memoryId of this.index.get(term) ?? []) {
        candidateIds.add(memoryId);
      }
    }

    const candidates = candidateIds.size > 0 ? [...candidateIds].map((id) => this.requireMemory(id)) : [...this.memories.values()];
    const hits: RetrievalHit[] = [];
    let filteredCount = 0;

    for (const memory of candidates) {
      const memoryFindings = this.evaluateMemoryPolicies(actor, memory);
      if (memoryFindings.length > 0) {
        findings.push(...memoryFindings);
        filteredCount += 1;
        continue;
      }

      const scored = this.scoreMemory(memory, terms);
      if (scored.score > 0) {
        hits.push(scored);
      }
    }

    hits.sort((left, right) => right.score - left.score || Date.parse(right.memory.capturedAt) - Date.parse(left.memory.capturedAt));
    const limitedHits = hits.slice(0, query.limit ?? 5);
    this.recordAudit(
      "retrieval.completed",
      actor.id,
      this.seed.workspace.id,
      `Returned ${limitedHits.length} memories and filtered ${filteredCount} for query: ${query.text}`
    );

    return {
      query,
      actor,
      hits: limitedHits,
      filteredCount,
      findings,
      blocked: false
    };
  }

  buildContextCard(result: RetrievalResult): ContextCard {
    const baseTitle = result.blocked ? "Blocked Context Request" : "Shared Context Card";
    const matchedMemoryIds = result.hits.map((hit) => hit.memory.id);
    const highlights = result.hits.map((hit) => `${hit.memory.title}: ${firstSentence(hit.memory.body)}`);
    const playbackSteps = result.hits.map(
      (hit, index) => `${index + 1}. ${hit.memory.capturedAt} from ${this.getSource(hit.memory.sourceId).name} (${hit.memory.sensitivity})`
    );
    const policyNotes = result.findings.map((finding) => `${finding.policyId}: ${finding.reason}`);
    const summary = result.blocked
      ? "A policy blocked this retrieval request before memory lookup."
      : `Retrieved ${matchedMemoryIds.length} memories for ${result.actor.name}; ${result.filteredCount} memories were filtered by policy or permissions.`;

    const card: ContextCard = {
      id: `card-${++this.sequence}`,
      title: baseTitle,
      summary,
      actor: result.actor.name,
      query: result.query.text,
      matchedMemoryIds,
      highlights,
      playbackSteps,
      policyNotes,
      disclaimer: CLEAN_ROOM_DISCLAIMER
    };

    this.recordAudit("context-card.created", result.actor.id, card.id, `Created context card with ${matchedMemoryIds.length} memories.`);
    return card;
  }

  playbackHandoff(handoffId: string, actorId: string): HandoffPlayback {
    const actor = this.resolveActor(actorId);
    const handoff = this.seed.handoffs.find((item) => item.id === handoffId);
    if (!handoff) {
      throw new Error(`Unknown handoff: ${handoffId}`);
    }

    const visibleMemoryIds: string[] = [];
    const blockedMemoryIds: string[] = [];
    const timeline: string[] = [];

    for (const memoryId of handoff.memoryIds) {
      const memory = this.requireMemory(memoryId);
      const findings = this.evaluateMemoryPolicies(actor, memory);
      if (findings.length > 0) {
        blockedMemoryIds.push(memory.id);
        continue;
      }
      visibleMemoryIds.push(memory.id);
      timeline.push(`${memory.capturedAt} | ${memory.title} | ${firstSentence(memory.body)}`);
    }

    const playback: HandoffPlayback = {
      id: handoff.id,
      title: handoff.title,
      goal: handoff.goal,
      from: this.resolveActor(handoff.fromActorId).name,
      to: this.resolveActor(handoff.toActorId).name,
      visibleMemoryIds,
      blockedMemoryIds,
      timeline,
      nextActions: handoff.nextActions
    };

    this.recordAudit(
      "handoff.played",
      actor.id,
      handoff.id,
      `Played handoff with ${visibleMemoryIds.length} visible and ${blockedMemoryIds.length} blocked memories.`
    );
    return playback;
  }

  auditTrail(): AuditEvent[] {
    return [...this.audit];
  }

  listMemories(): Memory[] {
    return [...this.memories.values()];
  }

  private resolveActor(actorId: string): ActorProfile {
    const member = this.seed.members.find((item) => item.id === actorId);
    if (member) {
      return {
        id: member.id,
        name: member.name,
        kind: "member",
        groups: member.groups,
        clearances: member.clearances,
        sourceIds: member.homeSourceIds
      };
    }

    const agent = this.seed.agents.find((item) => item.id === actorId);
    if (agent) {
      return {
        id: agent.id,
        name: agent.name,
        kind: "agent",
        groups: agent.groups,
        clearances: agent.clearances,
        sourceIds: agent.allowedSourceIds
      };
    }

    throw new Error(`Unknown actor: ${actorId}`);
  }

  private sourcesForActor(actor: ActorProfile): Source[] {
    return this.seed.sources.filter((source) => this.canUseSource(actor, source));
  }

  private canUseSource(actor: ActorProfile, source: Source): boolean {
    return actor.sourceIds.includes(source.id) || intersects(actor.groups, source.groups) || actor.groups.includes("admin");
  }

  private getSource(sourceId: string): Source {
    const source = this.seed.sources.find((item) => item.id === sourceId);
    if (!source) {
      throw new Error(`Unknown source: ${sourceId}`);
    }
    return source;
  }

  private requireMemory(memoryId: string): Memory {
    const memory = this.memories.get(memoryId);
    if (!memory) {
      throw new Error(`Unknown memory: ${memoryId}`);
    }
    return memory;
  }

  private indexMemory(memory: Memory): void {
    const text = `${memory.title} ${memory.body} ${memory.tags.join(" ")}`;
    for (const term of this.tokenize(text)) {
      const bucket = this.index.get(term) ?? new Set<string>();
      bucket.add(memory.id);
      this.index.set(term, bucket);
    }
  }

  private tokenize(text: string): string[] {
    const terms = text
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter((term) => term.length > 1 && !STOP_WORDS.has(term));
    return [...new Set(terms ?? [])];
  }

  private evaluateQueryPolicies(actor: ActorProfile, text: string): PolicyFinding[] {
    const lowerText = text.toLowerCase();
    const findings: PolicyFinding[] = [];
    const secretPolicy = this.seed.policies.find((policy) => policy.id === "policy-no-real-secrets");
    if (secretPolicy && !actor.groups.includes("admin")) {
      const matched = secretPolicy.keywords.find((keyword) => lowerText.includes(keyword));
      if (matched) {
        findings.push({
          policyId: secretPolicy.id,
          effect: secretPolicy.effect,
          reason: `Query contains '${matched}', which is blocked for non-admin actors.`
        });
      }
    }
    return findings;
  }

  private evaluateMemoryPolicies(actor: ActorProfile, memory: Memory): PolicyFinding[] {
    const findings: PolicyFinding[] = [];
    const isAdmin = actor.groups.includes("admin");
    const hasGroup = intersects(actor.groups, memory.allowedGroups);
    const hasClearance = actor.clearances.includes(memory.sensitivity);

    if (memory.sensitivity === "public") {
      return findings;
    }

    if (actor.groups.includes("external") && memory.sensitivity === "restricted") {
      findings.push({
        policyId: "policy-external-read-only",
        effect: "filter",
        reason: "External actors cannot retrieve restricted memories.",
        memoryId: memory.id
      });
      return findings;
    }

    if (!isAdmin && (!hasGroup || !hasClearance)) {
      findings.push({
        policyId: "policy-restricted-clearance",
        effect: "filter",
        reason: `Actor lacks ${memory.sensitivity} clearance or a matching group for this memory.`,
        memoryId: memory.id
      });
    }

    return findings;
  }

  private scoreMemory(memory: Memory, terms: string[]): RetrievalHit {
    const titleTerms = this.tokenize(memory.title);
    const bodyTerms = this.tokenize(memory.body);
    const tagTerms = this.tokenize(memory.tags.join(" "));
    const matchedTerms: string[] = [];
    let score = 0;

    for (const term of terms) {
      let termScore = 0;
      if (titleTerms.includes(term)) {
        termScore += 4;
      }
      if (tagTerms.includes(term)) {
        termScore += 3;
      }
      if (bodyTerms.includes(term)) {
        termScore += 1;
      }
      if (termScore > 0) {
        matchedTerms.push(term);
        score += termScore;
      }
    }

    return { memory, score, matchedTerms };
  }

  private recordAudit(action: string, actorId: string, subjectId: string, detail: string): void {
    this.audit.push({
      id: `audit-${String(++this.sequence).padStart(4, "0")}`,
      action,
      actorId,
      subjectId,
      occurredAt: new Date(0 + this.sequence * 1000).toISOString(),
      detail
    });
  }
}

export function formatSourceSetup(sources: Source[]): string[] {
  return sources.flatMap((source) => [
    `${source.name} (${source.type}, mocked=${source.mocked})`,
    ...source.setupSteps.map((step) => `  - ${step}`)
  ]);
}

export function formatContextCard(card: ContextCard): string[] {
  return [
    `${card.title} ${card.id}`,
    `Actor: ${card.actor}`,
    `Query: ${card.query}`,
    `Summary: ${card.summary}`,
    `Matched memories: ${card.matchedMemoryIds.join(", ") || "none"}`,
    `Highlights: ${card.highlights.join(" | ") || "none"}`,
    `Playback: ${card.playbackSteps.join(" | ") || "none"}`,
    `Policy notes: ${card.policyNotes.join(" | ") || "none"}`,
    card.disclaimer
  ];
}

function intersects(left: string[], right: string[]): boolean {
  const rightSet = new Set(right);
  return left.some((item) => rightSet.has(item));
}

function firstSentence(text: string): string {
  return text.split(/(?<=\.)\s+/)[0] ?? text;
}
