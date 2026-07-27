/** Shared Opfico liquidity domain — Manager ↔ Protocol contract. */

export type ProcurementMode = 'open-broadcast' | 'directed' | 'rfq' | 'hybrid';
export type LiquidityObjective = 'depth' | 'spread' | 'volume' | 'coverage';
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

/**
 * Event contract product type — mirrors Manager router product_types vocabulary.
 * Liquidity and quotes attach to answers (outcomes) as appropriate for the type.
 */
export type ContractType =
  | 'binary'
  | 'categorical'
  | 'scalar'
  | 'range'
  | 'neg_risk';

/** One answer / outcome / bucket / strike leg on an event contract. */
export type MarketOutcomeSnapshot = {
  id: string;
  tokenId?: string;
  label: string;
  /** Implied probability / last mid (0–1) for discrete outcomes. */
  price?: number;
  volume24h?: number;
  /** Liquidity currently sitting on this answer (USD). */
  liquidityUsd?: number;
  /** Minimum depth Manager requests on this answer (USD). */
  minDepthUsd?: number;
};

export type ScalarSpec = {
  unit: string;
  lowerBound?: number;
  upperBound?: number;
  tickSize?: number;
  /** Reference level when a scalar is wrapped as threshold answers. */
  strike?: number;
};

export type RangeBucket = {
  id: string;
  label: string;
  min: number;
  max: number;
};

export type RangeSpec = {
  unit: string;
  buckets: RangeBucket[];
};

export type OutcomeDepthTarget = {
  marketId: string;
  outcomeId: string;
  label: string;
  minDepthUsd: number;
};

export type ClearanceStatus = 'clear' | 'pending' | 'held' | 'blocked' | 'paid';
export type OfferKind = 'campaign' | 'broadcast' | 'mandate' | 'fund' | 'swap';
export type PortStatus = 'connected' | 'available' | 'degraded' | 'offline' | 'connecting';
export type VenueRegion = 'US' | 'EU' | 'APAC' | 'Global';

export type PortAuthMethodId =
  | 'api_key_secret'
  | 'oauth2'
  | 'hmac_signed'
  | 'wallet_signature'
  | 'member_kyc'
  | 'rfq_desk';

export type PortAuthField = {
  id: string;
  label: string;
  kind: 'text' | 'password' | 'url' | 'wallet' | 'select';
  placeholder?: string;
  required?: boolean;
  options?: string[];
  help?: string;
};

export type PortCapability = {
  id: string;
  label: string;
  description: string;
  required?: boolean;
  /** Exchange-native permission string */
  scope: string;
};

/** How a venue expects makers to authenticate and which APIs they expose. */
export type PortConnectionSpec = {
  authMethods: Array<{
    id: PortAuthMethodId;
    label: string;
    description: string;
    fields: PortAuthField[];
    docsUrl?: string;
  }>;
  defaultAuthMethod: PortAuthMethodId;
  capabilities: PortCapability[];
  requirements: string[];
  apiBaseUrl: string;
  restPath: string;
  wsPath: string;
  rateLimitRpm: number;
  kycRequired: boolean;
  ipAllowlistRequired: boolean;
  handshakeSteps: string[];
};

/** Runtime credentials granted after a successful connect flow (demo-safe, masked). */
export type PortConnection = {
  authMethod: PortAuthMethodId;
  scopes: string[];
  apiKeyMasked: string;
  fields: Record<string, string>;
  verifiedAt: string;
  handshakeLatencyMs: number;
  memberId?: string;
  walletAddress?: string;
};

/** Exchange / prediction venue a maker connects through a Protocol port. */
export type VenuePort = {
  id: string;
  name: string;
  shortName: string;
  region: VenueRegion;
  exchangeType: string;
  status: PortStatus;
  latencyMs: number;
  feeBps: number;
  marketsLive: number;
  openDemand: number;
  categories: string[];
  connectedAt?: string;
  apiEndpoint: string;
  notes?: string;
  connectionSpec: PortConnectionSpec;
  connection?: PortConnection;
};

