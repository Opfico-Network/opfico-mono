import {
  advanceMakerProgress,
  canProviderSeeOffer,
  envelope,
  formatUsd,
  providerForWallet,
  seedAutomata,
  seedMakerBots,
  seedMakerProgress,
  seedProtocolOffers,
  seedRouters,
  seedVenuePorts,
  maskSecret,
  type AutomataRunLog,
  type AutomataWorkflow,
  type ExecutionMetrics,
  type MakerBot,
  type MakerProgress,
  type PortConnectInput,
  type PortConnection,
  type ProtocolAllocation,
  type ProtocolClaim,
  type ProtocolClearance,
  type ProtocolExposure,
  type DeskRiskControls,
  type DeskRiskState,
  type ProtocolOffer,
  type ProtocolPosition,
  type ProtocolQuote,
  type ProtocolRouter,
  type ProtocolTrade,
  type ProtocolWallet,
  type ProviderIdentity,
  type VenuePort,
  type DemoEvent,
} from '@opfico/liquidity-domain';
import { getProtocolBus, makeEvent, publishProtocol } from './bus';
import { PROTOCOL_STORE_KEY } from './keys';

export type DeskActivity = {
  id: string;
  at: string;
  kind: string;
  title: string;
  detail: string;
  amountUsd?: number;
};

export type ProtocolDeskState = {
  offers: ProtocolOffer[];
  offersFromManager: boolean;
  ports: VenuePort[];
  routers: ProtocolRouter[];
  activeRouterId: string;
  progress: MakerProgress;
  bots: MakerBot[];
  automata: AutomataWorkflow[];
  automataLog: AutomataRunLog[];
  positions: ProtocolPosition[];
  allocations: ProtocolAllocation[];
  quotes: ProtocolQuote[];
  trades: ProtocolTrade[];
  claims: ProtocolClaim[];
  clearance: ProtocolClearance | null;
  wallet: ProtocolWallet;
  activity: DeskActivity[];
  provider: ProviderIdentity;
  risk: DeskRiskState;
  updatedAt: string;
};

export const DEFAULT_DESK_RISK_CONTROLS: DeskRiskControls = {
  killSwitch: false,
  maxNotionalPerQuoteUsd: 25_000,
  maxOpenQuotes: 12,
  maxUtilizationPct: 85,
  maxConcentrationPct: 55,
  maxDailyLossUsd: 15_000,
  maxCommitUsd: 150_000,
  maxPerMarketCapacityUsd: 100_000,
  blockBreachedQuotes: true,
  autoPauseOnUtilBreach: true,
};

export function defaultDeskRisk(): DeskRiskState {
  return {
    controls: { ...DEFAULT_DESK_RISK_CONTROLS },
    sessionPnlUsd: 0,
  };
}

const emptyWallet = (): ProtocolWallet => ({
  availableUsd: 750_000,
  allocatedUsd: 0,
  claimableUsd: 0,
  pendingUsd: 0,
  withdrawnUsd: 0,
});

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
}

function now() {
  return new Date().toISOString();
}

function withPortDemand(ports: VenuePort[], offers: ProtocolOffer[]): VenuePort[] {
  return ports.map((p) => ({
    ...p,
    openDemand: offers.filter((o) => o.venueId === p.id && o.live).length,
  }));
}

export function createInitialState(accountName: string): ProtocolDeskState {
  const provider = providerForWallet(accountName);
  const offers = seedProtocolOffers();
  const ports = withPortDemand(seedVenuePorts(), offers);
  const routers = seedRouters('router-standard');
  return {
    offers,
    offersFromManager: false,
    ports,
    routers,
    activeRouterId: 'router-standard',
    progress: seedMakerProgress({ xp: 40, venuesTouched: ports.filter((p) => p.status === 'connected').length }),
    bots: seedMakerBots(),
    automata: seedAutomata(),
    automataLog: [],
    positions: [],
    allocations: [],
    quotes: [],
    trades: [],
    claims: [],
    clearance: {
      providerId: provider.id,
      status: 'pending',
      owedUsd: 0,
      reason: 'Awaiting Manager Clearing sync',
      holdOnFlagged: false,
      updatedAt: now(),
    },
    wallet: emptyWallet(),
    activity: [
      {
        id: uid('act'),
        at: now(),
        kind: 'session',
        title: 'Desk unlocked',
        detail: `Wallet bound as ${provider.name} · Standard Router live · ${ports.filter((p) => p.status === 'connected').length} ports`,
      },
    ],
    provider,
    risk: defaultDeskRisk(),
    updatedAt: now(),
  };
}

/** Re-seed when cached offers predate multi-type contract samples. */
function offersNeedContractReseed(offers: ProtocolOffer[] | undefined): boolean {
  if (!Array.isArray(offers) || offers.length < 80) return true;
  let typed = 0;
  let nonBinary = 0;
  for (const offer of offers) {
    for (const market of offer.markets ?? []) {
      if (market.contractType) typed += 1;
      if (market.contractType && market.contractType !== 'binary') nonBinary += 1;
    }
  }
  return typed === 0 || nonBinary === 0;
}

/** Re-seed when pathway specials (private RFQ, co-MM, fund, swap) are missing. */
function offersNeedPathwayReseed(offers: ProtocolOffer[] | undefined): boolean {
  if (!Array.isArray(offers) || offers.length < 80) return true;
  const seen = new Set<string>();
  for (const offer of offers) {
    if (offer.pathway) seen.add(offer.pathway);
    else if (offer.kind === 'mandate') seen.add('co_mm_mandate');
    else if (offer.kind === 'fund') seen.add('managed_fund');
    else if (offer.kind === 'swap') seen.add('inventory_swap');
  }
  return !(
    seen.has('private_rfq') &&
    seen.has('co_mm_mandate') &&
    seen.has('managed_fund') &&
    seen.has('inventory_swap')
  );
}

function offersNeedReseed(offers: ProtocolOffer[] | undefined): boolean {
  return offersNeedContractReseed(offers) || offersNeedPathwayReseed(offers);
}

export function loadDeskState(accountName: string): ProtocolDeskState {
  try {
    const raw = localStorage.getItem(PROTOCOL_STORE_KEY);
    if (!raw) return createInitialState(accountName);
    const parsed = JSON.parse(raw) as ProtocolDeskState;
    const provider = providerForWallet(accountName);
    const fresh = createInitialState(accountName);
    const offers = offersNeedReseed(parsed.offers) ? fresh.offers : parsed.offers;
    const ports = withPortDemand(
      Array.isArray(parsed.ports) &&
        parsed.ports.length &&
        parsed.ports.every((p) => p.connectionSpec?.authMethods?.length)
        ? parsed.ports
        : fresh.ports,
      offers,
    );
    return {
      ...fresh,
      ...parsed,
      provider,
      offers,
      ports,
      routers:
        Array.isArray(parsed.routers) && parsed.routers.length
          ? parsed.routers
          : fresh.routers,
      activeRouterId: parsed.activeRouterId ?? fresh.activeRouterId,
      progress: parsed.progress ?? fresh.progress,
      bots: Array.isArray(parsed.bots) && parsed.bots.length ? parsed.bots : fresh.bots,
      automata:
        Array.isArray(parsed.automata) && parsed.automata.length
          ? parsed.automata
          : fresh.automata,
      automataLog: Array.isArray(parsed.automataLog) ? parsed.automataLog.slice(0, 40) : [],
      wallet: parsed.wallet ?? emptyWallet(),
      activity: Array.isArray(parsed.activity) ? parsed.activity.slice(0, 80) : [],
      risk: mergeDeskRisk(parsed.risk),
    };
  } catch {
    return createInitialState(accountName);
  }
}

