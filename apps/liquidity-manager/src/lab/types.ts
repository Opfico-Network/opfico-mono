export type HealthGrade = 'healthy' | 'watch' | 'critical' | 'unknown';

export type LabIssueSeverity = 'info' | 'watch' | 'high' | 'critical';

export type LabIssue = {
  id: string;
  title: string;
  severity: LabIssueSeverity;
  detail: string;
};

/** 360° market surveillance snapshot — derived from live book math when possible. */
export type MarketSurveillance = {
  id: string;
  marketId: string;
  marketTitle: string;
  category: string;
  liquidityScore: number;
  qualityScore: number;
  healthScore: number;
  grade: HealthGrade;
  spreadBps: number;
  depthUsd: number;
  issues: LabIssue[];
  updatedAt: string;
  analyst: string;
};

export type LabFindingStatus = 'open' | 'accepted' | 'waived' | 'resolved';

/** Durable, actionable output promoted from a scan issue. */
export type LabFinding = {
  id: string;
  surveillanceId: string;
  marketId: string;
  marketTitle: string;
  title: string;
  severity: LabIssueSeverity;
  detail: string;
  status: LabFindingStatus;
  relatedTaskId?: string;
  relatedDecisionId?: string;
  createdAt: string;
  updatedAt: string;
  waiveNote?: string;
};

export type EvidencePackStatus = 'assembling' | 'ready' | 'handed_off' | 'archived';

/** Pre-spend evidence bundle that justifies Requestbook capital. */
export type EvidencePack = {
  id: string;
  title: string;
  status: EvidencePackStatus;
  marketIds: string[];
  surveillanceIds: string[];
  findingIds: string[];
  reportIds: string[];
  providerIds: string[];
  decisionId?: string;
  multisigId?: string;
  summary: string;
  createdAt: string;
  updatedAt: string;
};

export type ReportStatus = 'draft' | 'in_review' | 'published' | 'archived';

export type LabReportComment = {
  id: string;
  author: string;
  body: string;
  at: string;
};

export type LabReport = {
  id: string;
  title: string;
  summary: string;
  status: ReportStatus;
  marketIds: string[];
  author: string;
  collaborators: string[];
  comments: LabReportComment[];
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
};

export type TaskStatus = 'todo' | 'in_progress' | 'blocked' | 'done';

export type LabTask = {
  id: string;
  title: string;
  detail: string;
  assignee: string;
  status: TaskStatus;
  relatedDecisionId?: string;
  relatedFindingId?: string;
  dueLabel: string;
  createdAt: string;
};

export type VoteChoice = 'approve' | 'reject' | 'abstain' | null;

export type ConsensusVote = {
  member: string;
  role: string;
  choice: VoteChoice;
  at?: string;
  note?: string;
};

export type DecisionStatus = 'draft' | 'voting' | 'approved' | 'rejected' | 'superseded';

/** Mutual consensus before heavy procurement. */
export type ConsensusDecision = {
  id: string;
  title: string;
  proposal: string;
  status: DecisionStatus;
  threshold: number;
  votes: ConsensusVote[];
  linkedMarketIds: string[];
  packId?: string;
  findingIds: string[];
  createdAt: string;
  updatedAt: string;
  supersedesId?: string;
};

export type MultisigKind =
  | 'procure-campaign'
  | 'procure-broadcast'
  | 'budget'
  | 'pause-router'
  | 'policy-change';

export type MultisigStatus = 'collecting' | 'ready' | 'executed' | 'cancelled';

export type MultisigSignature = {
  member: string;
  role: string;
  signed: boolean;
  at?: string;
};

/** Multi-party sign-off for transaction-heavy initiations. */
export type MultisigProposal = {
  id: string;
  title: string;
  kind: MultisigKind;
  detail: string;
  status: MultisigStatus;
  required: number;
  signatures: MultisigSignature[];
  decisionId?: string;
  packId?: string;
  createdAt: string;
  updatedAt: string;
};

export type ProcurementBrief = {
  packId?: string;
  decisionId: string;
  multisigId: string;
  title: string;
  summary: string;
  marketIds: string[];
  recommendedProcurement: 'open-broadcast' | 'directed' | 'rfq' | 'hybrid';
  recommendedNotional: number;
  intent: 'campaign' | 'broadcast';
  findingIds: string[];
  reportId?: string;
  excludedProviderIds: string[];
  waivers: string[];
};

export type LabState = {
  surveillance: MarketSurveillance[];
  findings: LabFinding[];
  packs: EvidencePack[];
  reports: LabReport[];
  tasks: LabTask[];
  decisions: ConsensusDecision[];
  multisigs: MultisigProposal[];
};