export type MarketSnapshot = {
  id: string;
  title: string;
  category: string;
  subcategory?: string;
  conditionId: string;
  status: string;
  routerId: string;
  routerName: string;
  venueId?: string;
  venueName?: string;
  /** Event contract product — drives answer-specific liquidity. */
  contractType?: ContractType;
  outcomes?: MarketOutcomeSnapshot[];
  scalar?: ScalarSpec;
  range?: RangeSpec;
  liquidityUsd?: number;
  volume24h?: number;
  openInterest?: number;
  feeBps?: number;
  endDate?: string;
  spreadCents?: number;
  imbalancePct?: number;
};

export type MarketAllocation = { marketId: string; weightPct: number };

export type KpiContract = {
  objective: LiquidityObjective;
  primaryMetric: string;
  successFillPct: number;
  partialFillPct: number;
  measurementHours: number;
};

export type QuotingRules = {
  maxSpreadBps: number;
  minQuoteSize: number;
  maxCancelRatePct: number;
  inventorySkewPct: number;
};

export type IncentiveProgram = {
  poolUsd: number;
  schedule: IncentiveSchedule;
  depthRebateBps: number;
  spreadRebateBps: number;
  fillQualityBps: number;
  clawbackOnBreach: boolean;
};

export type ProcurementPlan = {
  mode: ProcurementMode;
  rfqDeadlineHours: number;
  directedReservePct: number;
  inviteProviderIds: string[];
  excludedProviderIds: string[];
  maxRiskScore: number;
  minProviders: number;
};

export type EscrowPlan = {
  requiredUsd: number;
  releaseAtFillPct: number;
  holdOnFlaggedProvider: boolean;
};

export type SlaPlan = {
  quoteUptimePct: number;
  maxResponseMins: number;
  windowDays: number;
};

export type CapacityPlan = {
  targetCoveragePct: number;
  preferredRegions: string[];
  autoSeedForce: boolean;
};

export type LabLineage = {
  packId?: string;
  decisionId?: string;
  multisigId?: string;
  waivers: string[];
};

/** Protocol-facing offer (projection of Manager Requestbook item). */
export type ProtocolOffer = {
  requestId: string;
  kind: OfferKind;
  title: string;
  status: CampaignStatus | BroadcastStatus;
  procurement: ProcurementMode;
  /** How the maker participates commercially (primary Protocol filter). */
  pathway?: import('./pathways').MakerPathway;
  /** True when pathway is upcoming / locked for this desk. */
  pathwayLocked?: boolean;
  markets: MarketSnapshot[];
  capitalUsd: number;
  fillPct: number;
  rewardPoolUsd: number;
  maxSpreadBps: number;
  kpi: KpiContract;
  rules: QuotingRules;
  incentives: IncentiveProgram;
  escrow: Pick<EscrowPlan, 'requiredUsd' | 'releaseAtFillPct' | 'holdOnFlaggedProvider'>;
  sla: SlaPlan;
  capacity: CapacityPlan;
  procurementPlan: ProcurementPlan;
  allocations?: MarketAllocation[];
  sideBias?: SideBias;
  /** @deprecated Prefer outcomeDepths — kept for binary broadcasts. */
  minYesDepthUsd?: number;
  /** @deprecated Prefer outcomeDepths — kept for binary broadcasts. */
  minNoDepthUsd?: number;
  /** Per-answer liquidity floors (binary, categorical, range, scalar). */
  outcomeDepths?: OutcomeDepthTarget[];
  lineage?: LabLineage;
  routerId: string;
  /** Venue / exchange this demand originates from (port binding). */
  venueId: string;
  venueName: string;
  providersInterested: number;
  updatedAt: string;
  notes?: string;
  live: boolean;
};

export type AllocationStatus = 'active' | 'pruned' | 'completed' | 'released';

export type ProtocolAllocation = {
  id: string;
  offerId: string;
  providerId: string;
  providerName: string;
  capacityUsd: number;
  marketIds: string[];
  assignedAt: string;
  status: AllocationStatus;
};

export type ProtocolPosition = {
  id: string;
  offerId: string;
  kind: OfferKind;
  title: string;
  capacityUsd: number;
  filledUsd: number;
  fillPct: number;
  marketIds: string[];
  venueId?: string;
  venueName?: string;
  status: 'open' | 'filling' | 'paused' | 'closed';
  openedAt: string;
  updatedAt: string;
};

