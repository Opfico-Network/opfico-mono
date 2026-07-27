import type { SyncedMarket } from '../markets/types';
import {
  defaultCapacity,
  defaultEscrow,
  defaultIncentives,
  defaultKpi,
  defaultProcurementPlan,
  defaultRules,
  defaultSla,
  enrichMarketSnapshot,
  equalAllocations,
  normalizeLineage,
  answerDepthTargets,
  sideDepthTargets,
  yesNoFromAnswerDepths,
} from './procurement';
import type {
  BroadcastContract,
  CapacityPlan,
  EscrowPlan,
  IncentiveProgram,
  KpiContract,
  LabLineage,
  LiquidityCampaign,
  LiquidityObjective,
  MarketAllocation,
  MarketSnapshot,
  OutcomeDepthTarget,
  ProcurementMode,
  ProcurementPlan,
  QuotingRules,
  RequestbookState,
  SlaPlan,
} from './types';

export const REQUESTBOOK_STORAGE_KEY = 'opfico.lm.requestbook.v3';

export const OBJECTIVE_OPTIONS: {
  id: LiquidityObjective;
  label: string;
  hint: string;
}[] = [
  { id: 'depth', label: 'Book depth', hint: 'Fill both sides to a target size' },
  { id: 'spread', label: 'Tighten spread', hint: 'Pull quotes inside a max bps band' },
  { id: 'volume', label: 'Traded volume', hint: 'Stimulate turnover over a window' },
  { id: 'coverage', label: 'Outcome coverage', hint: 'Ensure every outcome is quotable' },
];

export const PROCUREMENT_OPTIONS: {
  id: ProcurementMode;
  label: string;
  hint: string;
  bestFor: string;
}[] = [
  {
    id: 'open-broadcast',
    label: 'Open broadcast',
    hint: 'Publish to the full Liquidity Protocol network.',
    bestFor: 'Speed & discovery',
  },
  {
    id: 'rfq',
    label: 'RFQ first',
    hint: 'Collect quotes, then award selected providers.',
    bestFor: 'Price discovery',
  },
  {
    id: 'directed',
    label: 'Directed invite',
    hint: 'Invite shortlisted market makers only.',
    bestFor: 'Trusted desks',
  },
  {
    id: 'hybrid',
    label: 'Hybrid',
    hint: 'Open discovery plus reserved directed capacity.',
    bestFor: 'Balanced campaigns',
  },
];

/** Maker-facing pathways — how provisioners take demand on Protocol. */
export const PATHWAY_OPTIONS = [
  {
    id: 'open_clob' as const,
    label: 'Open CLOB program',
    hint: 'Public incentive making on live books.',
    mapsTo: 'broadcast' as const,
    procurement: 'open-broadcast' as ProcurementMode,
  },
  {
    id: 'directed_invite' as const,
    label: 'Directed private contract',
    hint: 'Invite-only capacity under fixed SLA.',
    mapsTo: 'broadcast' as const,
    procurement: 'directed' as ProcurementMode,
  },
  {
    id: 'competitive_rfq' as const,
    label: 'Competitive RFQ',
    hint: 'Desks compete; award allocation to winners.',
    mapsTo: 'broadcast' as const,
    procurement: 'rfq' as ProcurementMode,
  },
  {
    id: 'campaign_basket' as const,
    label: 'Campaign basket',
    hint: 'Multi-leg thematic coverage with shared pool.',
    mapsTo: 'campaign' as const,
    procurement: 'hybrid' as ProcurementMode,
  },
  {
    id: 'co_mm_mandate' as const,
    label: 'Co-MM mandate',
    hint: 'Designated seat with revenue share + uptime SLA.',
    mapsTo: 'campaign' as const,
    procurement: 'directed' as ProcurementMode,
  },
  {
    id: 'managed_fund' as const,
    label: 'Managed MM fund',
    hint: 'Let LPs subscribe capital into an active MM desk.',
    mapsTo: 'campaign' as const,
    procurement: 'directed' as ProcurementMode,
  },
];

export function snapshotMarket(market: SyncedMarket): MarketSnapshot {
  return enrichMarketSnapshot(market);
}

export function emptyState(): RequestbookState {
  return { campaigns: [], broadcasts: [] };
}

