import { liveJitter } from './useLivePulse';
import {
  computeRiskMonitors,
  type MonitorSeverity,
  type RiskMonitorSnapshot,
} from './riskMonitors';

export type RiskPatternKind =
  | 'cluster'
  | 'layer'
  | 'cascade'
  | 'vacuum'
  | 'skew'
  | 'arb'
  | 'wash'
  | 'oracle'
  | 'peer'
  | 'book';

export type RiskExchangeScan = {
  id: string;
  name: string;
  heat: number;
  depthPct: number;
  latencyMs: number;
  severity: MonitorSeverity;
  pattern: RiskPatternKind;
  makersOnline: number;
};

export type RiskMarketScan = {
  id: string;
  label: string;
  venue: string;
  edgeBps: number;
  notionalUsd: number;
  severity: MonitorSeverity;
  pattern: RiskPatternKind;
};

export type RiskPeerMaker = {
  id: string;
  handle: string;
  desk: string;
  pressure: number;
  lean: 'bid' | 'ask' | 'flat';
  severity: MonitorSeverity;
};

export type RiskBookScan = {
  id: string;
  title: string;
  venue: string;
  fillPct: number;
  exposureUsd: number;
  skewBps: number;
  severity: MonitorSeverity;
};

export type RiskExposureSlice = {
  id: string;
  label: string;
  usd: number;
  pct: number;
  severity: MonitorSeverity;
};

export type RiskPatternHit = {
  id: string;
  label: string;
  kind: RiskPatternKind;
  intensity: number;
  venue: string;
  ageSec: number;
  detail: string;
};

export type RiskEngineSnapshot = RiskMonitorSnapshot & {
  /** Slow scan beat — updates less often than raw tick */
  beat: number;
  scanning: string;
  coverage: {
    markets: number;
    exchanges: number;
    makers: number;
    books: number;
    exposures: number;
  };
  exchanges: RiskExchangeScan[];
  markets: RiskMarketScan[];
  peers: RiskPeerMaker[];
  books: RiskBookScan[];
  exposures: RiskExposureSlice[];
  patterns: RiskPatternHit[];
  /** 0–1 radar ring levels for pattern mosaic */
  mosaic: number[];
};

const EXCHANGES = [
  'Horizon',
  'Apex',
  'Northline',
  'Cascade',
  'Volt',
  'Meridian',
  'Atlas',
  'Prime',
  'Orbit',
  'Lattice',
] as const;

const MARKETS = [
  'BTC-PERP',
  'ETH-PERP',
  'SOL-PERP',
  'MACRO-CPI',
  'ELECTION-US',
  'FX-DXY',
  'OIL-WTI',
  'GOLD-SPOT',
  'AI-CAPEX',
  'RATE-FOMC',
  'NFL-SPREAD',
  'CRYPTO-DOM',
] as const;

const PEER_DESKS = [
  { handle: 'nova', desk: 'Apex Desk' },
  { handle: 'rio', desk: 'Northline MM' },
  { handle: 'sana', desk: 'Volt Flow' },
  { handle: 'kai', desk: 'Cascade Book' },
  { handle: 'mira', desk: 'Orbit Seat' },
  { handle: 'jun', desk: 'Prime Edge' },
  { handle: 'eli', desk: 'Meridian' },
  { handle: 'zara', desk: 'Lattice' },
] as const;

const PATTERN_LABEL: Record<RiskPatternKind, string> = {
  cluster: 'Whale cluster',
  layer: 'Layering',
  cascade: 'Momentum cascade',
  vacuum: 'Depth vacuum',
  skew: 'Inventory skew',
  arb: 'Basis / latency arb',
  wash: 'Wash loop',
  oracle: 'Oracle drift',
  peer: 'Peer pressure',
  book: 'Book stress',
};

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function scoreToSeverity(score: number): MonitorSeverity {
  if (score >= 82) return 'critical';
  if (score >= 62) return 'elevated';
  if (score >= 38) return 'watch';
  return 'clear';
}

