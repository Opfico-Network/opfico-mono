import { formatUsd } from './model';
import type { RequestbookItem } from './types';

export type OpsTone = 'critical' | 'watch' | 'ok' | 'idle';

export type OpsFilter =
  | 'attention'
  | 'live'
  | 'stalled'
  | 'clearing'
  | 'drafts'
  | 'all';

export type OpsPrimaryAction =
  | 'inspect'
  | 'launch'
  | 'resume'
  | 'pause'
  | 'force'
  | 'clearing';

export type ContractOps = {
  item: RequestbookItem;
  tone: OpsTone;
  healthLabel: string;
  reason: string;
  needsAction: boolean;
  isLive: boolean;
  isDraft: boolean;
  isPaused: boolean;
  isStalled: boolean;
  clearingReady: boolean;
  capitalUsd: number;
  incentiveUsd: number;
  escrowUsd: number;
  kpiTarget: number;
  kpiGap: number;
  providers: number;
  marketLabel: string;
  primary: OpsPrimaryAction;
  primaryLabel: string;
};

function isLiveStatus(item: RequestbookItem): boolean {
  if (item.kind === 'campaign') {
    return item.status === 'open' || item.status === 'filling';
  }
  return item.status === 'broadcast' || item.status === 'partial';
}

function isPausedStatus(item: RequestbookItem): boolean {
  return item.status === 'paused';
}

function isDraftStatus(item: RequestbookItem): boolean {
  return item.status === 'draft';
}

/** Derive operational health so the desk can prioritize action, not decoration. */
export function analyzeContract(item: RequestbookItem): ContractOps {
  const capitalUsd =
    item.kind === 'campaign' ? item.targetNotional : item.targetDepth;
  const incentiveUsd =
    item.kind === 'campaign' ? item.incentives.poolUsd : item.incentives.poolUsd;
  const escrowUsd = item.escrow.requiredUsd;
  const kpiTarget = item.kpi.successFillPct;
  const kpiGap = Math.max(0, kpiTarget - item.fillPct);
  const providers = item.providersInterested;
  const marketLabel =
    item.kind === 'campaign'
      ? `${item.markets.length} markets · ${item.objective}`
      : `${item.market.category} · ${item.sideBias}`;

  const live = isLiveStatus(item);
  const paused = isPausedStatus(item);
  const draft = isDraftStatus(item);
  const clearingReady =
    live && item.fillPct >= item.escrow.releaseAtFillPct && item.fillPct > 0;
  const stalled =
    live &&
    item.fillPct < item.kpi.partialFillPct &&
    providers < item.procurementPlan.minProviders;
  const behindKpi = live && item.fillPct < item.kpi.partialFillPct;

  let tone: OpsTone = 'idle';
  let healthLabel = String(item.status);
  let reason = 'No active procurement pressure.';
  let needsAction = false;
  let primary: OpsPrimaryAction = 'inspect';
  let primaryLabel = 'Inspect';

  if (draft) {
    tone = 'watch';
    healthLabel = 'Ready to launch';
    reason = 'Draft contract — publish to put escrow and Force capacity to work.';
    needsAction = true;
    primary = 'launch';
    primaryLabel = 'Launch';
  } else if (paused) {
    tone = 'watch';
    healthLabel = 'Paused';
    reason = 'Fulfillment halted — resume when books need depth again.';
    needsAction = true;
    primary = 'resume';
    primaryLabel = 'Resume';
  } else if (stalled) {
    tone = 'critical';
    healthLabel = 'Capacity short';
    reason = `Only ${providers} provisioners vs min ${item.procurementPlan.minProviders} — seed Force or widen invites.`;
    needsAction = true;
    primary = 'force';
    primaryLabel = 'Open Force';
  } else if (clearingReady) {
    tone = 'ok';
    healthLabel = 'Clearing ready';
    reason = `Fill ${item.fillPct.toFixed(0)}% ≥ escrow release ${item.escrow.releaseAtFillPct}% — settle provisioners.`;
    needsAction = true;
    primary = 'clearing';
    primaryLabel = 'Open Clearing';
  } else if (behindKpi) {
    tone = 'watch';
    healthLabel = 'Behind KPI';
    reason = `Fill ${item.fillPct.toFixed(0)}% vs partial gate ${item.kpi.partialFillPct}% (${item.kpi.primaryMetric}).`;
    needsAction = true;
    primary = 'force';
    primaryLabel = 'Boost Force';
  } else if (live) {
    tone = 'ok';
    healthLabel = item.kind === 'campaign' ? 'Campaign live' : 'Broadcast live';
    reason = `Tracking ${item.kpi.primaryMetric} · SLA ${item.sla.windowDays}d · ${formatUsd(incentiveUsd)} incentives.`;
    needsAction = false;
    primary = 'pause';
    primaryLabel = 'Pause';
  } else {
    tone = 'idle';
    healthLabel = item.status;
    reason = 'Closed or cancelled — archive from detail if done.';
    primary = 'inspect';
    primaryLabel = 'Inspect';
  }

  return {
    item,
    tone,
    healthLabel,
    reason,
    needsAction,
    isLive: live,
    isDraft: draft,
    isPaused: paused,
    isStalled: stalled,
    clearingReady,
    capitalUsd,
    incentiveUsd,
    escrowUsd,
    kpiTarget,
    kpiGap,
    providers,
    marketLabel,
    primary,
    primaryLabel,
  };
}

export function filterOps(ops: ContractOps[], filter: OpsFilter, kind: 'all' | 'campaigns' | 'broadcasts') {
  return ops.filter((row) => {
    if (kind === 'campaigns' && row.item.kind !== 'campaign') return false;
    if (kind === 'broadcasts' && row.item.kind !== 'broadcast') return false;
    switch (filter) {
      case 'attention':
        return row.needsAction;
      case 'live':
        return row.isLive;
      case 'stalled':
        return row.isStalled || (row.isLive && row.tone === 'watch');
      case 'clearing':
        return row.clearingReady;
      case 'drafts':
        return row.isDraft;
      default:
        return true;
    }
  });
}

export function summarizeOps(ops: ContractOps[]) {
  const live = ops.filter((o) => o.isLive);
  const attention = ops.filter((o) => o.needsAction);
  const avgFill =
    live.length === 0
      ? 0
      : live.reduce((sum, o) => sum + o.item.fillPct, 0) / live.length;
  const capitalLive = live.reduce((sum, o) => sum + o.capitalUsd, 0);
  const incentivesLive = live.reduce((sum, o) => sum + o.incentiveUsd, 0);
  const clearing = ops.filter((o) => o.clearingReady).length;
  return {
    live: live.length,
    attention: attention.length,
    drafts: ops.filter((o) => o.isDraft).length,
    avgFill,
    capitalLive,
    incentivesLive,
    clearing,
    top: attention[0] ?? live[0] ?? ops[0] ?? null,
  };
}