function migrateCampaign(raw: Partial<LiquidityCampaign> & { id: string }): LiquidityCampaign {
  const objective = raw.objective ?? 'depth';
  const maxSpreadBps = raw.maxSpreadBps ?? 40;
  const rewardPool = raw.rewardPool ?? 0;
  const targetNotional = raw.targetNotional ?? 0;
  const procurement = raw.procurement ?? 'hybrid';
  const marketIds = Array.isArray(raw.marketIds) ? raw.marketIds : [];
  const kpi = raw.kpi ?? defaultKpi(objective);
  const rules = raw.rules ?? defaultRules(maxSpreadBps);
  const incentives = raw.incentives ?? defaultIncentives(rewardPool);
  const procurementPlan = raw.procurementPlan ?? defaultProcurementPlan(procurement);
  const escrow = raw.escrow ?? defaultEscrow(targetNotional, rewardPool, procurement);
  const sla = raw.sla ?? defaultSla();
  const capacity = raw.capacity ?? defaultCapacity(procurement);
  return {
    id: raw.id,
    kind: 'campaign',
    title: raw.title ?? 'Untitled campaign',
    objective,
    targetNotional,
    rewardPool,
    maxSpreadBps,
    procurement,
    marketIds,
    markets: Array.isArray(raw.markets) ? raw.markets : [],
    routerId: raw.routerId ?? '',
    status: raw.status ?? 'draft',
    fillPct: raw.fillPct ?? 0,
    providersInterested: raw.providersInterested ?? 0,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    notes: raw.notes,
    allocations:
      Array.isArray(raw.allocations) && raw.allocations.length
        ? raw.allocations
        : equalAllocations(marketIds),
    kpi: { ...kpi, objective },
    rules: { ...rules, maxSpreadBps },
    incentives: { ...incentives, poolUsd: incentives.poolUsd || rewardPool },
    procurementPlan: { ...procurementPlan, mode: procurement },
    escrow,
    sla,
    capacity,
    lineage: normalizeLineage(raw.lineage),
    spawnChildBroadcasts: raw.spawnChildBroadcasts ?? false,
  };
}

function migrateBroadcast(
  raw: Partial<BroadcastContract> & { id: string },
): BroadcastContract {
  const maxSpreadBps = raw.maxSpreadBps ?? 40;
  const budget = raw.budget ?? 0;
  const targetDepth = raw.targetDepth ?? 0;
  const procurement = raw.procurement ?? 'open-broadcast';
  const sideBias = raw.sideBias ?? 'balanced';
  const depths = sideDepthTargets(sideBias, targetDepth);
  const outcomeDepths: OutcomeDepthTarget[] =
    Array.isArray(raw.outcomeDepths) && raw.outcomeDepths.length
      ? raw.outcomeDepths
      : answerDepthTargets(
          raw.market ?? {
            id: raw.marketId ?? '',
            title: '',
            category: '',
            conditionId: '',
            status: 'open',
            routerId: '',
            routerName: '',
            outcomes: [
              { id: 'yes', label: 'Yes' },
              { id: 'no', label: 'No' },
            ],
          },
          targetDepth,
          sideBias,
        );
  const legacy = yesNoFromAnswerDepths(outcomeDepths);
  const kpi = raw.kpi ?? defaultKpi('depth');
  return {
    id: raw.id,
    kind: 'broadcast',
    title: raw.title ?? 'Untitled broadcast',
    marketId: raw.marketId ?? raw.market?.id ?? '',
    market: raw.market ?? {
      id: '',
      title: '',
      category: '',
      conditionId: '',
      status: 'open',
      routerId: '',
      routerName: '',
    },
    campaignId: raw.campaignId,
    sideBias,
    targetDepth,
    maxSpreadBps,
    budget,
    procurement,
    routerId: raw.routerId ?? '',
    published: raw.published ?? false,
    status: raw.status ?? 'draft',
    fillPct: raw.fillPct ?? 0,
    providersInterested: raw.providersInterested ?? 0,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    notes: raw.notes,
    minYesDepthUsd: raw.minYesDepthUsd ?? legacy.minYesDepthUsd ?? depths.minYesDepthUsd,
    minNoDepthUsd: raw.minNoDepthUsd ?? legacy.minNoDepthUsd ?? depths.minNoDepthUsd,
    outcomeDepths,
    kpi,
    rules: raw.rules ?? defaultRules(maxSpreadBps),
    incentives: raw.incentives ?? defaultIncentives(budget),
    procurementPlan: raw.procurementPlan ?? defaultProcurementPlan(procurement),
    escrow: raw.escrow ?? defaultEscrow(targetDepth, budget, procurement),
    sla: raw.sla ?? defaultSla(3),
    capacity: raw.capacity ?? defaultCapacity(procurement),
    lineage: normalizeLineage(raw.lineage),
  };
}

