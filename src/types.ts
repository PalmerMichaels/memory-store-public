export type SourceType = "repo" | "docs" | "chat" | "ide";
export type Sensitivity = "public" | "team" | "restricted";
export type PolicyEffect = "block" | "filter";

export interface Workspace {
  id: string;
  name: string;
  description: string;
  defaultRetentionDays: number;
}

export interface Member {
  id: string;
  name: string;
  role: string;
  groups: string[];
  clearances: Sensitivity[];
  homeSourceIds: string[];
}

export interface Agent {
  id: string;
  name: string;
  kind: string;
  groups: string[];
  clearances: Sensitivity[];
  allowedSourceIds: string[];
}

export interface Source {
  id: string;
  name: string;
  type: SourceType;
  mocked: boolean;
  groups: string[];
  setupSteps: string[];
}

export interface Memory {
  id: string;
  title: string;
  body: string;
  tags: string[];
  sourceId: string;
  ownerId: string;
  capturedAt: string;
  sensitivity: Sensitivity;
  allowedGroups: string[];
}

export interface IntegrationEvent {
  id: string;
  sourceId: string;
  actorId: string;
  summary: string;
  labels: string[];
  occurredAt: string;
}

export interface Policy {
  id: string;
  name: string;
  description: string;
  effect: PolicyEffect;
  keywords: string[];
}

export interface Handoff {
  id: string;
  title: string;
  fromActorId: string;
  toActorId: string;
  goal: string;
  memoryIds: string[];
  nextActions: string[];
}

export interface SeedData {
  workspace: Workspace;
  members: Member[];
  agents: Agent[];
  sources: Source[];
  memories: Memory[];
  integrationEvents: IntegrationEvent[];
  policies: Policy[];
  handoffs: Handoff[];
}

export interface ActorProfile {
  id: string;
  name: string;
  kind: "member" | "agent";
  groups: string[];
  clearances: Sensitivity[];
  sourceIds: string[];
}

export interface RetrievalQuery {
  actorId: string;
  text: string;
  limit?: number;
  purpose?: string;
}

export interface PolicyFinding {
  policyId: string;
  effect: PolicyEffect;
  reason: string;
  memoryId?: string;
}

export interface RetrievalHit {
  memory: Memory;
  score: number;
  matchedTerms: string[];
}

export interface RetrievalResult {
  query: RetrievalQuery;
  actor: ActorProfile;
  hits: RetrievalHit[];
  filteredCount: number;
  findings: PolicyFinding[];
  blocked: boolean;
}

export interface ContextCard {
  id: string;
  title: string;
  summary: string;
  actor: string;
  query: string;
  matchedMemoryIds: string[];
  highlights: string[];
  playbackSteps: string[];
  policyNotes: string[];
  disclaimer: string;
}

export interface HandoffPlayback {
  id: string;
  title: string;
  goal: string;
  from: string;
  to: string;
  visibleMemoryIds: string[];
  blockedMemoryIds: string[];
  timeline: string[];
  nextActions: string[];
}

export interface AuditEvent {
  id: string;
  action: string;
  actorId: string;
  subjectId: string;
  occurredAt: string;
  detail: string;
}
