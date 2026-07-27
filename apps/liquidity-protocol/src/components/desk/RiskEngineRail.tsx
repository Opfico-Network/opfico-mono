import { useMemo, type CSSProperties } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Cable,
  Radar,
  Scale,
  Target,
  Users,
  Wallet,
} from 'lucide-react';
import { formatUsd } from '@opfico/liquidity-domain';
import { RingMeter, SparkArea } from './LiquidityCharts';
import { useDesk } from '../../domain/DeskContext';
import type { DeskNavId } from '../../domain/DeskContext';
import { useNetworkPulse } from '../../live/NetworkPulseContext';
import {
  computeRiskEngine,
  formatCompactUsd,
  PATTERN_LABEL,
  type RiskPatternKind,
} from '../../live/riskEngine';
import type { MonitorSeverity } from '../../live/riskMonitors';
import { liveJitter } from '../../live/useLivePulse';

function slowSpark(seed: number, beat: number, base: number, amp: number, n = 16): number[] {
  const softAmp = Math.max(1.1, amp * 0.16);
  return Array.from({ length: n }, (_, i) => {
    const wave = Math.sin(seed * 0.19 + beat * 0.06 + i * 0.42) * softAmp;
    const jitter = liveJitter(beat, seed, i) * softAmp * 0.28;
    return Math.max(0, base + wave + jitter);
  });
}

function sevClass(severity: MonitorSeverity) {
  return `is-${severity}`;
}

function scoreToSev(score: number): MonitorSeverity {
  if (score >= 82) return 'critical';
  if (score >= 62) return 'elevated';
  if (score >= 38) return 'watch';
  return 'clear';
}

function PatternGlyph({ kind, intensity }: { kind: RiskPatternKind; intensity: number }) {
  const cells = 8;
  return (
    <span className="pp-risk-engine__glyph" data-kind={kind} aria-hidden="true">
      {Array.from({ length: cells }, (_, i) => {
        const on = (intensity / 100) * cells + (i % 3) * 0.15 > i * 0.9;
        return <i key={i} className={on ? 'is-on' : undefined} />;
      })}
    </span>
  );
}

