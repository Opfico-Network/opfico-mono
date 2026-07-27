import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  CreditCard,
  Crosshair,
  FlaskConical,
  Landmark,
  Layers,
  Library,
  LayoutDashboard,
  Network,
  PlugZap,
  Scale,
  Settings2,
  Shield,
  SlidersHorizontal,
  UserRound,
  Users,
  Waypoints,
  MessageCircle,
  type LucideProps,
} from 'lucide-react';
import {
  AppPageHeader,
  type HeaderProfileNavId,
} from '../components/AppPageHeader';
import { AppSidebar, type AppSidebarNavId } from '../components/AppSidebar';
import { ColHead, Eyebrow, KpiStrip } from '../components/BoardPrimitives';
import { EmptyGuide } from '../components/EmptyGuide';
import { GlobalSearch } from '../components/GlobalSearch';
import { Preloader, ViewStage } from '../components/LoadingPrimitives';
import { InspectSplit } from '../components/OverlayPrimitives';
import type { NotificationNavTarget } from '../components/NotificationsPanel';
import { ScrollHint } from '../components/ScrollHint';
import { DirectionCue, StatusIndicator, StatusProgress } from '../components/StatusPrimitives';
import { useBusyAction, waitBeat } from '../hooks/useBusyAction';
import { StatusToasts } from '../components/StatusToasts';
import { syncMarketsFromRouters } from '../markets/catalog';
import { loadLab, persistLab } from '../lab/model';
import type { LabState } from '../lab/types';
import {
  assignProviderSlot,
  assignedCapacity,
  loadForce,
  persistForce,
  pruneIneligibleSlots,
  rebalanceThinLine,
  removeProviderSlot,
  seedForceForRequest,
  slotsForRequest,
  type ForceState,
} from '../force/model';
import {
  actionDetail,
  applyProviderAction,
  eligibleProviders,
  loadProviders,
  persistProviders,
  tickProviderMonitor,
} from '../providers/model';
import type { ProviderAction, ProviderMonitorState } from '../providers/types';
import {
  applyEnforcementToRequestbook,
  formatUsd,
  loadRequestbook,
  persistRequestbook,
  publishOrPauseMarket,
  tickRequestbookFills,
} from '../requestbook/model';
import type { CreateIntent, LabLineage, RequestbookState } from '../requestbook/types';
import { buildSearchIndex, type SearchAction } from '../search/model';
import {
  clearInstructorDismissed,
  clearSandboxWelcome,
  hasSandboxWelcome,
  isExploreMode,
  isInstructorDismissed,
  isSandboxSession,
  isWorkflowNav,
  markInstructorDismissed,
  markIntegrationWalked,
  clearIntegrationWalked,
  setExploreMode,
} from '../sandbox/demo';
import { seedSandboxDeskDemand } from '../sandbox/seedDesk';
import { StatusProvider, useOptionalStatus } from '../status/StatusContext';
import {
  applyTradeFillToRequestbook,
  bumpInterest,
  getManagerBus,
  publishClearance,
  publishManager,
  publishOfferBatch,
} from '../demo/liquidityBus';
import {
  formatClearingUsd,
  loadClearing,
  payProvider,
  persistClearing,
  withdrawFunds,
} from '../clearing/model';
import {
  buildEscrowCases,
  buildProviderClearance,
  buildSettlementCases,
} from '../clearing/provision';
import { envelope } from '@opfico/liquidity-domain';
import { BillingsView } from './BillingsView';
import { ClearingHouseView } from './ClearingHouseView';
import { LiveInstructor } from '../components/LiveInstructor';
import { WEBSITE_SANDBOX_PROTOCOL_URL, WEBSITE_SANDBOX_URL, PROTOCOL_SANDBOX_URL, PROTOCOL_DESK_URL } from '../urls';
import { DeskSwitch } from '../components/DeskSwitch';
import { LabView } from './LabView';
import { MarketsView, type SyncedMarket } from './MarketsView';
import { MembersView } from './MembersView';
import { RequestbookView } from './RequestbookView';
import { RouterConfigView, type RouterConfigCompletePayload } from './RouterConfigView';
import { RouterHomeView, type ConfiguredRouter } from './RouterHomeView';
import { SettingsView, type SettingsModuleId } from './SettingsView';
import { WorkspaceDesk } from './WorkspaceDesk';
import { WorkspaceProfileView } from './WorkspaceProfileView';

const ROUTERS_STORAGE_KEY = 'opfico.lm.configured-routers';
const LEGACY_REQUESTBOOK_KEYS = [
  'opfico.lm.requestbook',
  'opfico.lm.contracts',
  'opfico.lm.requestbook-views',
  'opfico.lm.request-create-draft',
] as const;

