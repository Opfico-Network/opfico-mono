/** How liquidity is procured from the Opfico network. */
export type ProcurementMode =
  | 'open-broadcast'
  | 'directed'
  | 'rfq'
  | 'hybrid';

export type LiquidityObjective =
  | 'depth'
  | 'spread'
  | 'volume'
  | 'coverage';

export type CampaignStatus = 'draft' | 'open' | 'filling' | 'paused' | 'closed';

export type BroadcastStatus =
  | 'draft'
  | 'broadcast'
  | 'partial'
  | 'filled'
  | 'paused'
  | 'cancelled';

export type IncentiveSchedule = 'continuous' | 'milestone' | 'upfront-hold';

export type SideBias = 'balanced' | 'yes-heavy' | 'no-heavy';

export type ContractType =
  | 'binary'
  | 'categorical'
  | 'scalar'
  | 'range'
  | 'neg_risk';

export type MarketOutcomeSnapshot = {
  id: string;
  tokenId?: string;
  label: string;
  price?: number;
  volume24h?: number;
  liquidityUsd?: number;
  minDepthUsd?: number;
};

export type OutcomeDepthTarget = {
  marketId: string;
  outcomeId: string;
  label: string;
  minDepthUsd: number;
};

export type MarketSnapshot = {
  id: string;
  title: string;
  category: string;
  conditionId: string;
  status: string;
  routerId: string;
  routerName: string;
  contractType?: ContractType;
  outcomes?: MarketOutcomeSnapshot[];
  /** Catalog context frozen at demand creation */
  liquidityUsd?: number;
  volume24h?: number;
  openInterest?: number;
  feeBps?: number;
  endDate?: string;
  spreadCents?: number;
  imbalancePct?: number;
};

/** Per-market weight inside a campaign basket (must sum ≈ 100). */
export type MarketAllocation = {
  marketId: string;
  weightPct: number;
};

/** What “filled” means for this demand. */
export type KpiContract = {
  objective: LiquidityObjective;
  /** Primary KPI label shown to provisioners */
  primaryMetric: string;
  successFillPct: number;
  partialFillPct: number;
  measurementHours: number;
};

/** Quoting / inventory rules provisioners must respect. */
export type QuotingRules = {
  maxSpreadBps: number;
  minQuoteSize: number;
  maxCancelRatePct: number;
  /** Max inventory skew vs balanced (0–100) */
  inventorySkewPct: number;
};

/** Commercial incentive program — not just a blob of USD. */
export type IncentiveProgram = {
  poolUsd: number;
  schedule: IncentiveSchedule;
  depthRebateBps: number;
  spreadRebateBps: number;
  fillQualityBps: number;
  clawbackOnBreach: boolean;
};

/** Mode-specific procurement mechanics. */
export type ProcurementPlan = {
  mode: ProcurementMode;
  /** RFQ quote window */
  rfqDeadlineHours: number;
  /** Hybrid: % of capacity reserved for directed invites */
  directedReservePct: number;
  inviteProviderIds: string[];
  excludedProviderIds: string[];
  /** Soft ceiling — prefer providers under this risk score */
  maxRiskScore: number;
  minProviders: number;
};

/** Clearing-ready escrow before spend goes live. */
export type EscrowPlan = {
  requiredUsd: number;
  releaseAtFillPct: number;
  holdOnFlaggedProvider: boolean;
};

/** Operational SLA for quote presence and response. */
export type SlaPlan = {
  quoteUptimePct: number;
  maxResponseMins: number;
  windowDays: number;
};

/** Force capacity plan — who must show up. */
export type CapacityPlan = {
  targetCoveragePct: number;
  preferredRegions: string[];
  autoSeedForce: boolean;
};

/** Durable Lab authorization lineage. */
export type LabLineage = {
  packId?: string;
  decisionId?: string;
  multisigId?: string;
  waivers: string[];
};

/** Multi-market objective — run a liquidity campaign across a basket. */
export type LiquidityCampaign = {
  id: string;
  kind: 'campaign';
  title: string;
  objective: LiquidityObjective;
  targetNotional: number;
  rewardPool: number;
  maxSpreadBps: number;
  procurement: ProcurementMode;
  marketIds: string[];
  markets: MarketSnapshot[];
  routerId: string;
  status: CampaignStatus;
  fillPct: number;
  providersInterested: number;
  createdAt: string;
  updatedAt: string;
  notes?: string;
  /** Progressive procurement contract fields */
  allocations: MarketAllocation[];
  kpi: KpiContract;
  rules: QuotingRules;
  incentives: IncentiveProgram;
  procurementPlan: ProcurementPlan;
  escrow: EscrowPlan;
  sla: SlaPlan;
  capacity: CapacityPlan;
  lineage?: LabLineage;
  spawnChildBroadcasts: boolean;
};

/** Single-market contract broadcast to the liquidity network. */
export type BroadcastContract = {
  id: string;
  kind: 'broadcast';
  title: string;
  marketId: string;
  market: MarketSnapshot;
  campaignId?: string;
  sideBias: SideBias;
  targetDepth: number;
  maxSpreadBps: number;
  budget: number;
  procurement: ProcurementMode;
  routerId: string;
  published: boolean;
  status: BroadcastStatus;
  fillPct: number;
  providersInterested: number;
  createdAt: string;
  updatedAt: string;
  notes?: string;
  /** Progressive procurement contract fields */
  minYesDepthUsd: number;
  minNoDepthUsd: number;
  /** Per-answer depth floors — required for categorical / range / multi. */
  outcomeDepths: OutcomeDepthTarget[];
  kpi: KpiContract;
  rules: QuotingRules;
  incentives: IncentiveProgram;
  procurementPlan: ProcurementPlan;
  escrow: EscrowPlan;
  sla: SlaPlan;
  capacity: CapacityPlan;
  lineage?: LabLineage;
};

export type RequestbookItem = LiquidityCampaign | BroadcastContract;

export type RequestbookState = {
  campaigns: LiquidityCampaign[];
  broadcasts: BroadcastContract[];
};

export type CreateIntent = 'campaign' | 'broadcast' | null;
