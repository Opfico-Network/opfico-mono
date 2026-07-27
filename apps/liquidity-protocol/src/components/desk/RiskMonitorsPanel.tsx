import { useEffect, useState } from 'react';
import {
  Activity,
  Binary,
  Crosshair,
  Fish,
  Gauge,
  Layers,
  Orbit,
  Radio,
  Scale,
  Siren,
  Timer,
  Waves,
  X,
  type LucideIcon,
} from 'lucide-react';
import { formatUsd } from '@opfico/liquidity-domain';
import { ColHead, TextLink } from './BoardPrimitives';
import { InspectSplit } from './InspectSplit';
import { StatusIndicator, StatusProgress } from './StatusPrimitives';
import { formatLiveClock } from '../../live/useLivePulse';
import {
  severityLabel,
  type RiskMonitor,
  type RiskMonitorId,
  type RiskMonitorSnapshot,
} from '../../live/riskMonitors';

const MONITOR_ICONS: Record<RiskMonitorId, LucideIcon> = {
  whale: Fish,
  spoof: Layers,
  toxic: Crosshair,
  cascade: Waves,
  skew: Scale,
  stuffing: Radio,
  basis: Gauge,
  airpocket: Siren,
  sandwich: Orbit,
  latency: Timer,
  wash: Binary,
  oracle: Activity,
};

const MONITOR_ACCENT: Record<RiskMonitorId, string> = {
  whale: 'blue',
  spoof: 'amber',
  toxic: 'red',
  cascade: 'slate',
  skew: 'teal',
  stuffing: 'ink',
  basis: 'emerald',
  airpocket: 'red',
  sandwich: 'amber',
  latency: 'slate',
  wash: 'ink',
  oracle: 'teal',
};

function severityClass(severity: string) {
  return `is-${severity}`;
}