function formatCompactUsd(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(n / 1_000).toFixed(0)}k`;
  return `$${Math.round(n)}`;
}

function slowScore(beat: number, seed: number, base: number, amp: number, period: number) {
  const wave = Math.sin(beat / period + seed) * amp * 0.55;
  const drift = liveJitter(beat, seed) * amp * 0.28;
  return clamp(base + wave + drift, 0, 100);
}

function pickPattern(beat: number, seed: number): RiskPatternKind {
  const kinds: RiskPatternKind[] = [
    'cluster',
    'layer',
    'cascade',
    'vacuum',
    'skew',
    'arb',
    'wash',
    'oracle',
    'peer',
    'book',
  ];
  const idx = Math.abs(Math.floor(liveJitter(beat, seed) * 40 + beat * 0.3)) % kinds.length;
  return kinds[idx]!;
}

export type RiskEngineDeskHint = {
  ports: Array<{ id: string; shortName: string; status: string }>;
  positions: Array<{
    id: string;
    title: string;
    venueName?: string;
    fillPct: number;
    capacityUsd: number;
  }>;
  sessionPnlUsd: number;
  killSwitch: boolean;
};

/**
 * Full-plane risk engine — slow-moving scan across exchanges, markets,
 * peer makers, open books, and exposure slices. Ambient telemetry only.
 */
export function computeRiskEngine(
  tick: number,
  desk?: RiskEngineDeskHint,
): RiskEngineSnapshot {
  // Slow beat: updates ~⅛ as often as network tick for calm motion
  const beat = Math.floor(tick / 8);
  const base = computeRiskMonitors(beat);

  const exchanges: RiskExchangeScan[] = EXCHANGES.map((name, i) => {
    const heat = slowScore(beat, 100 + i, 22 + (i % 5) * 4, 36, 9 + (i % 4));
    const depthPct = clamp(100 - heat * 0.55 + liveJitter(beat, 200 + i) * 8, 8, 100);
    const latencyMs = Math.round(18 + heat * 0.9 + liveJitter(beat, 220 + i) * 14);
    return {
      id: `ex-${name.toLowerCase()}`,
      name,
      heat: Math.round(heat),
      depthPct: Math.round(depthPct),
      latencyMs,
      severity: scoreToSeverity(heat),
      pattern: pickPattern(beat, 30 + i),
      makersOnline: Math.max(2, Math.round(4 + liveJitter(beat, 240 + i) * 5 + (10 - i) * 0.3)),
    };
  }).sort((a, b) => b.heat - a.heat);

  const markets: RiskMarketScan[] = MARKETS.map((label, i) => {
    const edge = slowScore(beat, 300 + i, 20 + (i % 6) * 3, 40, 11 + (i % 5));
    const venue = EXCHANGES[(i + beat) % EXCHANGES.length]!;
    const notional = Math.round(
      80_000 + Math.abs(liveJitter(beat, 320 + i)) * 1_600_000 + edge * 12_000,
    );
    return {
      id: `mk-${label.toLowerCase()}`,
      label,
      venue,
      edgeBps: Math.round((edge * 0.22 + liveJitter(beat, 340 + i) * 3) * 10) / 10,
      notionalUsd: notional,
      severity: scoreToSeverity(edge),
      pattern: pickPattern(beat, 50 + i),
    };
  }).sort((a, b) => b.edgeBps - a.edgeBps);

  const peers: RiskPeerMaker[] = PEER_DESKS.map((p, i) => {
    const pressure = slowScore(beat, 400 + i, 18 + i * 3, 38, 10 + (i % 3));
    const leanRoll = liveJitter(beat, 420 + i);
    const lean: RiskPeerMaker['lean'] =
      leanRoll > 0.28 ? 'ask' : leanRoll < -0.28 ? 'bid' : 'flat';
    return {
      id: `peer-${p.handle}`,
      handle: p.handle,
      desk: p.desk,
      pressure: Math.round(pressure),
      lean,
      severity: scoreToSeverity(pressure),
    };
  }).sort((a, b) => b.pressure - a.pressure);

  const openBooks = desk?.positions?.length
    ? desk.positions.slice(0, 6)
    : ([
        { id: 'sim-1', title: 'BTC near-touch', venueName: 'Horizon', fillPct: 42, capacityUsd: 120_000 },
        { id: 'sim-2', title: 'ETH inventory', venueName: 'Apex', fillPct: 68, capacityUsd: 85_000 },
        { id: 'sim-3', title: 'Macro CPI seat', venueName: 'Northline', fillPct: 21, capacityUsd: 200_000 },
      ] as NonNullable<RiskEngineDeskHint['positions']>);

  const books: RiskBookScan[] = (openBooks.length ? openBooks : [
    { id: 'idle', title: 'No open book', venueName: '—', fillPct: 0, capacityUsd: 0 },
  ]).map((p, i) => {
    const skew = Math.round(slowScore(beat, 500 + i, 15, 28, 8) * 0.35 + liveJitter(beat, 510 + i) * 4);
    const stress = clamp(p.fillPct * 0.35 + Math.abs(skew) * 1.4 + liveJitter(beat, 520 + i) * 8, 0, 100);
    return {
      id: p.id,
      title: p.title,
      venue: p.venueName ?? 'Venue',
      fillPct: Math.round(p.fillPct),
      exposureUsd: Math.round(p.capacityUsd),
      skewBps: skew,
      severity: scoreToSeverity(stress),
    };
  });

  const exposureRaw = [
    { id: 'perp', label: 'Perps', base: 0.34 },
    { id: 'event', label: 'Event markets', base: 0.22 },
    { id: 'fx', label: 'FX / rates', base: 0.14 },
    { id: 'inventory', label: 'Inventory lean', base: 0.18 },
    { id: 'pending', label: 'Pending settle', base: 0.12 },
  ];
  const exposureTotal = 420_000 + Math.abs(liveJitter(beat, 600)) * 380_000;
  const exposures: RiskExposureSlice[] = exposureRaw.map((row, i) => {
    const wobble = 1 + liveJitter(beat, 610 + i) * 0.12;
    const pct = clamp(row.base * wobble * 100, 4, 48);
    const usd = Math.round((pct / 100) * exposureTotal);
    const sevScore = slowScore(beat, 620 + i, pct * 1.4, 22, 12);
    return {
      id: row.id,
      label: row.label,
      usd,
      pct: Math.round(pct),
      severity: scoreToSeverity(sevScore),
    };
  });

  const patterns: RiskPatternHit[] = [
    ...base.alerts.slice(0, 5).map((a, i) => ({
      id: `pat-${a.id}`,
      label: a.title,
      kind: (['cluster', 'layer', 'cascade', 'vacuum', 'arb'] as RiskPatternKind[])[i % 5]!,
      intensity: Math.round(
        40 + Math.abs(liveJitter(beat, 700 + i)) * 50 + (a.severity === 'critical' ? 20 : 0),
      ),
      venue: a.venue,
      ageSec: a.ageSec,
      detail: a.detail,
    })),
    ...exchanges.slice(0, 3).map((ex, i) => ({
      id: `pat-ex-${ex.id}`,
      label: PATTERN_LABEL[ex.pattern],
      kind: ex.pattern,
      intensity: ex.heat,
      venue: ex.name,
      ageSec: Math.max(6, 12 + i * 9 + Math.round(Math.abs(liveJitter(beat, 720 + i)) * 20)),
      detail: `${ex.depthPct}% depth · ${ex.latencyMs}ms path · ${ex.makersOnline} makers`,
    })),
    ...peers.slice(0, 2).map((p, i) => ({
      id: `pat-peer-${p.id}`,
      label: `Peer ${p.handle} leaning ${p.lean}`,
      kind: 'peer' as const,
      intensity: p.pressure,
      venue: p.desk,
      ageSec: Math.max(5, 8 + i * 11),
      detail: `${p.pressure} pressure · ${p.desk}`,
    })),
  ]
    .sort((a, b) => b.intensity - a.intensity)
    .slice(0, 10);

  const mosaic = Array.from({ length: 24 }, (_, i) => {
    const v = slowScore(beat, 800 + i, 28 + (i % 7) * 4, 42, 7 + (i % 5));
    return Math.round(v) / 100;
  });

  const portCount = desk?.ports.filter((p) => p.status === 'connected').length ?? exchanges.length;
  const scanTargets = [
    'exchanges',
    'markets',
    'peer desks',
    'open books',
    'exposure map',
    'oracle rails',
  ];
  const scanning = scanTargets[beat % scanTargets.length]!;

  return {
    ...base,
    beat,
    scanning,
    coverage: {
      markets: markets.length,
      exchanges: Math.max(exchanges.length, portCount),
      makers: peers.length + Math.round(3 + liveJitter(beat, 90) * 2),
      books: books.filter((b) => b.exposureUsd > 0).length || books.length,
      exposures: exposures.length,
    },
    exchanges,
    markets,
    peers,
    books,
    exposures,
    patterns,
    mosaic,
  };
}

export function patternTone(severity: MonitorSeverity): 'ok' | 'warn' | 'accent' {
  if (severity === 'critical' || severity === 'elevated') return 'accent';
  if (severity === 'watch') return 'warn';
  return 'ok';
}

export { formatCompactUsd, PATTERN_LABEL };
