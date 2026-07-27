import { bookImbalance, spreadCents } from '../liquidity/analytics';
import type { SyncedMarket } from '../markets/types';
import type { NetworkProvider } from '../providers/types';
import {
  attachMarketIds,
  inferContractType,
  legacyYesNoFromOutcomes,
  outcomeDepthTargets,
} from '@opfico/liquidity-domain';
import type {
  CapacityPlan,
  EscrowPlan,
  IncentiveProgram,
  IncentiveSchedule,
  KpiContract,
  LabLineage,
  LiquidityObjective,
  MarketAllocation,
  MarketSnapshot,
  OutcomeDepthTarget,
  ProcurementMode,
  ProcurementPlan,
  QuotingRules,
  SideBias,
  SlaPlan,
} from './types';

export const INCENTIVE_SCHEDULE_OPTIONS: {
  id: IncentiveSchedule;
  label: string;
  hint: string;
}[] = [
  {
    id: 'continuous',
    label: 'Continuous accrual',
    hint: 'Earn while quoting within SLA — best for open discovery.',
  },
  {
    id: 'milestone',
    label: 'Milestone release',
    hint: 'Pay on depth/spread checkpoints — aligns with Clearing release gates.',
  },
  {
    id: 'upfront-hold',
    label: 'Upfront hold',
    hint: 'Escrow earns early; clawback on breach — for directed desks.',
  },
];

export function enrichMarketSnapshot(market: SyncedMarket): MarketSnapshot {
  const imbalance = bookImbalance(market);
  const contractType =
    market.contractType ??
    inferContractType({
      outcomes: market.outcomes,
      tags: market.tags,
      title: market.title,
    });
  return {
    id: market.id,
    title: market.title,
    category: market.category,
    conditionId: market.conditionId,
    status: market.status,
    routerId: market.routerId,
    routerName: market.routerName,
    contractType,
    outcomes: market.outcomes.map((o) => ({
      id: o.id,
      tokenId: o.tokenId,
      label: o.label,
      price: o.price,
      volume24h: o.volume24h,
      liquidityUsd: o.liquidityUsd,
    })),
    liquidityUsd: market.liquidityUsd,
    volume24h: market.volume24h,
    openInterest: market.openInterest,
    feeBps: market.feeBps,
    endDate: market.endDate,
    spreadCents: spreadCents(market) ?? undefined,
    imbalancePct: Math.round(Math.abs(imbalance) * 100),
  };
}

export function defaultKpi(objective: LiquidityObjective): KpiContract {
  switch (objective) {
    case 'spread':
      return {
        objective,
        primaryMetric: '% of session inside max spread',
        successFillPct: 85,
        partialFillPct: 50,
        measurementHours: 24,
      };
    case 'volume':
      return {
        objective,
        primaryMetric: 'Turnover vs target notional',
        successFillPct: 80,
        partialFillPct: 40,
        measurementHours: 72,
      };
    case 'coverage':
      return {
        objective,
        primaryMetric: 'Outcomes with two-sided quotes',
        successFillPct: 95,
        partialFillPct: 70,
        measurementHours: 24,
      };
    case 'depth':
    default:
      return {
        objective,
        primaryMetric: 'Both-side depth at target size',
        successFillPct: 90,
        partialFillPct: 45,
        measurementHours: 48,
      };
  }
}

export function defaultRules(maxSpreadBps = 40): QuotingRules {
  return {
    maxSpreadBps,
    minQuoteSize: 250,
    maxCancelRatePct: 35,
    inventorySkewPct: 25,
  };
}

export function defaultIncentives(poolUsd: number): IncentiveProgram {
  return {
    poolUsd,
    schedule: 'continuous',
    depthRebateBps: 8,
    spreadRebateBps: 12,
    fillQualityBps: 6,
    clawbackOnBreach: true,
  };
}

export function defaultProcurementPlan(
  mode: ProcurementMode = 'hybrid',
  excluded: string[] = [],
): ProcurementPlan {
  return {
    mode,
    rfqDeadlineHours: mode === 'rfq' ? 12 : 6,
    directedReservePct: mode === 'hybrid' ? 40 : mode === 'directed' ? 100 : 0,
    inviteProviderIds: [],
    excludedProviderIds: excluded,
    maxRiskScore: 70,
    minProviders: mode === 'directed' ? 2 : 3,
  };
}

export function estimateEscrowUsd(input: {
  notionalOrDepth: number;
  incentivePool: number;
  mode: ProcurementMode;
}): number {
  const buffer = input.mode === 'rfq' || input.mode === 'directed' ? 0.12 : 0.08;
  return Math.round(input.incentivePool + input.notionalOrDepth * buffer);
}