export type ProtocolQuote = {
  id: string;
  offerId: string;
  providerId: string;
  marketId: string;
  /** Legacy binary side — still set for Yes/No markets. */
  side: 'yes' | 'no' | 'both';
  /** Answer / outcome / bucket this quote rests on. */
  outcomeId?: string;
  outcomeLabel?: string;
  sizeUsd: number;
  spreadBps: number;
  postedAt: string;
  status: 'live' | 'filled' | 'cancelled' | 'breached';
  /** Opfico router used for execution path (port → router → venue). */
  routerId?: string;
  venueId?: string;
};

export type ProtocolTrade = {
  id: string;
  offerId: string;
  quoteId?: string;
  providerId: string;
  marketId: string;
  side: 'buy' | 'sell';
  outcomeId?: string;
  outcomeLabel?: string;
  notionalUsd: number;
  fillPctDelta: number;
  at: string;
  routerId?: string;
  venueId?: string;
  latencyMs?: number;
  efficiencyPct?: number;
};

/** Live execution telemetry for capital committed through ports + routers. */
export type ExecutionMetrics = {
  liquidityProvidedUsd: number;
  volumeTradedUsd: number;
  fillEfficiencyPct: number;
  quoteUptimePct: number;
  avgLatencyMs: number;
  performanceScore: number;
  spreadCaptureBps: number;
  activeQuotes: number;
  fillsSession: number;
  portsLive: number;
};

export type RouterTier = 'standard' | 'private';
export type RouterLinkStatus = 'active' | 'available' | 'locked';

export type RouterCapability = {
  id: string;
  label: string;
  description: string;
  locked?: boolean;
};

/** Opfico routing plane — makers attach free standard or upgrade to private. */
export type ProtocolRouter = {
  id: string;
  name: string;
  shortName: string;
  tier: RouterTier;
  priceLabel: string;
  latencyMs: number;
  throughputTps: number;
  regions: VenueRegion[];
  capabilities: RouterCapability[];
  status: RouterLinkStatus;
  notes?: string;
  upcoming?: boolean;
  audience?: string;
};

export type MakerRankId =
  | 'apprentice'
  | 'desk'
  | 'market_maker'
  | 'prime'
  | 'agency'
  | 'factory';

export type MakerArchetypeId =
  | 'depth_keeper'
  | 'spread_hunter'
  | 'rfq_specialist'
  | 'cross_venue'
  | 'hft_pulse'
  | 'quant_desk'
  | 'institutional';

export type MakerBadge = {
  id: string;
  name: string;
  description: string;
  earnedAt?: string;
  locked?: boolean;
  upcoming?: boolean;
};

export type MakerPrivilege = {
  id: string;
  label: string;
  description: string;
  unlocked: boolean;
  requiresRank?: MakerRankId;
  upcoming?: boolean;
};

export type MakerProgress = {
  xp: number;
  rankId: MakerRankId;
  archetypeId: MakerArchetypeId;
  badges: MakerBadge[];
  privileges: MakerPrivilege[];
  commitsCount: number;
  fillsCount: number;
  venuesTouched: number;
};

export type LockedFeature = {
  id: string;
  title: string;
  pitch: string;
  audience: string;
  status: 'upcoming';
  requires: string;
};

/** Maker-built integration bot — webhook / SDK / custom strategy. */
export type MakerBotStatus = 'draft' | 'online' | 'paused' | 'error' | 'locked';
export type MakerBotKind = 'webhook' | 'sdk' | 'strategy' | 'agent';

export type AdapterConfigValue = string | number | boolean;

export type MakerBot = {
  id: string;
  name: string;
  kind: MakerBotKind;
  status: MakerBotStatus;
  endpoint?: string;
  language?: string;
  scopes: string[];
  lastHeartbeatAt?: string;
  runs: number;
  notes?: string;
  locked?: boolean;
  upcoming?: boolean;
  /** Play-store install flag — draft bots are catalog-only until installed. */
  installed?: boolean;
  installedAt?: string;
  /** Per-adapter runtime settings (endpoint, limits, toggles). */
  config?: Record<string, AdapterConfigValue>;
};

