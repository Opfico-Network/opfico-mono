import { useEffect, useMemo, useState } from 'react';
import {
  formatContractType,
  formatUsd,
  inferPathway,
  quoteAnswerLabel,
} from '@opfico/liquidity-domain';
import {
  Activity,
  AlertTriangle,
  BookMarked,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Gauge,
  Layers,
  LineChart,
  OctagonX,
  Radio,
  Route,
  ScrollText,
  ShieldAlert,
  Shuffle,
  Target,
  Timer,
  Zap,
} from 'lucide-react';
import { fillSeries, quoteImbalance } from '../../domain/analytics';
import { useDesk } from '../../domain/DeskContext';
import { evaluateRiskGate } from '../../domain/store';
import { useBusyAction } from '../../hooks/useBusyAction';
import { useNetworkPulse } from '../../live/NetworkPulseContext';
import { formatNetworkUsd } from '../../live/networkPulse';
import { formatLiveClock } from '../../live/useLivePulse';
import { ImbalanceMeter, RingMeter, SparkArea } from './LiquidityCharts';
import { BusyLabel } from './LoadingPrimitives';
import { NetworkTape } from './NetworkPulseStrip';
import { StatusIndicator, StatusProgress } from './StatusPrimitives';

type ModuleId = 'quote' | 'book' | 'tape' | 'path';

const MODULES: Array<{ id: ModuleId; label: string; icon: typeof Target }> = [
  { id: 'quote', label: 'Quote', icon: Crosshair },
  { id: 'book', label: 'Book', icon: BookMarked },
  { id: 'path', label: 'Path', icon: Route },
  { id: 'tape', label: 'Tape', icon: ScrollText },
];

const SIZE_CHIPS = [500, 1_000, 2_500, 5_000, 10_000, 25_000] as const;

function liveSpark(seed: number, tick: number, base: number, amp: number, n = 16): number[] {
  const beat = Math.floor(tick / 5);
  const softAmp = Math.max(1, amp * 0.16);
  return Array.from({ length: n }, (_, i) => {
    const wave = Math.sin(seed * 0.19 + beat * 0.07 + i * 0.5) * softAmp;
    const jitter = (((seed * 13 + beat * 5 + i * 9) % 7) - 3) * 0.25;
    return Math.max(0, base + wave + jitter);
  });
}