export function RiskEngineRail() {
  const { state, offers, setActiveNav } = useDesk();
  const { tick } = useNetworkPulse();

  const openPositions = state.positions.filter((p) => p.status !== 'closed');
  const connectedPorts = state.ports.filter((p) => p.status === 'connected');
  const killSwitch = state.risk.controls.killSwitch;
  const claimable = state.wallet.claimableUsd;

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
        killSwitch,
      }),
    [tick, state.ports, openPositions, state.risk.sessionPnlUsd, killSwitch],
  );

  const threatSpark = useMemo(
    () => slowSpark(7, engine.beat, engine.threatIndex, Math.max(5, engine.threatIndex * 0.16)),
    [engine.beat, engine.threatIndex],
  );
  const depthSpark = useMemo(
    () => slowSpark(13, engine.beat, engine.exchanges[0]?.depthPct ?? 60, 10, 14),
    [engine.beat, engine.exchanges],
  );

  const riskTone =
    killSwitch || engine.peakSeverity === 'critical'
      ? 'accent'
      : engine.peakSeverity === 'elevated'
        ? 'warn'
        : 'ok';

  const hotAlert = engine.alerts[0];
  const exposureMax = Math.max(1, ...engine.exposures.map((e) => e.usd));

  function go(nav: DeskNavId) {
    setActiveNav(nav);
  }

  return (
    <div
      className={[
        'pp-risk-engine',
        'pp-risk-engine--panel',
        killSwitch ? 'is-halted' : '',
        `is-peak-${engine.peakSeverity}`,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label="Risk engine"
    >
      <div className="pp-risk-engine__scan" aria-live="polite">
        Scanning · {engine.scanning}
      </div>

      <div className="pp-risk-engine__vitals" aria-label="Desk vitals">
        <button type="button" onClick={() => go('ports')} title="Ports">
          <Cable size={12} strokeWidth={2} aria-hidden="true" />
          <em data-numeric>{connectedPorts.length}</em>
        </button>
        <button type="button" onClick={() => go('makerbook')} title="Makerbook">
          <Target size={12} strokeWidth={2} aria-hidden="true" />
          <em data-numeric>{offers.length}</em>
        </button>
        <button type="button" onClick={() => go('positions')} title="Positions">
          <BookOpen size={12} strokeWidth={2} aria-hidden="true" />
          <em data-numeric>{openPositions.length}</em>
        </button>
        <button
          type="button"
          className={claimable > 0 ? 'is-hot' : undefined}
          onClick={() => go('clearance')}
          title="Claimable"
        >
          <Scale size={12} strokeWidth={2} aria-hidden="true" />
          <em data-numeric>{formatUsd(claimable)}</em>
        </button>
        <button type="button" onClick={() => go('wallet')} title="Available">
          <Wallet size={12} strokeWidth={2} aria-hidden="true" />
          <em data-numeric>{formatUsd(state.wallet.availableUsd)}</em>
        </button>
      </div>

      <section
        className={[
          'pp-risk-engine__latch',
          killSwitch ? 'is-halted' : '',
          engine.peakSeverity === 'critical' ? 'is-critical' : '',
          engine.peakSeverity === 'elevated' ? 'is-elevated' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label="Risk latch"
      >
        <header className="pp-risk-engine__latch-head">
          <div className="pp-risk-engine__latch-lead">
            <span className="pp-risk-engine__mark" aria-hidden="true">
              <Radar size={16} strokeWidth={2} />
            </span>
            <div>
              <span>Risk latch</span>
              <strong data-numeric>{killSwitch ? 'HALT' : `Index ${engine.threatIndex}`}</strong>
            </div>
          </div>
          <button type="button" className="pp-risk-engine__link" onClick={() => go('risk')}>
            Open →
          </button>
        </header>

        <div className="pp-risk-engine__latch-viz">
          <RingMeter
            value={killSwitch ? 100 : engine.threatIndex}
            label={killSwitch ? 'Kill armed' : 'Threat'}
            detail={
              killSwitch
                ? (state.risk.lastHaltReason ?? 'Quotes pulled')
                : `${engine.activeThreats} active`
            }
            tone={riskTone}
          />
          <div className="pp-risk-engine__pnl">
            <span>Session PnL</span>
            <div className="pp-risk-engine__spark" aria-hidden="true">
              <SparkArea values={threatSpark} tone="ask" label="Threat index" />
            </div>
            <em data-numeric>{formatUsd(state.risk.sessionPnlUsd)}</em>
          </div>
        </div>

        {hotAlert ? (
          <button
            type="button"
            className={`pp-risk-engine__alert ${sevClass(hotAlert.severity)}`}
            onClick={() => go('risk')}
          >
            <AlertTriangle size={14} strokeWidth={2} aria-hidden="true" />
            <span>
              <strong>{hotAlert.title}</strong>
              <em>
                {hotAlert.venue} · {hotAlert.detail}
              </em>
            </span>
          </button>
        ) : (
          <p className="pp-risk-engine__clear">Monitors clear across plane.</p>
        )}
      </section>

      <div className="pp-risk-engine__coverage" aria-label="Scan coverage">
        <span>
          <Building2 size={12} strokeWidth={2} aria-hidden="true" />
          <em data-numeric>{engine.coverage.exchanges}</em> exchanges
        </span>
        <span>
          <Target size={12} strokeWidth={2} aria-hidden="true" />
          <em data-numeric>{engine.coverage.markets}</em> markets
        </span>
        <span>
          <Users size={12} strokeWidth={2} aria-hidden="true" />
          <em data-numeric>{engine.coverage.makers}</em> makers
        </span>
        <span>
          <BookOpen size={12} strokeWidth={2} aria-hidden="true" />
          <em data-numeric>{engine.coverage.books}</em> books
        </span>
      </div>

      <section className="pp-risk-engine__block" aria-label="Pattern mosaic">
        <header className="pp-risk-engine__block-head">
          <strong>Pattern field</strong>
          <em>beat {engine.beat}</em>
        </header>
        <div className="pp-risk-engine__mosaic" aria-hidden="true">
          {engine.mosaic.map((v, i) => (
            <i
              key={i}
              style={{ '--pp-mosaic': v } as CSSProperties}
              data-band={v > 0.72 ? 'hot' : v > 0.45 ? 'warm' : 'cool'}
            />
          ))}
        </div>
        <div className="pp-risk-engine__spark is-wide" aria-hidden="true">
          <SparkArea values={depthSpark} tone="neutral" label="Plane depth" />
        </div>
      </section>

      <section className="pp-risk-engine__block" aria-label="Exchange heat">
        <header className="pp-risk-engine__block-head">
          <strong>Exchanges</strong>
          <em>heat · depth · path</em>
        </header>
        <ul className="pp-risk-engine__rows">
          {engine.exchanges.slice(0, 6).map((ex) => (
            <li key={ex.id} className={sevClass(ex.severity)}>
              <button type="button" onClick={() => go('ports')}>
                <span className="pp-risk-engine__row-main">
                  <strong>{ex.name}</strong>
                  <em>
                    {PATTERN_LABEL[ex.pattern]} · {ex.makersOnline} makers
                  </em>
                </span>
                <span
                  className="pp-risk-engine__heat"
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

      <section className="pp-risk-engine__block" aria-label="Markets">
        <header className="pp-risk-engine__block-head">
          <strong>Markets</strong>
          <em>edge · notional</em>
        </header>
        <ul className="pp-risk-engine__chips">
          {engine.markets.slice(0, 8).map((m) => (
            <li key={m.id} className={sevClass(m.severity)}>
              <button type="button" onClick={() => go('makerbook')} title={m.venue}>
                <strong>{m.label}</strong>
                <em data-numeric>
                  {m.edgeBps > 0 ? '+' : ''}
                  {m.edgeBps} bps
                </em>
                <span>{formatCompactUsd(m.notionalUsd)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="pp-risk-engine__block" aria-label="Peer makers">
        <header className="pp-risk-engine__block-head">
          <strong>Peer makers</strong>
          <em>pressure · lean</em>
        </header>
        <ul className="pp-risk-engine__peers">
          {engine.peers.slice(0, 6).map((p) => (
            <li key={p.id} className={sevClass(p.severity)}>
              <span className="pp-risk-engine__peer-av" aria-hidden="true">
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
            </li>
          ))}
        </ul>
      </section>

      <section className="pp-risk-engine__block" aria-label="Book exposure">
        <header className="pp-risk-engine__block-head">
          <strong>Books & exposure</strong>
          <em>fill · skew</em>
        </header>
        <ul className="pp-risk-engine__books">
          {engine.books.slice(0, 4).map((b) => (
            <li key={b.id} className={sevClass(b.severity)}>
              <button type="button" onClick={() => go('positions')}>
                <div>
                  <strong>{b.title}</strong>
                  <em>
                    {b.venue} · {formatCompactUsd(b.exposureUsd)}
                  </em>
                </div>
                <span className="pp-risk-engine__book-meta" data-numeric>
                  {b.fillPct}% · {b.skewBps >= 0 ? '+' : ''}
                  {b.skewBps} bps
                </span>
                <i
                  className="pp-risk-engine__book-bar"
                  style={{ width: `${Math.max(6, b.fillPct)}%` }}
                  aria-hidden="true"
                />
              </button>
            </li>
          ))}
        </ul>
        <ul className="pp-risk-engine__exposure">
          {engine.exposures.map((e) => (
            <li key={e.id} className={sevClass(e.severity)}>
              <span>{e.label}</span>
              <div className="pp-risk-engine__exposure-track" aria-hidden="true">
                <i style={{ width: `${(e.usd / exposureMax) * 100}%` }} />
              </div>
              <em data-numeric>
                {e.pct}% · {formatCompactUsd(e.usd)}
              </em>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="pp-risk-engine__block pp-risk-engine__block--patterns"
        aria-label="Detected patterns"
      >
        <header className="pp-risk-engine__block-head">
          <strong>Detected patterns</strong>
          <em>slow tape</em>
        </header>
        <ul className="pp-risk-engine__patterns">
          {engine.patterns.slice(0, 7).map((p) => (
            <li key={p.id} className={sevClass(scoreToSev(p.intensity))}>
              <button type="button" onClick={() => go('risk')}>
                <PatternGlyph kind={p.kind} intensity={p.intensity} />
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
  );
}