/** Rules-engine predicate used by Automata workflows. */
export type AutomataRuleOp = 'lt' | 'lte' | 'gt' | 'gte' | 'eq' | 'includes';
export type AutomataRuleField =
  | 'fill_pct'
  | 'utilization_pct'
  | 'spread_bps'
  | 'available_usd'
  | 'open_offers'
  | 'live_quotes'
  | 'breach_count'
  | 'venue_connected';

export type AutomataRule = {
  id: string;
  field: AutomataRuleField;
  op: AutomataRuleOp;
  value: number | string;
  label: string;
};

export type AutomataActionKind =
  | 'commit_offer'
  | 'post_quote'
  | 'execute_fill'
  | 'pause_quotes'
  | 'raise_alert'
  | 'rebalance'
  | 'claim_ready';

export type AutomataWorkflowStep = {
  id: string;
  label: string;
  action: AutomataActionKind;
  description: string;
};

export type AutomataStatus = 'available' | 'armed' | 'running' | 'paused' | 'locked';

/** Prebuilt Opfico Automata — workflow map + rules engine. */
export type AutomataWorkflow = {
  id: string;
  name: string;
  shortName: string;
  category: 'commit' | 'trade' | 'risk' | 'clearance' | 'multi';
  status: AutomataStatus;
  blurb: string;
  steps: AutomataWorkflowStep[];
  rules: AutomataRule[];
  runs: number;
  lastRunAt?: string;
  lastResult?: string;
  locked?: boolean;
  upcoming?: boolean;
  /** Catalog install — must install before arm/enable. */
  installed?: boolean;
  installedAt?: string;
  config?: Record<string, AdapterConfigValue>;
};

export type AutomataRunLog = {
  id: string;
  automataId: string;
  at: string;
  title: string;
  detail: string;
  ok: boolean;
};

export type ProtocolExposure = {
  providerId: string;
  totalCapacityUsd: number;
  totalFilledUsd: number;
  byMarket: Array<{ marketId: string; title: string; capacityUsd: number; filledUsd: number }>;
  utilizationPct: number;
  concentrationPct: number;
  slaUptimePct: number;
  breachCount: number;
};

/** Maker desk risk policy — enforced at commit / quote / fill. */
export type DeskRiskControls = {
  /** Hard halt — cancel live quotes and block new execution */
  killSwitch: boolean;
  maxNotionalPerQuoteUsd: number;
  maxOpenQuotes: number;
  maxUtilizationPct: number;
  maxConcentrationPct: number;
  maxDailyLossUsd: number;
  maxCommitUsd: number;
  maxPerMarketCapacityUsd: number;
  /** Reject quotes that would breach offer spread/size rules */
  blockBreachedQuotes: boolean;
  /** Cancel live quotes when utilization crosses the desk band */
  autoPauseOnUtilBreach: boolean;
};

export type DeskRiskState = {
  controls: DeskRiskControls;
  /** Running session P&L (negative = loss) */
  sessionPnlUsd: number;
  lastHaltReason?: string;
  haltedAt?: string;
};

export type ProtocolWallet = {
  availableUsd: number;
  allocatedUsd: number;
  claimableUsd: number;
  pendingUsd: number;
  withdrawnUsd: number;
};

export type ProtocolClaim = {
  id: string;
  providerId: string;
  offerId: string;
  amountUsd: number;
  kind: 'incentive' | 'escrow_share';
  clearance: ClearanceStatus;
  status: 'open' | 'requested' | 'paid' | 'blocked';
  createdAt: string;
  paidAt?: string;
};

export type ProtocolClearance = {
  providerId: string;
  status: ClearanceStatus;
  owedUsd: number;
  reason?: string;
  holdOnFlagged: boolean;
  updatedAt: string;
};

export type ProviderIdentity = {
  id: string;
  name: string;
  region: string;
  desk: string;
  riskScore: number;
  status: 'active' | 'watch' | 'flagged' | 'paused' | 'banned';
};

export type WalletSession = {
  walletId: string;
  walletName: string;
  accountName: string;
  address: string;
  balanceEth: string;
  balanceUsd: string;
  /** Bound demo provider identity for Manager sync */
  providerId: string;
};
