import type {
  NetworkProvider,
  ProviderAction,
  ProviderMonitorState,
  ProviderSignal,
  ProviderStatus,
} from './types';

export const PROVIDER_STORAGE_KEY = 'opfico.lm.providers.v1';

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
}

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

function minutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

export function emptyProviderState(): ProviderMonitorState {
  return { providers: [], updatedAt: new Date().toISOString() };
}

export function seedProviderState(): ProviderMonitorState {
  const providers: NetworkProvider[] = [
    {
      id: 'prov_signalforge',
      name: 'SignalForge',
      region: 'US-East',
      desk: 'Election / macro',
      status: 'flagged',
      riskScore: 86,
      fillSharePct: 18,
      volume24hUsd: 420_000,
      linkedRequestIds: [],
      lastSeenAt: minutesAgo(4),
      enforcement: 'flagged',
      note: 'Repeated cancel/replace bursts on thin Yes books.',
      signals: [
        {
          id: 'sig_sf_1',
          kind: 'cancel_churn',
          severity: 'critical',
          title: 'Cancel churn 14× SLA',
          detail:
            '14× cancel/replace rate vs peer median on US election cluster during open window.',
          at: minutesAgo(12),
          marketTitle: 'US election cluster',
        },
        {
          id: 'sig_sf_2',
          kind: 'spoofing',
          severity: 'high',
          title: 'Layered spoof pattern',
          detail: 'Transient depth placed ≥3 levels then pulled within 180ms before mid move.',
          at: minutesAgo(38),
          marketTitle: 'Fed path Nov',
        },
        {
          id: 'sig_sf_3',
          kind: 'offline',
          severity: 'watch',
          title: 'Heartbeat gap',
          detail: 'Provider feed dropped 47s; resumed with stale quotes.',
          at: hoursAgo(2),
        },
      ],
    },
    {
      id: 'prov_orbit',
      name: 'Orbit Capital',
      region: 'EU-West',
      desk: 'Crypto / ETF',
      status: 'watch',
      riskScore: 64,
      fillSharePct: 11,
      volume24hUsd: 280_000,
      linkedRequestIds: [],
      lastSeenAt: minutesAgo(9),
      enforcement: 'none',
      signals: [
        {
          id: 'sig_or_1',
          kind: 'fill_poison',
          severity: 'high',
          title: 'Adverse fill skew',
          detail: 'Fill prices systematically 2.1¢ worse than contemporaneous mid on BTC ETF flow.',
          at: minutesAgo(55),
          marketTitle: 'BTC ETF flow',
        },
        {
          id: 'sig_or_2',
          kind: 'latency_abuse',
          severity: 'watch',
          title: 'Latency arb window',
          detail: 'Quotes lag venue mid by 220–310ms then snap — consistent with latency scoop.',
          at: hoursAgo(3),
        },
      ],
    },
    {
      id: 'prov_apex',
      name: 'Apex Liquidity',
      region: 'APAC-South',
      desk: 'FX / rates',
      status: 'watch',
      riskScore: 58,
      fillSharePct: 9,
      volume24hUsd: 195_000,
      linkedRequestIds: [],
      lastSeenAt: minutesAgo(16),
      enforcement: 'none',
      signals: [
        {
          id: 'sig_ax_1',
          kind: 'region_hop',
          severity: 'watch',
          title: 'Region hop without KYC refresh',
          detail: 'Egress ASN flipped APAC → EU twice in 6h without desk attestation.',
          at: hoursAgo(5),
        },
        {
          id: 'sig_ax_2',
          kind: 'quote_stuffing',
          severity: 'info',
          title: 'Quote stuffing spike',
          detail: 'Message rate 4.2× baseline for 90s; no lasting depth contribution.',
          at: hoursAgo(8),
        },
      ],
    },
    {
      id: 'prov_north',
      name: 'Northline Desk',
      region: 'US-Central',
      desk: 'Sports / event',
      status: 'active',
      riskScore: 22,
      fillSharePct: 14,
      volume24hUsd: 510_000,
      linkedRequestIds: [],
      lastSeenAt: minutesAgo(1),
      enforcement: 'none',
      signals: [
        {
          id: 'sig_nl_1',
          kind: 'offline',
          severity: 'info',
          title: 'Healthy reconnect',
          detail: 'Single reconnect after planned maintenance; quotes within SLA.',
          at: hoursAgo(12),
        },
      ],
    },
    {
      id: 'prov-horizon-lp',
      name: 'Horizon LP Desk',
      region: 'EU',
      desk: 'Core MM',
      status: 'active',
      riskScore: 22,
      fillSharePct: 12,
      volume24hUsd: 360_000,
      linkedRequestIds: [],
      lastSeenAt: minutesAgo(2),
      enforcement: 'none',
      note: 'Liquidity Protocol demo maker — sandbox wallet LiquidityProvider.eth',
      signals: [
        {
          id: 'sig_hz_1',
          kind: 'offline',
          severity: 'info',
          title: 'Protocol desk online',
          detail: 'Provisioner connected via Liquidity Protocol demo bus.',
          at: minutesAgo(2),
        },
      ],
    },
    {
      id: 'prov-apex-mm',
      name: 'Apex Market Making',
      region: 'US',
      desk: 'Crypto',
      status: 'active',
      riskScore: 38,
      fillSharePct: 8,
      volume24hUsd: 210_000,
      linkedRequestIds: [],
      lastSeenAt: minutesAgo(5),
      enforcement: 'none',
      signals: [],
    },
    {
      id: 'prov_harbor',
      name: 'Harbor Markets',
      region: 'EU-North',
      desk: 'Macro',
      status: 'paused',
      riskScore: 71,
      fillSharePct: 0,
      volume24hUsd: 42_000,
      linkedRequestIds: [],
      lastSeenAt: hoursAgo(6),
      enforcement: 'paused',
      note: 'Paused pending Lab review of wash-trade suspicion.',
      signals: [
        {
          id: 'sig_hb_1',
          kind: 'wash',
          severity: 'critical',
          title: 'Suspected wash loop',
          detail: 'Self-crossing pattern across two child keys with correlated cancels.',
          at: hoursAgo(7),
          marketTitle: 'CPI print basket',
        },
      ],
    },
  ];

  return { providers, updatedAt: new Date().toISOString() };
}

