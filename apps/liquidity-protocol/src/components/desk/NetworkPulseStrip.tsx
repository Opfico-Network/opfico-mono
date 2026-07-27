import {
  Activity,
  Gauge,
  Radio,
  Timer,
  Users,
  Waves,
} from 'lucide-react';
import { useMemo } from 'react';
import {
  formatNetworkCount,
  formatNetworkUsd,
} from '../../live/networkPulse';
import { useNetworkPulse } from '../../live/NetworkPulseContext';
import { formatLiveClock } from '../../live/useLivePulse';
import { AmbientBars } from '../../visuals/deskMarks';

type Density = 'full' | 'compact' | 'float';

/** Ambient Opfico plane telemetry — distinct from personal desk KPIs. */
export function NetworkPulseStrip({ density = 'full' }: { density?: Density }) {
  const { metrics, now } = useNetworkPulse();

  if (density === 'compact') {
    return (
      <div className="pp-network pp-network--compact" aria-label="Network pulse">
        <AmbientBars />
        <StatusDot />
        <span className="pp-network__live">LIVE</span>
        <i className="pp-network__sep" aria-hidden="true" />
        <Waves size={12} strokeWidth={2} aria-hidden="true" />
        <strong data-numeric>
          {formatNetworkUsd(metrics.vol24hUsd)}
        </strong>
        <span>24h routed</span>
        <i className="pp-network__sep" aria-hidden="true" />
        <Activity size={12} strokeWidth={2} aria-hidden="true" />
        <strong data-numeric>
          {formatNetworkCount(metrics.fillsPerMin)}
        </strong>
        <span>/min</span>
        <i className="pp-network__sep" aria-hidden="true" />
        <em data-numeric>{formatLiveClock(now)}</em>
      </div>
    );
  }

  if (density === 'float') {
    return <NetworkFloatBar />;
  }

  return (
    <section className="pp-network" aria-label="Opfico network pulse">
      <header className="pp-network__head">
        <div className="pp-network__brand">
          <StatusDot />
          <div>
            <span className="pp-network__kicker">Opfico plane</span>
            <strong>Network live</strong>
          </div>
        </div>
        <AmbientBars />
        <span className="pp-network__clock" data-numeric>
          {formatLiveClock(now)}
        </span>
      </header>
      <ul className="pp-network__metrics">
        <li>
          <Users size={14} strokeWidth={1.85} aria-hidden="true" />
          <span>Makers online</span>
          <strong data-numeric>
            {formatNetworkCount(metrics.makersOnline)}
          </strong>
        </li>
        <li>
          <Waves size={14} strokeWidth={1.85} aria-hidden="true" />
          <span>24h routed</span>
          <strong data-numeric>
            {formatNetworkUsd(metrics.vol24hUsd)}
          </strong>
        </li>
        <li>
          <Activity size={14} strokeWidth={1.85} aria-hidden="true" />
          <span>Session flow</span>
          <strong data-numeric>
            {formatNetworkUsd(metrics.routedSessionUsd)}
          </strong>
        </li>
        <li>
          <Radio size={14} strokeWidth={1.85} aria-hidden="true" />
          <span>Quotes · fills/min</span>
          <strong data-numeric>
            {formatNetworkCount(metrics.quotesLive)}
            <em> · {formatNetworkCount(metrics.fillsPerMin)}/m</em>
          </strong>
        </li>
        <li>
          <Gauge size={14} strokeWidth={1.85} aria-hidden="true" />
          <span>Depth · path</span>
          <strong data-numeric>
            {formatNetworkUsd(metrics.depthUsd)}
            <em> · {metrics.pathMs}ms</em>
          </strong>
        </li>
      </ul>
    </section>
  );
}

/** Sleek floor ticker — few anchors + scrolling plane flow. No actions. */
function NetworkFloatBar() {
  const { metrics, now, tape, tick } = useNetworkPulse();
  const tapeGeneration = Math.floor(tick / 12);
  // Hold marquee rows steady so the CSS scroll doesn't restart on every pulse.
  const calmTape = useMemo(() => tape, [tapeGeneration]);
  const stream = calmTape.length ? [...calmTape, ...calmTape] : [];

  return (
    <div className="pp-network pp-network--float" aria-label="Network pulse">
      <div className="pp-network__anchors" aria-label="Plane anchors">
        <span className="pp-network__live-chip">
          <StatusDot />
          <strong className="pp-network__live">LIVE</strong>
        </span>
        <span className="pp-network__anchor" title="Makers online">
          <strong data-numeric>{formatNetworkCount(metrics.makersOnline)}</strong>
          <span>makers</span>
        </span>
        <span className="pp-network__anchor" title="Aggregate depth">
          <strong data-numeric>{formatNetworkUsd(metrics.depthUsd)}</strong>
          <span>depth</span>
        </span>
        <span className="pp-network__anchor" title="24h routed">
          <strong data-numeric>{formatNetworkUsd(metrics.vol24hUsd)}</strong>
          <span>24h</span>
        </span>
        <span className="pp-network__anchor" title="Fills per minute">
          <strong data-numeric>{formatNetworkCount(metrics.fillsPerMin)}</strong>
          <span>/min</span>
        </span>
      </div>

      <div className="pp-network__marquee" aria-live="off">
        {stream.length ? (
          <div className="pp-network__marquee-track">
            {stream.map((row, i) => (
              <span key={`marquee-${i}`} className="pp-network__marquee-item">
                <em data-numeric>{formatNetworkUsd(row.notionalUsd)}</em>
                <strong>
                  {row.venue} · {row.action}
                </strong>
                <span>
                  {row.path} · {row.latencyMs}ms
                </span>
              </span>
            ))}
          </div>
        ) : (
          <span className="pp-network__marquee-empty">Waiting for plane flow…</span>
        )}
      </div>

      <span className="pp-network__clock" data-numeric>
        <Timer size={11} strokeWidth={2} aria-hidden="true" />
        {formatLiveClock(now)}
      </span>
    </div>
  );
}

function StatusDot() {
  return <i className="pp-network__dot" aria-hidden="true" />;
}

/** Scrolling-feel network activity rows. */
export function NetworkTape({
  limit = 8,
  className = '',
}: {
  limit?: number;
  className?: string;
}) {
  const { tape, tick } = useNetworkPulse();
  const rows = tape.slice(0, limit);

  return (
    <ul className={['pp-tape', 'pp-tape--network', className].filter(Boolean).join(' ')}>
      {rows.map((row) => (
        <li
          key={row.id}
          data-tick={tick}
        >
          <i aria-hidden="true" />
          <div>
            <strong className="lm-row-title">
              {row.venue} · {row.action}
            </strong>
            <span className="lm-row-meta">
              {row.path} · {row.latencyMs}ms · {row.makers} makers
            </span>
          </div>
          <em data-numeric>{formatNetworkUsd(row.notionalUsd)}</em>
        </li>
      ))}
    </ul>
  );
}