/** Full-width workspace trade terminal — expands from the bottom on any page. */
export function ExecutionTerminal({ coachLock = false }: { coachLock?: boolean }) {
  const {
    state,
    quote,
    fill,
    execution,
    armKillSwitch,
    pullAllQuotes,
    setActiveNav,
    openExecTerminal,
    closeExecTerminal,
    execTerminalOpen,
    execTerminalOfferId,
  } = useDesk();

  const openPositions = state.positions.filter((p) => p.status !== 'closed');
  const [offerId, setOfferId] = useState(
    execTerminalOfferId ?? openPositions[0]?.offerId ?? '',
  );
  const offer = state.offers.find((o) => o.requestId === offerId);
  const [marketId, setMarketId] = useState(offer?.markets[0]?.id ?? '');
  const market = offer?.markets.find((m) => m.id === marketId) ?? offer?.markets[0];
  const outcomes = market?.outcomes?.length
    ? market.outcomes
    : [
        { id: 'yes', label: 'Yes' },
        { id: 'no', label: 'No' },
      ];
  const [outcomeId, setOutcomeId] = useState(outcomes[0]?.id ?? 'both');
  const [side, setSide] = useState<'yes' | 'no' | 'both'>('both');
  const risk = state.risk.controls;
  const [sizeUsd, setSizeUsd] = useState(Math.min(2_500, risk.maxNotionalPerQuoteUsd));
  const [spreadBps, setSpreadBps] = useState(offer?.rules.maxSpreadBps ?? 40);
  const [modules, setModules] = useState<Record<ModuleId, boolean>>({
    quote: true,
    book: true,
    path: true,
    tape: true,
  });
  const [setupId, setSetupId] = useState<'tight' | 'balanced' | 'wide'>('balanced');
  const postBusy = useBusyAction(380);
  const fillBusy = useBusyAction(420);
  const { now, metrics, tick } = useNetworkPulse();

  useEffect(() => {
    if (execTerminalOfferId) setOfferId(execTerminalOfferId);
  }, [execTerminalOfferId]);

  useEffect(() => {
    if (!offerId && openPositions[0]) setOfferId(openPositions[0].offerId);
  }, [offerId, openPositions]);

  useEffect(() => {
    const next = offer?.markets.find((m) => m.id === marketId) ?? offer?.markets[0];
    const nextOutcomes = next?.outcomes?.length
      ? next.outcomes
      : [
          { id: 'yes', label: 'Yes' },
          { id: 'no', label: 'No' },
        ];
    setOutcomeId(nextOutcomes[0]?.id ?? 'yes');
    if (nextOutcomes.length === 2 && nextOutcomes.every((o) => o.id === 'yes' || o.id === 'no')) {
      setSide('both');
    } else {
      setSide(nextOutcomes[0]?.id === 'no' ? 'no' : 'yes');
    }
    if (next) setMarketId(next.id);
  }, [marketId, offerId, offer]);

  const router = state.routers.find((r) => r.id === state.activeRouterId);
  const liveQuotes = useMemo(
    () => state.quotes.filter((q) => q.status === 'live' || q.status === 'breached'),
    [state.quotes],
  );
  const maxSpread = offer?.rules.maxSpreadBps ?? 40;
  const minSize = offer?.rules.minQuoteSize ?? 500;
  const path = offer ? inferPathway(offer) : null;
  const isRfq = path === 'competitive_rfq' || path === 'private_rfq';
  const halted = risk.killSwitch;
  const maxQuoteSize = risk.maxNotionalPerQuoteUsd;
  const quoteGate = evaluateRiskGate(state, 'quote', {
    sizeUsd,
    spreadBps,
    maxSpreadBps: maxSpread,
    minQuoteSize: minSize,
  });
  const fillGate = evaluateRiskGate(state, 'fill');
  const expanded = execTerminalOpen && !coachLock;
  const moduleCount = (['quote', 'book', 'path', 'tape'] as ModuleId[]).filter(
    (id) => modules[id],
  ).length;
  const imbalance = useMemo(() => quoteImbalance(state), [state]);
  const avgFill =
    openPositions.length > 0
      ? openPositions.reduce((s, p) => s + p.fillPct, 0) / openPositions.length
      : execution.quoteUptimePct;

  const latencySpark = useMemo(
    () => liveSpark(3, tick, execution.avgLatencyMs, Math.max(3, execution.avgLatencyMs * 0.2)),
    [tick, execution.avgLatencyMs],
  );
  const fillSpark = useMemo(
    () => fillSeries(avgFill || 42, Math.floor(tick / 5), 5, 14),
    [avgFill, tick],
  );
  const flowSpark = useMemo(
    () => liveSpark(19, tick, metrics.tps * 8, Math.max(4, metrics.tps * 2.2)),
    [tick, metrics.tps],
  );

  const sizeChips = SIZE_CHIPS.filter((n) => n >= minSize && n <= maxQuoteSize);
  const spreadSetups = useMemo(
    () =>
      ({
        tight: Math.max(1, Math.round(maxSpread * 0.4)),
        balanced: Math.max(1, Math.round(maxSpread * 0.65)),
        wide: maxSpread,
      }) as const,
    [maxSpread],
  );

  function applySetup(id: 'tight' | 'balanced' | 'wide') {
    setSetupId(id);
    setSpreadBps(spreadSetups[id]);
    if (id === 'tight') setSizeUsd(Math.min(maxQuoteSize, Math.max(minSize, 1_000)));
    if (id === 'balanced') setSizeUsd(Math.min(maxQuoteSize, Math.max(minSize, 2_500)));
    if (id === 'wide') setSizeUsd(Math.min(maxQuoteSize, Math.max(minSize, 5_000)));
  }

  const binaryOutcomes =
    outcomes.length === 2 && outcomes.every((o) => o.id === 'yes' || o.id === 'no');

  return (
    <div
      className={['pp-term-dock', expanded ? 'is-expanded' : 'is-collapsed', halted ? 'is-halted' : '']
        .filter(Boolean)
        .join(' ')}
      role="region"
      aria-label="Trade terminal"
    >
      <button
        type="button"
        className="pp-term-dock__bar"
        aria-expanded={expanded}
        disabled={coachLock}
        title={coachLock ? 'Terminal locked while the guide is open' : undefined}
        onClick={() => {
          if (coachLock) return;
          if (expanded) closeExecTerminal();
          else openExecTerminal();
        }}
      >
        <span className="pp-term-dock__grip" aria-hidden="true" />
        <Radio size={15} strokeWidth={1.9} aria-hidden="true" />
        <strong className="pp-term-dock__title">Trade terminal</strong>
        <StatusIndicator
          tone={halted ? 'danger' : 'live'}
          pulse={false}
          label={halted ? 'Halted' : 'Live'}
        />
        <span className="pp-term-dock__meta" data-numeric>
          <em>
            <Route size={11} strokeWidth={2} aria-hidden="true" />
            {router?.shortName ?? 'Std'}
          </em>
          <em>
            <Timer size={11} strokeWidth={2} aria-hidden="true" />
            {formatLiveClock(now)}
          </em>
          <em>
            <Activity size={11} strokeWidth={2} aria-hidden="true" />
            {formatNetworkUsd(metrics.vol24hUsd)}
          </em>
          <em>
            <Zap size={11} strokeWidth={2} aria-hidden="true" />
            {Math.round(execution.avgLatencyMs)}ms
          </em>
        </span>
        {execution.activeQuotes > 0 ? (
          <em className="pp-term-dock__badge" data-numeric>
            {execution.activeQuotes} live
          </em>
        ) : (
          <em className="pp-term-dock__badge is-muted" data-numeric>
            {openPositions.length} book
          </em>
        )}
        {expanded ? (
          <ChevronDown size={16} strokeWidth={2} aria-hidden="true" />
        ) : (
          <ChevronUp size={16} strokeWidth={2} aria-hidden="true" />
        )}
      </button>

      <div className="pp-term pp-term--dock" aria-hidden={!expanded}>
        <header className="pp-term__chrome">
          <div className="pp-term__title">
            <StatusIndicator
              tone={halted ? 'danger' : 'live'}
              pulse={false}
              label={halted ? 'Halted' : 'Live'}
            />
            <strong>Execution</strong>
            <span>
              {isRfq ? 'RFQ' : 'CLOB'} · {router?.shortName ?? 'Std'} · max {maxSpread} bps
            </span>
          </div>
          <div className="pp-term__mods" role="group" aria-label="Modules">
            {MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={modules[m.id] ? 'is-on' : undefined}
                  onClick={() => setModules((prev) => ({ ...prev, [m.id]: !prev[m.id] }))}
                >
                  <Icon size={11} strokeWidth={2} aria-hidden="true" />
                  {m.label}
                </button>
              );
            })}
          </div>
          <div className="pp-term__actions">
            <button
              type="button"
              className="pp-term__icon"
              aria-label="Pull all quotes"
              title="Pull all quotes"
              disabled={!liveQuotes.length || halted}
              onClick={() => pullAllQuotes('Manual pull from trade terminal')}
            >
              <Shuffle size={14} strokeWidth={2} />
            </button>
            <button
              type="button"
              className={['pp-term__icon', halted ? 'is-danger' : ''].filter(Boolean).join(' ')}
              aria-label={halted ? 'Clear kill switch' : 'Arm kill switch'}
              title={halted ? 'Clear halt' : 'Arm kill'}
              onClick={() => armKillSwitch(!halted, 'Armed from trade terminal')}
            >
              <OctagonX size={14} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="pp-term__icon"
              aria-label="Open trading desk"
              title="Trading desk"
              onClick={() => setActiveNav('trading')}
            >
              <LineChart size={14} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="pp-term__icon"
              aria-label="Risk Engine"
              title="Risk Engine"
              onClick={() => setActiveNav('risk')}
            >
              <ShieldAlert size={14} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="pp-term__icon"
              aria-label="Collapse terminal"
              onClick={() => closeExecTerminal()}
            >
              <ChevronDown size={14} strokeWidth={2} />
            </button>
          </div>
        </header>

        {!openPositions.length ? (
          <div className="pp-term__empty">
            <Layers size={22} strokeWidth={1.6} aria-hidden="true" />
            <p>No open positions — commit from Makerbook to quote.</p>
            <button
              type="button"
              className="lm-btn lm-btn--primary lm-btn--compact"
              onClick={() => {
                closeExecTerminal();
                setActiveNav('makerbook');
              }}
            >
              Open Makerbook
            </button>
          </div>
        ) : (
          <div className="pp-term__stage">
            <div className="pp-term__telemetry" aria-label="Execution telemetry">
              <div className="pp-term__spark">
                <div className="pp-term__spark-meta">
                  <span>
                    <Timer size={11} strokeWidth={2} aria-hidden="true" />
                    Latency
                  </span>
                  <em data-numeric>{Math.round(execution.avgLatencyMs)}ms</em>
                </div>
                <SparkArea values={latencySpark} tone="neutral" label="Latency" />
              </div>
              <div className="pp-term__spark">
                <div className="pp-term__spark-meta">
                  <span>
                    <Gauge size={11} strokeWidth={2} aria-hidden="true" />
                    Fill path
                  </span>
                  <em data-numeric>{Math.round(avgFill)}%</em>
                </div>
                <SparkArea values={fillSpark} tone="bid" label="Fill path" />
              </div>
              <div className="pp-term__spark">
                <div className="pp-term__spark-meta">
                  <span>
                    <Activity size={11} strokeWidth={2} aria-hidden="true" />
                    Flow
                  </span>
                  <em data-numeric>{metrics.tps} tps</em>
                </div>
                <SparkArea values={flowSpark} tone="accent" label="Network flow" />
              </div>
              <div className="pp-term__rings">
                <RingMeter
                  value={execution.quoteUptimePct}
                  label="Uptime"
                  detail={`${execution.activeQuotes} live`}
                  tone={execution.quoteUptimePct >= 70 ? 'ok' : 'warn'}
                />
                <ImbalanceMeter value={imbalance} className="pp-term__imb" />
              </div>
            </div>

            {halted || !quoteGate.ok ? (
              <div className={`pp-term__banner ${halted ? 'is-danger' : 'is-warn'}`}>
                <span>
                  <AlertTriangle size={13} strokeWidth={2} aria-hidden="true" />
                  {halted
                    ? state.risk.lastHaltReason ?? 'Kill switch armed'
                    : quoteGate.reason ?? 'Desk risk gate blocking quotes'}
                </span>
                <button
                  type="button"
                  className="lm-text-link"
                  onClick={() => (halted ? armKillSwitch(false) : setActiveNav('risk'))}
                >
                  {halted ? 'Clear' : 'Engine'}
                </button>
              </div>
            ) : null}

            <div
              className="pp-term__body lm-scroll lm-scroll--y"
              style={{ ['--pp-term-cols' as string]: String(Math.max(1, moduleCount)) }}
            >
              {modules.quote ? (
                <section className="pp-term__module">
                  <header>
                    <span>
                      <Crosshair size={12} strokeWidth={2} aria-hidden="true" />
                      Quote
                    </span>
                    <em>
                      {isRfq ? 'RFQ' : 'CLOB'} · cap {formatUsd(maxQuoteSize)}
                    </em>
                  </header>

                  <div className="pp-term__setups" role="group" aria-label="Quote setups">
                    {(
                      [
                        ['tight', 'Tight'],
                        ['balanced', 'Balanced'],
                        ['wide', 'Wide'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        className={setupId === id ? 'is-on' : undefined}
                        onClick={() => applySetup(id)}
                      >
                        <strong>{label}</strong>
                        <em data-numeric>{spreadSetups[id]} bps</em>
                      </button>
                    ))}
                  </div>

                  <div className="pp-term__form">
                    <label className="pp-field">
                      <span>Position</span>
                      <select
                        value={offerId}
                        onChange={(e) => {
                          setOfferId(e.target.value);
                          const next = state.offers.find((o) => o.requestId === e.target.value);
                          setMarketId(next?.markets[0]?.id ?? '');
                          setSpreadBps(next?.rules.maxSpreadBps ?? 40);
                          setSetupId('balanced');
                        }}
                      >
                        {openPositions.map((p) => (
                          <option key={p.id} value={p.offerId}>
                            {p.venueName ? `${p.venueName} · ` : ''}
                            {p.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="pp-field">
                      <span>Market</span>
                      <select value={marketId} onChange={(e) => setMarketId(e.target.value)}>
                        {(offer?.markets ?? []).map((m) => (
                          <option key={m.id} value={m.id}>
                            {formatContractType(m.contractType)} · {m.title}
                          </option>
                        ))}
                      </select>
                    </label>

                    {binaryOutcomes ? (
                      <div className="pp-term__sides" role="group" aria-label="Answer side">
                        {(
                          [
                            ['both', 'Both'],
                            ['yes', 'Yes'],
                            ['no', 'No'],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            className={outcomeId === id ? 'is-on' : undefined}
                            data-side={id}
                            onClick={() => {
                              setOutcomeId(id);
                              setSide(id);
                            }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <label className="pp-field">
                        <span>Answer</span>
                        <select
                          value={outcomeId}
                          onChange={(e) => {
                            const next = e.target.value;
                            setOutcomeId(next);
                            if (next === 'yes' || next === 'no' || next === 'both') setSide(next);
                            else setSide('yes');
                          }}
                        >
                          {outcomes.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    <div className="pp-term__chips" role="group" aria-label="Size presets">
                      {sizeChips.map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={sizeUsd === n ? 'is-on' : undefined}
                          onClick={() => setSizeUsd(n)}
                        >
                          {n >= 1000 ? `${n / 1000}k` : n}
                        </button>
                      ))}
                      <button
                        type="button"
                        className={sizeUsd === maxQuoteSize ? 'is-on' : undefined}
                        onClick={() => setSizeUsd(maxQuoteSize)}
                      >
                        Max
                      </button>
                    </div>

                    <div className="pp-term__row">
                      <label className="pp-field">
                        <span>Size</span>
                        <input
                          type="number"
                          value={sizeUsd}
                          min={minSize}
                          max={maxQuoteSize}
                          step={100}
                          onChange={(e) =>
                            setSizeUsd(Math.min(maxQuoteSize, Number(e.target.value) || 0))
                          }
                        />
                      </label>
                      <label className="pp-field">
                        <span>Spread bps</span>
                        <input
                          type="number"
                          value={spreadBps}
                          min={1}
                          max={maxSpread}
                          onChange={(e) => setSpreadBps(Number(e.target.value) || 0)}
                        />
                      </label>
                    </div>

                    <StatusProgress
                      value={Math.min(100, (sizeUsd / Math.max(1, maxQuoteSize)) * 100)}
                      tone="info"
                      label="Notional vs cap"
                      compact={false}
                    />

                    <button
                      type="button"
                      className="lm-btn lm-btn--primary pp-term__submit"
                      disabled={!offerId || !marketId || postBusy.busy || halted || !quoteGate.ok}
                      onClick={() => {
                        void postBusy.run(() => {
                          const selectedOutcome = outcomes.find((o) => o.id === outcomeId);
                          quote({
                            offerId,
                            marketId,
                            side: outcomeId === 'both' ? 'both' : side,
                            outcomeId: outcomeId === 'both' ? undefined : outcomeId,
                            outcomeLabel:
                              outcomeId === 'both'
                                ? 'Both'
                                : selectedOutcome?.label ?? outcomeId,
                            sizeUsd: Math.min(sizeUsd, maxQuoteSize),
                            spreadBps,
                          });
                          setModules((m) => ({ ...m, book: true }));
                        });
                      }}
                    >
                      <BusyLabel
                        busy={postBusy.busy}
                        idle={
                          halted
                            ? 'Halted'
                            : !quoteGate.ok
                              ? 'Risk blocked'
                              : isRfq
                                ? 'Submit RFQ'
                                : 'Post quote'
                        }
                        busyText="Routing"
                        progress={postBusy.progress}
                        remainingMs={postBusy.remainingMs}
                      />
                    </button>
                  </div>
                </section>
              ) : null}

              {modules.book ? (
                <section className="pp-term__module">
                  <header>
                    <span>
                      <BookMarked size={12} strokeWidth={2} aria-hidden="true" />
                      Live book
                    </span>
                    <em data-numeric>{liveQuotes.length}</em>
                  </header>
                  {!liveQuotes.length ? (
                    <p className="pp-term__hint">No live quotes on the router path.</p>
                  ) : (
                    <ul className="pp-term__quotes">
                      {liveQuotes.slice(0, 8).map((q) => {
                        const o = state.offers.find((x) => x.requestId === q.offerId);
                        const depth = Math.min(100, (q.sizeUsd / Math.max(1, maxQuoteSize)) * 100);
                        return (
                          <li key={q.id}>
                            <div className="pp-term__quote-main">
                              <strong>
                                {quoteAnswerLabel({
                                  side: q.side,
                                  outcomeId: q.outcomeId,
                                  outcomeLabel: q.outcomeLabel,
                                })}
                              </strong>
                              <span>
                                {o?.venueName ?? q.venueId ?? '—'} · {formatUsd(q.sizeUsd)} ·{' '}
                                {q.spreadBps} bps
                              </span>
                              <i className="pp-term__depth" aria-hidden="true">
                                <b style={{ width: `${depth}%` }} />
                              </i>
                            </div>
                            {q.status === 'live' ? (
                              <button
                                type="button"
                                className="lm-btn lm-btn--ghost lm-btn--compact"
                                disabled={fillBusy.busy || halted || !fillGate.ok}
                                onClick={() => {
                                  void fillBusy.run(() => fill(q.id));
                                }}
                              >
                                <BusyLabel
                                  busy={fillBusy.busy}
                                  idle={halted || !fillGate.ok ? 'Blocked' : 'Fill'}
                                  busyText="…"
                                  progress={fillBusy.progress}
                                  remainingMs={fillBusy.remainingMs}
                                />
                              </button>
                            ) : (
                              <span className="lm-pill lm-pill--danger">{q.status}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              ) : null}

              {modules.path ? (
                <section className="pp-term__module pp-term__module--path">
                  <header>
                    <span>
                      <Route size={12} strokeWidth={2} aria-hidden="true" />
                      Path · risk
                    </span>
                    <em>{router?.shortName ?? 'Standard'}</em>
                  </header>
                  <ul className="pp-term__stats">
                    <li>
                      <Timer size={13} strokeWidth={1.85} aria-hidden="true" />
                      <div>
                        <span>Latency</span>
                        <strong data-numeric>{Math.round(execution.avgLatencyMs)}ms</strong>
                      </div>
                    </li>
                    <li>
                      <Zap size={13} strokeWidth={1.85} aria-hidden="true" />
                      <div>
                        <span>Session fills</span>
                        <strong data-numeric>{execution.fillsSession}</strong>
                      </div>
                    </li>
                    <li>
                      <Target size={13} strokeWidth={1.85} aria-hidden="true" />
                      <div>
                        <span>Avg spread</span>
                        <strong data-numeric>{Math.round(execution.spreadCaptureBps)} bps</strong>
                      </div>
                    </li>
                    <li>
                      <ShieldAlert size={13} strokeWidth={1.85} aria-hidden="true" />
                      <div>
                        <span>Open quote cap</span>
                        <strong data-numeric>
                          {liveQuotes.length}/{risk.maxOpenQuotes}
                        </strong>
                      </div>
                    </li>
                  </ul>
                  <StatusProgress
                    value={(liveQuotes.length / Math.max(1, risk.maxOpenQuotes)) * 100}
                    tone={
                      liveQuotes.length / Math.max(1, risk.maxOpenQuotes) >= 0.8
                        ? 'warn'
                        : 'success'
                    }
                    label="Quote capacity"
                  />
                  <div className="pp-term__path-actions">
                    <button
                      type="button"
                      className="pp-term__tool"
                      disabled={!liveQuotes.length}
                      onClick={() => pullAllQuotes('Manual pull from path module')}
                    >
                      <Shuffle size={13} strokeWidth={2} aria-hidden="true" />
                      Pull quotes
                    </button>
                    <button
                      type="button"
                      className={['pp-term__tool', halted ? 'is-danger' : ''].filter(Boolean).join(' ')}
                      onClick={() => armKillSwitch(!halted, 'Toggled from path module')}
                    >
                      <OctagonX size={13} strokeWidth={2} aria-hidden="true" />
                      {halted ? 'Clear halt' : 'Kill arm'}
                    </button>
                    <button
                      type="button"
                      className="pp-term__tool"
                      onClick={() => setActiveNav('routers')}
                    >
                      <Route size={13} strokeWidth={2} aria-hidden="true" />
                      Routers
                    </button>
                  </div>
                </section>
              ) : null}

              {modules.tape ? (
                <section className="pp-term__module">
                  <header>
                    <span>
                      <ScrollText size={12} strokeWidth={2} aria-hidden="true" />
                      Tape
                    </span>
                    <em data-numeric>
                      {state.trades.length ? state.trades.length : `${metrics.tps} tps`}
                    </em>
                  </header>
                  {state.trades.length ? (
                    <ul className="pp-term__tape">
                      {state.trades.slice(0, 8).map((t) => (
                        <li key={t.id}>
                          <strong data-numeric>{formatUsd(t.notionalUsd)}</strong>
                          <span>
                            {t.latencyMs}ms · eff {t.efficiencyPct?.toFixed?.(0) ?? '—'}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <NetworkTape limit={6} className="pp-term__net-tape" />
                  )}
                </section>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
