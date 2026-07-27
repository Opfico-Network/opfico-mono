import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Blocks,
  Cable,
  Layers,
  LineChart,
  MessagesSquare,
  Radar,
  Route,
  Scale,
  Settings2,
  Target,
  UserRound,
  Wallet,
  type LucideProps,
} from 'lucide-react';
import type { ConnectedWallet } from '../components/ConnectWalletModal';
import {
  DASHBOARD_BEATS,
  ProtocolInstructor,
} from '../components/ProtocolInstructor';
import type { NotificationNavTarget } from '../components/desk/NotificationsPanel';
import { ProtocolPageHeader } from '../components/desk/ProtocolPageHeader';
import { DeskSwitch } from '../components/desk/DeskSwitch';
import { ProtocolRail } from '../components/desk/ProtocolRail';
import { ProtocolSidebar } from '../components/desk/ProtocolSidebar';
import { Preloader, ViewStage } from '../components/desk/LoadingPrimitives';
import { NetworkPulseStrip } from '../components/desk/NetworkPulseStrip';
import { StatusToasts } from '../components/desk/StatusToasts';
import { IntegrationsView } from '../desk/IntegrationsView';
import { ExecutionTerminal } from '../components/desk/ExecutionTerminal';
import { CommitWizard } from '../desk/CommitWizard';
import { ClearanceView } from '../desk/ClearanceView';
import { MakerbookView } from '../desk/MakerbookView';
import { MakersForumView } from '../desk/MakersForumView';
import { OverviewView } from '../desk/OverviewView';
import { PortsView } from '../desk/PortsView';
import { PositionsView } from '../desk/PositionsView';
import { ProfileView } from '../desk/ProfileView';
import { RiskView } from '../desk/RiskView';
import { RoutersView } from '../desk/RoutersView';
import { SettingsView } from '../desk/SettingsView';
import { TradingView } from '../desk/TradingView';
import { WalletView } from '../desk/WalletView';
import { DeskProvider, useDesk, type DeskNavId } from '../domain/DeskContext';
import { StatusProvider, useOptionalStatus } from '../status/StatusContext';
import { NetworkPulseProvider } from '../live/NetworkPulseContext';
import { MakersForumProvider } from '../live/MakersForumContext';
import {
  clearInstructorDismissed,
  clearSandboxWelcome,
  hasSandboxWelcome,
  isInstructorDismissed,
  isSandboxSearch,
  isSandboxSession,
  markInstructorDismissed,
  markSandboxSession,
} from '../sandbox/demo';
import {
  MANAGER_DESK_URL,
  MANAGER_SANDBOX_URL,
  WEBSITE_SANDBOX_URL,
} from '../urls';
import '@opfico/lm-desk.css';
import '../styles/protocol-desk.css';

const PAGE_HEADERS: Record<
  DeskNavId,
  {
    titleLines: [string, string?];
    descriptionLines: [string, string?];
    icon: ComponentType<LucideProps>;
  }