export function loadRequestbook(): RequestbookState {
  try {
    const raw =
      window.localStorage.getItem(REQUESTBOOK_STORAGE_KEY) ??
      window.localStorage.getItem('opfico.lm.requestbook.v2');
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as RequestbookState;
    return {
      campaigns: Array.isArray(parsed.campaigns)
        ? parsed.campaigns.map((c) => migrateCampaign(c))
        : [],
      broadcasts: Array.isArray(parsed.broadcasts)
        ? parsed.broadcasts.map((b) => migrateBroadcast(b))
        : [],
    };
  } catch {
    return emptyState();
  }
}

export function persistRequestbook(state: RequestbookState) {
  try {
    window.localStorage.setItem(REQUESTBOOK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota / private mode
  }
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
}

export function createCampaign(input: {
  title: string;
  objective: LiquidityObjective;
  targetNotional: number;
  rewardPool: number;
  maxSpreadBps: number;
  procurement: ProcurementMode;
  markets: SyncedMarket[];
  routerId: string;
  notes?: string;
  launch: boolean;
  allocations?: MarketAllocation[];
  kpi?: KpiContract;
  rules?: QuotingRules;
  incentives?: IncentiveProgram;
  procurementPlan?: ProcurementPlan;
  escrow?: EscrowPlan;
  sla?: SlaPlan;
  capacity?: CapacityPlan;
  lineage?: LabLineage;
  spawnChildBroadcasts?: boolean;
}): LiquidityCampaign {
  const now = new Date().toISOString();
  const marketIds = input.markets.map((m) => m.id);
  const procurementPlan =
    input.procurementPlan ?? defaultProcurementPlan(input.procurement);
  return {
    id: uid('camp'),
    kind: 'campaign',
    title: input.title.trim() || 'Untitled campaign',
    objective: input.objective,
    targetNotional: input.targetNotional,
    rewardPool: input.rewardPool,
    maxSpreadBps: input.maxSpreadBps,
    procurement: input.procurement,
    marketIds,
    markets: input.markets.map(snapshotMarket),
    routerId: input.routerId,
    status: input.launch ? 'open' : 'draft',
    fillPct: 0,
    providersInterested: input.launch
      ? Math.max(procurementPlan.minProviders, Math.floor(4 + Math.random() * 6))
      : 0,
    createdAt: now,
    updatedAt: now,
    notes: input.notes,
    allocations: input.allocations?.length
      ? input.allocations
      : equalAllocations(marketIds),
    kpi: input.kpi ?? defaultKpi(input.objective),
    rules: input.rules ?? defaultRules(input.maxSpreadBps),
    incentives: input.incentives ?? defaultIncentives(input.rewardPool),
    procurementPlan: { ...procurementPlan, mode: input.procurement },
    escrow:
      input.escrow ??
      defaultEscrow(input.targetNotional, input.rewardPool, input.procurement),
    sla: input.sla ?? defaultSla(),
    capacity: input.capacity ?? defaultCapacity(input.procurement),
    lineage: input.lineage,
    spawnChildBroadcasts: input.spawnChildBroadcasts ?? false,
  };
}

export function createBroadcast(input: {
  title?: string;
  market: SyncedMarket;
  sideBias: BroadcastContract['sideBias'];
  targetDepth: number;
  maxSpreadBps: number;
  budget: number;
  procurement: ProcurementMode;
  routerId: string;
  notes?: string;
  launch: boolean;
  campaignId?: string;
  minYesDepthUsd?: number;
  minNoDepthUsd?: number;
  outcomeDepths?: OutcomeDepthTarget[];
  kpi?: KpiContract;
  rules?: QuotingRules;
  incentives?: IncentiveProgram;
  procurementPlan?: ProcurementPlan;
  escrow?: EscrowPlan;
  sla?: SlaPlan;
  capacity?: CapacityPlan;
  lineage?: LabLineage;
}): BroadcastContract {
  const now = new Date().toISOString();
  const snap = snapshotMarket(input.market);
  const outcomeDepths =
    input.outcomeDepths ??
    answerDepthTargets(input.market, input.targetDepth, input.sideBias);
  const legacy = yesNoFromAnswerDepths(outcomeDepths);
  const depths = sideDepthTargets(input.sideBias, input.targetDepth);
  const procurementPlan =
    input.procurementPlan ?? defaultProcurementPlan(input.procurement);
  return {
    id: uid('bcast'),
    kind: 'broadcast',
    title: (input.title ?? snap.title).trim() || snap.title,
    marketId: snap.id,
    market: snap,
    campaignId: input.campaignId,
    sideBias: input.sideBias,
    targetDepth: input.targetDepth,
    maxSpreadBps: input.maxSpreadBps,
    budget: input.budget,
    procurement: input.procurement,
    routerId: input.routerId,
    published: input.launch,
    status: input.launch ? 'broadcast' : 'draft',
    fillPct: 0,
    providersInterested: input.launch
      ? Math.max(procurementPlan.minProviders, Math.floor(2 + Math.random() * 5))
      : 0,
    createdAt: now,
    updatedAt: now,
    notes: input.notes,
    minYesDepthUsd: input.minYesDepthUsd ?? legacy.minYesDepthUsd ?? depths.minYesDepthUsd,
    minNoDepthUsd: input.minNoDepthUsd ?? legacy.minNoDepthUsd ?? depths.minNoDepthUsd,
    outcomeDepths,
    kpi: input.kpi ?? defaultKpi('depth'),
    rules: input.rules ?? defaultRules(input.maxSpreadBps),
    incentives: input.incentives ?? defaultIncentives(input.budget),
    procurementPlan: { ...procurementPlan, mode: input.procurement },
    escrow:
      input.escrow ?? defaultEscrow(input.targetDepth, input.budget, input.procurement),
    sla: input.sla ?? defaultSla(3),
    capacity: input.capacity ?? defaultCapacity(input.procurement),
    lineage: input.lineage,
  };
}

/**
 * Spawn per-market child broadcasts from a launched campaign basket.
 * Weights drive depth/budget split so Force and Clearing see real legs.
 */
export function spawnCampaignBroadcasts(
  state: RequestbookState,
  campaign: LiquidityCampaign,
  markets: SyncedMarket[],
): RequestbookState {
  if (!campaign.spawnChildBroadcasts) return state;
  const children = campaign.allocations
    .map((alloc) => {
      const market = markets.find((m) => m.id === alloc.marketId);
      if (!market) return null;
      const depth = Math.round(campaign.targetNotional * (alloc.weightPct / 100));
      const budget = Math.round(campaign.rewardPool * (alloc.weightPct / 100));
      return createBroadcast({
        title: `${campaign.title} · ${market.category}`,
        market,
        sideBias: 'balanced',
        targetDepth: Math.max(10_000, depth),
        maxSpreadBps: campaign.maxSpreadBps,
        budget: Math.max(500, budget),
        procurement: campaign.procurement,
        routerId: campaign.routerId,
        launch: true,
        campaignId: campaign.id,
        rules: campaign.rules,
        incentives: {
          ...campaign.incentives,
          poolUsd: Math.max(500, budget),
        },
        procurementPlan: campaign.procurementPlan,
        escrow: defaultEscrow(depth, budget, campaign.procurement),
        sla: campaign.sla,
        capacity: campaign.capacity,
        lineage: campaign.lineage,
        notes: `Child of campaign ${campaign.id} · ${alloc.weightPct}% allocation`,
      });
    })
    .filter(Boolean) as BroadcastContract[];
  if (!children.length) return state;
  return { ...state, broadcasts: [...children, ...state.broadcasts] };
}

/**
 * Markets Publish control — create a live broadcast if missing, else toggle publish state.
 */
export function publishOrPauseMarket(
  state: RequestbookState,
  market: SyncedMarket,
  published: boolean,
  routerId: string,
): RequestbookState {
  const existing = state.broadcasts.find((item) => item.marketId === market.id);
  const now = new Date().toISOString();
  if (existing) {
    return {
      ...state,
      broadcasts: state.broadcasts.map((item) =>
        item.marketId === market.id
          ? {
              ...item,
              published,
              status: published
                ? item.fillPct >= 95
                  ? 'filled'
                  : item.fillPct > 0
                    ? 'partial'
                    : 'broadcast'
                : 'paused',
              updatedAt: now,
            }
          : item,
      ),
    };
  }
  if (!published) return state;
  const depth = Math.max(50_000, Math.round(market.liquidityUsd * 0.15));
  const budget = Math.max(5_000, Math.round(market.volume24h * 0.02));
  const created = createBroadcast({
    market,
    sideBias: 'balanced',
    targetDepth: depth,
    maxSpreadBps: 120,
    budget,
    procurement: 'open-broadcast',
    routerId,
    launch: true,
    notes: 'Published from Market Catalog — live network demand with default desk terms.',
    escrow: defaultEscrow(depth, budget, 'open-broadcast'),
  });
  return { ...state, broadcasts: [created, ...state.broadcasts] };
}

/** Advance live demand fill % — velocity gated by eligible providers and mode. */
export function tickRequestbookFills(
  state: RequestbookState,
  options?: { eligibleProviderCount?: number },
): RequestbookState {
  const eligible = options?.eligibleProviderCount ?? 6;
  const velocity =
    eligible <= 0 ? 0 : eligible === 1 ? 0.22 : eligible < 3 ? 0.45 : eligible < 5 ? 0.72 : 1;
  const now = new Date().toISOString();
  return {
    campaigns: state.campaigns.map((item) => {
      if (item.status !== 'open' && item.status !== 'filling') return item;
      if (velocity === 0) {
        return {
          ...item,
          providersInterested: Math.min(item.providersInterested, Math.max(0, eligible)),
          updatedAt: now,
        };
      }
      const modeBoost =
        item.procurement === 'directed' || item.procurement === 'rfq' ? 0.85 : 1;
      const bump = (0.6 + Math.random() * 2.4) * velocity * modeBoost;
      const fillPct = Math.min(100, Number((item.fillPct + bump).toFixed(1)));
      const status = fillPct >= item.kpi.successFillPct ? 'closed' : fillPct >= item.kpi.partialFillPct ? 'filling' : item.status;
      const interestBump = velocity >= 0.7 && Math.random() > 0.7 ? 1 : 0;
      return {
        ...item,
        fillPct,
        status,
        providersInterested: Math.min(
          Math.max(eligible, item.procurementPlan.minProviders),
          Math.max(item.providersInterested, item.providersInterested + interestBump),
        ),
        updatedAt: now,
      };
    }),
    broadcasts: state.broadcasts.map((item) => {
      if (!item.published || item.status === 'paused' || item.status === 'cancelled') {
        return item;
      }
      if (item.status === 'filled') return item;
      if (velocity === 0) {
        return {
          ...item,
          providersInterested: Math.min(item.providersInterested, Math.max(0, eligible)),
          updatedAt: now,
        };
      }
      const bump = (0.8 + Math.random() * 2.8) * velocity;
      const fillPct = Math.min(100, Number((item.fillPct + bump).toFixed(1)));
      const status =
        fillPct >= item.kpi.successFillPct
          ? 'filled'
          : fillPct >= item.kpi.partialFillPct
            ? 'partial'
            : 'broadcast';
      const interestBump = velocity >= 0.7 && Math.random() > 0.75 ? 1 : 0;
      return {
        ...item,
        fillPct,
        status,
        providersInterested: Math.min(
          Math.max(eligible, item.procurementPlan.minProviders),
          Math.max(item.providersInterested, item.providersInterested + interestBump),
        ),
        updatedAt: now,
      };
    }),
  };
}

/** After pause/ban — clamp live interest so Force and fills reflect enforcement. */
export function applyEnforcementToRequestbook(
  state: RequestbookState,
  eligibleProviderCount: number,
): RequestbookState {
  const clamp = Math.max(0, eligibleProviderCount);
  return {
    campaigns: state.campaigns.map((item) => {
      if (item.status !== 'open' && item.status !== 'filling') return item;
      return {
        ...item,
        providersInterested: Math.min(item.providersInterested, Math.max(clamp, 0)),
        updatedAt: new Date().toISOString(),
      };
    }),
    broadcasts: state.broadcasts.map((item) => {
      if (item.status !== 'broadcast' && item.status !== 'partial') return item;
      return {
        ...item,
        providersInterested: Math.min(item.providersInterested, Math.max(clamp, 0)),
        updatedAt: new Date().toISOString(),
      };
    }),
  };
}

export function formatUsd(value: number) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function objectiveLabel(id: LiquidityObjective) {
  return OBJECTIVE_OPTIONS.find((item) => item.id === id)?.label ?? id;
}

export function procurementLabel(id: ProcurementMode) {
  return PROCUREMENT_OPTIONS.find((item) => item.id === id)?.label ?? id;
}

export function campaignStatusPill(status: LiquidityCampaign['status']) {
  if (status === 'open' || status === 'filling') return 'lm-pill--live';
  if (status === 'paused') return 'lm-pill--watch';
  if (status === 'draft') return 'lm-pill--draft';
  return 'lm-pill--draft';
}

export function broadcastStatusPill(status: BroadcastContract['status']) {
  if (status === 'broadcast' || status === 'partial' || status === 'filled') return 'lm-pill--live';
  if (status === 'paused') return 'lm-pill--watch';
  if (status === 'cancelled') return 'lm-pill--draft';
  return 'lm-pill--draft';
}
