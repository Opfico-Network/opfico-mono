import type { SyncedMarket } from '../markets/types';
import type { RequestbookState } from '../requestbook/types';

export function spreadCents(market: SyncedMarket) {
  if (!market.quote) return null;
  return Number(((market.quote.ask - market.quote.bid) * 100).toFixed(1));
}

/** Turnover efficiency: how hard the book works relative to standing depth. */
export function liquidityEfficiency(volume24h: number, depthUsd: number) {
  if (depthUsd <= 0) return 0;
  return Number((volume24h / depthUsd).toFixed(2));
}

/** Share of depth in the top N markets (concentration risk). */
export function depthConcentration(markets: SyncedMarket[], topN = 3) {
  const open = markets.filter((m) => m.status === 'open');
  const total = open.reduce((sum, m) => sum + m.liquidityUsd, 0);
  if (total <= 0) return 0;
  const top = [...open]
    .sort((a, b) => b.liquidityUsd - a.liquidityUsd)
    .slice(0, topN)
    .reduce((sum, m) => sum + m.liquidityUsd, 0);
  return Number(((top / total) * 100).toFixed(1));
}

/** Depth by category for platform mix charts. */
export function depthByCategory(markets: SyncedMarket[]) {
  const map = new Map<string, number>();
  for (const market of markets.filter((m) => m.status === 'open')) {
    map.set(market.category, (map.get(market.category) ?? 0) + market.liquidityUsd);
  }
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

/** Bid vs ask notional imbalance (−1 ask-heavy … +1 bid-heavy). */
export function bookImbalance(market: SyncedMarket | null) {
  if (!market?.orderbook) return 0;
  const bid = market.orderbook.bids.reduce((sum, l) => sum + l.size * l.price, 0);
  const ask = market.orderbook.asks.reduce((sum, l) => sum + l.size * l.price, 0);
  const total = bid + ask;
  if (total <= 0) return 0;
  return Number(((bid - ask) / total).toFixed(3));
}

/** % of open books already covered by live Requestbook demand. */
export function demandCoveragePct(markets: SyncedMarket[], requestbook: RequestbookState) {
  const open = markets.filter((m) => m.status === 'open');
  if (open.length === 0) return 0;
  const covered = new Set<string>();
  for (const b of requestbook.broadcasts) {
    if (b.published || b.status === 'broadcast' || b.status === 'partial') {
      covered.add(b.marketId);
    }
  }
  for (const c of requestbook.campaigns) {
    if (c.status === 'open' || c.status === 'filling') {
      for (const id of c.marketIds) covered.add(id);
    }
  }
  const hit = open.filter((m) => covered.has(m.id)).length;
  return Number(((hit / open.length) * 100).toFixed(1));
}

/** Weighted average fill across live demand lines. */
export function networkFillPct(requestbook: RequestbookState) {
  const lines = [
    ...requestbook.campaigns.filter((c) => c.status === 'open' || c.status === 'filling'),
    ...requestbook.broadcasts.filter(
      (b) => b.status === 'broadcast' || b.status === 'partial',
    ),
  ];
  if (lines.length === 0) return 0;
  const sum = lines.reduce((acc, item) => acc + item.fillPct, 0);
  return Number((sum / lines.length).toFixed(1));
}

/** Estimated $/hr of depth being pulled in from live demand. */
export function fillVelocityUsdPerHour(requestbook: RequestbookState) {
  const campaigns = requestbook.campaigns.filter(
    (c) => c.status === 'open' || c.status === 'filling',
  );
  const broadcasts = requestbook.broadcasts.filter(
    (b) => b.status === 'broadcast' || b.status === 'partial',
  );
  let velocity = 0;
  for (const c of campaigns) {
    // Assume remaining notional fills over ~6h at current pace.
    const remaining = c.targetNotional * (1 - c.fillPct / 100);
    velocity += remaining / 6;
  }
  for (const b of broadcasts) {
    const remaining = b.targetDepth * (1 - b.fillPct / 100);
    velocity += remaining / 6;
  }
  return Math.round(velocity);
}

/** Spread histogram buckets (¢) for platform distribution. */
export function spreadHistogram(markets: SyncedMarket[]) {
  const buckets = [
    { label: '≤1¢', min: 0, max: 1, count: 0 },
    { label: '1–2¢', min: 1, max: 2, count: 0 },
    { label: '2–4¢', min: 2, max: 4, count: 0 },
    { label: '4¢+', min: 4, max: Infinity, count: 0 },
  ];
  for (const market of markets.filter((m) => m.status === 'open')) {
    const cents = spreadCents(market);
    if (cents == null) continue;
    const bucket = buckets.find((b) => cents >= b.min && cents < b.max) ?? buckets[3];
    bucket.count += 1;
  }
  return buckets;
}

/**
 * Rolling series for sparklines — seeded by market id + tick so values feel live
 * but stay deterministic per tick for a given book.
 */
export function depthSeries(
  market: SyncedMarket,
  tick: number,
  points = 24,
): number[] {
  const base = market.liquidityUsd;
  const series: number[] = [];
  for (let i = 0; i < points; i++) {
    const t = tick + i;
    const wave =
      Math.sin((t + hashId(market.id)) * 0.45) * 0.035 +
      Math.cos((t + hashId(market.id) * 0.3) * 0.21) * 0.02;
    series.push(Math.max(base * 0.82, base * (1 + wave)));
  }
  return series;
}

export function midSeries(market: SyncedMarket, tick: number, points = 24): number[] {
  const mid = market.quote?.mid ?? 0.5;
  const series: number[] = [];
  for (let i = 0; i < points; i++) {
    const t = tick + i;
    const wave =
      Math.sin((t + hashId(market.id) * 0.7) * 0.55) * 0.012 +
      Math.cos(t * 0.19) * 0.006;
    series.push(Math.max(0.02, Math.min(0.98, mid + wave)));
  }
  return series;
}

function hashId(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(hash % 97);
}

export function median(values: number[]) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[mid]
    : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
}
