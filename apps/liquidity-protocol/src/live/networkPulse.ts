import { liveJitter } from './useLivePulse';

/** Session epoch — volume accumulates while the desk is open. */
const SESSION_EPOCH =
  typeof performance !== 'undefined' ? performance.now() : Date.now();

const VENUES = [
  'Horizon',
  'Apex',
  'Northline',
  'Cascade',
  'Volt',
  'Meridian',
  'Atlas',
  'Prime',
] as const;

const PATHS = [
  'Open CLOB',
  'Directed',
  'Private RFQ',
  'Competitive RFQ',
  'Campaign',
  'Co-MM',
  'Fund',
  'Inv. swap',
] as const;

const ACTIONS = [
  'fill',
  'two-sided quote',
  'block award',
  'capacity commit',
  'spread tighten',
  'inventory swap',
  'campaign top-up',
  'router hop',
] as const;

export type NetworkMetrics = {
  /** Rolling network 24h routed notional */
  vol24hUsd: number;
  /** Session routed notional since desk open */
  routedSessionUsd: number;
  /** Makers currently quoting / committed across the plane */
  makersOnline: number;
  /** Live quotes across the network */
  quotesLive: number;
  /** Approximate fills per minute */
  fillsPerMin: number;
  /** Aggregate book depth */
  depthUsd: number;
  /** Median path latency ms */
  pathMs: number;
  /** Throughput estimate */
  tps: number;
};

export type NetworkTapeRow = {
  id: string;
  venue: string;
  path: string;
  action: string;
  notionalUsd: number;
  latencyMs: number;
  makers: number;
};

/** Compact USD for billion-scale network figures. */
export function formatNetworkUsd(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(n / 1_000).toFixed(0)}k`;
  return `$${Math.round(n)}`;
}

export function formatNetworkCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(2)}k`;
  return String(Math.round(n));
}

/**
 * Deterministic ambient network telemetry — scales like a busy maker plane
 * without mutating personal desk wallet / session execution metrics.
 * Drift is slow and small so numbers feel live without thrashing.
 */
export function computeNetworkMetrics(tick: number, nowMs = Date.now()): NetworkMetrics {
  const elapsedSec = Math.max(
    0,
    (typeof performance !== 'undefined' ? performance.now() : nowMs) - SESSION_EPOCH,
  ) / 1000;
  const beat = Math.floor(tick / 3);

  // Steady accrual + faint micro-drift (not tick thrash)
  const vol24hUsd =
    2.38e9 +
    elapsedSec * 42_000 +
    liveJitter(beat, 1) * 4e6 +
    Math.sin(elapsedSec / 90) * 6e6;

  const routedSessionUsd = Math.max(
    1.2e6,
    elapsedSec * 54_000 + beat * 8_500 + liveJitter(beat, 2) * 28_000,
  );

  const makersOnline = Math.round(
    3_420 +
      liveJitter(beat, 3) * 55 +
      Math.sin(elapsedSec / 70) * 40 +
      Math.min(220, elapsedSec * 0.18),
  );

  const quotesLive = Math.round(
    14_800 + liveJitter(beat, 4) * 180 + Math.cos(elapsedSec / 55) * 120,
  );

  const fillsPerMin = Math.round(960 + liveJitter(beat, 5) * 35 + Math.sin(elapsedSec / 40) * 28);

  const depthUsd =
    7.4e9 + liveJitter(beat, 6) * 0.08e9 + Math.sin(elapsedSec / 100) * 0.05e9;

  const pathMs = Math.max(11, Math.round(17 + liveJitter(beat, 7) * 1.6));

  const tps = Math.round(680 + liveJitter(beat, 8) * 28 + Math.sin(elapsedSec / 50) * 18);

  return {
    vol24hUsd,
    routedSessionUsd,
    makersOnline,
    quotesLive,
    fillsPerMin,
    depthUsd,
    pathMs,
    tps,
  };
}

/** Rolling synthetic fills / commits — advances slowly so the tape isn't a slot machine. */
export function networkTape(tick: number, count = 10): NetworkTapeRow[] {
  const rows: NetworkTapeRow[] = [];
  const head = Math.floor(tick / 4);
  for (let i = 0; i < count; i++) {
    const t = Math.max(0, head - i);
    const j = liveJitter(t, 21, i);
    const venue = VENUES[(t + i * 3) % VENUES.length];
    const path = PATHS[(t * 2 + i) % PATHS.length];
    const action = ACTIONS[(t + i * 5) % ACTIONS.length];
    const notionalUsd = Math.round(
      420_000 + Math.abs(j) * 2.4e6 + ((t + i * 17) % 40) * 120_000,
    );
    const latencyMs = Math.max(10, Math.round(14 + Math.abs(liveJitter(t, 22, i)) * 12));
    const makers = Math.round(40 + Math.abs(liveJitter(t, 23, i)) * 90);
    rows.push({
      id: `net-${t}-${i}`,
      venue,
      path,
      action,
      notionalUsd,
      latencyMs,
      makers,
    });
  }
  return rows;
}

/** Spark series for network routed flow — slow drift, not noise. */
export function networkVolumeSeries(tick: number, points = 20): number[] {
  const out: number[] = [];
  const beat = Math.floor(tick / 4);
  let v = 42;
  for (let i = 0; i < points; i++) {
    v = Math.max(
      28,
      Math.min(72, v + liveJitter(beat + i, 31, i) * 0.9 + 0.12),
    );
    out.push(Number(v.toFixed(2)));
  }
  return out;
}