function loadSavedRouters(): ConfiguredRouter[] {
  try {
    const raw = window.localStorage.getItem(ROUTERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ConfiguredRouter[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [];
    // One router per workspace — keep the first if older multi-router data exists.
    // Traffic pause was removed; coerce any legacy paused routers to live.
    return [{ ...parsed[0], status: 'live' as const }];
  } catch {
    return [];
  }
}

function persistRouters(routers: ConfiguredRouter[]) {
  try {
    const single = routers.slice(0, 1);
    window.localStorage.setItem(ROUTERS_STORAGE_KEY, JSON.stringify(single));
  } catch {
    // Ignore quota / private-mode write failures.
  }
}

function clearLegacyRequestbookStorage() {
  try {
    for (const key of LEGACY_REQUESTBOOK_KEYS) {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore private-mode failures.
  }
}

type PageHeaderCopy = {
  titleLines: [string, string?];
  descriptionLines: [string, string?];
  icon: ComponentType<LucideProps>;
};

/** Lucide only — one related icon per screen, same stroke family everywhere. */
const PAGE_HEADERS: Record<string, PageHeaderCopy> = {
  workspace: {
    icon: Layers,
    titleLines: ['Liquidity', 'Workspace.'],
    descriptionLines: [
      'Measure venue books, publish demand, and',
      'pull Opfico liquidity until spreads hold.',
    ],
  },
  dashboard: {
    icon: LayoutDashboard,
    titleLines: ['Liquidity', 'Dashboard.'],
    descriptionLines: [
      'Measure venue books, publish demand, and',
      'pull Opfico liquidity until spreads hold.',
    ],
  },
  lab: {
    icon: FlaskConical,
    titleLines: ['Liquidity', 'Lab.'],
    descriptionLines: [
      'Surveillance, consensus, and multisig before',
      'you spend network capital on demand.',
    ],
  },
  requestbook: {
    icon: BookOpen,
    titleLines: ['Liquidity', 'Requestbook.'],
    descriptionLines: [
      'Publish campaigns and broadcasts — the demand',
      'layer that Force fills and Clearing settles.',
    ],
  },
  markets: {
    icon: Library,
    titleLines: ['Market', 'Catalog.'],
    descriptionLines: [
      'Synced venue books — publish to create live',
      'network demand, or seed a Requestbook draft.',
    ],
  },
  force: {
    icon: Crosshair,
    titleLines: ['Liquidity', 'Force.'],
    descriptionLines: [
      'Allocate provider capacity against live',
      'Requestbook demand before settlement.',
    ],
  },
  'clearing-house': {
    icon: Landmark,
    titleLines: ['Clearing', 'House.'],
    descriptionLines: [
      'Escrows, incentives, fulfillment payouts,',
      'and wallet rails after liquidity delivery.',
    ],
  },
  settlement: {
    icon: Scale,
    titleLines: ['Settlement', 'Settings.'],
    descriptionLines: [
      'Configure settlement rails, cadence, and',
      'billing preferences for routed liquidity.',
    ],
  },
  settings: {
    icon: Settings2,
    titleLines: ['Workspace', 'Settings.'],
    descriptionLines: [
      'Router, settlement, access, alerts, and',
      'operational defaults for this desk.',
    ],
  },
  members: {
    icon: Users,
    titleLines: ['Workspace', 'Members.'],
    descriptionLines: [
      'Operators, approvers, and desk access for',
      'Lab signatures and Requestbook publish.',
    ],
  },
  billings: {
    icon: CreditCard,
    titleLines: ['Workspace', 'Billings.'],
    descriptionLines: [
      'Plan usage, invoices, and payment methods',
      'for network fees and clearing premiums.',
    ],
  },
  profile: {
    icon: UserRound,
    titleLines: ['Account', 'Profile.'],
    descriptionLines: [
      'Personal worker details, business KYB,',
      'licenses, preferences, and security.',
    ],
  },
  providers: {
    icon: Network,
    titleLines: ['Liquidity', 'Providers.'],
    descriptionLines: [
      'Review connected providers and their',
      'capacity across your Opfico network.',
    ],
  },
  performance: {
    icon: Activity,
    titleLines: ['Network', 'Performance.'],
    descriptionLines: [
      'Track latency, fill quality, and router',
      'throughput across live markets.',
    ],
  },
  alerts: {
    icon: Bell,
    titleLines: ['Ops', 'Alerts.'],
    descriptionLines: [
      'Review health warnings and actionable',
      'alerts across the workspace.',
    ],
  },
  analytics: {
    icon: BarChart3,
    titleLines: ['Liquidity', 'Analytics.'],
    descriptionLines: [
      'Analyze routing outcomes, volume, and',
      'provider contribution over time.',
    ],
  },
  router: {
    icon: Waypoints,
    titleLines: ['Router', 'Home.'],
    descriptionLines: [
      'Manage your workspace router runtime,',
      'policies, and live traffic state.',
    ],
  },
  'router-config': {
    icon: SlidersHorizontal,
    titleLines: ['Router', 'Configure.'],
    descriptionLines: [
      'Router is the single settings that you need to',
      'configure to integrate your exchange with Opfico.',
    ],
  },
};

export function DashboardPage() {
  return (
    <StatusProvider>
      <DashboardPageInner />
    </StatusProvider>
  );
}

function DashboardPageInner() {
  const navigate = useNavigate();
  const status = useOptionalStatus();
  const [booting, setBooting] = useState(true);
  const { busy: syncing, run: runSync, progress: syncProgress, remainingMs: syncRemaining } =
    useBusyAction(700);
  const [activeNav, setActiveNav] = useState('workspace');
  const [routers, setRouters] = useState<ConfiguredRouter[]>(() => loadSavedRouters());
  const [routerView, setRouterView] = useState<'home' | 'config'>('home');
  const [editingRouterId, setEditingRouterId] = useState<string | null>(null);
  const [requestbook, setRequestbook] = useState<RequestbookState>(() => loadRequestbook());
  const requestbookRef = useRef(requestbook);
  requestbookRef.current = requestbook;
  const [lab, setLab] = useState<LabState>(() => loadLab());
  const [providerMonitor, setProviderMonitor] = useState<ProviderMonitorState>(() =>
    loadProviders(),
  );
  const [forceState, setForceState] = useState<ForceState>(() => loadForce());
  const [seedMarketId, setSeedMarketId] = useState<string | null>(null);
  const [seedMarketIds, setSeedMarketIds] = useState<string[] | null>(null);
  const [seedIntent, setSeedIntent] = useState<CreateIntent>(null);
  const [seedNotional, setSeedNotional] = useState<number | null>(null);
  const [seedNotes, setSeedNotes] = useState<string | null>(null);
  const [seedProcurement, setSeedProcurement] = useState<string | null>(null);
  const [seedExcludedProviderIds, setSeedExcludedProviderIds] = useState<string[] | null>(null);
  const [seedLineage, setSeedLineage] = useState<LabLineage | null>(null);
  const [focusMarketId, setFocusMarketId] = useState<string | null>(null);
  const [focusRequestId, setFocusRequestId] = useState<string | null>(null);
  const [labTab, setLabTab] = useState<
    'overview' | 'surveillance' | 'reports' | 'tasks' | 'consensus' | 'multisig' | null
  >(null);
  const [marketsAutoSync, setMarketsAutoSync] = useState(false);
  const [instructorOpen, setInstructorOpen] = useState(false);
  const [exploreMode, setExploreModeState] = useState(() => isExploreMode());
  const sandboxSession = isSandboxSession();
  const [routerWizardStep, setRouterWizardStep] = useState(0);
  const [routerTechPanel, setRouterTechPanel] = useState('engine');
  const [rbCoach, setRbCoach] = useState<{
    mode: 'marketplace' | 'create' | 'detail';
    intent: 'campaign' | 'broadcast' | null;
    step: number | null;
    hasContracts: boolean;
  }>({ mode: 'marketplace', intent: null, step: null, hasContracts: false });
  const [clearingMode, setClearingMode] = useState<
    'pipeline' | 'providers' | 'surveillance' | 'activity'
  >('pipeline');
  const [labCoachTab, setLabCoachTab] = useState<
    'overview' | 'surveillance' | 'reports' | 'tasks' | 'consensus' | 'multisig'
  >('overview');
  const [deskSyncPhase, setDeskSyncPhase] = useState<
    | 'router'
    | 'markets'
    | 'tape'
    | 'requestbook'
    | 'providers'
    | 'workspace'
    | 'ready'
    | null
  >(null);
  const router = routers[0] ?? null;

  useEffect(() => {
    if (exploreMode || isExploreMode()) {
      setInstructorOpen(false);
      return;
    }
    const shouldGuide =
      hasSandboxWelcome() ||
      isSandboxSession() ||
      (routers.length === 0 && !isInstructorDismissed());
    if (shouldGuide) setInstructorOpen(true);
  }, [routers.length, exploreMode]);

  function enterExploreMode() {
    setExploreMode(true);
    setExploreModeState(true);
    clearSandboxWelcome();
    markInstructorDismissed();
    setInstructorOpen(false);
    if (deskSyncPhase === 'ready') setDeskSyncPhase(null);
    status?.push({
      tone: 'success',
      title: 'You’re free on the desk',
      detail: 'Guide, Sandbox, and Manager↔Protocol stay in the header anytime.',
      durationMs: 5200,
    });
  }

  function resumeGuidedSandbox() {
    setExploreMode(false);
    setExploreModeState(false);
    clearInstructorDismissed();
    clearIntegrationWalked();
    setInstructorOpen(true);
    status?.push({
      tone: 'info',
      title: 'Guide resumed',
      detail: 'Follow the spotlight — or Explore freely anytime.',
      durationMs: 3600,
    });
  }

  const searchMarkets = useMemo(() => {
    const live = syncMarketsFromRouters(routers);
    if (live.length > 0) return live;
    return syncMarketsFromRouters(
      routers.map((item) => ({ ...item, status: 'live' as const })),
    );
  }, [routers]);

  const searchItems = useMemo(
    () =>
      buildSearchIndex({
        markets: searchMarkets,
        requestbook,
        lab,
      }),
    [searchMarkets, requestbook, lab],
  );

  function handleSearchSelect(action: SearchAction) {
    setEditingRouterId(null);
    setRouterView('home');
    if (action.kind === 'nav') {
      if (action.nav === 'router') {
        openRouterNav();
        return;
      }
      goNav(action.nav);
      return;
    }
    if (routers.length === 0) {
      openRouterConfig();
      return;
    }
    if (action.kind === 'market') {
      setFocusMarketId(action.marketId);
      setActiveNav('markets');
      return;
    }
    if (action.kind === 'request') {
      setFocusRequestId(action.requestId);
      setActiveNav('requestbook');
      return;
    }
    if (action.kind === 'lab-tab') {
      setLabTab(action.tab);
      setActiveNav('lab');
    }
  }
  const routerReady = router != null;

  useEffect(() => {
    if (!routerReady && isWorkflowNav(activeNav)) {
      setActiveNav('workspace');
    }
  }, [routerReady, activeNav]);

  /** Mid-tour sandbox: seed live demand so Force/Clearing aren't blank. */
  useEffect(() => {
    if (!sandboxSession || !routerReady || !router) return;
    const markets = syncMarketsFromRouters(routers);
    const seeded = seedSandboxDeskDemand({
      markets,
      routerId: router.id,
      providers: eligibleProviders(providerMonitor).map((p) => ({ id: p.id, name: p.name })),
      requestbook,
      force: forceState,
    });
    if (!seeded) return;
    setRequestbook(seeded.requestbook);
    setForceState(seeded.force);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot when desk is ready
  }, [sandboxSession, routerReady, router?.id]);

  const pageHeaderKey =
    activeNav === 'router' && routerView === 'config' ? 'router-config' : activeNav;
  const pageHeader =
    PAGE_HEADERS[pageHeaderKey] ?? PAGE_HEADERS.workspace;

  const requestedMarketIds = requestbook.broadcasts.map((item) => item.marketId);
  const publishedMarketIds = requestbook.broadcasts
    .filter((item) => item.published)
    .map((item) => item.marketId);
  const activeRequestCount =
    requestbook.campaigns.filter((c) => c.status === 'open' || c.status === 'filling').length +
    requestbook.broadcasts.filter((b) => b.status === 'broadcast' || b.status === 'partial')
      .length;

  useEffect(() => {
    clearLegacyRequestbookStorage();
  }, []);

  useEffect(() => {
    persistRouters(routers);
  }, [routers]);

  useEffect(() => {
    persistRequestbook(requestbook);
  }, [requestbook]);

  useEffect(() => {
    persistLab(lab);
  }, [lab]);

  useEffect(() => {
    persistProviders(providerMonitor);
  }, [providerMonitor]);

  useEffect(() => {
    persistForce(forceState);
  }, [forceState]);

  /** Demo bus: publish Requestbook offers → Protocol; apply Protocol commits/fills. */
  useEffect(() => {
    publishOfferBatch(requestbook);
  }, [requestbook]);

  /** Publish clearance projections so Protocol Clearance works without Clearing view open. */
  useEffect(() => {
    const ledger = loadClearing();
    const providers = providerMonitor.providers;
    const escrows = buildEscrowCases(requestbook, providers, ledger);
    const settlements = buildSettlementCases(requestbook, providers);
    const rows = buildProviderClearance(providers, escrows, settlements, ledger);
    for (const row of rows) {
      if (row.provider.id !== 'prov-horizon-lp' && row.provider.id !== 'prov-apex-mm') continue;
      publishClearance({
        providerId: row.provider.id,
        status: row.clearance,
        owedUsd: Math.max(0, row.owedUsd - row.paidUsd),
        reason: row.provider.note || undefined,
        holdOnFlagged: row.clearance === 'held' || row.clearance === 'blocked',
        updatedAt: new Date().toISOString(),
      });
    }
  }, [requestbook, providerMonitor]);

  useEffect(() => {
    const bus = getManagerBus();
    const unsub = bus.subscribe((event) => {
      if (event.source !== 'protocol') return;

      if (event.type === 'interest.bump') {
        if (event.payload.requestId === '__sync__') {
          publishOfferBatch(requestbookRef.current);
          return;
        }
        setRequestbook((current) =>
          bumpInterest(current, event.payload.requestId, event.payload.delta),
        );
        return;
      }

      if (event.type === 'allocation.accept') {
        const a = event.payload.allocation;
        setForceState((current) =>
          assignProviderSlot(current, {
            requestId: a.offerId,
            providerId: a.providerId,
            providerName: a.providerName,
            capacityUsd: a.capacityUsd,
          }),
        );
        setRequestbook((current) => bumpInterest(current, a.offerId, 1));
        status?.push({
          tone: 'success',
          title: 'Protocol commit',
          detail: `${a.providerName} allocated ${formatUsd(a.capacityUsd)} → Force slot.`,
          durationMs: 4800,
        });
        return;
      }

      if (event.type === 'allocation.release') {
        setForceState((current) =>
          removeProviderSlot(current, event.payload.offerId, event.payload.providerId),
        );
        return;
      }

      if (event.type === 'trade.fill') {
        const t = event.payload.trade;
        setRequestbook((current) =>
          applyTradeFillToRequestbook(current, t.offerId, t.fillPctDelta),
        );
        status?.push({
          tone: 'info',
          title: 'Maker fill',
          detail: `${formatUsd(t.notionalUsd)} from Protocol · +${t.fillPctDelta.toFixed(1)}% fill.`,
          durationMs: 4200,
        });
        return;
      }

      if (event.type === 'claim.request') {
        const { claimId, providerId, amountUsd } = event.payload;
        const provider =
          providerMonitor.providers.find((p) => p.id === providerId) ??
          ({ id: providerId, name: providerId } as { id: string; name: string });
        const ledger = loadClearing();
        const next = payProvider(ledger, providerId, provider.name, amountUsd);
        persistClearing(next);
        window.dispatchEvent(new Event('opfico.lm.clearing.refresh'));
        publishManager(
          envelope('claim.paid', 'manager', {
            claimId,
            providerId,
            amountUsd,
            clearance: 'paid' as const,
          }),
        );
        status?.push({
          tone: 'success',
          title: 'Protocol claim paid',
          detail: `${formatClearingUsd(amountUsd)} → ${provider.name}`,
          durationMs: 4800,
        });
        return;
      }

      if (event.type === 'withdraw.request') {
        const amount = Number(event.payload.amountUsd) || 0;
        if (amount > 0) {
          const next = withdrawFunds(loadClearing(), amount);
          persistClearing(next);
          window.dispatchEvent(new Event('opfico.lm.clearing.refresh'));
          status?.push({
            tone: 'info',
            title: 'Protocol withdraw',
            detail: `${formatClearingUsd(amount)} from ${event.payload.providerId}`,
            durationMs: 4200,
          });
        }
      }
    });
    return () => {
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, providerMonitor.providers]);

  useEffect(() => {
    const eligible = new Set(eligibleProviders(providerMonitor).map((p) => p.id));
    setForceState((current) => pruneIneligibleSlots(current, eligible));
  }, [providerMonitor]);

  function handleProviderAction(providerId: string, action: ProviderAction) {
    const target = providerMonitor.providers.find((p) => p.id === providerId);
    const nextProviders = applyProviderAction(providerMonitor, providerId, action);
    setProviderMonitor(nextProviders);
    const eligibleCount = eligibleProviders(nextProviders).length;
    if (action === 'pause' || action === 'ban' || action === 'reinstate') {
      setRequestbook((current) => applyEnforcementToRequestbook(current, eligibleCount));
      const eligibleIds = new Set(eligibleProviders(nextProviders).map((p) => p.id));
      setForceState((current) => pruneIneligibleSlots(current, eligibleIds));
    }
    status?.push({
      tone:
        action === 'ban' || action === 'pause'
          ? 'warn'
          : action === 'reinstate'
            ? 'success'
            : 'info',
      title: target ? `${target.name}: ${action}` : 'Provider updated',
      detail: target
        ? `${actionDetail(action, target.name)} Fill velocity now tracks ${eligibleCount} eligible provider${eligibleCount === 1 ? '' : 's'}.`
        : undefined,
      actionLabel: action === 'pause' || action === 'ban' ? 'Open Force' : 'Open Lab',
      onAction: () => {
        if (action === 'pause' || action === 'ban') {
          setActiveNav('force');
          return;
        }
        setLabTab('surveillance');
        setActiveNav('lab');
      },
    });
  }

  useEffect(() => {
    const id = window.setTimeout(() => setBooting(false), 280);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!router) return;
    const id = window.setInterval(() => {
      const eligibleCount = eligibleProviders(providerMonitor).length;
      setRequestbook((current) =>
        tickRequestbookFills(current, { eligibleProviderCount: eligibleCount }),
      );
    }, 3200);
    return () => window.clearInterval(id);
  }, [router, providerMonitor]);

  function openRequestbook() {
    goNav('requestbook');
    if (deskSyncPhase === 'ready') setDeskSyncPhase(null);
  }

  function openLab() {
    goNav('lab');
  }

  function openRequestbookForMarket(market: SyncedMarket, intent: CreateIntent = 'broadcast') {
    if (routers.length === 0) {
      openRouterConfig();
      return;
    }
    setSeedIntent(intent);
    setSeedMarketId(market.id);
    setActiveNav('requestbook');
  }

  function openRouterNav() {
    setActiveNav('router');
    setEditingRouterId(null);
    setRouterView(routerReady ? 'home' : 'config');
  }

  function openRouterConfig(routerId?: string) {
    setActiveNav('router');
    setRouterView('config');
    setRouterWizardStep(0);
    setRouterTechPanel('engine');
    // Always edit the single router when one exists.
    setEditingRouterId(routerId ?? router?.id ?? null);
  }

  /** Workflow surfaces stay locked until router integration is live. */
  function goNav(nav: string) {
    if (!routerReady && isWorkflowNav(nav)) {
      openRouterConfig();
      return;
    }
    setActiveNav(nav);
  }

  function openSettings() {
    setEditingRouterId(null);
    setRouterView('home');
    setActiveNav('settings');
  }

  function handleSettingsModule(id: SettingsModuleId) {
    if (id === 'router') {
      openRouterNav();
      return;
    }
    if (id === 'members-access') {
      setActiveNav('members');
      return;
    }
    if (id === 'settlement') {
      setActiveNav('clearing-house');
      status?.push({
        tone: 'info',
        title: 'Settlement lives in Clearing House',
        detail: 'Escrow rails, incentive release, and wallet deposits after fulfillment.',
      });
      return;
    }
    if (id === 'security') {
      setActiveNav('profile');
      status?.push({
        tone: 'info',
        title: 'Security controls',
        detail: 'MFA and session policy are managed under Account Profile.',
      });
      return;
    }
    setActiveNav('settings');
  }

  function handleNotifyNavigate(target: NotificationNavTarget) {
    setEditingRouterId(null);
    setRouterView('home');
    if (target === 'router') {
      openRouterNav();
      return;
    }
    if (target === 'lab') {
      setLabTab('consensus');
      setActiveNav('lab');
      return;
    }
    setActiveNav(target);
  }

  function handleWorkspaceSync() {
    void runSync(async () => {
      const syncId = 'router-sync';
      const stages = [
        {
          at: 0,
          title: 'Syncing router',
          detail: router
            ? `Connecting to ${router.name} · ${router.exchangeType} (${router.environment})…`
            : 'No live router — syncing local desk state…',
          progress: 8,
        },
        {
          at: 180,
          title: 'Syncing market catalog',
          detail: 'Pulling open markets, quotes, and condition IDs…',
          progress: 28,
        },
        {
          at: 380,
          title: 'Syncing Requestbook',
          detail: 'Refreshing campaign and broadcast fill progress…',
          progress: 52,
        },
        {
          at: 560,
          title: 'Syncing providers & Force',
          detail: 'Updating provisioner risk and capacity slots…',
          progress: 78,
        },
      ] as const;

      status?.push({
        id: syncId,
        tone: 'progress',
        title: stages[0].title,
        detail: stages[0].detail,
        progress: stages[0].progress,
        remainingMs: 900,
        durationMs: 0,
      });

      const stageTimers = stages.slice(1).map((stage) =>
        window.setTimeout(() => {
          status?.push({
            id: syncId,
            tone: 'progress',
            title: stage.title,
            detail: stage.detail,
            progress: stage.progress,
            remainingMs: Math.max(0, 900 - stage.at),
            durationMs: 0,
          });
        }, stage.at),
      );

      await waitBeat(200);

      const marketsSynced = syncMarketsFromRouters(routers);
      const marketCount = marketsSynced.length;
      setMarketsAutoSync(true);

      await waitBeat(200);

      const eligibleCount = eligibleProviders(providerMonitor).length;
      let liveCampaigns = 0;
      let liveBroadcasts = 0;
      let totalContracts = 0;
      setRequestbook((current) => {
        liveCampaigns = current.campaigns.filter(
          (c) => c.status === 'open' || c.status === 'filling',
        ).length;
        liveBroadcasts = current.broadcasts.filter(
          (b) => b.status === 'broadcast' || b.status === 'partial',
        ).length;
        totalContracts = current.campaigns.length + current.broadcasts.length;
        return tickRequestbookFills(current, { eligibleProviderCount: eligibleCount });
      });

      await waitBeat(180);

      const providerTick = Date.now() % 97;
      let providerCount = 0;
      let activeProviders = 0;
      setProviderMonitor((current) => {
        const next = tickProviderMonitor(current, providerTick);
        providerCount = next.providers.length;
        activeProviders = next.providers.filter((p) => p.status === 'active').length;
        return next;
      });

      let forceSlots = 0;
      setForceState((current) => {
        forceSlots = current.slots.length;
        return { ...current, updatedAt: new Date().toISOString() };
      });

      const labReports = lab.reports.length;
      const labTasks = lab.tasks.length;

      await waitBeat(160);
      stageTimers.forEach((id) => window.clearTimeout(id));

      const syncedItems = [
        router
          ? `Router · ${router.name} · ${router.exchangeType} · ${router.environment}`
          : 'Router · none configured (desk state only)',
        `Markets · ${marketCount} catalog market${marketCount === 1 ? '' : 's'}`,
        `Requestbook · ${totalContracts} contract${totalContracts === 1 ? '' : 's'} (${liveCampaigns} live campaign${liveCampaigns === 1 ? '' : 's'}, ${liveBroadcasts} live broadcast${liveBroadcasts === 1 ? '' : 's'}) · fills refreshed`,
        `Providers · ${activeProviders} active / ${providerCount} total · risk tick applied`,
        `Force · ${forceSlots} capacity slot${forceSlots === 1 ? '' : 's'} stamped`,
        `Lab · ${labReports} report${labReports === 1 ? '' : 's'}, ${labTasks} task${labTasks === 1 ? '' : 's'} in workspace`,
      ];

      status?.push({
        id: syncId,
        tone: 'success',
        title: router ? `${router.name} synced` : 'Desk synced',
        detail: 'All connected surfaces refreshed. Here’s what came through:',
        items: syncedItems,
        progress: 100,
        remainingMs: 0,
        durationMs: 10000,
        actionLabel: router ? 'Open Markets' : 'Configure Router',
        onAction: () => {
          if (router) setActiveNav('markets');
          else openRouterConfig();
        },
      });
    });
  }

  function startPostIntegrationSync(liveRouters: ConfiguredRouter[]) {
    const liveRouter = liveRouters[0];
    if (!liveRouter) return;

    const syncId = 'post-integration-sync';
    const totalMs = 11000;
    const stages = [
      {
        at: 0,
        phase: 'router' as const,
        title: 'Connecting live router',
        detail: `${liveRouter.name} · ${liveRouter.exchangeType} (${liveRouter.environment})`,
        progress: 10,
      },
      {
        at: 1600,
        phase: 'markets' as const,
        title: 'Syncing market data',
        detail: 'Books, quotes, and catalog IDs…',
        progress: 28,
      },
      {
        at: 3400,
        phase: 'tape' as const,
        title: 'Syncing trade tape',
        detail: 'Fills, cancels, and blotter events…',
        progress: 46,
      },
      {
        at: 5200,
        phase: 'requestbook' as const,
        title: 'Hydrating Requestbook',
        detail: 'Campaigns and broadcasts binding to your venue…',
        progress: 62,
      },
      {
        at: 7000,
        phase: 'providers' as const,
        title: 'Syncing providers & Force',
        detail: 'Capacity and risk rails…',
        progress: 78,
      },
      {
        at: 8800,
        phase: 'workspace' as const,
        title: 'Preparing Workspace',
        detail: 'Markets, Lab, and Clearing coming online…',
        progress: 92,
      },
    ] as const;

    setDeskSyncPhase('router');
    status?.push({
      id: syncId,
      tone: 'progress',
      title: stages[0].title,
      detail: stages[0].detail,
      progress: stages[0].progress,
      remainingMs: totalMs,
      durationMs: 0,
    });

    const stageTimers = stages.slice(1).map((stage) =>
      window.setTimeout(() => {
        setDeskSyncPhase(stage.phase);
        if (stage.phase === 'markets') setMarketsAutoSync(true);
        status?.push({
          id: syncId,
          tone: 'progress',
          title: stage.title,
          detail: stage.detail,
          progress: stage.progress,
          remainingMs: Math.max(0, totalMs - stage.at),
          durationMs: 0,
        });
      }, stage.at),
    );

    void runSync(async () => {
      const marketsSynced = syncMarketsFromRouters(liveRouters);
      const marketCount = marketsSynced.length;
      setMarketsAutoSync(true);

      const eligibleCount = eligibleProviders(providerMonitor).length;
      let totalContracts = 0;
      setRequestbook((current) => {
        const next = tickRequestbookFills(current, { eligibleProviderCount: eligibleCount });
        totalContracts = next.campaigns.length + next.broadcasts.length;
        return next;
      });

      const providerTick = Date.now() % 97;
      let providerCount = 0;
      let activeProviders = 0;
      setProviderMonitor((current) => {
        const next = tickProviderMonitor(current, providerTick);
        providerCount = next.providers.length;
        activeProviders = next.providers.filter((p) => p.status === 'active').length;
        return next;
      });

      setForceState((current) => ({ ...current, updatedAt: new Date().toISOString() }));

      if (isSandboxSession()) {
        const seeded = seedSandboxDeskDemand({
          markets: marketsSynced,
          routerId: liveRouter.id,
          providers: eligibleProviders(providerMonitor).map((p) => ({
            id: p.id,
            name: p.name,
          })),
          requestbook: requestbookRef.current,
          force: forceState,
        });
        if (seeded) {
          setRequestbook(seeded.requestbook);
          setForceState(seeded.force);
          totalContracts =
            seeded.requestbook.campaigns.length + seeded.requestbook.broadcasts.length;
        }
      }

      stageTimers.forEach((id) => window.clearTimeout(id));
      setDeskSyncPhase('ready');
      status?.push({
        id: syncId,
        tone: 'success',
        title: `${liveRouter.name} desk ready`,
        detail: 'Exchange integrated — market data, trade tape, and Workspace are live.',
        items: [
          `Router · ${liveRouter.name} · live`,
          `Markets · ${marketCount} catalog market${marketCount === 1 ? '' : 's'}`,
          'Trade tape · blotter events warm',
          `Requestbook · ${totalContracts} contract${totalContracts === 1 ? '' : 's'} ready`,
          `Providers · ${activeProviders} active / ${providerCount} total`,
          'Workspace · ready to work',
        ],
        progress: 100,
        remainingMs: 0,
        durationMs: 12000,
        actionLabel: 'Open Markets',
        onAction: () => setActiveNav('markets'),
      });
    }, totalMs);
  }

  function handleRouterComplete(payload: RouterConfigCompletePayload) {
    const existing = routers[0];
    const next: ConfiguredRouter = {
      ...payload,
      id: existing?.id ?? editingRouterId ?? `router-${Date.now()}`,
      status: 'live',
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    const updated = [next];
    persistRouters(updated);
    setRouters(updated);
    setEditingRouterId(null);
    setRouterView('home');
    clearSandboxWelcome();
    setExploreMode(false);
    setExploreModeState(false);
    clearInstructorDismissed();
    markIntegrationWalked();
    setInstructorOpen(true);
    setActiveNav('workspace');
    status?.push({
      tone: 'success',
      title: 'Exchange integrated',
      detail: `${next.name} is live — syncing market data, trade tape, and Workspace…`,
      durationMs: 4200,
    });
    startPostIntegrationSync(updated);
  }

  const isRouterConfig = activeNav === 'router' && routerView === 'config';

  function handleSidebarNavigate(id: AppSidebarNavId) {
    setEditingRouterId(null);
    setRouterView('home');
    if (!routerReady && id === 'clearing-house') {
      openRouterConfig();
      return;
    }
    setActiveNav(id);
  }

  return (
    <div className={['lm-shell', isRouterConfig ? 'lm-shell--router-config' : ''].filter(Boolean).join(' ')}>
      <Preloader
        open={booting}
        label="Loading Liquidity Manager"
        detail="Hydrating routers, Requestbook, and desk state…"
        durationMs={280}
      />
      <AppSidebar
        activeNav={
          activeNav === 'workspace' || activeNav === 'clearing-house' ? activeNav : ''
        }
        onNavigate={handleSidebarNavigate}
      />

      <div
        className={[
          'lm-main',
          syncing || (deskSyncPhase != null && deskSyncPhase !== 'ready') ? 'is-syncing' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <AppPageHeader
          icon={pageHeader.icon}
          titleLines={pageHeader.titleLines}
          descriptionLines={pageHeader.descriptionLines}
          showRouterActions={pageHeaderKey === 'router-config'}
          showLabAction={activeNav === 'workspace' && routerReady}
          onOpenLab={openLab}
          showRequestbookAction={activeNav === 'workspace' && routerReady}
          onOpenRequestbook={openRequestbook}
          syncLabel={
            syncing || (deskSyncPhase != null && deskSyncPhase !== 'ready')
              ? `Syncing ${Math.round(syncProgress)}% · ${syncRemaining < 150 ? 'almost done' : `~${Math.ceil(Math.max(syncRemaining, 1) / 1000)}s`}`
              : 'Sync Router.'
          }
          onSync={pageHeaderKey === 'router-config' ? handleWorkspaceSync : undefined}
          search={<GlobalSearch items={searchItems} onSelect={handleSearchSelect} />}
          profile={{
            name: 'Asha Menon',
            initials: 'AM',
            role: 'Workspace Owner',
            desk: 'Procurement Lead',
            email: 'asha@horizon-markets.com',
            org: 'Horizon Markets',
          }}
          onProfileNavigate={(id: HeaderProfileNavId) => {
            setEditingRouterId(null);
            if (id === 'router') {
              openRouterNav();
              return;
            }
            setRouterView('home');
            setActiveNav(id);
          }}
          onSignOut={() => navigate('/login')}
          onNotifyNavigate={handleNotifyNavigate}
        />

        <div className="lm-workspace">
          <section className="lm-canvas" aria-label="Dashboard" aria-busy={booting || syncing}>
            <ScrollHint
              className="lm-canvas-scroll"
              viewportClassName="lm-canvas-scroll__viewport"
              fadeColor="#f7f8fa"
              cue="Scroll for more"
            >
            <ViewStage stageKey={pageHeaderKey} variant="rise" className="lm-canvas__stage">
            {activeNav === 'router' ? (
              routerView === 'config' ? (
                <RouterConfigView
                  onExit={() => {
                    setEditingRouterId(null);
                    if (routerReady) {
                      setRouterView('home');
                      setActiveNav('router');
                    } else {
                      setActiveNav('workspace');
                    }
                  }}
                  onComplete={handleRouterComplete}
                  onStepChange={setRouterWizardStep}
                  onTechPanelChange={setRouterTechPanel}
                />
              ) : (
                <RouterHomeView
                  router={router}
                  activeRequestCount={activeRequestCount}
                  onConfigureRouter={() => openRouterConfig()}
                  onModifyRouter={() => openRouterConfig(router?.id)}
                  onRemoveRouter={() => {
                    setRouters([]);
                    setEditingRouterId(null);
                  }}
                  onOpenRequestbook={openRequestbook}
                />
              )
            ) : activeNav === 'lab' ? (
              <LabView
                routers={routers}
                state={lab}
                onChange={setLab}
                providerMonitor={providerMonitor}
                onProviderAction={handleProviderAction}
                onConfigureRouter={() => openRouterConfig()}
                onOpenMarkets={() => setActiveNav('markets')}
                onOpenRequestbook={openRequestbook}
                onOpenForce={() => setActiveNav('force')}
                onExecuteToRequestbook={({
                  intent,
                  marketId,
                  marketIds,
                  title,
                  notional,
                  brief,
                  notes,
                }) => {
                  setSeedIntent(intent);
                  setSeedMarketId(marketId ?? marketIds?.[0] ?? null);
                  setSeedMarketIds(marketIds?.length ? marketIds : null);
                  setSeedNotional(notional ?? null);
                  setSeedNotes(notes ?? null);
                  setSeedProcurement(brief?.recommendedProcurement ?? null);
                  setSeedExcludedProviderIds(brief?.excludedProviderIds ?? null);
                  setSeedLineage(
                    brief
                      ? {
                          packId: brief.packId,
                          decisionId: brief.decisionId,
                          multisigId: brief.multisigId,
                          waivers: brief.waivers ?? [],
                        }
                      : null,
                  );
                  setActiveNav('requestbook');
                  status?.push({
                    tone: 'success',
                    title: 'Multisig executed',
                    detail: title
                      ? `${title} — Requestbook wizard seeded from Lab procurement brief.`
                      : intent === 'broadcast'
                        ? 'Drafting a contract broadcast from Lab authorization.'
                        : 'Drafting a liquidity campaign from Lab authorization.',
                  });
                }}
                initialTab={labTab}
                onInitialTabHandled={() => setLabTab(null)}
                onCoachChange={(info) => setLabCoachTab(info.tab)}
              />
            ) : activeNav === 'requestbook' ? (
              <RequestbookView
                routers={routers}
                state={requestbook}
                onChange={setRequestbook}
                onOpenMarkets={() => setActiveNav('markets')}
                onConfigureRouter={() => openRouterConfig()}
                onOpenClearing={() => setActiveNav('clearing-house')}
                onOpenForce={() => setActiveNav('force')}
                providerMonitor={providerMonitor}
                onCoachChange={(info) =>
                  setRbCoach({
                    mode: info.mode,
                    intent: info.intent,
                    step: info.step,
                    hasContracts: info.hasContracts,
                  })
                }
                onLaunchForceSeed={({ requestId, targetUsd, providerIds, minSlots }) => {
                  const eligible = eligibleProviders(providerMonitor);
                  const picks = providerIds
                    .map((id) => eligible.find((p) => p.id === id))
                    .filter(Boolean) as Array<{ id: string; name: string }>;
                  const fallback = eligible.slice(0, minSlots).map((p) => ({
                    id: p.id,
                    name: p.name,
                  }));
                  setForceState((current) =>
                    seedForceForRequest(current, {
                      requestId,
                      targetUsd,
                      providers: picks.length ? picks : fallback,
                      minSlots,
                    }),
                  );
                }}
                seedMarketId={seedMarketId}
                seedMarketIds={seedMarketIds}
                seedIntent={seedIntent}
                seedNotional={seedNotional}
                seedNotes={seedNotes}
                seedProcurement={seedProcurement}
                seedExcludedProviderIds={seedExcludedProviderIds}
                seedLineage={seedLineage}
                onSeedHandled={() => {
                  setSeedMarketId(null);
                  setSeedMarketIds(null);
                  setSeedIntent(null);
                  setSeedNotional(null);
                  setSeedNotes(null);
                  setSeedProcurement(null);
                  setSeedExcludedProviderIds(null);
                  setSeedLineage(null);
                }}
                focusRequestId={focusRequestId}
                onFocusHandled={() => setFocusRequestId(null)}
              />
            ) : activeNav === 'markets' ? (
              <MarketsView
                routers={routers}
                requestedMarketIds={requestedMarketIds}
                publishedMarketIds={publishedMarketIds}
                autoSync={marketsAutoSync}
                onAutoSyncHandled={() => setMarketsAutoSync(false)}
                focusMarketId={focusMarketId}
                onFocusHandled={() => setFocusMarketId(null)}
                onConfigureRouter={() => openRouterConfig()}
                onOpenRequestbook={openRequestbook}
                onCreateRequest={(market) => openRequestbookForMarket(market)}
                onTogglePublish={(market, published) => {
                  const routerId = router?.id ?? market.routerId;
                  setRequestbook((current) =>
                    publishOrPauseMarket(current, market, published, routerId),
                  );
                  status?.push({
                    tone: published ? 'success' : 'info',
                    title: published ? 'Market published to network' : 'Broadcast paused',
                    detail: published
                      ? `${market.title} is now live demand in Requestbook.`
                      : `${market.title} is no longer soliciting providers.`,
                    actionLabel: 'Open Requestbook',
                    onAction: openRequestbook,
                  });
                }}
              />
            ) : activeNav === 'settings' ? (
              <SettingsView
                routerReady={routerReady}
                onOpenModule={handleSettingsModule}
              />
            ) : activeNav === 'members' ? (
              <MembersView />
            ) : activeNav === 'billings' ? (
              <BillingsView />
            ) : activeNav === 'clearing-house' ? (
              <ClearingHouseView
                requestbook={requestbook}
                providerMonitor={providerMonitor}
                onProviderAction={handleProviderAction}
                onOpenRequestbook={openRequestbook}
                onFocusRequest={(id) => {
                  setFocusRequestId(id);
                  setActiveNav('requestbook');
                }}
                onOpenForce={() => setActiveNav('force')}
                onOpenLab={() => {
                  setLabTab('surveillance');
                  setActiveNav('lab');
                }}
                onCoachChange={(info) => setClearingMode(info.mode)}
              />
            ) : activeNav === 'profile' ? (
              <WorkspaceProfileView />
            ) : activeNav === 'force' ? (
              <ForceView
                routerReady={routerReady}
                requestbook={requestbook}
                forceState={forceState}
                onForceChange={setForceState}
                providerMonitor={providerMonitor}
                onOpenRouter={openRouterNav}
                onOpenRequestbook={openRequestbook}
                onOpenClearing={() => setActiveNav('clearing-house')}
                onFocusRequest={(id) => {
                  setFocusRequestId(id);
                  setActiveNav('requestbook');
                }}
              />
            ) : (
              <DashboardHome
                routerReady={routerReady}
                routers={routers}
                lab={lab}
                requestbook={requestbook}
                providerMonitor={providerMonitor}
                onProviderMonitorChange={setProviderMonitor}
                onProviderAction={handleProviderAction}
                onConfigureRouter={() => openRouterConfig()}
                onOpenLab={openLab}
                onOpenRequestbook={openRequestbook}
                onOpenMarkets={() => goNav('markets')}
                onOpenMarket={(id) => {
                  if (!routerReady) {
                    openRouterConfig();
                    return;
                  }
                  setFocusMarketId(id);
                  setActiveNav('markets');
                }}
                onOpenLabTab={(tab) => {
                  if (!routerReady) {
                    openRouterConfig();
                    return;
                  }
                  setLabTab(tab);
                  setActiveNav('lab');
                }}
                onOpenRequest={(id) => {
                  if (!routerReady) {
                    openRouterConfig();
                    return;
                  }
                  setFocusRequestId(id);
                  setActiveNav('requestbook');
                }}
                onOpenClearing={() => goNav('clearing-house')}
                onOpenForce={() => goNav('force')}
              />
            )}
            </ViewStage>
            </ScrollHint>
          </section>

          <aside className="lm-rail" aria-label="Workspace tools">
            <button
              type="button"
              className={['lm-rail__item', activeNav === 'billings' ? 'is-active' : '']
                .filter(Boolean)
                .join(' ')}
              onClick={() => setActiveNav('billings')}
              aria-label="Billings"
            >
              <span className="lm-rail__icon lm-rail__icon--billing" aria-hidden="true">
                <CreditCard size={18} strokeWidth={1.9} />
              </span>
              <span className="lm-rail__label">Billings</span>
            </button>

            <button
              type="button"
              className={['lm-rail__item', activeNav === 'members' ? 'is-active' : '']
                .filter(Boolean)
                .join(' ')}
              onClick={() => setActiveNav('members')}
              aria-label="Members"
            >
              <span className="lm-rail__icon lm-rail__icon--members" aria-hidden="true">
                <Users size={18} strokeWidth={1.9} />
              </span>
              <span className="lm-rail__label">Members</span>
            </button>

            <span className="lm-rail__divider" aria-hidden="true" />

            <button
              type="button"
              className={[
                'lm-rail__item',
                activeNav === 'settings' || activeNav === 'router' ? 'is-active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={openSettings}
              aria-label="Settings"
            >
              <span className="lm-rail__icon lm-rail__icon--settings" aria-hidden="true">
                <Settings2 size={18} strokeWidth={1.9} />
              </span>
              <span className="lm-rail__label">Settings</span>
            </button>
          </aside>
        </div>
      </div>
      <StatusToasts />
      <DeskSwitch
        here="manager"
        otherHref={sandboxSession ? PROTOCOL_SANDBOX_URL : PROTOCOL_DESK_URL}
        otherLabel="Protocol"
        sandboxHref={WEBSITE_SANDBOX_URL}
        onGuide={() => {
          if (instructorOpen) return;
          resumeGuidedSandbox();
        }}
        guideLabel={instructorOpen ? 'Guiding…' : 'Guide'}
        guideActive={instructorOpen}
      />
      <LiveInstructor
        open={instructorOpen}
        sandboxSession={sandboxSession}
        context={{
          routerReady,
          activeNav,
          routerView,
          routerStep:
            activeNav === 'router' && routerView === 'config' ? routerWizardStep : null,
          techPanel:
            activeNav === 'router' && routerView === 'config' && routerWizardStep === 0
              ? routerTechPanel
              : null,
          deskSyncPhase,
          deskSyncProgress: syncing ? syncProgress : deskSyncPhase === 'ready' ? 100 : 0,
          rbMode: activeNav === 'requestbook' ? rbCoach.mode : null,
          rbIntent: activeNav === 'requestbook' ? rbCoach.intent : null,
          rbStep: activeNav === 'requestbook' ? rbCoach.step : null,
          rbHasContracts:
            activeNav === 'requestbook'
              ? rbCoach.hasContracts
              : requestbook.campaigns.length + requestbook.broadcasts.length > 0,
          clearingMode: activeNav === 'clearing-house' ? clearingMode : null,
          labTab: activeNav === 'lab' ? labCoachTab : null,
        }}
        onOpenRouter={() => {
          clearSandboxWelcome();
          openRouterConfig();
        }}
        onOpenRouterHome={() => {
          clearSandboxWelcome();
          openRouterNav();
        }}
        onOpenWorkspace={() => {
          clearSandboxWelcome();
          goNav('workspace');
        }}
        onOpenRequestbook={() => {
          clearSandboxWelcome();
          openRequestbook();
        }}
        onOpenMarkets={() => {
          clearSandboxWelcome();
          goNav('markets');
        }}
        onOpenForce={() => {
          clearSandboxWelcome();
          goNav('force');
        }}
        onOpenClearing={() => {
          clearSandboxWelcome();
          goNav('clearing-house');
        }}
        onOpenLab={() => {
          clearSandboxWelcome();
          openLab();
        }}
        onOpenLabTab={(tab) => {
          clearSandboxWelcome();
          setLabTab(tab);
          setActiveNav('lab');
        }}
        onContinueProtocol={() => {
          clearSandboxWelcome();
          markInstructorDismissed();
          setInstructorOpen(false);
          window.location.assign(WEBSITE_SANDBOX_PROTOCOL_URL);
        }}
        onExploreFree={enterExploreMode}
        onDismiss={() => {
          enterExploreMode();
        }}
      />
    </div>
  );
}

function ForceView({
  routerReady,
  requestbook,
  forceState,
  onForceChange,
  providerMonitor,
  onOpenRouter,
  onOpenRequestbook,
  onOpenClearing,
  onFocusRequest,
}: {
  routerReady: boolean;
  requestbook: RequestbookState;
  forceState: ForceState;
  onForceChange: (next: ForceState) => void;
  providerMonitor: ProviderMonitorState;
  onOpenRouter: () => void;
  onOpenRequestbook: () => void;
  onOpenClearing: () => void;
  onFocusRequest: (id: string) => void;
}) {
  const status = useOptionalStatus();
  const [focusLineId, setFocusLineId] = useState<string | null>(null);
  const eligible = eligibleProviders(providerMonitor);

  const liveLines = [
    ...requestbook.campaigns
      .filter((c) => c.status === 'open' || c.status === 'filling')
      .map((c) => ({
        id: c.id,
        title: c.title,
        kind: 'Campaign' as const,
        fill: c.fillPct,
        capacity: c.targetNotional,
        interest: c.providersInterested,
      })),
    ...requestbook.broadcasts
      .filter((b) => b.status === 'broadcast' || b.status === 'partial')
      .map((b) => ({
        id: b.id,
        title: b.title,
        kind: 'Broadcast' as const,
        fill: b.fillPct,
        capacity: b.targetDepth,
        interest: b.providersInterested,
      })),
  ];

  useEffect(() => {
    if (!focusLineId && liveLines[0]) setFocusLineId(liveLines[0].id);
  }, [focusLineId, liveLines[0]?.id]);

  if (!routerReady || liveLines.length === 0) {
    return (
      <div className="lm-board lm-board--nested lm-force" data-lm-tour="mod-force">
        <EmptyGuide
          tone={routerReady ? 'neutral' : 'accent'}
          eyebrow="Coming online"
          icon={Users}
          title="Force coordination needs live demand"
          description="Force allocates eligible provider capacity against active Requestbook lines — the link between published demand and Clearing House settlement."
          steps={[
            {
              title: routerReady ? 'Keep router live' : 'Configure router',
              body: routerReady
                ? 'Your router is ready — keep it live so providers can connect.'
                : 'Connect exchange, catalog, and deploy from Settings → Router.',
            },
            {
              title: 'Publish demand',
              body: 'Launch a campaign or broadcast from Requestbook so capacity has somewhere to attach.',
            },
            {
              title: 'Assign Force slots',
              body: 'Return here to assign eligible providers (paused/banned are excluded automatically).',
            },
          ]}
          hints={[
            'Force is empty until at least one requestbook item is live.',
            'Provider pause/ban immediately prunes Force slots and slows fills.',
          ]}
          actions={[
            {
              label: routerReady ? 'Open Router' : 'Configure Router',
              onClick: onOpenRouter,
              primary: !routerReady,
            },
            {
              label: 'Open Requestbook',
              onClick: onOpenRequestbook,
              primary: routerReady,
            },
          ]}
        />
      </div>
    );
  }

  const focus = liveLines.find((l) => l.id === focusLineId) ?? liveLines[0];
  const focusSlots = focus ? slotsForRequest(forceState, focus.id) : [];
  const focusAssigned = focus ? assignedCapacity(forceState, focus.id) : 0;
  const coveragePct = focus
    ? Math.min(100, Math.round((focusAssigned / Math.max(1, focus.capacity)) * 100))
    : 0;
  const totalAssigned = liveLines.reduce(
    (sum, line) => sum + assignedCapacity(forceState, line.id),
    0,
  );
  const avgFill =
    liveLines.reduce((sum, line) => sum + line.fill, 0) / Math.max(1, liveLines.length);
  const thin = liveLines.find((l) => l.fill < 40);

  function assign(providerId: string, providerName: string) {
    if (!focus) return;
    const slice = Math.max(20_000, Math.round(focus.capacity / Math.max(3, eligible.length)));
    onForceChange(
      assignProviderSlot(forceState, {
        requestId: focus.id,
        providerId,
        providerName,
        capacityUsd: slice,
      }),
    );
    status?.push({
      tone: 'success',
      title: `${providerName} assigned`,
      detail: `${formatUsd(slice)} Force capacity on “${focus.title.slice(0, 42)}”.`,
    });
  }

  function unassign(providerId: string) {
    if (!focus) return;
    onForceChange(removeProviderSlot(forceState, focus.id, providerId));
  }

  function rebalance() {
    if (!thin) return;
    const next = rebalanceThinLine(
      forceState,
      thin.id,
      eligible.map((p) => ({ id: p.id, name: p.name })),
      thin.capacity,
    );
    onForceChange(next);
    setFocusLineId(thin.id);
    status?.push({
      tone: 'info',
      title: 'Force rebalanced',
      detail: `Added capacity toward “${thin.title.slice(0, 40)}” (${Math.round(thin.fill)}% fill).`,
    });
  }

  return (
    <div className="lm-board lm-board--nested lm-force" data-lm-tour="mod-force">
      <header className="lm-command">
        <div>
          <Eyebrow>Capacity assignment</Eyebrow>
          <p className="lm-force__sub">
            Assign eligible Protocol providers against live Requestbook demand · paused/banned
            excluded · clear into Clearing when fills land.
          </p>
        </div>
        <KpiStrip
          label="Force KPIs"
          columns={4}
          items={[
            {
              id: 'cap',
              label: 'Assigned capacity',
              value: formatUsd(totalAssigned),
              icon: Shield,
            },
            {
              id: 'slots',
              label: 'Active slots',
              value: forceState.slots.length,
              icon: Users,
            },
            {
              id: 'elig',
              label: 'Eligible providers',
              value: eligible.length,
              icon: Check,
            },
            {
              id: 'fill',
              label: 'Avg fill',
              value: `${Math.round(avgFill)}%`,
              icon: Crosshair,
            },
          ]}
        />
      </header>

      <DirectionCue
        tone={
          eligible.length === 0
            ? 'danger'
            : avgFill >= 70
              ? 'success'
              : thin
                ? 'warn'
                : 'info'
        }
        title={
          eligible.length === 0
            ? 'No eligible providers — pause/ban cleared the Force pool'
            : avgFill >= 70
              ? 'Force is covering demand — release escrow in Clearing'
              : thin
                ? 'Thin fill line needs Force rebalance'
                : 'Assign Force slots to accelerate network fill'
        }
        detail={
          eligible.length === 0
            ? 'Reinstate a provider from Workspace Provider risk, or open Lab surveillance.'
            : 'Each slot is committed maker capacity. Assignments persist and prune when enforcement fires.'
        }
        actionLabel={
          eligible.length === 0
            ? 'Open Requestbook'
            : avgFill >= 70
              ? 'Open Clearing House'
              : thin
                ? 'Rebalance thin line'
                : 'Open Requestbook'
        }
        onAction={() => {
          if (eligible.length === 0) {
            onOpenRequestbook();
            return;
          }
          if (avgFill >= 70) {
            onOpenClearing();
            return;
          }
          if (thin) {
            rebalance();
            return;
          }
          onOpenRequestbook();
        }}
      />

      <InspectSplit
        open={Boolean(focus)}
        className="lm-force__split"
        main={
          <section className="lm-panel lm-panel--fill" aria-label="Force assignments">
            <ColHead
              index="01"
              title="Live demand lines"
              icon={Crosshair}
              meta={`${liveLines.length} active · select to assign`}
            />
            <ul className="lm-force__list">
              {liveLines.map((line) => {
                const assigned = assignedCapacity(forceState, line.id);
                const slots = slotsForRequest(forceState, line.id).length;
                const cover = Math.min(
                  100,
                  Math.round((assigned / Math.max(1, line.capacity)) * 100),
                );
                return (
                  <li key={line.id} className={focus?.id === line.id ? 'is-active' : undefined}>
                    <button type="button" onClick={() => setFocusLineId(line.id)}>
                      <div>
                        <strong>{line.title}</strong>
                        <small>
                          {line.kind}
                          <span aria-hidden="true"> · </span>
                          {slots} slot{slots === 1 ? '' : 's'}
                          <span aria-hidden="true"> · </span>
                          {formatUsd(assigned || 0)} assigned
                          <span aria-hidden="true"> · </span>
                          {line.interest} interest
                        </small>
                      </div>
                      <div className="lm-force__list-metrics">
                        <StatusProgress
                          value={line.fill}
                          tone={line.fill >= 70 ? 'success' : line.fill >= 35 ? 'info' : 'warn'}
                          compact
                          showValue
                        />
                        <span className="lm-force__cover" data-numeric>
                          {cover}% cov
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        }
        inspect={
          focus ? (
            <div className="lm-force__inspect">
              <header className="lm-force__inspect-head">
                <Eyebrow>Assign capacity</Eyebrow>
                <h3>{focus.title}</h3>
                <p>
                  Target {formatUsd(focus.capacity)} · {coveragePct}% covered · fill{' '}
                  {Math.round(focus.fill)}%
                </p>
              </header>

              <StatusProgress
                value={coveragePct}
                tone={coveragePct >= 70 ? 'success' : coveragePct >= 35 ? 'info' : 'warn'}
                showValue
                suffix="% covered"
              />

              <h4 className="lm-force__inspect-label">Assigned slots</h4>
              {focusSlots.length === 0 ? (
                <p className="lm-desk__empty">No providers assigned — pick from eligible pool.</p>
              ) : (
                <ul className="lm-force__slot-list">
                  {focusSlots.map((slot) => (
                    <li key={slot.id}>
                      <div>
                        <strong>{slot.providerName}</strong>
                        <small data-numeric>{formatUsd(slot.capacityUsd)}</small>
                      </div>
                      <button
                        type="button"
                        className="lm-btn lm-btn--ghost lm-btn--compact"
                        onClick={() => unassign(slot.providerId)}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <h4 className="lm-force__inspect-label">Eligible providers</h4>
              {eligible.length === 0 ? (
                <p className="lm-desk__empty">
                  All providers paused or banned. Reinstate from Provider risk.
                </p>
              ) : (
                <ul className="lm-force__elig-list">
                  {eligible.map((provider) => {
                    const onLine = focusSlots.some((s) => s.providerId === provider.id);
                    return (
                      <li key={provider.id}>
                        <button
                          type="button"
                          disabled={onLine}
                          onClick={() => assign(provider.id, provider.name)}
                        >
                          <StatusIndicator
                            tone={
                              provider.status === 'flagged' || provider.riskScore >= 75
                                ? 'watch'
                                : 'live'
                            }
                            label={provider.status}
                          />
                          <span>
                            <strong>{provider.name}</strong>
                            <small>
                              {provider.region} · R{provider.riskScore}
                            </small>
                          </span>
                          <em>{onLine ? 'On line' : 'Assign'}</em>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="lm-force__inspect-actions">
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  onClick={() => onFocusRequest(focus.id)}
                >
                  Open in Requestbook
                  <ArrowRight size={13} strokeWidth={2} />
                </button>
              </div>
            </div>
          ) : null
        }
      />
    </div>
  );
}

function DashboardHome({
  routerReady,
  routers,
  lab,
  requestbook,
  providerMonitor,
  onProviderMonitorChange,
  onProviderAction,
  onConfigureRouter,
  onOpenLab,
  onOpenRequestbook,
  onOpenMarkets,
  onOpenMarket,
  onOpenLabTab,
  onOpenRequest,
  onOpenClearing,
  onOpenForce,
}: {
  routerReady: boolean;
  routers: ConfiguredRouter[];
  lab: LabState;
  requestbook: RequestbookState;
  providerMonitor: ProviderMonitorState;
  onProviderMonitorChange: (next: ProviderMonitorState) => void;
  onProviderAction: (providerId: string, action: ProviderAction) => void;
  onConfigureRouter: () => void;
  onOpenLab: () => void;
  onOpenRequestbook: () => void;
  onOpenMarkets: () => void;
  onOpenMarket: (marketId: string) => void;
  onOpenLabTab: (
    tab: 'overview' | 'surveillance' | 'reports' | 'tasks' | 'consensus' | 'multisig',
  ) => void;
  onOpenRequest: (requestId: string) => void;
  onOpenClearing: () => void;
  onOpenForce: () => void;
}) {
  if (routerReady) {
    return (
      <div className="lm-board lm-board--home">
        <WorkspaceDesk
          routers={routers}
          lab={lab}
          requestbook={requestbook}
          providerMonitor={providerMonitor}
          onProviderMonitorChange={onProviderMonitorChange}
          onProviderAction={onProviderAction}
          onOpenMarkets={onOpenMarkets}
          onOpenLab={onOpenLab}
          onOpenRequestbook={onOpenRequestbook}
          onOpenMarket={onOpenMarket}
          onOpenLabTab={onOpenLabTab}
          onOpenRequest={onOpenRequest}
          onOpenClearing={onOpenClearing}
          onOpenForce={onOpenForce}
        />
      </div>
    );
  }

  return (
    <div className="lm-board lm-board--home">
      <div className="lm-home-grid">
        <div className="lm-home-main">
          <div className="lm-alert-banner" role="status">
            <div>
              <strong>Router not configured</strong>
              <p>Configure your router before placing liquidity requests.</p>
            </div>
          </div>

          <section className="lm-get-started lm-get-started--workspace">
            <div className="lm-get-started__hero" aria-hidden="true">
              <PlugZap size={22} strokeWidth={1.75} />
            </div>
            <h2>Get started</h2>
            <p>Configure your router to unlock Opfico Liquidity Network.</p>
            <ul className="lm-get-started__list">
              <li>
                <span>
                  <Check size={11} strokeWidth={2.5} />
                </span>
                Connect your exchange
              </li>
              <li>
                <span>
                  <Check size={11} strokeWidth={2.5} />
                </span>
                Map endpoints &amp; policies
              </li>
              <li>
                <span>
                  <Check size={11} strokeWidth={2.5} />
                </span>
                Deploy router to your cloud
              </li>
              <li>
                <span>
                  <Check size={11} strokeWidth={2.5} />
                </span>
                Unlock Markets &amp; Requestbook
              </li>
            </ul>
            <button
              type="button"
              className="lm-btn lm-btn--primary lm-btn--compact"
              data-lm-tour="workspace-configure"
              onClick={onConfigureRouter}
            >
              Configure Router
              <ArrowRight size={14} strokeWidth={1.75} />
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

