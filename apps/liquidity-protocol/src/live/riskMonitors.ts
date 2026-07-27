import { liveJitter } from './useLivePulse';

export type MonitorSeverity = 'clear' | 'watch' | 'elevated' | 'critical';

export type RiskMonitorId =
  | 'whale'
  | 'spoof'
  | 'toxic'
  | 'cascade'
  | 'skew'
  | 'stuffing'
  | 'basis'
  | 'airpocket'
  | 'sandwich'
  | 'latency'
  | 'wash'
  | 'oracle';

export type RiskMonitor = {
  id: RiskMonitorId;
  label: string;
  blurb: string;
  /** 0–100 threat score */
  score: number;
  severity: MonitorSeverity;
  /** Primary metric line shown on the card */
  metric: string;
  /** Secondary context */
  detail: string;
  /** Maker playbook when hot */
  playbook: string;
  venue?: string;
};

export type RiskAlert = {
  id: string;
  monitorId: RiskMonitorId;
  severity: MonitorSeverity;
  title: string;
  detail: string;
  venue: string;
  notionalUsd?: number;
  ageSec: number;
};

export type RiskMonitorSnapshot = {
  monitors: RiskMonitor[];
  alerts: RiskAlert[];
  /** Highest severity across monitors */
  peakSeverity: MonitorSeverity;
  /** Count of elevated + critical */
  activeThreats: number;
  /** Aggregate threat index 0–100 */
  threatIndex: number;
  /** Largest whale cluster notional */
  whaleNotionalUsd: number;
};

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