export function loadProviders(): ProviderMonitorState {
  try {
    const raw = window.localStorage.getItem(PROVIDER_STORAGE_KEY);
    if (!raw) return seedProviderState();
    const parsed = JSON.parse(raw) as ProviderMonitorState;
    if (!Array.isArray(parsed.providers) || parsed.providers.length === 0) {
      return seedProviderState();
    }
    const seed = seedProviderState().providers;
    const byId = new Map(parsed.providers.map((p) => [p.id, p]));
    for (const p of seed) {
      if (!byId.has(p.id)) byId.set(p.id, p);
    }
    return {
      providers: [...byId.values()],
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return seedProviderState();
  }
}

export function persistProviders(state: ProviderMonitorState) {
  try {
    window.localStorage.setItem(PROVIDER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function riskTone(score: number): 'ok' | 'watch' | 'critical' {
  if (score >= 75) return 'critical';
  if (score >= 50) return 'watch';
  return 'ok';
}

export function statusPill(status: ProviderStatus) {
  if (status === 'active') return 'lm-pill--live';
  if (status === 'watch') return 'lm-pill--watch';
  if (status === 'flagged') return 'lm-pill--danger';
  if (status === 'paused') return 'lm-pill--draft';
  if (status === 'banned') return 'lm-pill--danger';
  return 'lm-pill--draft';
}

export function signalLabel(kind: ProviderSignal['kind']) {
  const map: Record<ProviderSignal['kind'], string> = {
    spoofing: 'Spoofing',
    wash: 'Wash trade',
    cancel_churn: 'Cancel churn',
    latency_abuse: 'Latency abuse',
    fill_poison: 'Fill poison',
    identity_mismatch: 'Identity mismatch',
    region_hop: 'Region hop',
    quote_stuffing: 'Quote stuffing',
    offline: 'Offline / gap',
  };
  return map[kind];
}

export function formatProviderUsd(value: number) {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${Math.round(value / 1_000)}K`;
  return `$${value}`;
}

export function watchedProviders(state: ProviderMonitorState) {
  return state.providers
    .filter((p) => p.status !== 'active' || p.riskScore >= 50)
    .sort((a, b) => b.riskScore - a.riskScore);
}

/** Providers still allowed to fill Force slots / advance Requestbook interest. */
export function eligibleProviders(state: ProviderMonitorState) {
  return state.providers.filter((p) => p.status !== 'paused' && p.status !== 'banned');
}

export function criticalProviderCount(state: ProviderMonitorState) {
  return state.providers.filter(
    (p) =>
      p.status === 'flagged' ||
      p.status === 'banned' ||
      p.riskScore >= 75 ||
      p.signals.some((s) => s.severity === 'critical'),
  ).length;
}

function appendSignal(
  provider: NetworkProvider,
  signal: Omit<ProviderSignal, 'id' | 'at'> & { at?: string },
): NetworkProvider {
  return {
    ...provider,
    signals: [
      {
        id: uid('sig'),
        at: signal.at ?? new Date().toISOString(),
        kind: signal.kind,
        severity: signal.severity,
        title: signal.title,
        detail: signal.detail,
        marketTitle: signal.marketTitle,
        requestId: signal.requestId,
      },
      ...provider.signals,
    ].slice(0, 12),
    lastSeenAt: new Date().toISOString(),
  };
}

/** Apply desk enforcement action against a provider. */
export function applyProviderAction(
  state: ProviderMonitorState,
  providerId: string,
  action: ProviderAction,
  note?: string,
): ProviderMonitorState {
  const providers = state.providers.map((provider) => {
    if (provider.id !== providerId) return provider;

    let next: NetworkProvider = { ...provider };
    const stamp = note?.trim();

    switch (action) {
      case 'watch':
        next = {
          ...next,
          status: 'watch',
          enforcement: 'none',
          riskScore: Math.max(next.riskScore, 52),
          note: stamp || next.note,
        };
        next = appendSignal(next, {
          kind: 'identity_mismatch',
          severity: 'watch',
          title: 'Desk elevated to watch',
          detail: stamp || 'Operator placed provider on heightened monitoring.',
        });
        break;
      case 'flag':
        next = {
          ...next,
          status: 'flagged',
          enforcement: 'flagged',
          riskScore: Math.min(99, Math.max(next.riskScore, 78)),
          note: stamp || next.note,
        };
        next = appendSignal(next, {
          kind: 'spoofing',
          severity: 'high',
          title: 'Provider flagged by desk',
          detail: stamp || 'Flagged for malicious or adverse liquidity behavior.',
        });
        break;
      case 'pause':
        next = {
          ...next,
          status: 'paused',
          enforcement: 'paused',
          fillSharePct: 0,
          riskScore: Math.min(99, Math.max(next.riskScore, 70)),
          note: stamp || 'Fills paused — quotes rejected at Force gate.',
        };
        next = appendSignal(next, {
          kind: 'fill_poison',
          severity: 'critical',
          title: 'Fills paused',
          detail:
            stamp ||
            'Provider capacity removed from Force assignments until Lab clears the case.',
        });
        break;
      case 'ban':
        next = {
          ...next,
          status: 'banned',
          enforcement: 'banned',
          fillSharePct: 0,
          volume24hUsd: 0,
          riskScore: 99,
          note: stamp || 'Banned from Liquidity Protocol connectivity.',
        };
        next = appendSignal(next, {
          kind: 'wash',
          severity: 'critical',
          title: 'Provider banned',
          detail:
            stamp ||
            'Hard ban: routing, Force slots, and Requestbook interest blocked.',
        });
        break;
      case 'reinstate':
        next = {
          ...next,
          status: 'active',
          enforcement: 'reinstated',
          riskScore: Math.min(35, next.riskScore),
          fillSharePct: Math.max(4, next.fillSharePct || 6),
          note: stamp || 'Reinstated after desk review.',
        };
        next = appendSignal(next, {
          kind: 'offline',
          severity: 'info',
          title: 'Provider reinstated',
          detail: stamp || 'Cleared for Force capacity and Requestbook fills.',
        });
        break;
      default:
        break;
    }

    return next;
  });

  return { providers, updatedAt: new Date().toISOString() };
}

/** Light liveliness: nudge risk scores / lastSeen for watched providers. */
export function tickProviderMonitor(
  state: ProviderMonitorState,
  tick: number,
): ProviderMonitorState {
  if (state.providers.length === 0) return state;
  const providers = state.providers.map((provider, index) => {
    if (provider.status === 'banned') return provider;
    const wobble = ((tick + index * 3) % 5) - 2;
    const riskScore =
      provider.status === 'active'
        ? provider.riskScore
        : Math.max(8, Math.min(99, provider.riskScore + wobble));
    return {
      ...provider,
      riskScore,
      lastSeenAt:
        provider.status === 'paused' ? provider.lastSeenAt : new Date().toISOString(),
    };
  });
  return { ...state, providers, updatedAt: new Date().toISOString() };
}

export function actionLabel(action: ProviderAction) {
  const map: Record<ProviderAction, string> = {
    watch: 'Elevate watch',
    flag: 'Flag provider',
    pause: 'Pause fills',
    ban: 'Ban provider',
    reinstate: 'Reinstate',
  };
  return map[action];
}

export function actionDetail(action: ProviderAction, name: string) {
  const map: Record<ProviderAction, string> = {
    watch: `${name} is on heightened monitoring across Force and Lab.`,
    flag: `${name} flagged — Force will deprioritize new slots.`,
    pause: `${name} fills paused at the Force gate until review clears.`,
    ban: `${name} banned from Liquidity Protocol connectivity.`,
    reinstate: `${name} reinstated for Force capacity and Requestbook interest.`,
  };
  return map[action];
}
