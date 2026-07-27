import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { formatUsd, type DeskRiskControls } from '@opfico/liquidity-domain';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Building2,
  Crosshair,
  Fish,
  Gauge,
  OctagonX,
  Percent,
  Radar,
  Scale,
  Settings2,
  Shield,
  ShieldAlert,
  Siren,
  Target,
  TrendingDown,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { DeskPager, usePagination } from '../components/desk/DeskPager';
import { DepthBars, RingMeter, SparkArea } from '../components/desk/LiquidityCharts';
import { BusyLabel } from '../components/desk/LoadingPrimitives';
import { RiskMonitorsPanel } from '../components/desk/RiskMonitorsPanel';
import { Dialog, Sheet } from '../components/desk/Sheet';
import { DirectionCue, StatusProgress } from '../components/desk/StatusPrimitives';
import { exposureByCategory } from '../domain/analytics';
import { useDesk } from '../domain/DeskContext';
import { evaluateRiskGate } from '../domain/store';
import { useBusyAction } from '../hooks/useBusyAction';
import {
  computeRiskEngine,
  formatCompactUsd,
  PATTERN_LABEL,
} from '../live/riskEngine';
import { severityLabel } from '../live/riskMonitors';
import { liveJitter, useLivePulse } from '../live/useLivePulse';