function mergeDeskRisk(raw: DeskRiskState | undefined): DeskRiskState {
  const base = defaultDeskRisk();
  if (!raw || typeof raw !== 'object') return base;
  return {
    controls: { ...base.controls, ...(raw.controls ?? {}) },
    sessionPnlUsd: typeof raw.sessionPnlUsd === 'number' ? raw.sessionPnlUsd : 0,
    lastHaltReason: raw.lastHaltReason,
    haltedAt: raw.haltedAt,
  };
}

export function persistDeskState(state: ProtocolDeskState) {
  try {
    localStorage.setItem(PROTOCOL_STORE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function pushActivity(
  state: ProtocolDeskState,
  entry: Omit<DeskActivity, 'id' | 'at'> & { at?: string },
): ProtocolDeskState {
  return {
    ...state,
    activity: [
      { id: uid('act'), at: entry.at ?? now(), ...entry },
      ...state.activity,
    ].slice(0, 80),
    updatedAt: now(),
  };
}

export function visibleOffers(state: ProtocolDeskState): ProtocolOffer[] {
  const connected = new Set(
    state.ports.filter((p) => p.status === 'connected').map((p) => p.id),
  );
  return state.offers.filter((o) => canProviderSeeOffer(o, state.provider, connected));
}

export function connectedVenueIds(state: ProtocolDeskState): string[] {
  return state.ports.filter((p) => p.status === 'connected').map((p) => p.id);
}

export function connectPort(
  state: ProtocolDeskState,
  venueId: string,
  input?: PortConnectInput,
): ProtocolDeskState {
  const existing = state.ports.find((p) => p.id === venueId);
  if (!existing) return state;

  let connection: PortConnection | undefined = existing.connection;
  if (input) {
    const spec = existing.connectionSpec;
    const method = spec.authMethods.find((m) => m.id === input.authMethod);
    if (!method) return state;
    for (const field of method.fields.filter((f) => f.required)) {
      const val = input.fields[field.id]?.trim();
      if (!val) return state;
      if (field.id === 'kycAttest' && /pending/i.test(val)) return state;
      if (field.kind === 'wallet' && !/^0x[a-fA-F0-9]{6,}/.test(val) && val.length < 8) {
        return state;
      }
    }
    const apiKey = input.fields.apiKey || input.fields.memberId || input.fields.walletAddress || 'key';
    connection = {
      authMethod: input.authMethod,
      scopes: input.scopes.length
        ? input.scopes
        : spec.capabilities.filter((c) => c.required).map((c) => c.scope),
      apiKeyMasked: maskSecret(apiKey),
      fields: Object.fromEntries(
        Object.entries(input.fields).map(([k, v]) => [
          k,
          /secret|signature|token|password|private/i.test(k) ? maskSecret(v) : v,
        ]),
      ),
      verifiedAt: now(),
      handshakeLatencyMs: input.handshakeLatencyMs ?? existing.latencyMs,
      memberId: input.fields.memberId,
      walletAddress: input.fields.walletAddress,
    };
  } else if (!connection) {
    // Legacy one-click — still require going through wizard in UI; keep for safety
    connection = {
      authMethod: existing.connectionSpec.defaultAuthMethod,
      scopes: existing.connectionSpec.capabilities.filter((c) => c.required).map((c) => c.scope),
      apiKeyMasked: maskSecret(`demo_${venueId}`),
      fields: {},
      verifiedAt: now(),
      handshakeLatencyMs: existing.latencyMs,
    };
  }

  const ports = state.ports.map((p) =>
    p.id === venueId
      ? {
          ...p,
          status: 'connected' as const,
          connectedAt: now(),
          connection,
        }
      : p,
  );
  const venue = ports.find((p) => p.id === venueId);
  const connectedCount = ports.filter((p) => p.status === 'connected').length;
  const progress = advanceMakerProgress(state.progress, {
    kind: 'port',
    venuesConnected: connectedCount,
  });
  return pushActivity(
    {
      ...state,
      ports: withPortDemand(ports, state.offers),
      progress,
      updatedAt: now(),
    },
    {
      kind: 'port',
      title: `Port authenticated · ${venue?.shortName ?? venueId}`,
      detail: `${connection.authMethod} · ${connection.scopes.length} scopes · ${connection.apiKeyMasked} · via ${state.activeRouterId}`,
    },
  );
}

export function disconnectPort(state: ProtocolDeskState, venueId: string): ProtocolDeskState {
  const connectedCount = state.ports.filter((p) => p.status === 'connected').length;
  if (connectedCount <= 1 && state.ports.some((p) => p.id === venueId && p.status === 'connected')) {
    return state; // keep at least one port for demo usability
  }
  const ports = state.ports.map((p) =>
    p.id === venueId
      ? {
          ...p,
          status: 'available' as const,
          connectedAt: undefined,
          connection: undefined,
        }
      : p,
  );
  const venue = ports.find((p) => p.id === venueId);
  return pushActivity(
    {
      ...state,
      ports: withPortDemand(ports, state.offers),
      updatedAt: now(),
    },
    {
      kind: 'port',
      title: `Port disconnected · ${venue?.shortName ?? venueId}`,
      detail: 'Makerbook listings from this venue are hidden until reconnect.',
    },
  );
}

/** Attach an unlocked router; private/upcoming stay locked. */
export function selectRouter(state: ProtocolDeskState, routerId: string): ProtocolDeskState {
  const target = state.routers.find((r) => r.id === routerId);
  if (!target || target.status === 'locked' || target.upcoming) return state;
  if (target.id === 'router-prime' && state.progress.rankId !== 'prime' && state.progress.rankId !== 'agency' && state.progress.rankId !== 'factory') {
    return pushActivity(state, {
      kind: 'router',
      title: 'Prime Router locked',
      detail: 'Reach Prime rank to activate priority lanes.',
    });
  }
  const routers = state.routers.map((r) => {
    if (r.status === 'locked') return r;
    if (r.id === routerId) return { ...r, status: 'active' as const };
    if (r.tier === 'standard') return { ...r, status: 'available' as const };
    return r;
  });
  return pushActivity(
    {
      ...state,
      routers,
      activeRouterId: routerId,
      updatedAt: now(),
    },
    {
      kind: 'router',
      title: `Router attached · ${target.shortName}`,
      detail: `Port → ${target.name} → venue execution (${target.latencyMs}ms / ${target.throughputTps} tps)`,
    },
  );
}

/** Realtime execution surface — liquidity, efficiency, performance via active router. */
export function computeExecutionMetrics(state: ProtocolDeskState): ExecutionMetrics {
  const openPositions = state.positions.filter((p) => p.status !== 'closed');
  const liquidityProvidedUsd = openPositions.reduce((s, p) => s + p.capacityUsd, 0);
  const volumeTradedUsd = state.trades.reduce((s, t) => s + t.notionalUsd, 0);
  const filledUsd = openPositions.reduce((s, p) => s + p.filledUsd, 0);
  const fillEfficiencyPct =
    liquidityProvidedUsd > 0 ? Math.min(100, (filledUsd / liquidityProvidedUsd) * 100) : 0;
  const live = state.quotes.filter((q) => q.status === 'live').length;
  const breached = state.quotes.filter((q) => q.status === 'breached').length;
  const filledQ = state.quotes.filter((q) => q.status === 'filled').length;
  const quoteDenom = live + breached + filledQ || 1;
  const quoteUptimePct = Math.max(0, Math.min(100, ((live + filledQ) / quoteDenom) * 100));
  const router = state.routers.find((r) => r.id === state.activeRouterId);
  const avgLatencyMs =
    state.trades.length > 0
      ? Math.round(
          state.trades.reduce((s, t) => s + (t.latencyMs ?? router?.latencyMs ?? 48), 0) /
            state.trades.length,
        )
      : router?.latencyMs ?? 48;
  const spreadCaptureBps =
    state.quotes.filter((q) => q.status === 'filled' || q.status === 'live').length > 0
      ? Math.round(
          state.quotes
            .filter((q) => q.status === 'filled' || q.status === 'live')
            .reduce((s, q) => s + q.spreadBps, 0) /
            Math.max(
              1,
              state.quotes.filter((q) => q.status === 'filled' || q.status === 'live').length,
            ),
        )
      : 0;
  const performanceScore = Math.round(
    Math.min(
      100,
      fillEfficiencyPct * 0.35 +
        quoteUptimePct * 0.25 +
        Math.min(100, (volumeTradedUsd / Math.max(liquidityProvidedUsd || 1, 1)) * 100) * 0.2 +
        Math.max(0, 100 - avgLatencyMs) * 0.1 +
        Math.min(20, state.progress.xp / 50),
    ),
  );
  return {
    liquidityProvidedUsd,
    volumeTradedUsd,
    fillEfficiencyPct,
    quoteUptimePct,
    avgLatencyMs,
    performanceScore,
    spreadCaptureBps,
    activeQuotes: live,
    fillsSession: state.trades.length,
    portsLive: state.ports.filter((p) => p.status === 'connected').length,
  };
}

export function computeExposure(state: ProtocolDeskState): ProtocolExposure {
  const byMarketMap = new Map<
    string,
    { marketId: string; title: string; capacityUsd: number; filledUsd: number }
  >();
  for (const pos of state.positions.filter((p) => p.status !== 'closed')) {
    const offer = state.offers.find((o) => o.requestId === pos.offerId);
    for (const mid of pos.marketIds) {
      const m = offer?.markets.find((x) => x.id === mid);
      const cur = byMarketMap.get(mid) ?? {
        marketId: mid,
        title: m?.title ?? mid,
        capacityUsd: 0,
        filledUsd: 0,
      };
      const share = pos.marketIds.length || 1;
      cur.capacityUsd += pos.capacityUsd / share;
      cur.filledUsd += pos.filledUsd / share;
      byMarketMap.set(mid, cur);
    }
  }
  const byMarket = [...byMarketMap.values()];
  const totalCapacityUsd = state.positions.reduce((s, p) => s + p.capacityUsd, 0);
  const totalFilledUsd = state.positions.reduce((s, p) => s + p.filledUsd, 0);
  const top = byMarket.reduce((m, x) => Math.max(m, x.capacityUsd), 0);
  const breachCount = state.quotes.filter((q) => q.status === 'breached').length;
  return {
    providerId: state.provider.id,
    totalCapacityUsd,
    totalFilledUsd,
    byMarket,
    utilizationPct: totalCapacityUsd > 0 ? (totalFilledUsd / totalCapacityUsd) * 100 : 0,
    concentrationPct: totalCapacityUsd > 0 ? (top / totalCapacityUsd) * 100 : 0,
    slaUptimePct: Math.max(88, 99 - breachCount * 2),
    breachCount,
  };
}

export type RiskGateKind = 'commit' | 'quote' | 'fill';

export type RiskGateResult = {
  ok: boolean;
  reason?: string;
  /** Clipped size when quote exceeds max notional */
  sizeUsd?: number;
};

/** Pre-trade / pre-fill risk gate used by commit, quote, and fill paths. */
export function evaluateRiskGate(
  state: ProtocolDeskState,
  kind: RiskGateKind,
  input?: {
    capacityUsd?: number;
    sizeUsd?: number;
    marketIds?: string[];
    spreadBps?: number;
    maxSpreadBps?: number;
    minQuoteSize?: number;
  },
): RiskGateResult {
  const c = state.risk?.controls ?? DEFAULT_DESK_RISK_CONTROLS;
  const exposure = computeExposure(state);
  const sessionLoss = Math.max(0, -(state.risk?.sessionPnlUsd ?? 0));

  if (c.killSwitch) {
    return {
      ok: false,
      reason: state.risk.lastHaltReason ?? 'Kill switch armed — execution halted',
    };
  }
  if (sessionLoss >= c.maxDailyLossUsd) {
    return {
      ok: false,
      reason: `Session loss ${formatUsd(sessionLoss)} hit daily loss cap ${formatUsd(c.maxDailyLossUsd)}`,
    };
  }

  if (kind === 'commit') {
    const cap = input?.capacityUsd ?? 0;
    if (cap > c.maxCommitUsd) {
      return {
        ok: false,
        reason: `Commit ${formatUsd(cap)} exceeds max commit ${formatUsd(c.maxCommitUsd)}`,
      };
    }
    const marketIds = input?.marketIds?.length ? input.marketIds : [];
    for (const mid of marketIds) {
      const existing =
        exposure.byMarket.find((m) => m.marketId === mid)?.capacityUsd ?? 0;
      const add = cap / Math.max(1, marketIds.length);
      if (existing + add > c.maxPerMarketCapacityUsd) {
        return {
          ok: false,
          reason: `Market capacity would exceed ${formatUsd(c.maxPerMarketCapacityUsd)}`,
        };
      }
    }
    const nextCap = exposure.totalCapacityUsd + cap;
    if (marketIds.length === 1 && nextCap > 0) {
      const mid = marketIds[0];
      const existing =
        exposure.byMarket.find((m) => m.marketId === mid)?.capacityUsd ?? 0;
      const conc = ((existing + cap) / nextCap) * 100;
      if (conc > c.maxConcentrationPct && nextCap > cap) {
        return {
          ok: false,
          reason: `Concentration would reach ${conc.toFixed(0)}% (cap ${c.maxConcentrationPct}%)`,
        };
      }
    }
    return { ok: true };
  }

  if (kind === 'quote') {
    const live = state.quotes.filter((q) => q.status === 'live' || q.status === 'breached').length;
    if (live >= c.maxOpenQuotes) {
      return {
        ok: false,
        reason: `Open quote cap reached (${c.maxOpenQuotes})`,
      };
    }
    if (exposure.utilizationPct >= c.maxUtilizationPct) {
      return {
        ok: false,
        reason: `Utilization ${exposure.utilizationPct.toFixed(0)}% at/above desk band ${c.maxUtilizationPct}%`,
      };
    }
    if (exposure.concentrationPct > c.maxConcentrationPct) {
      return {
        ok: false,
        reason: `Concentration ${exposure.concentrationPct.toFixed(0)}% above ${c.maxConcentrationPct}%`,
      };
    }
    let size = input?.sizeUsd ?? 0;
    if (size > c.maxNotionalPerQuoteUsd) {
      size = c.maxNotionalPerQuoteUsd;
    }
    const maxSpread = input?.maxSpreadBps ?? Infinity;
    const minSize = input?.minQuoteSize ?? 0;
    const spread = input?.spreadBps ?? 0;
    const wouldBreach = spread > maxSpread || size < minSize;
    if (wouldBreach && c.blockBreachedQuotes) {
      return {
        ok: false,
        reason:
          spread > maxSpread
            ? `Spread ${spread} bps exceeds listing max ${maxSpread} bps`
            : `Size below listing minimum ${formatUsd(minSize)}`,
      };
    }
    return { ok: true, sizeUsd: size };
  }

  // fill
  if (exposure.utilizationPct >= c.maxUtilizationPct && c.autoPauseOnUtilBreach) {
    return {
      ok: false,
      reason: `Utilization band ${c.maxUtilizationPct}% — fills paused until capital freed`,
    };
  }
  return { ok: true };
}

export function updateDeskRiskControls(
  state: ProtocolDeskState,
  patch: Partial<DeskRiskControls>,
  opts?: { haltReason?: string },
): ProtocolDeskState {
  const controls = { ...state.risk.controls, ...patch };
  const arming = controls.killSwitch && !state.risk.controls.killSwitch;
  const clearing = !controls.killSwitch && state.risk.controls.killSwitch;
  let next: ProtocolDeskState = {
    ...state,
    risk: {
      ...state.risk,
      controls,
      ...(arming
        ? {
            lastHaltReason: opts?.haltReason ?? 'Kill switch armed from Risk desk',
            haltedAt: now(),
          }
        : clearing
          ? { lastHaltReason: undefined, haltedAt: undefined }
          : {}),
    },
    updatedAt: now(),
  };

  if (arming) {
    next = cancelAllLiveQuotes(next, next.risk.lastHaltReason ?? 'Kill switch armed', {
      silent: true,
    });
  }

  return pushActivity(next, {
    kind: 'risk',
    title: arming ? 'Kill switch armed' : clearing ? 'Kill switch cleared' : 'Risk controls updated',
    detail: summarizeRiskPatch(patch, controls),
  });
}

export function setKillSwitch(
  state: ProtocolDeskState,
  armed: boolean,
  reason?: string,
): ProtocolDeskState {
  return updateDeskRiskControls(state, { killSwitch: armed }, { haltReason: reason });
}

export function cancelAllLiveQuotes(
  state: ProtocolDeskState,
  reason = 'Desk risk halt',
  opts?: { silent?: boolean },
): ProtocolDeskState {
  const live = state.quotes.filter((q) => q.status === 'live' || q.status === 'breached').length;
  const next: ProtocolDeskState = {
    ...state,
    quotes:
      live > 0
        ? state.quotes.map((q) =>
            q.status === 'live' || q.status === 'breached'
              ? { ...q, status: 'cancelled' as const }
              : q,
          )
        : state.quotes,
    risk: {
      ...state.risk,
      lastHaltReason: reason,
      haltedAt: now(),
    },
    updatedAt: now(),
  };
  if (opts?.silent || !live) return next;
  return pushActivity(next, {
    kind: 'risk',
    title: 'Quotes cancelled',
    detail: `${live} quote(s) pulled · ${reason}`,
  });
}

function summarizeRiskPatch(patch: Partial<DeskRiskControls>, full: DeskRiskControls): string {
  const keys = Object.keys(patch);
  if (!keys.length) return 'No changes';
  if (patch.killSwitch != null) {
    return patch.killSwitch
      ? 'Execution halted · live quotes cancelled'
      : 'Kill switch cleared · quoting resumed';
  }
  return keys
    .map((k) => `${k}=${String(full[k as keyof DeskRiskControls])}`)
    .join(' · ');
}

export function applyBusEvent(state: ProtocolDeskState, event: DemoEvent): ProtocolDeskState {
  if (event.source === 'protocol') return state;

  switch (event.type) {
    case 'offer.batch': {
      const offers = event.payload.offers.map((o) => ({
        ...o,
        venueId: o.venueId || o.routerId,
        venueName: o.venueName || o.markets[0]?.routerName || o.routerId,
      }));
      if (!offers.length) return state;
      return {
        ...state,
        offers,
        offersFromManager: true,
        ports: withPortDemand(state.ports, offers),
        updatedAt: now(),
      };
    }
    case 'offer.upsert': {
      const offer = {
        ...event.payload.offer,
        venueId: event.payload.offer.venueId || event.payload.offer.routerId,
        venueName:
          event.payload.offer.venueName ||
          event.payload.offer.markets[0]?.routerName ||
          event.payload.offer.routerId,
      };
      const exists = state.offers.some((o) => o.requestId === offer.requestId);
      const offers = exists
        ? state.offers.map((o) => (o.requestId === offer.requestId ? offer : o))
        : [offer, ...state.offers];
      return {
        ...state,
        offers,
        offersFromManager: true,
        ports: withPortDemand(state.ports, offers),
        updatedAt: now(),
      };
    }
    case 'offer.pause': {
      return {
        ...state,
        offers: state.offers.map((o) =>
          o.requestId === event.payload.requestId
            ? {
                ...o,
                live: !event.payload.paused,
                status: event.payload.paused
                  ? 'paused'
                  : o.kind === 'campaign'
                    ? 'open'
                    : 'broadcast',
              }
            : o,
        ),
        updatedAt: now(),
      };
    }
    case 'clearance.update': {
      const c = event.payload.clearance;
      if (c.providerId !== state.provider.id) return state;
      let next = {
        ...state,
        clearance: c,
        updatedAt: now(),
      };
      if (c.status === 'clear' || c.status === 'pending') {
        next = {
          ...next,
          wallet: {
            ...next.wallet,
            claimableUsd: Math.max(next.wallet.claimableUsd, c.owedUsd),
            pendingUsd: c.status === 'pending' ? c.owedUsd : next.wallet.pendingUsd,
          },
        };
      }
      return pushActivity(next, {
        kind: 'clearance',
        title: `Clearance · ${c.status}`,
        detail: c.reason ?? `Owed ${formatUsd(c.owedUsd)}`,
        amountUsd: c.owedUsd,
      });
    }
    case 'claim.paid': {
      if (event.payload.providerId !== state.provider.id) return state;
      const amount = event.payload.amountUsd;
      return pushActivity(
        {
          ...state,
          claims: state.claims.map((c) =>
            c.id === event.payload.claimId
              ? { ...c, status: 'paid', clearance: 'paid', paidAt: now() }
              : c,
          ),
          wallet: {
            ...state.wallet,
            claimableUsd: Math.max(0, state.wallet.claimableUsd - amount),
            availableUsd: state.wallet.availableUsd + amount,
            pendingUsd: Math.max(0, state.wallet.pendingUsd - amount),
          },
          clearance: state.clearance
            ? { ...state.clearance, status: 'paid', owedUsd: 0, updatedAt: now() }
            : state.clearance,
          updatedAt: now(),
        },
        {
          kind: 'claim',
          title: 'Claim paid',
          detail: `Manager Clearing released ${formatUsd(amount)}`,
          amountUsd: amount,
        },
      );
    }
    default:
      return state;
  }
}

export type CommitInput = {
  offerId: string;
  capacityUsd: number;
  marketIds: string[];
  /** Optional basket weights (pct) persisted onto the open position meta. */
  weights?: Record<string, number>;
};

export function commitToOffer(state: ProtocolDeskState, input: CommitInput): ProtocolDeskState {
  const offer = state.offers.find((o) => o.requestId === input.offerId);
  const connected = connectedVenueIds(state);
  if (!offer || !canProviderSeeOffer(offer, state.provider, connected)) return state;
  if (input.capacityUsd <= 0 || input.capacityUsd > state.wallet.availableUsd) return state;

  const marketIds = input.marketIds.length ? input.marketIds : offer.markets.map((m) => m.id);
  const gate = evaluateRiskGate(state, 'commit', {
    capacityUsd: input.capacityUsd,
    marketIds,
  });
  if (!gate.ok) {
    return pushActivity(state, {
      kind: 'risk',
      title: 'Commit blocked by risk',
      detail: gate.reason ?? 'Desk risk controls rejected this commit',
      amountUsd: input.capacityUsd,
    });
  }

  const allocation: ProtocolAllocation = {
    id: uid('alloc'),
    offerId: offer.requestId,
    providerId: state.provider.id,
    providerName: state.provider.name,
    capacityUsd: input.capacityUsd,
    marketIds,
    assignedAt: now(),
    status: 'active',
  };

  const position: ProtocolPosition = {
    id: uid('pos'),
    offerId: offer.requestId,
    kind: offer.kind,
    title: offer.title,
    capacityUsd: input.capacityUsd,
    filledUsd: 0,
    fillPct: 0,
    marketIds: allocation.marketIds,
    venueId: offer.venueId,
    venueName: offer.venueName,
    status: 'open',
    openedAt: now(),
    updatedAt: now(),
  };

  publishProtocol(makeEvent('allocation.accept', { allocation }));
  publishProtocol(
    makeEvent('interest.bump', {
      requestId: offer.requestId,
      providerId: state.provider.id,
      delta: 1,
    }),
  );

  const progress = advanceMakerProgress(state.progress, { kind: 'commit', venueId: offer.venueId });
  const router = state.routers.find((r) => r.id === state.activeRouterId);
  const weightNote =
    input.weights && Object.keys(input.weights).length
      ? ` · legs ${Object.entries(input.weights)
          .filter(([, w]) => w > 0)
          .map(([id, w]) => `${id}:${w}%`)
          .slice(0, 4)
          .join(', ')}`
      : '';

  return pushActivity(
    {
      ...state,
      allocations: [allocation, ...state.allocations],
      positions: [position, ...state.positions],
      progress,
      wallet: {
        ...state.wallet,
        availableUsd: state.wallet.availableUsd - input.capacityUsd,
        allocatedUsd: state.wallet.allocatedUsd + input.capacityUsd,
      },
      offers: state.offers.map((o) =>
        o.requestId === offer.requestId
          ? { ...o, providersInterested: o.providersInterested + 1 }
          : o,
      ),
      updatedAt: now(),
    },
    {
      kind: 'commit',
      title: `Committed ${formatUsd(input.capacityUsd)}`,
      detail: `${offer.title} via ${router?.shortName ?? 'router'}${weightNote}`,
      amountUsd: input.capacityUsd,
    },
  );
}

export function postQuote(
  state: ProtocolDeskState,
  input: {
    offerId: string;
    marketId: string;
    side: ProtocolQuote['side'];
    outcomeId?: string;
    outcomeLabel?: string;
    sizeUsd: number;
    spreadBps: number;
  },
): ProtocolDeskState {
  const offer = state.offers.find((o) => o.requestId === input.offerId);
  if (!offer) return state;
  const market = offer.markets.find((m) => m.id === input.marketId);
  const outcome =
    market?.outcomes?.find((o) => o.id === input.outcomeId) ??
    market?.outcomes?.find((o) => o.id === input.side) ??
    null;

  const gate = evaluateRiskGate(state, 'quote', {
    sizeUsd: input.sizeUsd,
    spreadBps: input.spreadBps,
    maxSpreadBps: offer.rules.maxSpreadBps,
    minQuoteSize: offer.rules.minQuoteSize,
  });
  if (!gate.ok) {
    return pushActivity(state, {
      kind: 'risk',
      title: 'Quote blocked by risk',
      detail: gate.reason ?? 'Desk risk controls rejected this quote',
      amountUsd: input.sizeUsd,
    });
  }

  const sizeUsd = gate.sizeUsd ?? input.sizeUsd;
  const breached =
    input.spreadBps > offer.rules.maxSpreadBps || sizeUsd < offer.rules.minQuoteSize;
  const quote: ProtocolQuote = {
    id: uid('q'),
    offerId: input.offerId,
    providerId: state.provider.id,
    marketId: input.marketId,
    side: input.side,
    outcomeId: input.outcomeId ?? outcome?.id,
    outcomeLabel: input.outcomeLabel ?? outcome?.label,
    sizeUsd,
    spreadBps: input.spreadBps,
    postedAt: now(),
    status: breached ? 'breached' : 'live',
    routerId: state.activeRouterId,
    venueId: offer.venueId,
  };
  const progress = advanceMakerProgress(state.progress, { kind: 'quote' });
  const router = state.routers.find((r) => r.id === state.activeRouterId);
  const clipped = sizeUsd < input.sizeUsd;
  return pushActivity(
    { ...state, quotes: [quote, ...state.quotes], progress, updatedAt: now() },
    {
      kind: 'quote',
      title: breached
        ? 'Quote breached rules'
        : clipped
          ? 'Quote clipped by risk'
          : 'Quote live on router',
      detail: `${router?.shortName ?? 'Standard'} → ${offer.venueName} · ${input.side} ${formatUsd(sizeUsd)} @ ${input.spreadBps} bps${
        clipped ? ` (max ${formatUsd(state.risk.controls.maxNotionalPerQuoteUsd)})` : ''
      }`,
      amountUsd: sizeUsd,
    },
  );
}

export function simulateFill(
  state: ProtocolDeskState,
  quoteId: string,
  notionalUsd?: number,
): ProtocolDeskState {
  const quote = state.quotes.find((q) => q.id === quoteId);
  if (!quote || quote.status !== 'live') return state;

  const gate = evaluateRiskGate(state, 'fill');
  if (!gate.ok) {
    let next = state;
    if (state.risk.controls.autoPauseOnUtilBreach && !state.risk.controls.killSwitch) {
      next = cancelAllLiveQuotes(next, gate.reason ?? 'Utilization band breach');
    }
    return pushActivity(next, {
      kind: 'risk',
      title: 'Fill blocked by risk',
      detail: gate.reason ?? 'Desk risk controls rejected this fill',
    });
  }

  const offer = state.offers.find((o) => o.requestId === quote.offerId);
  const fillNotional = Math.min(notionalUsd ?? quote.sizeUsd * 0.35, quote.sizeUsd);
  const fillPctDelta = offer
    ? Math.min(8, (fillNotional / Math.max(offer.capitalUsd, 1)) * 100)
    : 1.5;
  const router = state.routers.find((r) => r.id === (quote.routerId ?? state.activeRouterId));
  const latencyMs = Math.max(
    8,
    (router?.latencyMs ?? 48) + Math.round((Math.random() - 0.4) * 18),
  );
  const efficiencyPct = Math.min(
    99,
    Math.max(55, 92 - quote.spreadBps * 0.35 + (fillNotional / Math.max(quote.sizeUsd, 1)) * 12),
  );

  const trade: ProtocolTrade = {
    id: uid('tr'),
    offerId: quote.offerId,
    quoteId: quote.id,
    providerId: state.provider.id,
    marketId: quote.marketId,
    side: quote.side === 'no' ? 'sell' : 'buy',
    notionalUsd: fillNotional,
    fillPctDelta,
    at: now(),
    routerId: quote.routerId ?? state.activeRouterId,
    venueId: quote.venueId ?? offer?.venueId,
    latencyMs,
    efficiencyPct: Number(efficiencyPct.toFixed(1)),
  };

  publishProtocol(makeEvent('trade.fill', { trade }));

  const rewardAccrual = fillNotional * ((offer?.incentives.depthRebateBps ?? 10) / 10_000);
  // Demo P&L: rebate less inventory / spread cost proxy
  const pnlDelta =
    rewardAccrual - fillNotional * (quote.spreadBps / 20_000) * (0.4 + Math.random() * 0.8);
  const progress = advanceMakerProgress(state.progress, {
    kind: 'fill',
    venueId: trade.venueId,
  });

  let next: ProtocolDeskState = {
    ...state,
    progress,
    risk: {
      ...state.risk,
      sessionPnlUsd: state.risk.sessionPnlUsd + pnlDelta,
    },
  };

  // Auto-arm kill when session loss breaches daily loss cap
  const sessionLoss = Math.max(0, -next.risk.sessionPnlUsd);
  if (sessionLoss >= next.risk.controls.maxDailyLossUsd && !next.risk.controls.killSwitch) {
    next = setKillSwitch(
      next,
      true,
      `Daily loss cap ${formatUsd(next.risk.controls.maxDailyLossUsd)} breached`,
    );
  }

  return pushActivity(
    {
      ...next,
      quotes: next.quotes.map((q) =>
        q.id === quoteId ? { ...q, status: 'filled' as const } : q,
      ),
      trades: [trade, ...next.trades],
      positions: next.positions.map((p) => {
        if (p.offerId !== quote.offerId || p.status === 'closed') return p;
        const filledUsd = p.filledUsd + fillNotional;
        const fillPct = Math.min(100, (filledUsd / Math.max(p.capacityUsd, 1)) * 100);
        return {
          ...p,
          filledUsd,
          fillPct,
          status: fillPct >= 80 ? 'filling' : p.status,
          updatedAt: now(),
        };
      }),
      offers: next.offers.map((o) =>
        o.requestId === quote.offerId
          ? { ...o, fillPct: Math.min(100, o.fillPct + fillPctDelta) }
          : o,
      ),
      wallet: {
        ...next.wallet,
        claimableUsd: next.wallet.claimableUsd + rewardAccrual,
        pendingUsd: next.wallet.pendingUsd + rewardAccrual * 0.4,
      },
      claims:
        rewardAccrual > 0
          ? [
              {
                id: uid('cl'),
                providerId: next.provider.id,
                offerId: quote.offerId,
                amountUsd: rewardAccrual,
                kind: 'incentive' as const,
                clearance: 'pending' as const,
                status: 'open' as const,
                createdAt: now(),
              },
              ...next.claims,
            ]
          : next.claims,
      updatedAt: now(),
    },
    {
      kind: 'fill',
      title: 'Executed via router',
      detail: `${formatUsd(fillNotional)} · ${latencyMs}ms · eff ${efficiencyPct.toFixed(0)}% · ${router?.shortName ?? 'Standard'} → ${offer?.venueName ?? 'venue'} · pnl ${pnlDelta >= 0 ? '+' : ''}${formatUsd(pnlDelta)}`,
      amountUsd: fillNotional,
    },
  );
}

export function requestClaim(state: ProtocolDeskState, claimId: string): ProtocolDeskState {
  const claim = state.claims.find((c) => c.id === claimId);
  if (!claim || claim.status !== 'open') return state;
  const clearance = state.clearance?.status;
  if (clearance === 'held' || clearance === 'blocked') return state;

  publishProtocol(
    makeEvent('claim.request', {
      claimId: claim.id,
      providerId: state.provider.id,
      offerId: claim.offerId,
      amountUsd: claim.amountUsd,
      kind: claim.kind,
    }),
  );

  return pushActivity(
    {
      ...state,
      claims: state.claims.map((c) =>
        c.id === claimId ? { ...c, status: 'requested' as const } : c,
      ),
      updatedAt: now(),
    },
    {
      kind: 'claim',
      title: 'Claim requested',
      detail: `Awaiting Manager Clearing · ${formatUsd(claim.amountUsd)}`,
      amountUsd: claim.amountUsd,
    },
  );
}

export function withdrawFunds(state: ProtocolDeskState, amountUsd: number): ProtocolDeskState {
  if (amountUsd <= 0 || amountUsd > state.wallet.availableUsd) return state;
  publishProtocol(
    makeEvent('withdraw.request', {
      providerId: state.provider.id,
      amountUsd: String(amountUsd),
      at: now(),
    }),
  );
  return pushActivity(
    {
      ...state,
      wallet: {
        ...state.wallet,
        availableUsd: state.wallet.availableUsd - amountUsd,
        withdrawnUsd: state.wallet.withdrawnUsd + amountUsd,
      },
      updatedAt: now(),
    },
    {
      kind: 'withdraw',
      title: 'Withdraw submitted',
      detail: `External rail (demo) · ${formatUsd(amountUsd)}`,
      amountUsd,
    },
  );
}

export function registerMakerBot(
  state: ProtocolDeskState,
  input: { name: string; kind: MakerBot['kind']; endpoint?: string; language?: string },
): ProtocolDeskState {
  const name = input.name.trim();
  if (!name) return state;
  const bot: MakerBot = {
    id: uid('bot'),
    name,
    kind: input.kind,
    status: 'online',
    installed: true,
    installedAt: now(),
    endpoint: input.endpoint?.trim() || undefined,
    language: input.language?.trim() || (input.kind === 'sdk' ? 'TypeScript' : 'Any'),
    scopes: ['offers.read', 'commit', 'quote', 'fills.read', 'risk.read'],
    lastHeartbeatAt: now(),
    runs: 0,
    notes: 'Custom maker integration on Standard Router.',
    config: {
      endpoint: input.endpoint?.trim() || '',
      heartbeatSec: 30,
      maxOpenQuotes: 6,
      autoReconnect: true,
      dryRun: false,
    },
  };
  const progress = advanceMakerProgress(state.progress, { kind: 'bot' });
  return pushActivity(
    {
      ...state,
      bots: [bot, ...state.bots],
      progress,
      updatedAt: now(),
    },
    {
      kind: 'bot',
      title: `Bot online · ${bot.name}`,
      detail: `${bot.kind} · scopes ${bot.scopes.slice(0, 3).join(', ')}`,
    },
  );
}

export function toggleMakerBot(state: ProtocolDeskState, botId: string): ProtocolDeskState {
  const bot = state.bots.find((b) => b.id === botId);
  if (!bot || bot.locked || bot.upcoming) return state;
  if (!bot.installed && bot.status === 'draft') {
    return installMakerBot(state, botId);
  }
  const nextStatus: MakerBot['status'] =
    bot.status === 'online' ? 'paused' : 'online';
  const bots = state.bots.map((b) =>
    b.id === botId
      ? {
          ...b,
          installed: true,
          status: nextStatus,
          lastHeartbeatAt: nextStatus === 'online' ? now() : b.lastHeartbeatAt,
          runs: nextStatus === 'online' ? b.runs + 1 : b.runs,
        }
      : b,
  );
  const progress =
    nextStatus === 'online' && bot.status !== 'online'
      ? advanceMakerProgress(state.progress, { kind: 'bot' })
      : state.progress;
  return pushActivity(
    { ...state, bots, progress, updatedAt: now() },
    {
      kind: 'bot',
      title: `${nextStatus === 'online' ? 'Bot enabled' : 'Bot disabled'} · ${bot.name}`,
      detail: bot.endpoint ?? bot.kind,
    },
  );
}

function defaultBotConfig(bot: MakerBot): NonNullable<MakerBot['config']> {
  return {
    endpoint: bot.endpoint ?? bot.config?.endpoint ?? '',
    heartbeatSec: Number(bot.config?.heartbeatSec ?? 30),
    maxOpenQuotes: Number(bot.config?.maxOpenQuotes ?? 6),
    autoReconnect: Boolean(bot.config?.autoReconnect ?? true),
    dryRun: Boolean(bot.config?.dryRun ?? false),
  };
}

function defaultAutomataConfig(auto: AutomataWorkflow): NonNullable<AutomataWorkflow['config']> {
  const cfg: NonNullable<AutomataWorkflow['config']> = {
    clipUsd: Number(auto.config?.clipUsd ?? 5_000),
    dryRun: Boolean(auto.config?.dryRun ?? false),
    cooldownSec: Number(auto.config?.cooldownSec ?? 45),
  };
  for (const rule of auto.rules) {
    if (typeof rule.value === 'number') {
      cfg[`rule_${rule.id}`] = Number(auto.config?.[`rule_${rule.id}`] ?? rule.value);
    }
  }
  return cfg;
}

export function installMakerBot(state: ProtocolDeskState, botId: string): ProtocolDeskState {
  const bot = state.bots.find((b) => b.id === botId);
  if (!bot || bot.locked || bot.upcoming) return state;
  if (bot.installed || bot.status === 'online' || bot.status === 'paused') return state;
  const config = defaultBotConfig(bot);
  const bots = state.bots.map((b) =>
    b.id === botId
      ? {
          ...b,
          installed: true,
          installedAt: now(),
          status: 'paused' as const,
          config,
          endpoint: String(config.endpoint || b.endpoint || ''),
        }
      : b,
  );
  const progress = advanceMakerProgress(state.progress, { kind: 'bot' });
  return pushActivity(
    { ...state, bots, progress, updatedAt: now() },
    {
      kind: 'bot',
      title: `Adapter installed · ${bot.name}`,
      detail: `${bot.kind} · configure then enable to go live`,
    },
  );
}

export function uninstallMakerBot(state: ProtocolDeskState, botId: string): ProtocolDeskState {
  const bot = state.bots.find((b) => b.id === botId);
  if (!bot || bot.locked || bot.upcoming) return state;
  const bots = state.bots.map((b) =>
    b.id === botId
      ? {
          ...b,
          installed: false,
          installedAt: undefined,
          status: 'draft' as const,
          lastHeartbeatAt: undefined,
        }
      : b,
  );
  return pushActivity(
    { ...state, bots, updatedAt: now() },
    {
      kind: 'bot',
      title: `Adapter uninstalled · ${bot.name}`,
      detail: 'Returned to catalog · settings kept for reinstall',
    },
  );
}

export function configureMakerBot(
  state: ProtocolDeskState,
  botId: string,
  patch: Record<string, string | number | boolean>,
): ProtocolDeskState {
  const bot = state.bots.find((b) => b.id === botId);
  if (!bot || bot.locked || bot.upcoming || !bot.installed) return state;
  const config = { ...defaultBotConfig(bot), ...bot.config, ...patch };
  const bots = state.bots.map((b) =>
    b.id === botId
      ? {
          ...b,
          config,
          endpoint: String(config.endpoint || b.endpoint || ''),
        }
      : b,
  );
  return pushActivity(
    { ...state, bots, updatedAt: now() },
    {
      kind: 'bot',
      title: `Adapter configured · ${bot.name}`,
      detail: `Heartbeat ${config.heartbeatSec}s · max quotes ${config.maxOpenQuotes}`,
    },
  );
}

export function installAutomata(state: ProtocolDeskState, automataId: string): ProtocolDeskState {
  const target = state.automata.find((a) => a.id === automataId);
  if (!target || target.locked || target.upcoming) return state;
  if (target.installed) return state;
  const config = defaultAutomataConfig(target);
  const automata = state.automata.map((a) =>
    a.id === automataId
      ? {
          ...a,
          installed: true,
          installedAt: now(),
          status: 'paused' as const,
          config,
        }
      : a,
  );
  const progress = advanceMakerProgress(state.progress, { kind: 'automata' });
  return pushActivity(
    { ...state, automata, progress, updatedAt: now() },
    {
      kind: 'automata',
      title: `Automata installed · ${target.shortName}`,
      detail: `${target.rules.length} rules · enable to arm the engine`,
    },
  );
}

export function uninstallAutomata(state: ProtocolDeskState, automataId: string): ProtocolDeskState {
  const target = state.automata.find((a) => a.id === automataId);
  if (!target || target.locked || target.upcoming) return state;
  const automata = state.automata.map((a) =>
    a.id === automataId
      ? {
          ...a,
          installed: false,
          installedAt: undefined,
          status: 'available' as const,
        }
      : a,
  );
  return pushActivity(
    { ...state, automata, updatedAt: now() },
    {
      kind: 'automata',
      title: `Automata uninstalled · ${target.shortName}`,
      detail: 'Returned to catalog · rules retained',
    },
  );
}

export function configureAutomata(
  state: ProtocolDeskState,
  automataId: string,
  patch: Record<string, string | number | boolean>,
): ProtocolDeskState {
  const target = state.automata.find((a) => a.id === automataId);
  if (!target || target.locked || target.upcoming || !target.installed) return state;
  const config = { ...defaultAutomataConfig(target), ...target.config, ...patch };
  const rules = target.rules.map((rule) => {
    const key = `rule_${rule.id}`;
    if (key in config && typeof rule.value === 'number') {
      return { ...rule, value: Number(config[key]) };
    }
    return rule;
  });
  const automata = state.automata.map((a) =>
    a.id === automataId ? { ...a, config, rules } : a,
  );
  return pushActivity(
    { ...state, automata, updatedAt: now() },
    {
      kind: 'automata',
      title: `Automata configured · ${target.shortName}`,
      detail: `Clip ${formatUsd(Number(config.clipUsd))} · cooldown ${config.cooldownSec}s`,
    },
  );
}

export function enableAutomata(state: ProtocolDeskState, automataId: string): ProtocolDeskState {
  const target = state.automata.find((a) => a.id === automataId);
  if (!target || target.locked || target.upcoming) return state;
  const base = target.installed ? state : installAutomata(state, automataId);
  return armAutomata(base, automataId);
}

export function disableAutomata(state: ProtocolDeskState, automataId: string): ProtocolDeskState {
  return disarmAutomata(state, automataId);
}

export function armAutomata(state: ProtocolDeskState, automataId: string): ProtocolDeskState {
  let next = state;
  let target = next.automata.find((a) => a.id === automataId);
  if (!target || target.locked || target.upcoming) return state;
  if (!target.installed) {
    next = installAutomata(next, automataId);
    target = next.automata.find((a) => a.id === automataId);
    if (!target) return next;
  }
  const automata = next.automata.map((a) =>
    a.id === automataId
      ? { ...a, installed: true, status: 'armed' as const }
      : a.status === 'armed' || a.status === 'running'
        ? { ...a, status: a.installed ? ('paused' as const) : ('available' as const) }
        : a,
  );
  const progress = advanceMakerProgress(next.progress, { kind: 'automata' });
  return pushActivity(
    { ...next, automata, progress, updatedAt: now() },
    {
      kind: 'automata',
      title: `Automata enabled · ${target.shortName}`,
      detail: `${target.rules.length} rules · ${target.steps.length} workflow steps`,
    },
  );
}

export function disarmAutomata(state: ProtocolDeskState, automataId: string): ProtocolDeskState {
  const target = state.automata.find((a) => a.id === automataId);
  if (!target) return state;
  return pushActivity(
    {
      ...state,
      automata: state.automata.map((a) =>
        a.id === automataId
          ? {
              ...a,
              status: a.installed ? ('paused' as const) : ('available' as const),
            }
          : a,
      ),
      updatedAt: now(),
    },
    {
      kind: 'automata',
      title: `Automata disabled · ${target.shortName}`,
      detail: 'Rules engine idle for this workflow.',
    },
  );
}

function evalRule(
  rule: AutomataWorkflow['rules'][number],
  ctx: {
    fillPct: number;
    utilizationPct: number;
    spreadBps: number;
    availableUsd: number;
    openOffers: number;
    liveQuotes: number;
    breachCount: number;
    venuesConnected: number;
  },
): boolean {
  const left =
    rule.field === 'fill_pct'
      ? ctx.fillPct
      : rule.field === 'utilization_pct'
        ? ctx.utilizationPct
        : rule.field === 'spread_bps'
          ? ctx.spreadBps
          : rule.field === 'available_usd'
            ? ctx.availableUsd
            : rule.field === 'open_offers'
              ? ctx.openOffers
              : rule.field === 'live_quotes'
                ? ctx.liveQuotes
                : rule.field === 'breach_count'
                  ? ctx.breachCount
                  : ctx.venuesConnected;
  const right = typeof rule.value === 'number' ? rule.value : Number(rule.value);
  switch (rule.op) {
    case 'lt':
      return left < right;
    case 'lte':
      return left <= right;
    case 'gt':
      return left > right;
    case 'gte':
      return left >= right;
    case 'eq':
      return left === right;
    default:
      return true;
  }
}

/**
 * Run one Automata tick — evaluates rules then executes workflow actions
 * (commit / quote / fill / pause / alert) inside Protocol.
 */
export function runAutomataTick(
  state: ProtocolDeskState,
  automataId: string,
  helpers: {
    visibleOffers: ProtocolOffer[];
    exposure: ProtocolExposure;
  },
): ProtocolDeskState {
  const target = state.automata.find((a) => a.id === automataId);
  if (!target || target.locked || target.upcoming) return state;
  if (target.status !== 'armed' && target.status !== 'running' && target.status !== 'available') {
    return state;
  }

  const openPositions = state.positions.filter((p) => p.status !== 'closed');
  const avgFill =
    openPositions.length > 0
      ? openPositions.reduce((s, p) => s + p.fillPct, 0) / openPositions.length
      : 0;
  const liveQuotes = state.quotes.filter((q) => q.status === 'live').length;
  const breachCount = state.quotes.filter((q) => q.status === 'breached').length;
  const ctx = {
    fillPct: avgFill,
    utilizationPct: helpers.exposure.utilizationPct,
    spreadBps: 35,
    availableUsd: state.wallet.availableUsd,
    openOffers: helpers.visibleOffers.length,
    liveQuotes,
    breachCount,
    venuesConnected: state.ports.filter((p) => p.status === 'connected').length,
  };

  const rulesOk = target.rules.every((r) => evalRule(r, ctx));
  const logBase = (title: string, detail: string, ok: boolean): AutomataRunLog => ({
    id: uid('alog'),
    automataId,
    at: now(),
    title,
    detail,
    ok,
  });

  if (!rulesOk) {
    const failed = target.rules.filter((r) => !evalRule(r, ctx)).map((r) => r.label);
    const log = logBase(
      `${target.shortName} · rules blocked`,
      failed.join(' · ') || 'Rules not satisfied',
      false,
    );
    return pushActivity(
      {
        ...state,
        automata: state.automata.map((a) =>
          a.id === automataId
            ? {
                ...a,
                status: a.status === 'armed' ? 'armed' : 'available',
                runs: a.runs + 1,
                lastRunAt: now(),
                lastResult: 'Rules not met',
              }
            : a,
        ),
        automataLog: [log, ...state.automataLog].slice(0, 40),
        updatedAt: now(),
      },
      {
        kind: 'automata',
        title: log.title,
        detail: log.detail,
      },
    );
  }

  let next = {
    ...state,
    automata: state.automata.map((a) =>
      a.id === automataId ? { ...a, status: 'running' as const } : a,
    ),
  };
  const actions = [...new Set(target.steps.map((s) => s.action))];
  const results: string[] = [];

  if (actions.includes('commit_offer')) {
    const offer = helpers.visibleOffers.find(
      (o) => !next.positions.some((p) => p.offerId === o.requestId),
    );
    if (offer && next.wallet.availableUsd >= 5_000) {
      const clip = Math.min(25_000, Math.round(next.wallet.availableUsd * 0.08));
      next = commitToOffer(next, {
        offerId: offer.requestId,
        capacityUsd: Math.max(5_000, clip),
        marketIds: offer.markets.map((m) => m.id),
      });
      results.push(`Committed ${formatUsd(Math.max(5_000, clip))} → ${offer.venueName}`);
    } else {
      results.push('Commit skipped (no free Makerbook listing or capital)');
    }
  }

  if (actions.includes('post_quote')) {
    const pos = next.positions.find((p) => p.status !== 'closed');
    const offer = pos ? next.offers.find((o) => o.requestId === pos.offerId) : null;
    if (pos && offer?.markets[0]) {
      next = postQuote(next, {
        offerId: pos.offerId,
        marketId: offer.markets[0].id,
        side: 'both',
        sizeUsd: Math.max(offer.rules.minQuoteSize, 2_000),
        spreadBps: Math.min(offer.rules.maxSpreadBps, 28),
      });
      results.push(`Quote via router on ${offer.venueName}`);
    } else {
      results.push('Quote skipped (no open position)');
    }
  }

  if (actions.includes('execute_fill')) {
    const live = next.quotes.find((q) => q.status === 'live');
    if (live) {
      next = simulateFill(next, live.id);
      results.push('Fill executed on router path');
    } else {
      results.push('Fill skipped (no live quote)');
    }
  }

  if (actions.includes('pause_quotes')) {
    const paused = next.quotes.filter((q) => q.status === 'live' || q.status === 'breached').length;
    next = cancelAllLiveQuotes(next, 'Risk Guard Automata · pause quotes', { silent: true });
    results.push(paused ? `Paused ${paused} live quote(s)` : 'No live quotes to pause');
  }

  if (actions.includes('claim_ready') || actions.includes('raise_alert') || actions.includes('rebalance')) {
    results.push(
      actions.includes('rebalance')
        ? `Rebalance scout · ${ctx.venuesConnected} ports`
        : actions.includes('claim_ready')
          ? `Claimable ${formatUsd(next.wallet.claimableUsd)}`
          : 'Desk alert written',
    );
  }

  const progress = advanceMakerProgress(next.progress, { kind: 'automata' });
  const log = logBase(`${target.shortName} · tick ok`, results.join(' · '), true);

  return pushActivity(
    {
      ...next,
      progress,
      automata: next.automata.map((a) =>
        a.id === automataId
          ? {
              ...a,
              status: 'armed' as const,
              runs: a.runs + 1,
              lastRunAt: now(),
              lastResult: results.join(' · '),
            }
          : a,
      ),
      automataLog: [log, ...next.automataLog].slice(0, 40),
      updatedAt: now(),
    },
    {
      kind: 'automata',
      title: log.title,
      detail: log.detail,
    },
  );
}

/** Ensure Manager hears our book when Protocol opens. */
export function announcePresence(state: ProtocolDeskState) {
  // Soft ping: re-publish open allocations so Manager Force can catch up
  for (const allocation of state.allocations.filter((a) => a.status === 'active')) {
    publishProtocol(makeEvent('allocation.accept', { allocation }));
  }
}

export function requestOfferSync() {
  // Protocol cannot pull; Manager publishes on interval / change.
  // Publish a noop interest so Manager may echo batch if listening.
  getProtocolBus().publish(
    envelope('interest.bump', 'protocol', {
      requestId: '__sync__',
      providerId: 'protocol',
      delta: 0,
    }),
  );
}
