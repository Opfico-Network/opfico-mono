import {
  Activity,
  ArrowRight,
  Cloud,
  KeyRound,
  MapPin,
  Network,
  Route,
  Server,
  Settings2,
  Shield,
  Terminal,
  Trash2,
  Waypoints,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { ColHead, Eyebrow, TextLink } from '../components/BoardPrimitives';
import { EmptyGuide } from '../components/EmptyGuide';
import { DirectionCue, StatusIndicator, StatusProgress } from '../components/StatusPrimitives';
import { formatLiveClock, liveJitter, useLivePulse } from '../live/useLivePulse';
import { useOptionalStatus } from '../status/StatusContext';

export type RouterSummary = {
  name: string;
  exchangeType: string;
  environment: string;
  protocols: string;
  language: string;
  authMethod: string;
  routingMode: string;
  policyCount: number;
  defaultPolicyName: string;
  savedPolicyCount: number;
  cloudProvider: string;
  cloudRegion: string;
};

export type ConfiguredRouter = RouterSummary & {
  id: string;
  status: 'live';
  createdAt: string;
};

function formatRelative(value: string) {
  try {
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 48) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  } catch {
    return value;
  }
}

function formatCreated(value: string) {
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value));
  } catch {
    return value;
  }
}

function hashSeed(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function LatencyChart({ values, bump }: { values: number[]; bump?: boolean }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = Math.max(max - min, 1);
  const w = 220;
  const h = 56;
  const pad = 4;
  const coords = values.map((value, index) => {
    const x = pad + (index / (values.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (value - min) / range) * (h - pad * 2);
    return { x, y };
  });
  const line = coords.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${pad},${h - pad} ${line} ${w - pad},${h - pad}`;
  const tip = coords[coords.length - 1];
  return (
    <svg
      className={['lm-rh__chart', bump ? 'is-bump' : ''].filter(Boolean).join(' ')}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lm-rh-latency" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon fill="url(#lm-rh-latency)" points={area} />
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={line}
      />
      {tip ? <circle className="lm-rh__chart-tip" cx={tip.x} cy={tip.y} r="2.6" /> : null}
    </svg>
  );
}

export function RouterHomeView({
  router,
  activeRequestCount = 0,
  onConfigureRouter,
  onModifyRouter,
  onRemoveRouter,
  onOpenRequestbook,
}: {
  router: ConfiguredRouter | null;
  activeRequestCount?: number;
  onConfigureRouter: () => void;
  onModifyRouter: () => void;
  onRemoveRouter: () => void;
  onOpenRequestbook?: () => void;
}) {
  const status = useOptionalStatus();
  const { tick, now } = useLivePulse(1200, Boolean(router));
  const seed = hashSeed(router?.id ?? 'idle');
  const [spark, setSpark] = useState(() =>
    Array.from({ length: 28 }, (_, index) => {
      const wave = Math.sin(index / 3.2 + (seed % 7)) * 4;
      const bump = ((seed >> (index % 8)) & 3) * 1.4;
      return Math.max(8, 18 + wave + bump);
    }),
  );
  const [chartBump, setChartBump] = useState(false);

  useEffect(() => {
    if (!router || tick === 0) return;
    const sample = Math.max(
      8,
      16 + liveJitter(tick, seed, 4) * 5 + (activeRequestCount > 0 ? 2 : 0),
    );
    setSpark((prev) => [...prev.slice(1), Number(sample.toFixed(1))]);
    setChartBump(true);
    const clear = window.setTimeout(() => setChartBump(false), 420);
    return () => window.clearTimeout(clear);
  }, [tick, router, seed, activeRequestCount]);

  if (!router) {
    return (
      <div className="lm-board lm-board--nested">
        <EmptyGuide
          tone="accent"
          icon={Settings2}
          title="No router configured yet"
          description="One router per workspace — connect exchange, policies, and deploy to unlock markets and procurement."
          actions={[
            { label: 'Configure router', onClick: onConfigureRouter, primary: true },
            ...(onOpenRequestbook
              ? [{ label: 'Requestbook', onClick: onOpenRequestbook }]
              : []),
          ]}
        />
      </div>
    );
  }

  const activeRouter = router;
  const latency = Math.round(spark[spark.length - 1] ?? 12 + (seed % 16));
  const uptimeDays = 14 + (seed % 40);
  const displayId = `RTR-${String(1000 + (seed % 9000)).slice(0, 3)}`;
  const healthPct = Math.min(99, Math.max(80, 88 + (seed % 10) + liveJitter(tick, seed, 2) * 2));
  const policyReadyPct = Math.min(
    100,
    Math.round(
      (activeRouter.savedPolicyCount /
        Math.max(1, activeRouter.policyCount || activeRouter.savedPolicyCount)) *
        100,
    ) || 100,
  );
  const loadPct = Math.min(
    100,
    activeRequestCount * 28 + 12 + liveJitter(tick, seed, 5) * 3,
  );

  function handleRemove() {
    onRemoveRouter();
    status?.push({
      tone: 'danger',
      title: 'Router removed',
      detail: 'Configure a new router to restore markets and procurement.',
      actionLabel: 'Configure',
      onAction: onConfigureRouter,
    });
  }

  const stages: {
    id: string;
    label: string;
    value: string;
    tone: 'live' | 'warn' | 'muted' | 'critical';
    Icon: typeof KeyRound;
  }[] = [
    {
      id: 'auth',
      label: 'Auth',
      value: activeRouter.authMethod,
      tone: 'live',
      Icon: KeyRound,
    },
    {
      id: 'exchange',
      label: 'Book',
      value: activeRouter.routingMode,
      tone: 'live',
      Icon: Network,
    },
    {
      id: 'route',
      label: 'Policies',
      value: `${activeRouter.policyCount || activeRouter.savedPolicyCount || 1} live`,
      tone: 'live',
      Icon: Route,
    },
    {
      id: 'deploy',
      label: 'Deploy',
      value: `${activeRouter.cloudProvider}`,
      tone: 'live',
      Icon: Cloud,
    },
    {
      id: 'markets',
      label: 'Markets',
      value: tick % 5 === 0 ? 'Heartbeat' : 'Synced',
      tone: 'live',
      Icon: Waypoints,
    },
  ];

  const policies = [
    {
      name: activeRouter.defaultPolicyName,
      role: 'Default',
      ready: Math.max(policyReadyPct, 72),
      tone: 'success' as const,
    },
    {
      name: 'Venue quality gate',
      role: 'Guard',
      ready: Math.min(99, 86 + liveJitter(tick, seed, 6) * 2),
      tone: 'info' as const,
    },
    {
      name: 'Spread / depth cap',
      role: 'Risk',
      ready: Math.min(99, 78 + liveJitter(tick, seed, 7) * 2.5),
      tone: 'success' as const,
    },
  ].slice(0, Math.max(1, Math.min(3, activeRouter.savedPolicyCount || 1)));

  const liveMsgs = [
    { ch: 'OPS', msg: 'traffic.enable ack', tone: 'ok' as const },
    {
      ch: 'CFG',
      msg: `policy.active "${activeRouter.defaultPolicyName}"`,
      tone: 'ok' as const,
    },
    {
      ch: 'SET',
      msg: `settlement.ok ${activeRouter.cloudRegion}`,
      tone: 'ok' as const,
    },
    {
      ch: 'LIQ',
      msg:
        activeRequestCount > 0
          ? `requestbook.lines=${activeRequestCount} fill.drift`
          : 'requestbook.idle — awaiting demand',
      tone: (activeRequestCount > 0 ? 'ok' : 'info') as 'ok' | 'info',
    },
    {
      ch: 'NET',
      msg: `latency.p95=${latency}ms routing=${activeRouter.routingMode}`,
      tone: 'ok' as const,
    },
    {
      ch: 'ID',
      msg: `router=${displayId} env=${activeRouter.environment}`,
      tone: 'info' as const,
    },
  ].map((event, index) => ({
    ...event,
    t: formatLiveClock(now - index * 17000 - (tick % 3) * 400),
    fresh: index === 0 || (tick > 0 && index === tick % 6),
  }));

  return (
    <div className="lm-board lm-board--nested lm-rh" data-live data-lm-tour="mod-router">
      <header className="lm-command lm-rh__command">
        <div className="lm-rh__who">
          <StatusIndicator tone="live" pulse />
          <div>
            <Eyebrow>Active router</Eyebrow>
            <h1>
              <span className="lm-rh__name">{activeRouter.name}</span>
            </h1>
            <p className="lm-rh__sub">
              <span className="lm-rh__id" data-numeric>
                {displayId}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeRouter.protocols}</span>
              <span aria-hidden="true">·</span>
              <span className="lm-rh__env">{activeRouter.environment}</span>
              <span aria-hidden="true">·</span>
              <span>{activeRouter.language}</span>
            </p>
          </div>
        </div>

        <div className="lm-rh__traffic" data-state="live">
          <div className="lm-rh__traffic-copy">
            <span>Traffic</span>
            <strong>Enabled</strong>
            <small>
              {activeRouter.environment}
              <span aria-hidden="true"> · </span>
              {activeRouter.routingMode}
            </small>
          </div>
        </div>

        <div className="lm-rh__command-actions">
          <button type="button" className="lm-btn lm-btn--ghost" onClick={onModifyRouter}>
            <Settings2 size={14} strokeWidth={1.75} />
            Modify
          </button>
        </div>
      </header>

      <section className="lm-rh__telemetry" aria-label="Runtime telemetry">
        <div className="lm-rh__latency">
          <div className="lm-rh__latency-meta">
            <span>
              <Activity size={11} strokeWidth={2} aria-hidden="true" />
              Latency p95
            </span>
            <strong data-numeric>{latency} ms</strong>
            <small>
              Exchange round-trip · {uptimeDays}d up
            </small>
          </div>
          <LatencyChart values={spark} bump={chartBump} />
        </div>

        <ul className="lm-rh__meters">
          <li>
            <StatusProgress
              label="Health"
              value={healthPct}
              tone="success"
            />
          </li>
          <li>
            <StatusProgress
              label={`Policies · ${activeRouter.savedPolicyCount}`}
              value={policyReadyPct}
              tone="info"
            />
          </li>
          <li>
            <StatusProgress
              label={`Procurement · ${activeRequestCount} live`}
              value={loadPct}
              tone={activeRequestCount > 0 ? 'success' : 'muted'}
            />
          </li>
        </ul>
      </section>

      {activeRequestCount === 0 && onOpenRequestbook ? (
        <DirectionCue
          tone="info"
          title="Router ready — publish demand"
          detail="Launch a campaign or broadcast to put liquidity on the network."
          actionLabel="Open Requestbook"
          onAction={onOpenRequestbook}
        />
      ) : null}

      <div className="lm-rh__pipeline" data-live aria-label="Routing pipeline">
        {stages.map((stage, index) => (
          <div key={stage.id} className={`lm-rh__stage is-${stage.tone}`}>
            {index > 0 ? <i className="lm-rh__wire" aria-hidden="true" /> : null}
            <div className="lm-rh__stage-body">
              <span className="lm-rh__stage-icon" aria-hidden="true">
                <stage.Icon size={14} strokeWidth={1.8} />
              </span>
              <span>
                <em>{stage.label}</em>
                <strong>{stage.value}</strong>
              </span>
              <StatusIndicator
                tone={stage.tone === 'live' ? 'live' : stage.tone}
                pulse={stage.tone === 'live'}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="lm-rh__board">
        <section className="lm-rh__col" aria-label="Policy stack">
          <ColHead
            kicker="Policy"
            title="Stack"
            icon={Shield}
            action={
              <TextLink onClick={onModifyRouter}>
                Edit
                <ArrowRight size={12} strokeWidth={2} />
              </TextLink>
            }
          />
          <ul className="lm-rh__policies">
            {policies.map((policy) => (
              <li key={policy.name}>
                <span className="lm-rh__policy-icon" aria-hidden="true">
                  <Shield size={13} strokeWidth={1.85} />
                </span>
                <div className="lm-rh__policy-copy">
                  <strong>{policy.name}</strong>
                  <small>{policy.role}</small>
                </div>
                <StatusProgress value={policy.ready} tone={policy.tone} compact showValue />
              </li>
            ))}
          </ul>
          <dl className="lm-rh__facts">
            <div>
              <dt>
                <MapPin size={11} strokeWidth={2} aria-hidden="true" />
                Region
              </dt>
              <dd data-numeric>
                {activeRouter.cloudProvider} · {activeRouter.cloudRegion}
              </dd>
            </div>
            <div>
              <dt>
                <Server size={11} strokeWidth={2} aria-hidden="true" />
                Created
              </dt>
              <dd>{formatCreated(activeRouter.createdAt)}</dd>
            </div>
            <div>
              <dt>
                <Cloud size={11} strokeWidth={2} aria-hidden="true" />
                Updated
              </dt>
              <dd>{formatRelative(activeRouter.createdAt)}</dd>
            </div>
          </dl>
        </section>

        <section className="lm-rh__col lm-rh__col--console" aria-label="Ops console">
          <ColHead kicker="Ops" title="Console" icon={Terminal} />
          <ul className="lm-rh__console">
            {liveMsgs.map((event) => (
              <li
                key={`${event.t}-${event.ch}-${event.msg}`}
                className={[`is-${event.tone}`, event.fresh ? 'is-fresh' : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                <time data-numeric>{event.t}</time>
                <span className="lm-rh__ch">{event.ch}</span>
                <code>{event.msg}</code>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="lm-rh__foot">
        <span>
          <em>Internal</em>
          <code>{activeRouter.id}</code>
        </span>
        <span>
          <em>Billing</em>
          <strong>Postpaid monthly</strong>
        </span>
        <button type="button" className="lm-rh__danger" onClick={handleRemove}>
          <Trash2 size={13} strokeWidth={1.75} />
          Remove router
        </button>
      </footer>
    </div>
  );
}