function numField(
  label: string,
  value: number,
  onChange: (n: number) => void,
  hint?: string,
  step = 1000,
) {
  return (
    <label className="pp-field">
      <span>{label}</span>
      <input
        type="number"
        value={value}
        min={0}
        step={step}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
      />
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

function slowSpark(seed: number, beat: number, base: number, amp: number, n = 18): number[] {
  const soft = Math.max(1.1, amp * 0.16);
  return Array.from({ length: n }, (_, i) => {
    const wave = Math.sin(seed * 0.19 + beat * 0.06 + i * 0.42) * soft;
    const jitter = liveJitter(beat, seed, i) * soft * 0.28;
    return Math.max(0, base + wave + jitter);
  });
}

function sevClass(severity: string) {
  return `is-${severity}`;
}

export function RiskView() {
  const {
    exposure,
    state,
    setActiveNav,
    updateRisk,
    armKillSwitch,
    pullAllQuotes,
  } = useDesk();
  const controls = state.risk.controls;
  const saveBusy = useBusyAction(320);
  const haltBusy = useBusyAction(420);
  const pullBusy = useBusyAction(380);
  const [draft, setDraft] = useState<DeskRiskControls>(controls);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [killOpen, setKillOpen] = useState(false);
  const [marketsOpen, setMarketsOpen] = useState(false);
  const [opsTab, setOpsTab] = useState<'tape' | 'actions' | 'policy'>('actions');
  const { tick, now } = useLivePulse(1400);

  const openPositions = state.positions.filter((p) => p.status !== 'closed');
  const connectedPorts = state.ports.filter((p) => p.status === 'connected');

  const engine = useMemo(
    () =>
      computeRiskEngine(tick, {
        ports: state.ports.map((p) => ({
          id: p.id,
          shortName: p.shortName,
          status: p.status,
        })),
        positions: openPositions.map((p) => ({
          id: p.id,
          title: p.title,
          venueName: p.venueName,
          fillPct: p.fillPct,
          capacityUsd: p.capacityUsd,
        })),
        sessionPnlUsd: state.risk.sessionPnlUsd,
        killSwitch: controls.killSwitch,
      }),
    [tick, state.ports, openPositions, state.risk.sessionPnlUsd, controls.killSwitch],
  );

  useEffect(() => {
    setDraft(controls);
  }, [controls]);

  const categories = useMemo(() => exposureByCategory(state), [state]);
  const sessionLoss = Math.max(0, -state.risk.sessionPnlUsd);
  const quoteGate = evaluateRiskGate(state, 'quote');
  const fillGate = evaluateRiskGate(state, 'fill');
  const liveQuotes = state.quotes.filter(
    (q) => q.status === 'live' || q.status === 'breached',
  ).length;

  const threatSpark = useMemo(
    () => slowSpark(7, engine.beat, engine.threatIndex, Math.max(5, engine.threatIndex * 0.16)),
    [engine.beat, engine.threatIndex],
  );
  const depthSpark = useMemo(
    () => slowSpark(13, engine.beat, engine.exchanges[0]?.depthPct ?? 60, 10, 16),
    [engine.beat, engine.exchanges],
  );

  const riskTone =
    controls.killSwitch || engine.peakSeverity === 'critical'
      ? 'accent'
      : engine.peakSeverity === 'elevated'
        ? 'warn'
        : 'ok';

  const hotThreat =
    engine.monitors.find((m) => m.severity === 'critical') ??
    engine.monitors.find((m) => m.severity === 'elevated');

  const exposureMax = Math.max(1, ...engine.exposures.map((e) => e.usd));

  const cue = controls.killSwitch
    ? null
    : hotThreat
      ? {
          tone: (hotThreat.severity === 'critical' ? 'danger' : 'warn') as 'danger' | 'warn',
          title: `${hotThreat.label}: ${severityLabel(hotThreat.severity).toLowerCase()}`,
          detail: `${hotThreat.metric} — ${hotThreat.playbook}`,
          actionLabel: liveQuotes > 0 ? 'Pull quotes' : undefined,
          onAction:
            liveQuotes > 0
              ? () => {
                  void pullBusy.run(() =>
                    pullAllQuotes(`Threat pull · ${hotThreat.label}`),
                  );
                }
              : undefined,
        }
      : !quoteGate.ok
        ? {
            tone: 'warn' as const,
            title: 'Execution gated by desk limits',
            detail: quoteGate.reason ?? 'Adjust controls or free capital before quoting.',
            actionLabel: 'Edit policy',
            onAction: () => setPolicyOpen(true),
          }
        : exposure.concentrationPct > controls.maxConcentrationPct
          ? {
              tone: 'warn' as const,
              title: 'Concentration above desk band',
              detail: `${exposure.concentrationPct.toFixed(0)}% vs cap ${controls.maxConcentrationPct}%`,
              actionLabel: 'Open Makerbook',
              onAction: () => setActiveNav('makerbook'),
            }
          : null;

  const patchDraft = (partial: Partial<DeskRiskControls>) =>
    setDraft((d) => ({ ...d, ...partial }));

  const dirty =
    draft.maxNotionalPerQuoteUsd !== controls.maxNotionalPerQuoteUsd ||
    draft.maxOpenQuotes !== controls.maxOpenQuotes ||
    draft.maxUtilizationPct !== controls.maxUtilizationPct ||
    draft.maxConcentrationPct !== controls.maxConcentrationPct ||
    draft.maxDailyLossUsd !== controls.maxDailyLossUsd ||
    draft.maxCommitUsd !== controls.maxCommitUsd ||
    draft.maxPerMarketCapacityUsd !== controls.maxPerMarketCapacityUsd ||
    draft.blockBreachedQuotes !== controls.blockBreachedQuotes ||
    draft.autoPauseOnUtilBreach !== controls.autoPauseOnUtilBreach;

  const marketPager = usePagination(exposure.byMarket.length, 8, exposure.byMarket.length);
  const marketPage = marketPager.slice(exposure.byMarket);

  function applyPolicy() {
    void saveBusy.run(() => {
      const { killSwitch: _k, ...policy } = draft;
      updateRisk(policy);
      setPolicyOpen(false);
    });
  }

  function confirmKill() {
    void haltBusy.run(() => {
      armKillSwitch(true, 'Manual kill from Risk Engine');
      setKillOpen(false);
    });
  }

  function pull(reason: string) {
    void pullBusy.run(() => pullAllQuotes(reason));
  }

  return (
    <div
      className={[
        'pp-view',
        'pp-risk-room',
        controls.killSwitch ? 'is-halted' : '',
        `is-peak-${engine.peakSeverity}`,
      ]
        .filter(Boolean)
        .join(' ')}
      data-protocol-tour="dash-risk"
    >
      <div className="pp-risk-room__topbar">
        <div className="pp-risk-room__topbar-lead">
          {cue ? (
            <DirectionCue {...cue} />
          ) : (
            <div className="pp-risk-room__clear-cue" role="status">
              <span className="pp-risk-room__clear-cue-mark" aria-hidden="true">
                <Shield size={15} strokeWidth={2} />
              </span>
              <div>
                <strong>Plane clear</strong>
                <p>No elevated monitors · scanning {engine.scanning}</p>
              </div>
            </div>
          )}
        </div>

        <aside className="pp-risk-room__telemetry" aria-label="Live scan telemetry">
          <div className="pp-risk-room__telem-spark">
            <span>Threat</span>
            <strong data-numeric>{controls.killSwitch ? 'HALT' : engine.threatIndex}</strong>
            <div className="pp-risk-room__spark is-telem" aria-hidden="true">
              <SparkArea values={threatSpark} tone="ask" label="Threat index" />
            </div>
          </div>
          <div className="pp-risk-room__telem-spark">
            <span>Depth</span>
            <strong data-numeric>{engine.exchanges[0]?.depthPct ?? 0}%</strong>
            <div className="pp-risk-room__spark is-telem is-wide" aria-hidden="true">
              <SparkArea values={depthSpark} tone="neutral" label="Plane depth" />
            </div>
          </div>
          <ul className="pp-risk-room__telem-stats">
            <li>
              <Building2 size={12} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{engine.coverage.exchanges}</em>
              <span>exch</span>
            </li>
            <li>
              <Target size={12} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{engine.coverage.markets}</em>
              <span>mkts</span>
            </li>
            <li>
              <Users size={12} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{engine.coverage.makers}</em>
              <span>makers</span>
            </li>
            <li>
              <Crosshair size={12} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{liveQuotes}</em>
              <span>quotes</span>
            </li>
            <li>
              <BookOpen size={12} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{openPositions.length}</em>
              <span>books</span>
            </li>
            <li>
              <Activity size={12} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{connectedPorts.length}/{state.ports.length}</em>
              <span>ports</span>
            </li>
          </ul>
        </aside>
      </div>

      <header className="pp-risk-room__command" aria-label="Risk Engine command">
        <div className="pp-risk-room__identity">
          <span className="pp-risk-room__mark" aria-hidden="true">
            <Radar size={18} strokeWidth={2} />
          </span>
          <div>
            <strong>Risk Engine</strong>
            <span>
              360° scan · {engine.scanning}
              <em data-numeric> · beat {engine.beat}</em>
            </span>
          </div>
        </div>

        <ul className="pp-risk-room__kpis" aria-label="Risk Engine KPIs">
          <li>
            <Wallet size={13} strokeWidth={2} aria-hidden="true" />
            <span>Capacity</span>
            <strong data-numeric>{formatUsd(exposure.totalCapacityUsd)}</strong>
          </li>
          <li className={exposure.utilizationPct >= controls.maxUtilizationPct ? 'is-warn' : undefined}>
            <Gauge size={13} strokeWidth={2} aria-hidden="true" />
            <span>Util</span>
            <strong data-numeric>{exposure.utilizationPct.toFixed(0)}%</strong>
          </li>
          <li
            className={
              exposure.concentrationPct > controls.maxConcentrationPct ? 'is-warn' : undefined
            }
          >
            <Percent size={13} strokeWidth={2} aria-hidden="true" />
            <span>Conc</span>
            <strong data-numeric>{exposure.concentrationPct.toFixed(0)}%</strong>
          </li>
          <li className={sessionLoss >= controls.maxDailyLossUsd * 0.7 ? 'is-warn' : undefined}>
            <TrendingDown size={13} strokeWidth={2} aria-hidden="true" />
            <span>P&amp;L</span>
            <strong data-numeric>{formatUsd(state.risk.sessionPnlUsd)}</strong>
          </li>
          <li
            className={
              engine.peakSeverity === 'elevated' || engine.peakSeverity === 'critical'
                ? 'is-warn'
                : undefined
            }
          >
            <Siren size={13} strokeWidth={2} aria-hidden="true" />
            <span>Threat</span>
            <strong data-numeric>{engine.threatIndex}</strong>
          </li>
          <li>
            <Fish size={13} strokeWidth={2} aria-hidden="true" />
            <span>Whale</span>
            <strong data-numeric>{formatUsd(engine.whaleNotionalUsd)}</strong>
          </li>
        </ul>

        <div className="pp-risk-room__actions">
          <button
            type="button"
            className="lm-btn lm-btn--ghost lm-btn--compact"
            onClick={() => setPolicyOpen(true)}
          >
            <Settings2 size={14} strokeWidth={1.85} />
            Policy
          </button>
          <button
            type="button"
            className="lm-btn lm-btn--ghost lm-btn--compact"
            disabled={pullBusy.busy || liveQuotes === 0}
            onClick={() => pull('Manual pull from Risk Engine')}
          >
            <BusyLabel
              busy={pullBusy.busy}
              idle={`Pull (${liveQuotes})`}
              busyText="Pulling"
              progress={pullBusy.progress}
              remainingMs={pullBusy.remainingMs}
            />
          </button>
          {controls.killSwitch ? (
            <button
              type="button"
              className="lm-btn lm-btn--primary lm-btn--compact"
              disabled={haltBusy.busy}
              onClick={() => {
                void haltBusy.run(() => armKillSwitch(false));
              }}
            >
              <BusyLabel
                busy={haltBusy.busy}
                idle="Clear halt"
                busyText="Clearing"
                progress={haltBusy.progress}
                remainingMs={haltBusy.remainingMs}
              />
            </button>
          ) : (
            <button
              type="button"
              className="lm-btn lm-btn--danger lm-btn--compact"
              onClick={() => setKillOpen(true)}
            >
              <OctagonX size={14} strokeWidth={1.75} />
              Kill
            </button>
          )}
        </div>
      </header>

      <div className="pp-risk-room__shell">
        <div className="pp-risk-room__stage">
          <section
            className={[
              'pp-risk-room__latch',
              controls.killSwitch ? 'is-halted' : '',
              engine.peakSeverity === 'critical' ? 'is-critical' : '',
              engine.peakSeverity === 'elevated' ? 'is-elevated' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-label="Threat latch"
          >
            <div className="pp-risk-room__latch-viz">
              <RingMeter
                value={controls.killSwitch ? 100 : engine.threatIndex}
                label={controls.killSwitch ? 'Kill armed' : 'Threat'}
                detail={
                  controls.killSwitch
                    ? (state.risk.lastHaltReason ?? 'Quotes pulled')
                    : `${engine.activeThreats} active · ${severityLabel(engine.peakSeverity)}`
                }
                tone={riskTone}
              />
              <div className="pp-risk-room__latch-meta">
                <header>
                  <span>Risk latch</span>
                  <strong data-numeric>
                    {controls.killSwitch ? 'HALT' : `Index ${engine.threatIndex}`}
                  </strong>
                </header>
                <div className="pp-risk-room__spark" aria-hidden="true">
                  <SparkArea values={threatSpark} tone="ask" label="Threat index" />
                </div>
                <dl>
                  <div>
                    <dt>Session PnL</dt>
                    <dd data-numeric>{formatUsd(state.risk.sessionPnlUsd)}</dd>
                  </div>
                  <div>
                    <dt>Whale cluster</dt>
                    <dd data-numeric>{formatUsd(engine.whaleNotionalUsd)}</dd>
                  </div>
                  <div>
                    <dt>Plane depth</dt>
                    <dd data-numeric>{engine.exchanges[0]?.depthPct ?? '—'}%</dd>
                  </div>
                </dl>
              </div>
              <div className="pp-risk-room__mosaic-wrap">
                <span>Pattern field</span>
                <div className="pp-risk-room__mosaic" aria-hidden="true">
                  {engine.mosaic.map((v, i) => (
                    <i
                      key={i}
                      style={{ '--pp-mosaic': v } as CSSProperties}
                      data-band={v > 0.72 ? 'hot' : v > 0.45 ? 'warm' : 'cool'}
                    />
                  ))}
                </div>
                <div className="pp-risk-room__spark is-wide" aria-hidden="true">
                  <SparkArea values={depthSpark} tone="neutral" label="Plane depth" />
                </div>
              </div>
            </div>

            {engine.alerts[0] ? (
              <button
                type="button"
                className={`pp-risk-room__alert ${sevClass(engine.alerts[0].severity)}`}
                onClick={() => setOpsTab('tape')}
              >
                <AlertTriangle size={15} strokeWidth={2} aria-hidden="true" />
                <span>
                  <strong>{engine.alerts[0].title}</strong>
                  <em>
                    {engine.alerts[0].venue} · {engine.alerts[0].detail}
                  </em>
                </span>
              </button>
            ) : (
              <p className="pp-risk-room__quiet">Monitors clear across plane.</p>
            )}
          </section>

          <div className="pp-risk-room__coverage" aria-label="Scan coverage">
            <span>
              <Building2 size={13} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{engine.coverage.exchanges}</em> exchanges
            </span>
            <span>
              <Target size={13} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{engine.coverage.markets}</em> markets
            </span>
            <span>
              <Users size={13} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{engine.coverage.makers}</em> makers
            </span>
            <span>
              <BookOpen size={13} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{engine.coverage.books}</em> books
            </span>
            <span>
              <Scale size={13} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{engine.coverage.exposures}</em> exposures
            </span>
            <span>
              <Crosshair size={13} strokeWidth={2} aria-hidden="true" />
              <em data-numeric>{connectedPorts.length}</em> ports live
            </span>
          </div>

          <RiskMonitorsPanel
            snap={engine}
            now={now}
            tick={tick}
            canPull={liveQuotes > 0}
            onPullQuotes={() => pull('Threat inspect pull')}
          />

          <div className="pp-risk-room__grid">
            <section className="pp-risk-room__panel" aria-label="Exchange heat">
              <header className="pp-risk-room__panel-head">
                <strong>Exchanges</strong>
                <em>heat · depth · path</em>
              </header>
              <ul className="pp-risk-room__rows">
                {engine.exchanges.map((ex) => (
                  <li key={ex.id} className={sevClass(ex.severity)}>
                    <button type="button" onClick={() => setActiveNav('ports')}>
                      <span className="pp-risk-room__row-main">
                        <strong>{ex.name}</strong>
                        <em>
                          {PATTERN_LABEL[ex.pattern]} · {ex.makersOnline} makers
                        </em>
                      </span>
                      <span
                        className="pp-risk-room__heat"
                        style={{ '--pp-heat': `${ex.heat}%` } as CSSProperties}
                        aria-hidden="true"
                      >
                        <i />
                      </span>
                      <b data-numeric>
                        {ex.depthPct}% · {ex.latencyMs}ms
                      </b>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="pp-risk-room__panel" aria-label="Markets">
              <header className="pp-risk-room__panel-head">
                <strong>Markets</strong>
                <em>edge · notional</em>
              </header>
              <ul className="pp-risk-room__chips">
                {engine.markets.map((m) => (
                  <li key={m.id} className={sevClass(m.severity)}>
                    <button type="button" onClick={() => setActiveNav('makerbook')} title={m.venue}>
                      <strong>{m.label}</strong>
                      <em data-numeric>
                        {m.edgeBps > 0 ? '+' : ''}
                        {m.edgeBps} bps
                      </em>
                      <span>
                        {formatCompactUsd(m.notionalUsd)} · {m.venue}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="pp-risk-room__panel" aria-label="Peer makers">
              <header className="pp-risk-room__panel-head">
                <strong>Peer makers</strong>
                <em>pressure · lean</em>
              </header>
              <ul className="pp-risk-room__peers">
                {engine.peers.map((p) => (
                  <li key={p.id} className={sevClass(p.severity)}>
                    <span className="pp-risk-room__peer-av" aria-hidden="true">
                      {p.handle.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <strong>@{p.handle}</strong>
                      <em>{p.desk}</em>
                    </div>
                    <b data-lean={p.lean} data-numeric>
                      {p.pressure}
                      <span>{p.lean}</span>
                    </b>
                    <StatusProgress
                      value={p.pressure}
                      compact
                      tone={
                        p.severity === 'critical'
                          ? 'critical'
                          : p.severity === 'elevated'
                            ? 'watch'
                            : 'info'
                      }
                    />
                  </li>
                ))}
              </ul>
            </section>

            <section className="pp-risk-room__panel" aria-label="Books and exposure">
              <header className="pp-risk-room__panel-head">
                <strong>Books & exposure</strong>
                <em>
                  {openPositions.length
                    ? `${openPositions.length} open`
                    : 'simulated scan'}
                </em>
              </header>
              <ul className="pp-risk-room__books">
                {engine.books.map((b) => (
                  <li key={b.id} className={sevClass(b.severity)}>
                    <button type="button" onClick={() => setActiveNav('positions')}>
                      <div>
                        <strong>{b.title}</strong>
                        <em>
                          {b.venue} · {formatCompactUsd(b.exposureUsd)}
                        </em>
                      </div>
                      <span data-numeric>
                        {b.fillPct}% · {b.skewBps >= 0 ? '+' : ''}
                        {b.skewBps} bps
                      </span>
                      <i style={{ width: `${Math.max(6, b.fillPct)}%` }} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
              <ul className="pp-risk-room__exposure">
                {engine.exposures.map((e) => (
                  <li key={e.id} className={sevClass(e.severity)}>
                    <span>{e.label}</span>
                    <div className="pp-risk-room__exposure-track" aria-hidden="true">
                      <i style={{ width: `${(e.usd / exposureMax) * 100}%` }} />
                    </div>
                    <em data-numeric>
                      {e.pct}% · {formatCompactUsd(e.usd)}
                    </em>
                  </li>
                ))}
              </ul>
              {categories.length ? (
                <div className="pp-risk-room__depth">
                  <DepthBars rows={categories.slice(0, 5)} formatValue={formatUsd} />
                  <button
                    type="button"
                    className="pp-risk-room__text-link"
                    onClick={() => setMarketsOpen(true)}
                  >
                    Markets sheet →
                  </button>
                </div>
              ) : null}
            </section>
          </div>

          <section className="pp-risk-room__panel pp-risk-room__panel--patterns" aria-label="Detected patterns">
            <header className="pp-risk-room__panel-head">
              <strong>Detected patterns</strong>
              <em>slow tape · {engine.patterns.length} hits</em>
            </header>
            <ul className="pp-risk-room__patterns">
              {engine.patterns.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setOpsTab('tape')}>
                    <span className="pp-risk-room__glyph" data-kind={p.kind} aria-hidden="true">
                      {Array.from({ length: 8 }, (_, i) => (
                        <i
                          key={i}
                          className={(p.intensity / 100) * 8 > i * 0.9 ? 'is-on' : undefined}
                        />
                      ))}
                    </span>
                    <span>
                      <strong>{p.label}</strong>
                      <em>
                        {p.venue} · {p.ageSec}s · {p.detail}
                      </em>
                    </span>
                    <b data-numeric>{p.intensity}</b>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="pp-risk-room__ops" aria-label="Control room">
          <header className="pp-risk-room__ops-head">
            <strong>Control</strong>
            <span>Gates · counter · tape</span>
          </header>

          <section
            className={`pp-risk-room__halt ${controls.killSwitch ? 'is-armed' : ''}`}
            aria-label="Kill switch"
          >
            <div>
              <span>{controls.killSwitch ? 'Kill armed' : 'Kill switch'}</span>
              <p>
                {controls.killSwitch
                  ? (state.risk.lastHaltReason ?? 'Commit · quote · fill blocked')
                  : 'Cancels live quotes and blocks commit · quote · fill.'}
              </p>
            </div>
            {controls.killSwitch ? (
              <button
                type="button"
                className="lm-btn lm-btn--primary lm-btn--compact"
                disabled={haltBusy.busy}
                onClick={() => {
                  void haltBusy.run(() => armKillSwitch(false));
                }}
              >
                Clear
              </button>
            ) : (
              <button
                type="button"
                className="lm-btn lm-btn--danger lm-btn--compact"
                onClick={() => setKillOpen(true)}
              >
                <OctagonX size={14} strokeWidth={1.75} /> Arm
              </button>
            )}
          </section>

          <div className="pp-risk-room__gates">
            <div className={`pp-risk-room__gate ${quoteGate.ok ? 'is-ok' : 'is-blocked'}`}>
              <span>
                <ShieldAlert size={12} strokeWidth={2} aria-hidden="true" />
                Quote
              </span>
              <strong>{quoteGate.ok ? 'Open' : 'Blocked'}</strong>
              <em>{quoteGate.ok ? 'Within bands' : quoteGate.reason}</em>
            </div>
            <div className={`pp-risk-room__gate ${fillGate.ok ? 'is-ok' : 'is-blocked'}`}>
              <span>
                <Shield size={12} strokeWidth={2} aria-hidden="true" />
                Fill
              </span>
              <strong>{fillGate.ok ? 'Open' : 'Blocked'}</strong>
              <em>{fillGate.ok ? 'Allowed' : fillGate.reason}</em>
            </div>
            <div className="pp-risk-room__gate">
              <span>
                <Activity size={12} strokeWidth={2} aria-hidden="true" />
                Quotes
              </span>
              <strong data-numeric>
                {liveQuotes}/{controls.maxOpenQuotes}
              </strong>
              <em>Live + breached</em>
            </div>
            <div className="pp-risk-room__gate">
              <span>
                <TrendingDown size={12} strokeWidth={2} aria-hidden="true" />
                Loss
              </span>
              <strong data-numeric>
                {formatUsd(sessionLoss)}/{formatUsd(controls.maxDailyLossUsd)}
              </strong>
              <em>Daily band</em>
            </div>
          </div>

          <div className="pp-risk-room__tabs" role="tablist" aria-label="Ops panels">
            {(
              [
                ['actions', 'Counter'],
                ['tape', 'Tape'],
                ['policy', 'Policy'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={opsTab === id}
                className={opsTab === id ? 'is-active' : undefined}
                onClick={() => setOpsTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {opsTab === 'actions' ? (
            <div className="pp-risk-room__counter">
              <p className="pp-risk-room__hint">Counter-actions for the live plane</p>
              <button
                type="button"
                className="pp-risk-room__tool"
                disabled={liveQuotes === 0 || pullBusy.busy}
                onClick={() => pull('Counter · pull all near-touch')}
              >
                <Zap size={15} strokeWidth={2} aria-hidden="true" />
                <span>
                  <strong>Pull all quotes</strong>
                  <em>Cancel live size across venues</em>
                </span>
              </button>
              <button
                type="button"
                className="pp-risk-room__tool"
                disabled={liveQuotes === 0 || pullBusy.busy}
                onClick={() => pull(hotThreat?.playbook ?? 'Counter · widen / pull')}
              >
                <Crosshair size={15} strokeWidth={2} aria-hidden="true" />
                <span>
                  <strong>Apply hot playbook</strong>
                  <em>{hotThreat?.playbook ?? 'No elevated detector'}</em>
                </span>
              </button>
              <button
                type="button"
                className="pp-risk-room__tool"
                onClick={() => setActiveNav('makerbook')}
              >
                <Target size={15} strokeWidth={2} aria-hidden="true" />
                <span>
                  <strong>Rebalance via Makerbook</strong>
                  <em>Shift inventory / skew quotes</em>
                </span>
              </button>
              <button
                type="button"
                className="pp-risk-room__tool"
                onClick={() => setActiveNav('ports')}
              >
                <Building2 size={15} strokeWidth={2} aria-hidden="true" />
                <span>
                  <strong>Inspect ports</strong>
                  <em>
                    {connectedPorts.length}/{state.ports.length} connected
                  </em>
                </span>
              </button>
              <button
                type="button"
                className="pp-risk-room__tool"
                onClick={() => setActiveNav('positions')}
              >
                <BookOpen size={15} strokeWidth={2} aria-hidden="true" />
                <span>
                  <strong>Open book</strong>
                  <em>
                    {openPositions.length
                      ? `${openPositions.length} slots live`
                      : 'No open positions'}
                  </em>
                </span>
              </button>
              <button
                type="button"
                className="pp-risk-room__tool is-danger"
                onClick={() => setKillOpen(true)}
                disabled={controls.killSwitch}
              >
                <OctagonX size={15} strokeWidth={2} aria-hidden="true" />
                <span>
                  <strong>Arm kill switch</strong>
                  <em>Full halt · commit · quote · fill</em>
                </span>
              </button>
            </div>
          ) : null}

          {opsTab === 'tape' ? (
            <ul className="pp-risk-room__tape">
              {!engine.alerts.length ? (
                <li className="is-empty">Plane quiet — no elevated signals.</li>
              ) : (
                engine.alerts.map((a) => (
                  <li key={a.id} className={sevClass(a.severity)}>
                    <i aria-hidden="true" />
                    <div>
                      <strong>{a.title}</strong>
                      <em>
                        {a.venue} · {severityLabel(a.severity)}
                        {a.notionalUsd != null ? ` · ${formatUsd(a.notionalUsd)}` : ''}
                      </em>
                      <span>{a.detail}</span>
                    </div>
                    <b data-numeric>{a.ageSec}s</b>
                  </li>
                ))
              )}
            </ul>
          ) : null}

          {opsTab === 'policy' ? (
            <div className="pp-risk-room__policy-peek">
              <ul>
                <li>
                  <span>Max quote</span>
                  <strong data-numeric>{formatUsd(controls.maxNotionalPerQuoteUsd)}</strong>
                </li>
                <li>
                  <span>Open quotes</span>
                  <strong data-numeric>{controls.maxOpenQuotes}</strong>
                </li>
                <li>
                  <span>Util band</span>
                  <strong data-numeric>{controls.maxUtilizationPct}%</strong>
                </li>
                <li>
                  <span>Concentration</span>
                  <strong data-numeric>{controls.maxConcentrationPct}%</strong>
                </li>
                <li>
                  <span>Daily loss</span>
                  <strong data-numeric>{formatUsd(controls.maxDailyLossUsd)}</strong>
                </li>
                <li>
                  <span>Breached quotes</span>
                  <strong>{controls.blockBreachedQuotes ? 'Blocked' : 'Allowed'}</strong>
                </li>
              </ul>
              <button
                type="button"
                className="lm-btn lm-btn--primary lm-btn--compact"
                onClick={() => setPolicyOpen(true)}
              >
                <Settings2 size={14} strokeWidth={1.85} />
                Edit policy
              </button>
            </div>
          ) : null}
        </aside>
      </div>

      <Sheet
        open={policyOpen}
        onClose={() => {
          setPolicyOpen(false);
          setDraft(controls);
        }}
        title="Desk risk policy"
        eyebrow="Enforced on commit · quote · fill"
        width="lg"
        footer={
          <>
            <button
              type="button"
              className="lm-btn lm-btn--ghost"
              disabled={!dirty}
              onClick={() => setDraft(controls)}
            >
              Reset
            </button>
            <button
              type="button"
              className="lm-btn lm-btn--primary"
              disabled={!dirty || saveBusy.busy}
              onClick={applyPolicy}
            >
              <BusyLabel
                busy={saveBusy.busy}
                idle={
                  <>
                    <Shield size={15} strokeWidth={1.75} /> Apply policy
                  </>
                }
                busyText="Saving"
                progress={saveBusy.progress}
                remainingMs={saveBusy.remainingMs}
              />
            </button>
          </>
        }
      >
        <div className="pp-form-grid pp-form-grid--risk">
          {numField(
            'Max quote notional (USD)',
            draft.maxNotionalPerQuoteUsd,
            (n) => patchDraft({ maxNotionalPerQuoteUsd: n }),
            'Larger quotes clip to this size',
          )}
          {numField(
            'Max open quotes',
            draft.maxOpenQuotes,
            (n) => patchDraft({ maxOpenQuotes: n }),
            undefined,
            1,
          )}
          {numField(
            'Max utilization %',
            draft.maxUtilizationPct,
            (n) => patchDraft({ maxUtilizationPct: Math.min(100, n) }),
            'Blocks new quotes (and fills if auto-pause is on)',
            1,
          )}
          {numField(
            'Max concentration %',
            draft.maxConcentrationPct,
            (n) => patchDraft({ maxConcentrationPct: Math.min(100, n) }),
            'Single-market share of capacity',
            1,
          )}
          {numField(
            'Max commit (USD)',
            draft.maxCommitUsd,
            (n) => patchDraft({ maxCommitUsd: n }),
            'Per allocation from Makerbook / Commit',
          )}
          {numField(
            'Max per-market capacity (USD)',
            draft.maxPerMarketCapacityUsd,
            (n) => patchDraft({ maxPerMarketCapacityUsd: n }),
          )}
          {numField(
            'Max daily loss (USD)',
            draft.maxDailyLossUsd,
            (n) => patchDraft({ maxDailyLossUsd: n }),
            'Auto-arms kill switch when session loss hits cap',
          )}
        </div>
        <div className="pp-risk-toggles">
          <label className="pp-field pp-field--row">
            <span>Block breached quotes</span>
            <input
              type="checkbox"
              checked={draft.blockBreachedQuotes}
              onChange={(e) => patchDraft({ blockBreachedQuotes: e.target.checked })}
            />
          </label>
          <label className="pp-field pp-field--row">
            <span>Auto-pause fills at util band</span>
            <input
              type="checkbox"
              checked={draft.autoPauseOnUtilBreach}
              onChange={(e) => patchDraft({ autoPauseOnUtilBreach: e.target.checked })}
            />
          </label>
        </div>
      </Sheet>

      <Sheet
        open={marketsOpen}
        onClose={() => setMarketsOpen(false)}
        title="Exposure by market"
        eyebrow={`${exposure.byMarket.length} markets`}
        width="md"
      >
        {!exposure.byMarket.length ? (
          <p className="lm-empty-inline">No market rows yet.</p>
        ) : (
          <>
            <div className="lm-table-wrap">
              <table className="lm-table">
                <thead>
                  <tr>
                    <th>Market</th>
                    <th>Capacity</th>
                    <th>Filled</th>
                    <th>Headroom</th>
                  </tr>
                </thead>
                <tbody>
                  {marketPage.map((m) => {
                    const headroom = Math.max(
                      0,
                      controls.maxPerMarketCapacityUsd - m.capacityUsd,
                    );
                    return (
                      <tr key={m.marketId}>
                        <td>{m.title}</td>
                        <td data-numeric>{formatUsd(m.capacityUsd)}</td>
                        <td data-numeric>{formatUsd(m.filledUsd)}</td>
                        <td data-numeric>{formatUsd(headroom)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <DeskPager
              page={marketPager.page}
              pageCount={marketPager.pageCount}
              total={marketPager.total}
              from={marketPager.from}
              to={marketPager.to}
              onPage={marketPager.setPage}
              onPrev={marketPager.prev}
              onNext={marketPager.next}
              noun="markets"
            />
          </>
        )}
      </Sheet>

      <Dialog
        open={killOpen}
        onClose={() => setKillOpen(false)}
        title="Arm kill switch?"
        eyebrow="Halts desk execution"
        footer={
          <>
            <button
              type="button"
              className="lm-btn lm-btn--ghost"
              onClick={() => setKillOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="lm-btn lm-btn--danger"
              disabled={haltBusy.busy}
              onClick={confirmKill}
            >
              <BusyLabel
                busy={haltBusy.busy}
                idle={
                  <>
                    <OctagonX size={15} strokeWidth={1.75} /> Arm now
                  </>
                }
                busyText="Arming"
                progress={haltBusy.progress}
                remainingMs={haltBusy.remainingMs}
              />
            </button>
          </>
        }
      >
        <p className="pp-muted" style={{ margin: 0 }}>
          This cancels live quotes and blocks commit, quote, and fill until you clear the switch.
          Use only when threats or losses require an immediate halt.
        </p>
        <ul className="lm-sheet__facts pp-dialog-facts">
          <li>
            <span>Open quotes</span>
            <strong data-numeric>{liveQuotes}</strong>
          </li>
          <li>
            <span>Threat index</span>
            <strong data-numeric>{engine.threatIndex}</strong>
          </li>
          <li>
            <span>Session loss</span>
            <strong data-numeric>{formatUsd(sessionLoss)}</strong>
          </li>
        </ul>
      </Dialog>
    </div>
  );
}
