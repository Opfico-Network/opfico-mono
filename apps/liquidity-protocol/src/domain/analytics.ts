import { liveJitter } from '../live/useLivePulse';
import type { ProtocolDeskState } from './store';
import type { ProtocolOffer } from '@opfico/liquidity-domain';

/** Soft fill-path series — slow drift for chart calm. */
export function fillSeries(basePct: number, tick: number, seed = 1, points = 18): number[] {
  const out: number[] = [];
  let v = Math.max(4, basePct * 0.55);
  for (let i = 0; i < points; i++) {
    v = Math.min(
      99,
      Math.max(2, v + liveJitter(tick + i, seed, i) * 0.55 + (basePct - v) * 0.06),
    );
    out.push(Number(v.toFixed(2)));
  }
  return out;
}

export function claimSeries(claimable: number, tick: number): number[] {
  const base = Math.max(200, claimable || 800);
  return Array.from({ length: 16 }, (_, i) =>
    Math.max(0, base * (0.55 + i / 30) + liveJitter(tick, 7, i) * base * 0.04),
  );
}

export function exposureByCategory(state: ProtocolDeskState): Array<{ label: string; value: number }> {
  const map = new Map<string, number>();
  for (const pos of state.positions) {
    const offer = state.offers.find((o) => o.requestId === pos.offerId);
    for (const m of offer?.markets ?? []) {
      const cat = m.category || 'Other';
      const share = pos.capacityUsd / Math.max(1, pos.marketIds.length);
      map.set(cat, (map.get(cat) ?? 0) + share);
    }
  }
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
}

export function spreadBuckets(offers: ProtocolOffer[]): Array<{ label: string; count: number }> {
  const buckets = [
    { label: '≤25', count: 0, max: 25 },
    { label: '26–35', count: 0, max: 35 },
    { label: '36–45', count: 0, max: 45 },
    { label: '46+', count: 0, max: 999 },
  ];
  for (const o of offers) {
    const bps = o.maxSpreadBps;
    const bucket = buckets.find((b) => bps <= b.max) ?? buckets[buckets.length - 1];
    bucket.count += 1;
  }
  return buckets.map(({ label, count }) => ({ label, count }));
}

export function quoteImbalance(state: ProtocolDeskState): number {
  const live = state.quotes.filter((q) => q.status === 'live' || q.status === 'filled');
  if (!live.length) return 0;
  let yes = 0;
  let no = 0;
  for (const q of live) {
    if (q.side === 'yes') yes += q.sizeUsd;
    else if (q.side === 'no') no += q.sizeUsd;
    else {
      yes += q.sizeUsd / 2;
      no += q.sizeUsd / 2;
    }
  }
  const total = yes + no || 1;
  return (yes - no) / total;
}