export function defaultEscrow(
  notionalOrDepth: number,
  incentivePool: number,
  mode: ProcurementMode,
): EscrowPlan {
  return {
    requiredUsd: estimateEscrowUsd({ notionalOrDepth, incentivePool, mode }),
    releaseAtFillPct: 60,
    holdOnFlaggedProvider: true,
  };
}

export function defaultSla(windowDays = 7): SlaPlan {
  return {
    quoteUptimePct: 92,
    maxResponseMins: 15,
    windowDays,
  };
}

export function defaultCapacity(mode: ProcurementMode): CapacityPlan {
  return {
    targetCoveragePct: mode === 'open-broadcast' ? 60 : mode === 'directed' ? 100 : 75,
    preferredRegions: [],
    autoSeedForce: true,
  };
}

export function equalAllocations(marketIds: string[]): MarketAllocation[] {
  if (marketIds.length === 0) return [];
  const base = Math.floor(100 / marketIds.length);
  const rem = 100 - base * marketIds.length;
  return marketIds.map((marketId, index) => ({
    marketId,
    weightPct: base + (index < rem ? 1 : 0),
  }));
}

export function rebalanceAllocations(
  current: MarketAllocation[],
  marketIds: string[],
): MarketAllocation[] {
  const kept = current.filter((a) => marketIds.includes(a.marketId));
  const missing = marketIds.filter((id) => !kept.some((a) => a.marketId === id));
  if (missing.length === 0 && kept.length === marketIds.length) {
    const sum = kept.reduce((s, a) => s + a.weightPct, 0);
    if (sum === 100) return kept;
    return equalAllocations(marketIds);
  }
  return equalAllocations(marketIds);
}

export function sideDepthTargets(
  bias: SideBias,
  targetDepth: number,
): { minYesDepthUsd: number; minNoDepthUsd: number } {
  if (bias === 'yes-heavy') {
    return {
      minYesDepthUsd: Math.round(targetDepth * 0.65),
      minNoDepthUsd: Math.round(targetDepth * 0.35),
    };
  }
  if (bias === 'no-heavy') {
    return {
      minYesDepthUsd: Math.round(targetDepth * 0.35),
      minNoDepthUsd: Math.round(targetDepth * 0.65),
    };
  }
  const half = Math.round(targetDepth / 2);
  return { minYesDepthUsd: half, minNoDepthUsd: half };
}

/** Per-answer depth floors for any contract type (binary / categorical / range / scalar). */
export function answerDepthTargets(
  market: SyncedMarket | MarketSnapshot,
  targetDepth: number,
  bias: SideBias = 'balanced',
): OutcomeDepthTarget[] {
  const outcomes =
    'outcomes' in market && market.outcomes?.length
      ? market.outcomes.map((o) => ({
          id: o.id,
          label: o.label,
          price: o.price,
          liquidityUsd: o.liquidityUsd,
        }))
      : [
          { id: 'yes', label: 'Yes' },
          { id: 'no', label: 'No' },
        ];
  return attachMarketIds(outcomeDepthTargets(outcomes, targetDepth, bias), market.id);
}

export function yesNoFromAnswerDepths(floors: OutcomeDepthTarget[]) {
  return legacyYesNoFromOutcomes(floors);
}

export function marketGapScore(market: SyncedMarket): number {
  const spread = spreadCents(market) ?? 5;
  const depth = Math.max(1, market.liquidityUsd);
  const imbalance = Math.abs(bookImbalance(market)) * 100;
  // Higher = more need for procurement
  return Math.round(spread * 8 + imbalance * 1.2 + 500_000 / Math.sqrt(depth));
}

export function rankMarketsForProcurement(markets: SyncedMarket[]): SyncedMarket[] {
  return [...markets].sort((a, b) => marketGapScore(b) - marketGapScore(a));
}

export function eligibleInviteProviders(
  providers: NetworkProvider[],
  plan: ProcurementPlan,
): NetworkProvider[] {
  return providers.filter((p) => {
    if (p.status === 'banned' || p.status === 'paused') return false;
    if (plan.excludedProviderIds.includes(p.id)) return false;
    if (p.riskScore > plan.maxRiskScore) return false;
    return true;
  });
}

export function scheduleLabel(id: IncentiveSchedule) {
  return INCENTIVE_SCHEDULE_OPTIONS.find((o) => o.id === id)?.label ?? id;
}

export function emptyLineage(): LabLineage {
  return { waivers: [] };
}

export function normalizeLineage(raw?: Partial<LabLineage> | null): LabLineage | undefined {
  if (!raw) return undefined;
  return {
    packId: raw.packId,
    decisionId: raw.decisionId,
    multisigId: raw.multisigId,
    waivers: Array.isArray(raw.waivers) ? raw.waivers : [],
  };
}
