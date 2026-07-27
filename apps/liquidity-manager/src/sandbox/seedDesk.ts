import { createBroadcast, createCampaign } from '../requestbook/model';
import type { RequestbookState } from '../requestbook/types';
import { emptyForceState, seedForceForRequest, type ForceState } from '../force/model';
import type { SyncedMarket } from '../markets/types';

const SANDBOX_SEEDED_KEY = 'opfico-lm-sandbox-demand-seeded';

export function hasSandboxDemandSeed() {
  try {
    return window.sessionStorage.getItem(SANDBOX_SEEDED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markSandboxDemandSeeded() {
  try {
    window.sessionStorage.setItem(SANDBOX_SEEDED_KEY, '1');
  } catch {
    /* ignore */
  }
}

/**
 * Seed live Requestbook + Force slots for the guided sandbox hop
 * so Force / Clearing aren't empty after a thin Router pass.
 */
export function seedSandboxDeskDemand(input: {
  markets: SyncedMarket[];
  routerId: string;
  providers: Array<{ id: string; name: string }>;
  requestbook: RequestbookState;
  force: ForceState;
}): { requestbook: RequestbookState; force: ForceState } | null {
  const openMarkets = input.markets.filter((m) => m.status === 'open');
  if (openMarkets.length === 0 || !input.routerId) return null;

  const hasLive =
    input.requestbook.campaigns.some((c) => c.status === 'open' || c.status === 'filling') ||
    input.requestbook.broadcasts.some((b) => b.status === 'broadcast' || b.status === 'partial');
  if (hasLive || hasSandboxDemandSeed()) return null;

  const basket = openMarkets.slice(0, Math.min(3, openMarkets.length));
  const focus = openMarkets[0];

  const campaign = createCampaign({
    title: 'Sandbox depth program',
    objective: 'depth',
    targetNotional: 250_000,
    rewardPool: 12_000,
    maxSpreadBps: 35,
    procurement: 'hybrid',
    markets: basket,
    routerId: input.routerId,
    notes: 'Guided sandbox sample — live demand for Force & Clearing.',
    launch: true,
  });
  campaign.fillPct = 28;
  campaign.providersInterested = Math.max(4, input.providers.length);

  const broadcast = createBroadcast({
    title: `${focus.title} · sandbox broadcast`,
    market: focus,
    sideBias: 'balanced',
    targetDepth: 80_000,
    maxSpreadBps: 40,
    budget: 5_000,
    procurement: 'open-broadcast',
    routerId: input.routerId,
    notes: 'Guided sandbox sample line.',
    launch: true,
    campaignId: campaign.id,
  });
  broadcast.fillPct = 41;
  broadcast.providersInterested = Math.max(3, Math.min(6, input.providers.length));

  let force = input.force.slots.length ? input.force : emptyForceState();
  const picks = input.providers.slice(0, 3);
  force = seedForceForRequest(force, {
    requestId: campaign.id,
    targetUsd: campaign.targetNotional * 0.45,
    providers: picks,
    minSlots: 2,
  });
  force = seedForceForRequest(force, {
    requestId: broadcast.id,
    targetUsd: broadcast.targetDepth * 0.5,
    providers: picks.slice().reverse(),
    minSlots: 2,
  });

  markSandboxDemandSeeded();

  return {
    requestbook: {
      campaigns: [campaign, ...input.requestbook.campaigns],
      broadcasts: [broadcast, ...input.requestbook.broadcasts],
    },
    force,
  };
}