> = {
  overview: {
    titleLines: ['Provisioner', 'Workspace.'],
    descriptionLines: [
      'Discover demand, commit capacity, settle through Clearing.',
      'The maker loop on Opfico.',
    ],
    icon: Layers,
  },
  ports: {
    titleLines: ['Venue', 'Ports.'],
    descriptionLines: [
      'Connect venues to receive multi-book demand.',
      'Commit across Horizon, Apex, bridges, and more.',
    ],
    icon: Cable,
  },
  routers: {
    titleLines: ['Opfico', 'Routers.'],
    descriptionLines: [
      'Standard Router is free. Private unlocks with upgrade.',
      'Port → router → venue is the execution path.',
    ],
    icon: Route,
  },
  makerbook: {
    titleLines: ['Maker', 'Book.'],
    descriptionLines: [
      'Every pathway, book, and market — ranked for earn and fit.',
      'Commit with escrow & SLA, then execute in the terminal.',
    ],
    icon: Target,
  },
  positions: {
    titleLines: ['My', 'Book.'],
    descriptionLines: [
      'Active commitments mirrored as Force slots on Manager.',
      'Track fill against capacity.',
    ],
    icon: Activity,
  },
  trading: {
    titleLines: ['Execution', 'Desk.'],
    descriptionLines: [
      'Liquidity, efficiency, latency, and performance telemetry.',
      'Quote and fill from the floating terminal on any view.',
    ],
    icon: LineChart,
  },
  integrations: {
    titleLines: ['Adapters', 'Marketplace.'],
    descriptionLines: [
      'Prebuilt bots, Automata, custom hooks, and linked stacks.',
      'Browse, ship your own, or unlock Factory seats.',
    ],
    icon: Blocks,
  },
  risk: {
    titleLines: ['Risk', 'Engine.'],
    descriptionLines: [
      'Threat scan across markets, exchanges, makers, and books.',
      'Whale, spoof, toxic flow, exposure, and kill-switch.',
    ],
    icon: Radar,
  },
  clearance: {
    titleLines: ['Clearing', 'Ready.'],
    descriptionLines: [
      'Escrow readiness and hold reasons from Manager Clearing.',
      'Claim when clear or pending.',
    ],
    icon: Scale,
  },
  wallet: {
    titleLines: ['Wallet', 'Rails.'],
    descriptionLines: [
      'Available, allocated, claimable, and withdraw demo.',
      'Activity ledger for the session.',
    ],
    icon: Wallet,
  },
  forum: {
    titleLines: ['Maker', 'Forum.'],
    descriptionLines: [
      'Realtime floor for spreads, inventory, and agency talk.',
      'Sample chatter keeps the room alive while you post.',
    ],
    icon: MessagesSquare,
  },
  profile: {
    titleLines: ['Maker', 'Profile.'],
    descriptionLines: [
      'Identity, standing, KYC, agency, and Factory upgrade.',
      'Ranks, badges, preferences, and security.',
    ],
    icon: UserRound,
  },
  settings: {
    titleLines: ['Desk', 'Settings.'],
    descriptionLines: [
      'Session, router path, and workspace tool shortcuts.',
      'Profile and KYC live under Maker Profile.',
    ],
    icon: Settings2,
  },
};

function readWallet(): ConnectedWallet | null {
  try {
    const raw = sessionStorage.getItem('opfico.protocol.wallet');
    return raw ? (JSON.parse(raw) as ConnectedWallet) : null;
  } catch {
    return null;
  }
}