const SEVERITY_RANK: Record<MonitorSeverity, number> = {
  clear: 0,
  watch: 1,
  elevated: 2,
  critical: 3,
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

function peakOf(severities: MonitorSeverity[]): MonitorSeverity {
  return severities.reduce<MonitorSeverity>(
    (peak, s) => (SEVERITY_RANK[s] > SEVERITY_RANK[peak] ? s : peak),
    'clear',
  );
}

function venueAt(tick: number, salt: number) {
  const idx = Math.abs(Math.floor(liveJitter(tick, 40, salt) * 50)) % VENUES.length;
  return VENUES[idx]!;
}

function formatCompactUsd(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(n / 1_000).toFixed(0)}k`;
  return `$${Math.round(n)}`;
}

function scoreAt(
  tick: number,
  seed: number,
  base: number,
  amp: number,
  wave: number,
  spikeEvery?: number,
  spikeAt?: number,
  spikeBoost = 40,
) {
  const spike =
    spikeEvery != null && spikeAt != null && tick % spikeEvery === spikeAt ? spikeBoost : 0;
  return clamp(base + liveJitter(tick, seed) * amp + wave + spike, 0, 100);
}

/**
 * Deterministic MM threat telemetry — whale walls, spoofing, toxic flow,
 * cascades, inventory skew, stuffing, basis stress, air pockets, MEV sandwich,
 * latency arb, wash loops, and oracle / peg stress.
 * Ambient only: does not mutate desk wallet / risk controls.
 */
export function computeRiskMonitors(tick: number): RiskMonitorSnapshot {
  const whaleScore = scoreAt(
    tick,
    1,
    28,
    38,
    Math.sin(tick / 7) * 18,
    19,
    0,
    42,
  );
  const spoofScore = scoreAt(
    tick,
    2,
    22,
    34,
    Math.cos(tick / 5) * 16,
    23,
    3,
    36,
  );
  const toxicScore = scoreAt(tick, 3, 31, 30, Math.sin(tick / 11) * 14);
  const cascadeScore = scoreAt(
    tick,
    4,
    18,
    36,
    Math.sin(tick / 9) * 22,
    29,
    5,
    48,
  );
  const skewScore = scoreAt(tick, 5, 26, 28, Math.cos(tick / 8) * 12);
  const stuffingScore = scoreAt(
    tick,
    6,
    20,
    32,
    tick % 17 > 13 ? 18 : 0,
  );
  const basisScore = scoreAt(tick, 7, 24, 30, Math.sin(tick / 13) * 15);
  const airScore = scoreAt(
    tick,
    8,
    16,
    28,
    Math.cos(tick / 6) * 20,
    31,
    2,
    55,
  );
  const sandwichScore = scoreAt(
    tick,
    9,
    24,
    34,
    Math.sin(tick / 10) * 16,
    21,
    7,
    44,
  );
  const latencyScore = scoreAt(
    tick,
    10,
    22,
    32,
    Math.cos(tick / 7) * 14,
    26,
    4,
    38,
  );
  const washScore = scoreAt(
    tick,
    11,
    18,
    28,
    Math.sin(tick / 15) * 12,
    33,
    1,
    40,
  );
  const oracleScore = scoreAt(
    tick,
    12,
    20,
    30,
    Math.cos(tick / 12) * 18,
    27,
    6,
    50,
  );

  const whaleNotional = Math.round(
    420_000 + Math.abs(liveJitter(tick, 21)) * 2_800_000 + whaleScore * 18_000,
  );
  const spoofCancelPct = clamp(12 + spoofScore * 0.72 + liveJitter(tick, 22) * 8, 0, 98);
  const toxicMarkout = -(toxicScore * 0.42 + liveJitter(tick, 23) * 4.5);
  const cascadeDepthDrop = clamp(cascadeScore * 0.55 + liveJitter(tick, 24) * 8, 0, 92);
  const skewBps = Math.round(skewScore * 0.38 + liveJitter(tick, 25) * 6);
  const stuffingCps = Math.round(40 + stuffingScore * 4.2 + liveJitter(tick, 26) * 30);
  const basisBps = Math.abs(basisScore * 0.28 + liveJitter(tick, 27) * 5);
  const airDepthPct = clamp(100 - airScore * 0.85 + liveJitter(tick, 28) * 6, 4, 100);
  const sandwichHits = Math.max(1, Math.round(sandwichScore / 12 + liveJitter(tick, 29) * 2));
  const latencyGapMs = Math.round(18 + latencyScore * 1.4 + liveJitter(tick, 30) * 22);
  const washLoops = Math.max(1, Math.round(washScore / 14 + liveJitter(tick, 31) * 3));
  const oracleDriftBps = Math.abs(oracleScore * 0.35 + liveJitter(tick, 32) * 6);

  const monitors: RiskMonitor[] = [
    {
      id: 'whale',
      label: 'Whale detector',
      blurb: 'Outsized wallet / block flow that can pin or sweep your quotes',
      score: whaleScore,
      severity: scoreToSeverity(whaleScore),
      metric: `${formatCompactUsd(whaleNotional)} cluster`,
      detail: `${venueAt(tick, 1)} · last ${Math.max(4, 60 - Math.round(whaleScore / 2))}s`,
      playbook: 'Widen near-touch · cut size · avoid leaning into the wall',
      venue: venueAt(tick, 1),
    },
    {
      id: 'spoof',
      label: 'Spoof / layering',
      blurb: 'Walls posted then yanked — fake depth that baits inventory',
      score: spoofScore,
      severity: scoreToSeverity(spoofScore),
      metric: `${spoofCancelPct.toFixed(0)}% cancel ratio`,
      detail: `Layer depth ${formatCompactUsd(180_000 + spoofScore * 9_000)}`,
      playbook: 'Ignore layered depth · quote only visible firm size',
      venue: venueAt(tick, 2),
    },
    {
      id: 'toxic',
      label: 'Toxic flow',
      blurb: 'Adverse selection — fills that mark against you after the hit',
      score: toxicScore,
      severity: scoreToSeverity(toxicScore),
      metric: `${toxicMarkout.toFixed(1)} bps markout`,
      detail: '1–5s short-horizon edge',
      playbook: 'Asymmetric widen · pause weak side · raise edge threshold',
      venue: venueAt(tick, 3),
    },
    {
      id: 'cascade',
      label: 'Momentum cascade',
      blurb: 'Dump / pump chains that thin books and trip stop cascades',
      score: cascadeScore,
      severity: scoreToSeverity(cascadeScore),
      metric: `−${cascadeDepthDrop.toFixed(0)}% book depth`,
      detail: `${venueAt(tick, 4)} · cascade window`,
      playbook: 'Reduce size · stop chasing · protect inventory with pull',
      venue: venueAt(tick, 4),
    },
    {
      id: 'skew',
      label: 'Inventory skew',
      blurb: 'Desk inventory drifting vs fair — forced to lean into toxicity',
      score: skewScore,
      severity: scoreToSeverity(skewScore),
      metric: `${skewBps >= 0 ? '+' : ''}${skewBps} bps lean`,
      detail: 'Vs mid · needs rebalance or widen',
      playbook: 'Rebalance via Makerbook / inventory swap · skew quotes',
    },
    {
      id: 'stuffing',
      label: 'Quote stuffing',
      blurb: 'Cancel floods that congest matching and degrade your latency',
      score: stuffingScore,
      severity: scoreToSeverity(stuffingScore),
      metric: `${stuffingCps}/s cancels`,
      detail: `${venueAt(tick, 6)} message bus`,
      playbook: 'Expect delayed cancels · prefer pull-all if path slows',
      venue: venueAt(tick, 6),
    },
    {
      id: 'basis',
      label: 'Cross-venue basis',
      blurb: 'Dislocation across venues — arb stress and stale hedge risk',
      score: basisScore,
      severity: scoreToSeverity(basisScore),
      metric: `${basisBps.toFixed(1)} bps spread`,
      detail: 'Max pairwise basis across live ports',
      playbook: 'Hedge on tightest venue · pause arb until basis normalizes',
    },
    {
      id: 'airpocket',
      label: 'Air pocket',
      blurb: 'Sudden depth evaporation — flash-crash / liquidity vacuum risk',
      score: airScore,
      severity: scoreToSeverity(airScore),
      metric: `${airDepthPct.toFixed(0)}% depth left`,
      detail: `${venueAt(tick, 8)} top-of-book`,
      playbook: 'Pull near-touch · arm kill if vacuum deepens',
      venue: venueAt(tick, 8),
    },
    {
      id: 'sandwich',
      label: 'MEV sandwich',
      blurb: 'Predatory front-run / back-run around your fills on shared rails',
      score: sandwichScore,
      severity: scoreToSeverity(sandwichScore),
      metric: `${sandwichHits} hit${sandwichHits === 1 ? '' : 's'} / window`,
      detail: `${venueAt(tick, 9)} · ${formatCompactUsd(90_000 + sandwichScore * 7_500)} extracted`,
      playbook: 'Tighten private path · reduce size on public mempool venues',
      venue: venueAt(tick, 9),
    },
    {
      id: 'latency',
      label: 'Latency arb',
      blurb: 'Stale mid vs faster venues — your quotes become free options',
      score: latencyScore,
      severity: scoreToSeverity(latencyScore),
      metric: `+${latencyGapMs}ms mid lag`,
      detail: `${venueAt(tick, 10)} vs fastest peer`,
      playbook: 'Widen · shorten TTL · pull if path latency spikes',
      venue: venueAt(tick, 10),
    },
    {
      id: 'wash',
      label: 'Wash / circular',
      blurb: 'Self-trading loops that fake volume and poison markouts',
      score: washScore,
      severity: scoreToSeverity(washScore),
      metric: `${washLoops} loop cluster${washLoops === 1 ? '' : 's'}`,
      detail: `${venueAt(tick, 11)} · suspect counterparties`,
      playbook: 'Ignore print volume · harden counterparty filters',
      venue: venueAt(tick, 11),
    },
    {
      id: 'oracle',
      label: 'Oracle / peg stress',
      blurb: 'Index lag or peg wobble that misprices your fair and hedges',
      score: oracleScore,
      severity: scoreToSeverity(oracleScore),
      metric: `${oracleDriftBps.toFixed(1)} bps drift`,
      detail: 'Oracle vs composite mid',
      playbook: 'Widen vs oracle · pause until peg / index stabilizes',
    },
  ];

  const alerts = buildAlerts(tick, monitors);
  const peakSeverity = peakOf(monitors.map((m) => m.severity));
  const activeThreats = monitors.filter(
    (m) => m.severity === 'elevated' || m.severity === 'critical',
  ).length;
  const threatIndex = Math.round(
    monitors.reduce((sum, m) => sum + m.score, 0) / Math.max(1, monitors.length),
  );

  return {
    monitors,
    alerts,
    peakSeverity,
    activeThreats,
    threatIndex,
    whaleNotionalUsd: whaleNotional,
  };
}

function buildAlerts(tick: number, monitors: RiskMonitor[]): RiskAlert[] {
  const hot = monitors
    .filter((m) => m.severity === 'watch' || m.severity === 'elevated' || m.severity === 'critical')
    .sort((a, b) => b.score - a.score);

  const templates: Record<
    RiskMonitorId,
    (m: RiskMonitor) => Omit<RiskAlert, 'id' | 'ageSec'>
  > = {
    whale: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'Whale cluster approaching book',
      detail: `${m.metric} on ${m.venue ?? 'plane'} — ${m.playbook}`,
      venue: m.venue ?? 'Network',
      notionalUsd: 420_000 + m.score * 22_000,
    }),
    spoof: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'Layering pattern detected',
      detail: m.playbook,
      venue: m.venue ?? 'Network',
    }),
    toxic: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'Toxic taker flow rising',
      detail: `${m.metric} — ${m.playbook}`,
      venue: m.venue ?? 'Network',
    }),
    cascade: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'Momentum cascade in progress',
      detail: `${m.metric} — ${m.playbook}`,
      venue: m.venue ?? 'Network',
    }),
    skew: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'Inventory skew outside band',
      detail: `${m.metric} — ${m.playbook}`,
      venue: 'Desk',
    }),
    stuffing: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'Cancel flood congesting path',
      detail: `${m.metric} — ${m.playbook}`,
      venue: m.venue ?? 'Network',
    }),
    basis: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'Cross-venue basis stress',
      detail: `${m.metric} — ${m.playbook}`,
      venue: 'Multi-venue',
    }),
    airpocket: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'Liquidity air pocket',
      detail: `${m.metric} — ${m.playbook}`,
      venue: m.venue ?? 'Network',
    }),
    sandwich: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'MEV sandwich pressure',
      detail: `${m.metric} — ${m.playbook}`,
      venue: m.venue ?? 'Network',
      notionalUsd: 90_000 + m.score * 7_500,
    }),
    latency: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'Stale quote / latency arb',
      detail: `${m.metric} — ${m.playbook}`,
      venue: m.venue ?? 'Network',
    }),
    wash: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'Wash / circular flow flagged',
      detail: `${m.metric} — ${m.playbook}`,
      venue: m.venue ?? 'Network',
    }),
    oracle: (m) => ({
      monitorId: m.id,
      severity: m.severity,
      title: 'Oracle / peg stress',
      detail: `${m.metric} — ${m.playbook}`,
      venue: 'Index',
    }),
  };

  return hot.slice(0, 8).map((m, i) => {
    const base = templates[m.id](m);
    return {
      ...base,
      id: `ra-${m.id}-${tick}-${i}`,
      ageSec: Math.max(2, Math.round(4 + i * 7 + Math.abs(liveJitter(tick, 50, i)) * 18)),
    };
  });
}

export function severityLabel(severity: MonitorSeverity): string {
  switch (severity) {
    case 'critical':
      return 'Critical';
    case 'elevated':
      return 'Elevated';
    case 'watch':
      return 'Watch';
    default:
      return 'Clear';
  }
}
