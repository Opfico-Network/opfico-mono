import { useState } from 'react';
import { Gauge, Lock, Route, Zap } from 'lucide-react';
import { ColHead, KpiStrip } from '../components/desk/BoardPrimitives';
import { BusyLabel } from '../components/desk/LoadingPrimitives';
import {
  DirectionCue,
  StatusIndicator,
} from '../components/desk/StatusPrimitives';
import { useDesk } from '../domain/DeskContext';
import { useBusyAction } from '../hooks/useBusyAction';

export function RoutersView() {
  const { state, attachRouter, setActiveNav } = useDesk();
  const [busyId, setBusyId] = useState<string | null>(null);
  const action = useBusyAction(480);
  const active = state.routers.find((r) => r.id === state.activeRouterId);
  const standard = state.routers.filter((r) => r.tier === 'standard');
  const privateRouters = state.routers.filter((r) => r.tier === 'private');

  const factoryLocked =
    privateRouters.length > 0 &&
    !['agency', 'factory'].includes(state.progress.rankId);

  return (
    <div className="pp-view" data-protocol-tour="dash-routers">
      {factoryLocked ? (
        <DirectionCue
          tone="info"
          title="Private routers need Factory upgrade"
          detail="Standard routers are live for commits. Private fleets unlock with Profile KYC + Factory."
          actionLabel="Open profile"
          onAction={() => setActiveNav('profile')}
        />
      ) : null}

      <div className="lm-board__toolbar">
        <KpiStrip
          label="Router plane"
          columns={4}
          items={[
            {
              id: 'active',
              label: 'Active',
              value: active?.shortName ?? '—',
              icon: Route,
            },
            {
              id: 'lat',
              label: 'Latency',
              value: `${active?.latencyMs ?? '—'}ms`,
              icon: Gauge,
            },
            {
              id: 'tps',
              label: 'Throughput',
              value: `${active?.throughputTps ?? '—'} tps`,
              icon: Zap,
            },
            {
              id: 'locked',
              label: 'Private locked',
              value: String(privateRouters.length),
              icon: Lock,
            },
          ]}
        />
      </div>

      <section className="pp-plane">
        <ColHead title="Standard routers" meta={`${standard.length}`} />
        <ul className="pp-router-grid">
          {standard.map((router) => {
            const isActive = router.id === state.activeRouterId;
            const primeLocked =
              router.id === 'router-prime' &&
              !['prime', 'agency', 'factory'].includes(state.progress.rankId);
            return (
              <li
                key={router.id}
                className={['pp-router-card', isActive ? 'is-active' : ''].filter(Boolean).join(' ')}
              >
                <div className="pp-router-card__top">
                  <StatusIndicator
                    tone={isActive ? 'live' : primeLocked ? 'muted' : 'info'}
                    pulse={isActive}
                    label={router.tier}
                  />
                  <span className="lm-pill lm-pill--live">{router.priceLabel}</span>
                </div>
                <strong className="lm-row-title">{router.name}</strong>
                <span className="lm-row-meta">
                  {router.latencyMs}ms · {router.throughputTps} tps · {router.audience}
                </span>
                <p className="pp-muted">{router.notes}</p>
                <ul className="pp-cap-list">
                  {router.capabilities.map((c) => (
                    <li key={c.id}>
                      <strong>{c.label}</strong>
                      <span>{c.description}</span>
                    </li>
                  ))}
                </ul>
                {isActive ? (
                  <span className="lm-pill lm-pill--live">Attached</span>
                ) : (
                  <button
                    type="button"
                    className="lm-btn lm-btn--primary lm-btn--compact"
                    disabled={primeLocked || (busyId === router.id && action.busy)}
                    onClick={() => {
                      setBusyId(router.id);
                      void action.run(() => attachRouter(router.id));
                    }}
                  >
                    <BusyLabel
                      busy={busyId === router.id && action.busy}
                      idle={primeLocked ? 'Requires Prime rank' : 'Attach router'}
                      busyText="Linking"
                      progress={action.progress}
                      remainingMs={action.remainingMs}
                    />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="pp-plane">
        <ColHead title="Private routers" meta="Account upgrade" />
        <p className="pp-muted">
          Private capacity mirrors how financial institutions, HFT desks, and quants operate —
          locked until Protocol upgrades into Liquidity Factory.
        </p>
        <ul className="pp-router-grid">
          {privateRouters.map((router) => (
            <li key={router.id} className="pp-router-card is-locked">
              <div className="pp-router-card__top">
                <StatusIndicator tone="muted" label="locked" />
                <span className="lm-pill lm-pill--watch">
                  <Lock size={11} strokeWidth={2} aria-hidden="true" /> Upcoming
                </span>
              </div>
              <strong className="lm-row-title">{router.name}</strong>
              <span className="lm-row-meta">
                {router.latencyMs}ms · {router.throughputTps} tps · {router.audience}
              </span>
              <p className="pp-muted">{router.notes}</p>
              <ul className="pp-cap-list">
                {router.capabilities.map((c) => (
                  <li key={c.id} className={c.locked ? 'is-locked' : undefined}>
                    <strong>
                      {c.locked ? <Lock size={11} strokeWidth={2} aria-hidden="true" /> : null}{' '}
                      {c.label}
                    </strong>
                    <span>{c.description}</span>
                  </li>
                ))}
              </ul>
              <button type="button" className="lm-btn lm-btn--ghost lm-btn--compact" disabled>
                Upgrade required
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