function DeskBody({
  wallet,
  onDisconnect,
  booting,
  instructorOpen,
  onInstructorDismiss,
  onInstructorResume,
}: {
  wallet: ConnectedWallet;
  onDisconnect: () => void;
  booting: boolean;
  instructorOpen: boolean;
  onInstructorDismiss: () => void;
  onInstructorResume: () => void;
}) {
  const { activeNav, setActiveNav, openProfile, commitWizardOfferId, closeExecTerminal } =
    useDesk();
  const status = useOptionalStatus();
  const header = PAGE_HEADERS[activeNav];
  const sandbox = isSandboxSession();

  useEffect(() => {
    if (!instructorOpen) return;
    closeExecTerminal();
  }, [instructorOpen, closeExecTerminal, activeNav]);

  function handleNotifyNavigate(target: NotificationNavTarget) {
    if (target === 'profile') {
      openProfile('standing');
      return;
    }
    setActiveNav(target);
  }

  function farewellAndDismiss() {
    onInstructorDismiss();
    status?.push({
      tone: 'success',
      title: 'You’re free on the desk',
      detail: 'Guide, Sandbox, and Manager↔Protocol stay in the float anytime.',
      durationMs: 5200,
    });
  }

  function doneWithProtocol() {
    onInstructorDismiss();
    window.location.assign(WEBSITE_SANDBOX_URL);
  }

  const view: Record<DeskNavId, ReactNode> = {
    overview: <OverviewView />,
    ports: <PortsView />,
    routers: <RoutersView />,
    makerbook: <MakerbookView />,
    positions: <PositionsView />,
    trading: <TradingView />,
    integrations: <IntegrationsView />,
    risk: <RiskView />,
    clearance: <ClearanceView />,
    wallet: <WalletView />,
    forum: <MakersForumView />,
    profile: (
      <ProfileView
        accountName={wallet.accountName}
        walletAddress={wallet.address}
        walletName={wallet.walletName}
        onDisconnect={onDisconnect}
      />
    ),
    settings: <SettingsView accountName={wallet.accountName} onDisconnect={onDisconnect} />,
  };

  return (
    <div className={['lm-shell', instructorOpen ? 'is-coach-active' : ''].filter(Boolean).join(' ')}>
      <Preloader
        open={booting}
        label="Loading Liquidity Protocol"
        detail="Hydrating Makerbook, positions, and wallet rails…"
        durationMs={520}
      />
      <ProtocolSidebar
        activeNav={
          activeNav === 'overview' || activeNav === 'clearance' ? activeNav : ''
        }
        onNavigate={setActiveNav}
      />
      <div className="lm-main">
        <ProtocolPageHeader
          titleLines={header.titleLines}
          descriptionLines={header.descriptionLines}
          icon={header.icon}
          accountName={wallet.accountName}
          walletAddress={wallet.address}
          walletName={wallet.walletName}
          onDisconnect={onDisconnect}
          onNotifyNavigate={handleNotifyNavigate}
        />
        <div className="lm-workspace">
          <section className="lm-canvas" aria-label="Protocol workspace">
            <div className="lm-canvas-scroll">
              <div className="lm-canvas-scroll__viewport lm-scroll lm-scroll--y">
                <ViewStage stageKey={activeNav} variant="rise" className="pp-stage">
                  <div className="lm-board pp-board">{view[activeNav]}</div>
                </ViewStage>
              </div>
            </div>
          </section>
          <ProtocolRail activeNav={activeNav} onNavigate={setActiveNav} />
          <div className="pp-floor-chrome" aria-hidden={instructorOpen || undefined}>
            <ExecutionTerminal coachLock={instructorOpen} />
            <NetworkPulseStrip density="float" />
          </div>
        </div>
      </div>
      {commitWizardOfferId ? <CommitWizard /> : null}
      <StatusToasts />
      <DeskSwitch
        here="protocol"
        otherHref={sandbox ? MANAGER_SANDBOX_URL : MANAGER_DESK_URL}
        otherLabel="Manager"
        sandboxHref={WEBSITE_SANDBOX_URL}
        onGuide={() => {
          if (instructorOpen) return;
          onInstructorResume();
        }}
        guideLabel={instructorOpen ? 'Guiding…' : 'Guide'}
        guideActive={instructorOpen}
      />
      <ProtocolInstructor
        open={instructorOpen && !booting}
        beats={DASHBOARD_BEATS}
        activeNav={activeNav}
        onNavigate={setActiveNav}
        onDismiss={farewellAndDismiss}
        onExploreFree={farewellAndDismiss}
        onDoneProtocol={doneWithProtocol}
        showResumeFab={false}
        onResume={onInstructorResume}
        managerHref={sandbox ? MANAGER_SANDBOX_URL : MANAGER_DESK_URL}
        sandboxHref={WEBSITE_SANDBOX_URL}
      />
    </div>
  );
}

export function DeskPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const wallet = readWallet();
  const [instructorOpen, setInstructorOpen] = useState(false);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setBooting(false), 560);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (isSandboxSearch(location.search)) {
      markSandboxSession();
      clearInstructorDismissed();
      navigate('/dashboard', { replace: true });
    }
    if (isSandboxSession() && !isInstructorDismissed()) {
      setInstructorOpen(true);
      clearSandboxWelcome();
    } else if (hasSandboxWelcome() && !isInstructorDismissed()) {
      setInstructorOpen(true);
    }
  }, [location.search, navigate]);

  const disconnect = () => {
    sessionStorage.removeItem('opfico.protocol.wallet');
    navigate('/');
  };

  if (!wallet) {
    return (
      <main className="protocol-dashboard">
        <div className="protocol-dashboard__body">
          <h1>Connect a wallet to continue</h1>
          <p>Your Liquidity Protocol desk unlocks after a successful wallet connection.</p>
          <Link to="/" className="protocol-btn">
            Connect wallet
          </Link>
        </div>
      </main>
    );
  }

  return (
    <StatusProvider>
      <DeskProvider accountName={wallet.accountName}>
        <NetworkPulseProvider>
          <MakersForumProvider selfName={wallet.accountName}>
            <DeskBody
              wallet={wallet}
              onDisconnect={disconnect}
              booting={booting}
              instructorOpen={instructorOpen}
              onInstructorDismiss={() => {
                markInstructorDismissed();
                setInstructorOpen(false);
              }}
              onInstructorResume={() => {
                clearInstructorDismissed();
                setInstructorOpen(true);
              }}
            />
          </MakersForumProvider>
        </NetworkPulseProvider>
      </DeskProvider>
    </StatusProvider>
  );
}

export { DeskPage as DashboardPage };
