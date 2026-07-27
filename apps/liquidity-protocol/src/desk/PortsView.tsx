import { useMemo, useState } from 'react';
import { Cable, Plus, PlugZap, Radio, ShieldCheck } from 'lucide-react';
import { type VenuePort } from '@opfico/liquidity-domain';
import { ColHead, Eyebrow, KpiStrip, TextLink } from '../components/desk/BoardPrimitives';
import { EmptyGuide } from '../components/desk/EmptyGuide';
import { InspectSplit } from '../components/desk/InspectSplit';
import { BusyLabel } from '../components/desk/LoadingPrimitives';
import {
  DirectionCue,
  StatusIndicator,
} from '../components/desk/StatusPrimitives';
import { useDesk } from '../domain/DeskContext';
import { useBusyAction } from '../hooks/useBusyAction';
import { PortConnectWizard } from './PortConnectWizard';

type Mode = 'live' | 'catalog';

export function PortsView() {
  const { state, connectVenue, disconnectVenue, setActiveNav, offers } = useDesk();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [wizardPort, setWizardPort] = useState<VenuePort | null>(null);
  const [mode, setMode] = useState<Mode>('live');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const action = useBusyAction(520);

  const connected = state.ports.filter((p) => p.status === 'connected');
  const available = state.ports.filter((p) => p.status !== 'connected');
  const list = mode === 'live' ? connected : available;
  const selected =
    list.find((p) => p.id === selectedId) ??
    connected.find((p) => p.id === selectedId) ??
    list[0] ??
    null;

  const authKinds = useMemo(
    () => new Set(connected.map((p) => p.connection?.authMethod).filter(Boolean)).size,
    [connected],
  );

  function openCatalog(preferId?: string) {
    setMode('catalog');
    if (preferId) {
      setSelectedId(preferId);
      return;
    }
    if (available[0]) setSelectedId(available[0].id);
  }

  function startConnect(port: VenuePort) {
    setSelectedId(port.id);
    setMode('catalog');
    setWizardPort(port);
  }

  return (
    <div className="pp-view pp-ports" data-protocol-tour="dash-ports" data-live>
      <header className="lm-command pp-ports__command">
        <div className="pp-command__who">
          <strong className="pp-command__live">
            <em className={connected.length ? undefined : 'is-idle'}>
              {connected.length ? 'Live' : 'Idle'}
            </em>
            {connected.length
              ? `${connected.length} port${connected.length === 1 ? '' : 's'} authenticated`
              : 'No ports authenticated'}
          </strong>
          <small className="pp-command__meta">
            <span data-numeric>{available.length} in catalog</span>
            <span aria-hidden="true">·</span>
            <span data-numeric>{offers.length} open demand</span>
          </small>
        </div>
        <div className="lm-board__toolbar-actions pp-ports__actions">
          <button
            type="button"
            className="lm-btn lm-btn--primary lm-btn--compact"
            disabled={!available.length}
            onClick={() => openCatalog()}
            title={
              available.length
                ? 'Browse exchange catalog and authenticate a venue'
                : 'All seeded venues are already connected'
            }
          >
            <Plus size={15} strokeWidth={1.85} />
            Add port
          </button>
        </div>
        <KpiStrip
          label="Port KPIs"
          columns={4}
          className="lm-desk__kpis"
          items={[
            { id: 'conn', label: 'Connected', value: String(connected.length), icon: PlugZap },
            {
              id: 'avail',
              label: 'Catalog',
              value: String(available.length),
              icon: Cable,
              onClick: available.length ? () => openCatalog() : undefined,
            },
            { id: 'demand', label: 'Open demand', value: String(offers.length), icon: Radio },
            { id: 'auth', label: 'Auth kinds', value: String(authKinds || '—'), icon: ShieldCheck },
          ]}
        />
      </header>

      {connected.length === 0 ? (
        <DirectionCue
          tone="progress"
          title="Authenticate a venue to receive demand"
          detail="Credentials → scopes → handshake. Demand only lands for connected ports."
          actionLabel="Add port"
          onAction={() => openCatalog()}
        />
      ) : null}

      <nav className="lm-ch__modes" aria-label="Port modes">
        <button
          type="button"
          className={mode === 'live' ? 'is-active' : undefined}
          onClick={() => setMode('live')}
        >
          Live <em>{connected.length}</em>
        </button>
        <button
          type="button"
          className={mode === 'catalog' ? 'is-active' : undefined}
          onClick={() => openCatalog()}
        >
          Catalog <em>{available.length}</em>
        </button>
      </nav>

      <InspectSplit
        open={Boolean(selected)}
        className="pp-ports__split"
        main={
          <section className="pp-plane">
            <ColHead
              title={mode === 'live' ? 'Authenticated ports' : 'Exchange catalog'}
              meta={`${list.length}`}
              action={
                mode === 'catalog' ? (
                  available.length ? (
                    <button
                      type="button"
                      className="lm-btn lm-btn--primary lm-btn--compact"
                      onClick={() => startConnect(available[0]!)}
                    >
                      <Plus size={14} strokeWidth={1.85} />
                      Connect venue
                    </button>
                  ) : (
                    <TextLink onClick={() => setMode('live')}>Back to live →</TextLink>
                  )
                ) : available.length ? (
                  <button
                    type="button"
                    className="lm-btn lm-btn--primary lm-btn--compact"
                    onClick={() => openCatalog()}
                  >
                    <Plus size={14} strokeWidth={1.85} />
                    Add port
                  </button>
                ) : (
                  <TextLink onClick={() => setActiveNav('makerbook')}>Makerbook →</TextLink>
                )
              }
            />
            {!list.length ? (
              mode === 'live' ? (
                <EmptyGuide
                  icon={PlugZap}
                  title="No authenticated ports"
                  description="Open the exchange catalog to authenticate a venue. Demand only appears for connected ports."
                  tone="accent"
                  compact
                  actions={[
                    {
                      label: available.length ? 'Browse catalog' : 'Open Makerbook',
                      primary: true,
                      onClick: () =>
                        available.length ? openCatalog() : setActiveNav('makerbook'),
                    },
                  ]}
                />
              ) : (
                <EmptyGuide
                  eyebrow="Catalog"
                  icon={Cable}
                  title="All venues authenticated"
                  description="Every seeded exchange is live on your router path. Revoke a session from Live if you need to re-run auth."
                  compact
                  actions={[
                    {
                      label: 'Back to live',
                      primary: true,
                      onClick: () => setMode('live'),
                    },
                  ]}
                />
              )
            ) : (
              <ul className="pp-port-list">
                {list.map((port) => {
                  const active = selected?.id === port.id;
                  return (
                    <li key={port.id}>
                      <div
                        className={['pp-port-row', active ? 'is-active' : '']
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <button
                          type="button"
                          className="pp-port-row__select"
                          onClick={() => setSelectedId(port.id)}
                        >
                          <div className="pp-port-row__main">
                            <div className="pp-port-row__tags">
                              <StatusIndicator
                                tone={port.status === 'connected' ? 'live' : 'muted'}
                                pulse={port.status === 'connected'}
                                label={port.region}
                              />
                              <span className="lm-chip">{port.exchangeType}</span>
                              {port.connectionSpec.kycRequired ? (
                                <span className="lm-chip">KYC</span>
                              ) : null}
                              {port.connectionSpec.ipAllowlistRequired ? (
                                <span className="lm-chip">IP allowlist</span>
                              ) : null}
                            </div>
                            <strong className="lm-row-title">{port.name}</strong>
                            <span className="lm-row-meta">
                              {mode === 'live'
                                ? `${port.connection?.authMethod?.replace(/_/g, ' ') ?? 'auth'} · ${port.connection?.apiKeyMasked ?? '••••'} · ${port.connection?.scopes.length ?? 0} scopes`
                                : `${port.connectionSpec.defaultAuthMethod.replace(/_/g, ' ')} · ${port.connectionSpec.authMethods.length} auth · ${port.connectionSpec.capabilities.length} caps`}
                            </span>
                          </div>
                          <div className="pp-port-row__side">
                            <strong data-numeric>{port.openDemand}</strong>
                            <span className="lm-row-meta">listings</span>
                            <span className="lm-row-meta">{port.latencyMs}ms</span>
                          </div>
                        </button>
                        {mode === 'catalog' ? (
                          <button
                            type="button"
                            className="lm-btn lm-btn--primary lm-btn--compact pp-port-row__cta"
                            onClick={() => startConnect(port)}
                          >
                            Connect
                          </button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        }
        inspect={
          selected ? (
            <aside className="lm-ch__inspect pp-ports__inspect">
              <header>
                <Eyebrow>
                  {selected.status === 'connected' ? 'Session' : 'Exchange'} · {selected.shortName}
                </Eyebrow>
                <h3 className="lm-row-title">{selected.name}</h3>
                <p className="lm-row-meta">
                  {selected.connectionSpec.apiBaseUrl}
                  {selected.connectionSpec.restPath}
                </p>
              </header>

              {selected.status === 'connected' && selected.connection ? (
                <>
                  <ul className="lm-sheet__facts">
                    <li>
                      <span>Auth</span>
                      <strong>{selected.connection.authMethod.replace(/_/g, ' ')}</strong>
                    </li>
                    <li>
                      <span>Key</span>
                      <strong>{selected.connection.apiKeyMasked}</strong>
                    </li>
                    <li>
                      <span>Handshake</span>
                      <strong data-numeric>{selected.connection.handshakeLatencyMs}ms</strong>
                    </li>
                    <li>
                      <span>Verified</span>
                      <strong>
                        {new Date(selected.connection.verifiedAt).toLocaleString()}
                      </strong>
                    </li>
                    <li>
                      <span>Rate limit</span>
                      <strong data-numeric>{selected.connectionSpec.rateLimitRpm} rpm</strong>
                    </li>
                    <li>
                      <span>WS</span>
                      <strong>{selected.connectionSpec.wsPath}</strong>
                    </li>
                  </ul>
                  <h4 className="lm-ch__inspect-label">Granted scopes</h4>
                  <ul className="pp-rule-chips">
                    {selected.connection.scopes.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  <div className="lm-ch__inspect-actions">
                    <button
                      type="button"
                      className="lm-btn lm-btn--ghost lm-btn--compact"
                      disabled={busyId === selected.id && action.busy}
                      onClick={() => {
                        setBusyId(selected.id);
                        void action.run(() => disconnectVenue(selected.id));
                      }}
                    >
                      <BusyLabel
                        busy={busyId === selected.id && action.busy}
                        idle="Revoke session"
                        busyText="Revoking"
                        progress={action.progress}
                        remainingMs={action.remainingMs}
                      />
                    </button>
                    <button
                      type="button"
                      className="lm-btn lm-btn--primary lm-btn--compact"
                      onClick={() => setActiveNav('makerbook')}
                    >
                      View demand
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h4 className="lm-ch__inspect-label">Requirements</h4>
                  <ul className="pp-req-list">
                    {selected.connectionSpec.requirements.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                  <h4 className="lm-ch__inspect-label">Auth paths</h4>
                  <ul className="pp-rule-chips">
                    {selected.connectionSpec.authMethods.map((m) => (
                      <li key={m.id}>{m.label}</li>
                    ))}
                  </ul>
                  <h4 className="lm-ch__inspect-label">Capabilities</h4>
                  <ul className="pp-cap-list pp-cap-list--compact">
                    {selected.connectionSpec.capabilities.slice(0, 5).map((c) => (
                      <li key={c.id}>
                        <strong>{c.label}</strong>
                        <span>{c.scope}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="lm-ch__inspect-actions">
                    <button
                      type="button"
                      className="lm-btn lm-btn--primary"
                      onClick={() => startConnect(selected)}
                    >
                      <Plus size={15} strokeWidth={1.85} />
                      Connect with auth
                    </button>
                  </div>
                </>
              )}
            </aside>
          ) : (
            <p className="lm-empty-inline">Select a venue to inspect credentials.</p>
          )
        }
      />

      {wizardPort ? (
        <PortConnectWizard
          port={wizardPort}
          onClose={() => setWizardPort(null)}
          onConnect={(input) => {
            connectVenue(input.venueId, input);
            setMode('live');
            setSelectedId(input.venueId);
          }}
        />
      ) : null}
    </div>
  );
}
