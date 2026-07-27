import { inferPathway, pathwayMeta, isInvited, type ProtocolOffer } from '@opfico/liquidity-domain';

export type EdgeLane = 'for-you' | 'hottest' | 'earn';

export type EdgeTag = 'fit' | 'rebate' | 'thin' | 'hot' | 'invite' | 'room';

export type ScoredOpportunity = {
  offer: ProtocolOffer;
  score: number;
  edgeBps: number;
  earnEstUsd: number;
  fitPct: number;
  why: string;
  tag: EdgeTag;
  heat: number;
};

export type HotMarketSignal = {
  id: string;
  title: string;
  category: string;
  venueName: string;
  volume24h: number;
  liquidityUsd: number;
  edgeHintBps: number;
  offerId: string;
  imbalancePct: number;
};

export type MakerAwareness = {
  opportunities: ScoredOpportunity[];
  hottest: ScoredOpportunity[];
  earnLeaders: ScoredOpportunity[];
  forYou: ScoredOpportunity[];
  hotMarkets: HotMarketSignal[];
  estEdgeUsd: number;
  deployableUsd: number;
  signalCount: number;
};

function hashSeed(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

/** Rough maker-facing earn estimate from rebate + pool share + spread room. */
export function estimateEarnUsd(offer: ProtocolOffer, deployUsd: number): number {
  const size = Math.min(deployUsd, offer.capitalUsd * 0.35, Math.max(500, offer.escrow.requiredUsd || 2_000));
  const rebateBps =
    offer.incentives.depthRebateBps +
    offer.incentives.spreadRebateBps +
    offer.incentives.fillQualityBps * 0.35;
  const rebateEarn = (size * rebateBps) / 10_000;
  const poolShare =
    offer.rewardPoolUsd > 0 && offer.providersInterested > 0
      ? (offer.rewardPoolUsd / Math.max(3, offer.providersInterested + 2)) * 0.18
      : offer.rewardPoolUsd * 0.04;
  const spreadRoom = (size * Math.max(4, offer.maxSpreadBps * 0.12)) / 10_000;
  return Math.max(0, rebateEarn + poolShare * 0.45 + spreadRoom);
}

export function scoreOpportunity(
  offer: ProtocolOffer,
  ctx: {
    availableUsd: number;
    connectedVenueIds: Set<string>;
    providerId: string;
    familiarVenueIds: Set<string>;
    tick: number;
  },
): ScoredOpportunity {
  const path = inferPathway(offer);
  const meta = pathwayMeta(path);
  const edgeBps =
    offer.incentives.depthRebateBps +
    offer.incentives.spreadRebateBps +
    Math.round(offer.incentives.fillQualityBps * 0.4);

  const deployable = Math.max(0, ctx.availableUsd);
  const fitPct =
    deployable <= 0
      ? 0
      : clamp(Math.round((Math.min(deployable, offer.capitalUsd * 0.4) / Math.max(offer.escrow.requiredUsd || 1_000, 1)) * 100), 0, 100);

  const venueLive = ctx.connectedVenueIds.has(offer.venueId);
  const familiar = ctx.familiarVenueIds.has(offer.venueId);
  const invited = isInvited(offer.procurementPlan, ctx.providerId);
  const thin = offer.providersInterested <= 4;
  const room = offer.fillPct < 35;
  const hot =
    offer.capitalUsd >= 200_000 ||
    offer.rewardPoolUsd >= 12_000 ||
    (offer.markets[0]?.volume24h ?? 0) > 80_000;

  const earnEstUsd = estimateEarnUsd(offer, deployable || 5_000);

  let score = 28;
  score += edgeBps * 0.85;
  score += Math.min(28, earnEstUsd / 40);
  score += fitPct * 0.18;
  score += venueLive ? 18 : -12;
  score += familiar ? 8 : 0;
  score += invited ? 22 : 0;
  score += thin ? 14 : Math.max(0, 10 - offer.providersInterested);
  score += room ? 10 : Math.max(0, (50 - offer.fillPct) * 0.15);
  score += Math.min(16, offer.rewardPoolUsd / 2_500);
  score += hot ? 8 : 0;
  score += offer.pathwayLocked ? -40 : 0;
  // Soft live jitter so ranking feels alive without thrashing.
  const wave = Math.sin(ctx.tick * 0.07 + hashSeed(offer.requestId) * 0.11) * 3.2;
  score += wave;

  let tag: EdgeTag = 'fit';
  let why = `Fits your ${formatShortUsd(deployable)} free capital on ${meta.shortLabel}.`;
  if (invited) {
    tag = 'invite';
    why = `Directed invite · fewer desks competing on ${offer.venueName}.`;
  } else if (thin && edgeBps >= 18) {
    tag = 'thin';
    why = `Thin book · only ${offer.providersInterested} makers · ${edgeBps} bps rebate stack.`;
  } else if (edgeBps >= 24 || offer.rewardPoolUsd >= 15_000) {
    tag = 'rebate';
    why = `High earn path · ${edgeBps} bps incentives · pool ${formatShortUsd(offer.rewardPoolUsd)}.`;
  } else if (hot) {
    tag = 'hot';
    why = `Flow is hot on ${offer.venueName} · ${formatShortUsd(offer.capitalUsd)} demand.`;
  } else if (room && venueLive) {
    tag = 'room';
    why = `Early fill (${offer.fillPct.toFixed(0)}%) · room to capture depth rebates.`;
  } else if (familiar) {
    tag = 'fit';
    why = `You already run ${offer.venueName} · recycle inventory edge here.`;
  } else if (!venueLive) {
    why = `Connect ${offer.venueName} port to unlock this earn path.`;
  }

  const heat = clamp(
    Math.round(
      (offer.capitalUsd / 40_000) * 12 +
        edgeBps * 1.4 +
        (hot ? 18 : 0) +
        (thin ? 12 : 0) +
        Math.sin(ctx.tick * 0.05 + hashSeed(offer.requestId)) * 6,
    ),
    8,
    98,
  );

  return {
    offer,
    score,
    edgeBps,
    earnEstUsd,
    fitPct,
    why,
    tag,
    heat,
  };
}

function formatShortUsd(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `$${(n / 1_000).toFixed(1)}k`;
  return `$${Math.round(n)}`;
}

export function computeMakerAwareness(
  offers: ProtocolOffer[],
  ctx: {
    availableUsd: number;
    connectedVenueIds: Set<string>;
    providerId: string;
    familiarVenueIds: Set<string>;
    tick: number;
  },
): MakerAwareness {
  const scored = offers
    .filter((o) => !o.pathwayLocked)
    .map((o) => scoreOpportunity(o, ctx))
    .sort((a, b) => b.score - a.score);

  const forYou = [...scored]
    .sort((a, b) => {
      const av = ctx.connectedVenueIds.has(a.offer.venueId) ? 1 : 0;
      const bv = ctx.connectedVenueIds.has(b.offer.venueId) ? 1 : 0;
      if (bv !== av) return bv - av;
      return b.fitPct * 2 + b.score - (a.fitPct * 2 + a.score);
    })
    .slice(0, 12);

  const hottest = [...scored].sort((a, b) => b.heat - a.heat).slice(0, 12);
  const earnLeaders = [...scored].sort((a, b) => b.earnEstUsd - a.earnEstUsd).slice(0, 12);

  const marketMap = new Map<string, HotMarketSignal>();
  for (const row of scored.slice(0, 40)) {
    for (const m of row.offer.markets.slice(0, 3)) {
      const vol = m.volume24h ?? 0;
      const liq = m.liquidityUsd ?? 0;
      const prev = marketMap.get(m.id);
      const signal: HotMarketSignal = {
        id: m.id,
        title: m.title,
        category: m.category,
        venueName: m.venueName ?? row.offer.venueName,
        volume24h: Math.max(vol, prev?.volume24h ?? 0),
        liquidityUsd: Math.max(liq, prev?.liquidityUsd ?? 0),
        edgeHintBps: Math.max(row.edgeBps, prev?.edgeHintBps ?? 0),
        offerId: row.offer.requestId,
        imbalancePct: Math.abs(m.imbalancePct ?? 0),
      };
      marketMap.set(m.id, signal);
    }
  }

  const hotMarkets = [...marketMap.values()]
    .sort(
      (a, b) =>
        b.volume24h * 0.55 +
        b.liquidityUsd * 0.2 +
        b.edgeHintBps * 40 +
        b.imbalancePct * 30 -
        (a.volume24h * 0.55 + a.liquidityUsd * 0.2 + a.edgeHintBps * 40 + a.imbalancePct * 30),
    )
    .slice(0, 8);

  const topEarn = forYou.slice(0, 5).reduce((s, r) => s + r.earnEstUsd, 0);

  return {
    opportunities: scored,
    hottest,
    earnLeaders,
    forYou,
    hotMarkets,
    estEdgeUsd: topEarn,
    deployableUsd: Math.max(0, ctx.availableUsd),
    signalCount: scored.length,
  };
}

export function laneRows(awareness: MakerAwareness, lane: EdgeLane): ScoredOpportunity[] {
  if (lane === 'hottest') return awareness.hottest;
  if (lane === 'earn') return awareness.earnLeaders;
  return awareness.forYou;
}

export const EDGE_TAG_LABEL: Record<EdgeTag, string> = {
  fit: 'For you',
  rebate: 'High earn',
  thin: 'Thin book',
  hot: 'Hot flow',
  invite: 'Invite',
  room: 'Early room',
};
