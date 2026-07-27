import { formatUsd } from '@opfico/liquidity-domain';
import {
  Bot,
  Cable,
  Gauge,
  MapPin,
  Radar,
  Route,
  Settings2,
  Sparkles,
  Trophy,
  UserRound,
  Wallet,
  Workflow,
  type LucideProps,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { ColHead, TextLink } from '../components/desk/BoardPrimitives';
import { StatusIndicator } from '../components/desk/StatusPrimitives';
import { useDesk, type DeskNavId } from '../domain/DeskContext';

type Props = {
  accountName: string;
  onDisconnect: () => void;
};

type Shortcut = {
  id: string;
  nav: DeskNavId;
  label: string;
  meta: string;
  icon: ComponentType<LucideProps>;
};

export function SettingsView({ accountName, onDisconnect }: Props) {
  const { state, busLive, setActiveNav, openProfile, execution } = useDesk();
  const router = state.routers.find((r) => r.id === state.activeRouterId);
  const connectedPorts = state.ports.filter((p) => p.status === 'connected');
  const onlineBots = state.bots.filter((b) => b.status === 'online').length;
  const armed = state.automata.filter((a) => a.status === 'armed' || a.status === 'running').length;

  const shortcuts: Shortcut[] = [
    {
      id: 'profile',
      nav: 'profile',
      label: `Profile · ${state.progress.xp} XP`,
      meta: 'Standing, KYC, agency, Factory upgrade',
      icon: UserRound,
    },
    {
      id: 'ports',
      nav: 'ports',
      label: `Ports · ${connectedPorts.length} connected`,
      meta: 'Venue connections for multi-book demand',
      icon: Cable,
    },
    {
      id: 'routers',
      nav: 'routers',
      label: `Routers · ${router?.shortName ?? 'Standard'}`,
      meta: 'Standard free · private upcoming',
      icon: Route,
    },
    {
      id: 'risk',
      nav: 'risk',
      label: `Risk Engine · ${execution.fillEfficiencyPct.toFixed(0)}% efficiency`,
      meta: 'Exposure and SLA posture',
      icon: Radar,
    },
    {
      id: 'wallet',
      nav: 'wallet',
      label: `Wallet · ${formatUsd(state.wallet.availableUsd)} free`,
      meta: 'Available, allocated, withdraw',
      icon: Wallet,
    },
    {
      id: 'integrations',
      nav: 'integrations',
      label: 'Adapters · bots & automata',
      meta: 'Adapters and rules engine',
      icon: Bot,
    },
  ];

  return (
    <div className="pp-view">
      <div className="pp-desk-grid">
        <section className="pp-plane">
          <ColHead
            title="Session"
            action={<TextLink onClick={() => openProfile('standing')}>Profile →</TextLink>}
          />
          <div className="pp-livebar">
            <StatusIndicator
              tone={busLive || state.offersFromManager ? 'live' : 'muted'}
              pulse={busLive || state.offersFromManager}
              label={busLive || state.offersFromManager ? 'Demo bus live' : 'Local seeds'}
            />
          </div>
          <div className="pp-stat-grid pp-stat-grid--icons">
            <div>
              <span>
                <Wallet size={12} strokeWidth={2} aria-hidden="true" />
                Wallet
              </span>
              <strong>{accountName}</strong>
            </div>
            <div>
              <span>
                <UserRound size={12} strokeWidth={2} aria-hidden="true" />
                Provider
              </span>
              <strong>{state.provider.name}</strong>
            </div>
            <div>
              <span>
                <Settings2 size={12} strokeWidth={2} aria-hidden="true" />
                Desk
              </span>
              <strong>{state.provider.desk}</strong>
            </div>
            <div>
              <span>
                <MapPin size={12} strokeWidth={2} aria-hidden="true" />
                Region
              </span>
              <strong>{state.provider.region}</strong>
            </div>
            <div>
              <span>
                <Gauge size={12} strokeWidth={2} aria-hidden="true" />
                Risk score
              </span>
              <strong data-numeric>{state.provider.riskScore}</strong>
            </div>
            <div>
              <span>
                <Trophy size={12} strokeWidth={2} aria-hidden="true" />
                Rank
              </span>
              <strong>{state.progress.rankId.replace('_', ' ')}</strong>
            </div>
          </div>
          <button type="button" className="lm-btn lm-btn--ghost lm-btn--compact" onClick={onDisconnect}>
            Disconnect wallet
          </button>
        </section>

        <section className="pp-plane">
          <ColHead
            title="Active path"
            action={<TextLink onClick={() => setActiveNav('routers')}>Routers →</TextLink>}
          />
          <p className="lm-row-title">{router?.name ?? 'Standard Router'}</p>
          <span className="lm-row-meta">
            {router?.latencyMs ?? '—'}ms · {router?.throughputTps ?? '—'} tps · {router?.priceLabel}
          </span>
          <div className="pp-stat-grid pp-stat-grid--icons">
            <div>
              <span>
                <Cable size={12} strokeWidth={2} aria-hidden="true" />
                Ports live
              </span>
              <strong data-numeric>{connectedPorts.length}</strong>
            </div>
            <div>
              <span>
                <Sparkles size={12} strokeWidth={2} aria-hidden="true" />
                Perf score
              </span>
              <strong data-numeric>{execution.performanceScore}</strong>
            </div>
            <div>
              <span>
                <Bot size={12} strokeWidth={2} aria-hidden="true" />
                Bots online
              </span>
              <strong data-numeric>{onlineBots}</strong>
            </div>
            <div>
              <span>
                <Workflow size={12} strokeWidth={2} aria-hidden="true" />
                Automata armed
              </span>
              <strong data-numeric>{armed}</strong>
            </div>
          </div>
        </section>

        <section className="pp-plane pp-plane--span">
          <ColHead title="Shortcuts" />
          <ul className="pp-settings-links">
            {shortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="lm-text-link pp-settings-links__btn"
                    onClick={() =>
                      item.nav === 'profile' ? openProfile('standing') : setActiveNav(item.nav)
                    }
                  >
                    <span className="pp-settings-links__icon" aria-hidden="true">
                      <Icon size={14} strokeWidth={1.85} />
                    </span>
                    {item.label}
                  </button>
                  <span className="lm-row-meta">{item.meta}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