function MonitorInspect({
  monitor,
  alerts,
  onClose,
  onPullQuotes,
  canPull,
}: {
  monitor: RiskMonitor;
  alerts: RiskMonitorSnapshot['alerts'];
  onClose: () => void;
  onPullQuotes?: () => void;
  canPull?: boolean;
}) {
  const Icon = MONITOR_ICONS[monitor.id];
  const related = alerts.filter((a) => a.monitorId === monitor.id);

  return (
    <article className="pp-inspect pp-risk-inspect">
      <header className="pp-inspect__head">
        <div className="pp-risk-inspect__art" data-accent={MONITOR_ACCENT[monitor.id]}>
          <Icon size={28} strokeWidth={1.5} />
        </div>
        <div className="pp-risk-inspect__title">
          <StatusIndicator
            tone={
              monitor.severity === 'critical'
                ? 'critical'
                : monitor.severity === 'elevated'
                  ? 'warn'
                  : monitor.severity === 'watch'
                    ? 'watch'
                    : 'live'
            }
            label={severityLabel(monitor.severity)}
          />
          <h2 className="lm-row-title">{monitor.label}</h2>
          <p className="pp-muted">{monitor.blurb}</p>
        </div>
        <button
          type="button"
          className="lm-btn lm-btn--ghost lm-btn--compact pp-risk-inspect__close"
          onClick={onClose}
          aria-label="Close inspect"
        >
          <X size={14} strokeWidth={2} />
        </button>
      </header>

      <p className="pp-risk-inspect__metric" data-numeric>
        {monitor.metric}
      </p>
      <StatusProgress
        value={monitor.score}
        label="Threat score"
        tone={
          monitor.severity === 'critical'
            ? 'critical'
            : monitor.severity === 'elevated'
              ? 'watch'
              : monitor.severity === 'watch'
                ? 'info'
                : 'good'
        }
      />

      <ul className="lm-sheet__facts">
        <li>
          <span>Detail</span>
          <strong>{monitor.detail}</strong>
        </li>
        {monitor.venue ? (
          <li>
            <span>Venue</span>
            <strong>{monitor.venue}</strong>
          </li>
        ) : null}
        <li>
          <span>Playbook</span>
          <strong>{monitor.playbook}</strong>
        </li>
      </ul>

      <div className="pp-risk-inspect__actions">
        {canPull && onPullQuotes ? (
          <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" onClick={onPullQuotes}>
            Pull quotes
          </button>
        ) : null}
        <TextLink onClick={onClose}>Dismiss →</TextLink>
      </div>

      {related.length ? (
        <>
          <ColHead title="Related signals" meta={`${related.length}`} />
          <ul className="pp-tape pp-tape--risk">
            {related.map((a) => (
              <li key={a.id} className={severityClass(a.severity)}>
                <i aria-hidden="true" />
                <div>
                  <strong className="lm-row-title">{a.title}</strong>
                  <span className="lm-row-meta">
                    {a.venue}
                    {a.notionalUsd != null ? ` · ${formatUsd(a.notionalUsd)}` : ''}
                  </span>
                  <em>{a.detail}</em>
                </div>
                <span data-numeric>{a.ageSec}s</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </article>
  );
}

export function RiskMonitorsPanel({
  snap,
  now,
  tick,
  onPullQuotes,
  canPull,
}: {
  snap: RiskMonitorSnapshot;
  now: number;
  tick: number;
  onPullQuotes?: () => void;
  canPull?: boolean;
}) {
  const [selectedId, setSelectedId] = useState<RiskMonitorId | null>(null);

  useEffect(() => {
    if (!selectedId) return;
    if (!snap.monitors.some((m) => m.id === selectedId)) setSelectedId(null);
  }, [selectedId, snap.monitors]);

  const selected = snap.monitors.find((m) => m.id === selectedId) ?? null;
  const hot = snap.monitors
    .filter((m) => m.severity === 'elevated' || m.severity === 'critical')
    .sort((a, b) => b.score - a.score)[0];

  return (
    <section className="pp-plane pp-risk-monitors" aria-label="Market threat monitors">
      <ColHead
        title="Threat detectors"
        meta={`${snap.activeThreats} active · index ${snap.threatIndex}`}
        action={
          <StatusIndicator
            tone={
              snap.peakSeverity === 'critical'
                ? 'critical'
                : snap.peakSeverity === 'elevated'
                  ? 'warn'
                  : snap.peakSeverity === 'watch'
                    ? 'watch'
                    : 'live'
            }
            pulse
            label={`LIVE · ${formatLiveClock(now)}`}
          />
        }
      />

      {hot && !selected ? (
        <div className={`pp-risk-monitors__playbook ${severityClass(hot.severity)}`}>
          <strong>{hot.label}</strong>
          <span>{hot.playbook}</span>
          <TextLink onClick={() => setSelectedId(hot.id)}>Inspect →</TextLink>
        </div>
      ) : null}

      <InspectSplit
        open
        className="pp-risk-monitors__split"
        main={
          <nav
            className="pp-launcher pp-launcher--risk"
            aria-label="Threat detectors"
            key={`mon-${tick}`}
          >
            {snap.monitors.map((m) => {
              const Icon = MONITOR_ICONS[m.id];
              const hotTile = m.severity === 'elevated' || m.severity === 'critical';
              const active = selectedId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={[
                    'pp-launcher__tile',
                    active || hotTile ? 'is-active' : '',
                    m.severity === 'clear' ? 'is-empty' : '',
                    severityClass(m.severity),
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  data-accent={MONITOR_ACCENT[m.id]}
                  data-monitor={m.id}
                  aria-pressed={active}
                  title={`${m.metric} · ${m.playbook}`}
                  onClick={() => setSelectedId((cur) => (cur === m.id ? null : m.id))}
                >
                  <span className="pp-launcher__art pp-launcher__art--glyph" aria-hidden="true">
                    <Icon size={20} strokeWidth={1.55} />
                  </span>
                  <span className="pp-launcher__copy">
                    <strong>{m.label}</strong>
                    <span>{m.metric}</span>
                  </span>
                  <em
                    className={[
                      'pp-launcher__count',
                      m.severity === 'critical' || m.severity === 'elevated' ? 'is-alert' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    data-numeric
                  >
                    {Math.round(m.score)}
                  </em>
                </button>
              );
            })}
          </nav>
        }
        inspect={
          selected ? (
            <MonitorInspect
              monitor={selected}
              alerts={snap.alerts}
              onClose={() => setSelectedId(null)}
              onPullQuotes={onPullQuotes}
              canPull={canPull}
            />
          ) : (
            <div className="pp-risk-alerts">
              <ColHead
                title="Threat tape"
                meta={snap.alerts.length ? `${snap.alerts.length} signals` : 'Quiet'}
              />
              <p className="pp-muted pp-risk-alerts__hint">
                Select a detector for playbook and actions.
              </p>
              {!snap.alerts.length ? (
                <p className="lm-empty-inline">Plane is quiet.</p>
              ) : (
                <ul className="pp-tape pp-tape--risk">
                  {snap.alerts.slice(0, 6).map((a) => (
                    <li key={a.id} className={severityClass(a.severity)}>
                      <i aria-hidden="true" />
                      <div>
                        <button
                          type="button"
                          className="pp-risk-alerts__jump"
                          onClick={() => setSelectedId(a.monitorId)}
                        >
                          {a.title}
                        </button>
                        <span className="lm-row-meta">
                          {a.venue} · {severityLabel(a.severity)}
                        </span>
                      </div>
                      <span data-numeric>{a.ageSec}s</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        }
      />
    </section>
  );
}
