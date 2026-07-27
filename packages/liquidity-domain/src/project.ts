import type {
  BroadcastStatus,
  CampaignStatus,
  IncentiveProgram,
  KpiContract,
  LabLineage,
  MarketAllocation,
  MarketSnapshot,
  OutcomeDepthTarget,
  ProcurementMode,
  ProcurementPlan,
  ProtocolOffer,
  QuotingRules,
  EscrowPlan,
  SlaPlan,
  CapacityPlan,
  SideBias,
} from './types';
import type { MakerPathway } from './pathways';
import { inferPathway } from './pathways';

/** Minimal Manager item shape for projection (duck-typed). */
export type ManagerRequestLike = {
  id: string;
  kind: 'campaign' | 'broadcast' | 'mandate' | 'fund' | 'swap';
  title: string;
  status: CampaignStatus | BroadcastStatus;
  procurement: ProcurementMode;
  pathway?: MakerPathway;
  pathwayLocked?: boolean;
  fillPct: number;
  providersInterested: number;
  routerId: string;
  updatedAt: string;
  notes?: string;
  kpi: KpiContract;
  rules: QuotingRules;
  incentives: IncentiveProgram;
  procurementPlan: ProcurementPlan;
  escrow: EscrowPlan;
  sla: SlaPlan;
  capacity: CapacityPlan;
  lineage?: LabLineage;
  // campaign
  targetNotional?: number;
  rewardPool?: number;
  maxSpreadBps?: number;
  markets?: MarketSnapshot[];
  allocations?: MarketAllocation[];
  // broadcast
  market?: MarketSnapshot;
  targetDepth?: number;
  budget?: number;
  sideBias?: SideBias;
  minYesDepthUsd?: number;
  minNoDepthUsd?: number;
  outcomeDepths?: OutcomeDepthTarget[];
  published?: boolean;
};

export function projectManagerItem(item: ManagerRequestLike): ProtocolOffer | null {
  if (item.kind === 'campaign' || item.kind === 'mandate' || item.kind === 'fund') {
    const live = item.status === 'open' || item.status === 'filling';
    if (item.status === 'draft') return null;
    const pathway = inferPathway(item);
    return {
      requestId: item.id,
      kind: item.kind,
      title: item.title,
      status: item.status,
      procurement: item.procurement,
      pathway,
      pathwayLocked: item.pathwayLocked,
      markets: item.markets ?? [],
      capitalUsd: item.targetNotional ?? 0,
      fillPct: item.fillPct,
      rewardPoolUsd: item.rewardPool ?? item.incentives.poolUsd,
      maxSpreadBps: item.maxSpreadBps ?? item.rules.maxSpreadBps,
      kpi: item.kpi,
      rules: item.rules,
      incentives: item.incentives,
      escrow: {
        requiredUsd: item.escrow.requiredUsd,
        releaseAtFillPct: item.escrow.releaseAtFillPct,
        holdOnFlaggedProvider: item.escrow.holdOnFlaggedProvider,
      },
      sla: item.sla,
      capacity: item.capacity,
      procurementPlan: item.procurementPlan,
      allocations: item.allocations,
      lineage: item.lineage,
      routerId: item.routerId,
      venueId: item.routerId,
      venueName: item.markets?.[0]?.routerName ?? item.routerId,
      providersInterested: item.providersInterested,
      updatedAt: item.updatedAt,
      notes: item.notes,
      live,
    };
  }

  const live =
    (item.status === 'broadcast' || item.status === 'partial' || item.status === 'open') &&
    item.published !== false;
  if (item.status === 'draft' || item.status === 'cancelled') return null;
  const market = item.market;
  if (!market && !(item.markets && item.markets.length)) return null;
  const markets = item.markets?.length ? item.markets : market ? [market] : [];
  const pathway = inferPathway(item);

  return {
    requestId: item.id,
    kind: item.kind === 'swap' ? 'swap' : 'broadcast',
    title: item.title,
    status: item.status,
    procurement: item.procurement,
    pathway,
    pathwayLocked: item.pathwayLocked,
    markets,
    capitalUsd: item.targetDepth ?? item.targetNotional ?? 0,
    fillPct: item.fillPct,
    rewardPoolUsd: item.budget ?? item.incentives.poolUsd,
    maxSpreadBps: item.maxSpreadBps ?? item.rules.maxSpreadBps,
    kpi: item.kpi,
    rules: item.rules,
    incentives: item.incentives,
    escrow: {
      requiredUsd: item.escrow.requiredUsd,
      releaseAtFillPct: item.escrow.releaseAtFillPct,
      holdOnFlaggedProvider: item.escrow.holdOnFlaggedProvider,
    },
    sla: item.sla,
    capacity: item.capacity,
    procurementPlan: item.procurementPlan,
    sideBias: item.sideBias,
    minYesDepthUsd: item.minYesDepthUsd,
    minNoDepthUsd: item.minNoDepthUsd,
    outcomeDepths: item.outcomeDepths,
    lineage: item.lineage,
    routerId: item.routerId,
    venueId: item.routerId,
    venueName: markets[0]?.routerName ?? item.routerId,
    providersInterested: item.providersInterested,
    updatedAt: item.updatedAt,
    notes: item.notes,
    live: live || item.status === 'paused',
  };
}

export function projectRequestbook(state: {
  campaigns: ManagerRequestLike[];
  broadcasts: ManagerRequestLike[];
}): ProtocolOffer[] {
  const out: ProtocolOffer[] = [];
  for (const c of state.campaigns) {
    const p = projectManagerItem({ ...c, kind: 'campaign' });
    if (p) out.push(p);
  }
  for (const b of state.broadcasts) {
    const p = projectManagerItem({ ...b, kind: 'broadcast' });
    if (p) out.push(p);
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
