import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { DemoEvent, MakerBot, PortConnectInput } from '@opfico/liquidity-domain';
import { getProtocolBus } from './bus';
import {
  announcePresence,
  applyBusEvent,
  armAutomata,
  cancelAllLiveQuotes,
  commitToOffer,
  computeExecutionMetrics,
  computeExposure,
  configureAutomata,
  configureMakerBot,
  connectPort,
  disconnectPort,
  disarmAutomata,
  evaluateRiskGate,
  installAutomata,
  installMakerBot,
  loadDeskState,
  persistDeskState,
  postQuote,
  registerMakerBot,
  requestClaim,
  requestOfferSync,
  runAutomataTick,
  selectRouter,
  setKillSwitch,
  simulateFill,
  toggleMakerBot,
  uninstallAutomata,
  uninstallMakerBot,
  updateDeskRiskControls,
  visibleOffers,
  withdrawFunds,
  defaultDeskRisk,
  type CommitInput,
  type ProtocolDeskState,
} from './store';
import type { DeskRiskControls } from '@opfico/liquidity-domain';

export type DeskNavId =
  | 'overview'
  | 'ports'
  | 'routers'
  | 'makerbook'
  | 'positions'
  | 'trading'
  | 'integrations'
  | 'risk'
  | 'clearance'
  | 'wallet'
  | 'forum'
  | 'profile'
  | 'settings';

export type ProfileSection =
  | 'personal'
  | 'standing'
  | 'kyc'
  | 'agency'
  | 'preferences'
  | 'security'
  | 'upgrade';

type DeskContextValue = {
  state: ProtocolDeskState;
  activeNav: DeskNavId;
  setActiveNav: (id: DeskNavId) => void;
  profileSection: ProfileSection;
  setProfileSection: (section: ProfileSection) => void;
  openProfile: (section?: ProfileSection) => void;
  selectedOfferId: string | null;
  setSelectedOfferId: (id: string | null) => void;
  makerPathwayFilter: 'all' | import('@opfico/liquidity-domain').MakerPathway;
  setMakerPathwayFilter: (id: 'all' | import('@opfico/liquidity-domain').MakerPathway) => void;
  commitWizardOfferId: string | null;
  openCommitWizard: (offerId: string) => void;
  closeCommitWizard: () => void;
  offers: ReturnType<typeof visibleOffers>;
  exposure: ReturnType<typeof computeExposure>;
  execution: ReturnType<typeof computeExecutionMetrics>;
  commit: (input: CommitInput) => void;
  quote: Parameters<typeof postQuote>[1] extends infer P ? (input: P) => void : never;
  fill: (quoteId: string, notional?: number) => void;
  claim: (claimId: string) => void;
  withdraw: (amount: number) => void;
  connectVenue: (venueId: string, input?: import('@opfico/liquidity-domain').PortConnectInput) => void;
  disconnectVenue: (venueId: string) => void;
  attachRouter: (routerId: string) => void;
  registerBot: (input: {
    name: string;
    kind: MakerBot['kind'];
    endpoint?: string;
    language?: string;
  }) => void;
  toggleBot: (botId: string) => void;
  installBot: (botId: string) => void;
  uninstallBot: (botId: string) => void;
  configureBot: (botId: string, patch: Record<string, string | number | boolean>) => void;
  armWorkflow: (automataId: string) => void;
  disarmWorkflow: (automataId: string) => void;
  runWorkflow: (automataId: string) => void;
  installWorkflow: (automataId: string) => void;
  uninstallWorkflow: (automataId: string) => void;
  configureWorkflow: (
    automataId: string,
    patch: Record<string, string | number | boolean>,
  ) => void;
  updateRisk: (patch: Partial<DeskRiskControls>) => void;
  armKillSwitch: (armed: boolean, reason?: string) => void;
  pullAllQuotes: (reason?: string) => void;
  riskGate: ReturnType<typeof evaluateRiskGate>;
  execTerminalOpen: boolean;
  execTerminalMinimized: boolean;
  execTerminalOfferId: string | null;
  openExecTerminal: (offerId?: string) => void;
  closeExecTerminal: () => void;
  setExecTerminalMinimized: (minimized: boolean) => void;
  busLive: boolean;
};

const DeskContext = createContext<DeskContextValue | null>(null);

export function DeskProvider({
  accountName,
  children,
}: {
  accountName: string;
  children: ReactNode;
}) {
  const [state, setState] = useState(() => loadDeskState(accountName));
  const [activeNav, setActiveNavState] = useState<DeskNavId>('overview');
  const [profileSection, setProfileSection] = useState<ProfileSection>('personal');
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [makerPathwayFilter, setMakerPathwayFilter] = useState<
    'all' | import('@opfico/liquidity-domain').MakerPathway
  >('all');
  const [commitWizardOfferId, setCommitWizardOfferId] = useState<string | null>(null);
  const [busLive, setBusLive] = useState(false);
  const [execTerminalOpen, setExecTerminalOpen] = useState(false);
  const [execTerminalMinimized, setExecTerminalMinimized] = useState(false);
  const [execTerminalOfferId, setExecTerminalOfferId] = useState<string | null>(null);

  const setActiveNav = useCallback((id: DeskNavId) => {
    if (id === 'trading') {
      setExecTerminalOpen(true);
      setExecTerminalMinimized(false);
    }
    setActiveNavState(id);
  }, []);

  const openProfile = useCallback((section: ProfileSection = 'personal') => {
    setProfileSection(section);
    setActiveNavState('profile');
  }, []);

  // Hot reload / older sessions may lack risk policy — normalize in place.
  useEffect(() => {
    setState((s) => (s.risk?.controls ? s : { ...s, risk: defaultDeskRisk() }));
  }, []);

  useEffect(() => {
    persistDeskState(state);
  }, [state]);

  useEffect(() => {
    const bus = getProtocolBus();
    announcePresence(state);
    requestOfferSync();
    const unsub = bus.subscribe((event: DemoEvent) => {
      setBusLive(true);
      setState((current) => applyBusEvent(current, event));
    });
    const ping = window.setInterval(() => requestOfferSync(), 12_000);
    return () => {
      unsub();
      window.clearInterval(ping);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount once per session
  }, []);

  const commit = useCallback((input: CommitInput) => {
    setState((s) => commitToOffer(s, input));
    setCommitWizardOfferId(null);
    setExecTerminalOfferId(input.offerId);
    setExecTerminalMinimized(false);
    setExecTerminalOpen(true);
  }, []);

  const quote = useCallback((input: Parameters<typeof postQuote>[1]) => {
    setState((s) => postQuote(s, input));
  }, []);

  const fill = useCallback((quoteId: string, notional?: number) => {
    setState((s) => simulateFill(s, quoteId, notional));
  }, []);

  const claim = useCallback((claimId: string) => {
    setState((s) => requestClaim(s, claimId));
  }, []);

  const withdraw = useCallback((amount: number) => {
    setState((s) => withdrawFunds(s, amount));
  }, []);

  const connectVenue = useCallback((venueId: string, input?: PortConnectInput) => {
    setState((s) => connectPort(s, venueId, input));
  }, []);

  const disconnectVenue = useCallback((venueId: string) => {
    setState((s) => disconnectPort(s, venueId));
  }, []);

  const attachRouter = useCallback((routerId: string) => {
    setState((s) => selectRouter(s, routerId));
  }, []);

  const registerBot = useCallback(
    (input: { name: string; kind: MakerBot['kind']; endpoint?: string; language?: string }) => {
      setState((s) => registerMakerBot(s, input));
    },
    [],
  );

  const toggleBot = useCallback((botId: string) => {
    setState((s) => toggleMakerBot(s, botId));
  }, []);

  const installBot = useCallback((botId: string) => {
    setState((s) => installMakerBot(s, botId));
  }, []);

  const uninstallBot = useCallback((botId: string) => {
    setState((s) => uninstallMakerBot(s, botId));
  }, []);

  const configureBot = useCallback(
    (botId: string, patch: Record<string, string | number | boolean>) => {
      setState((s) => configureMakerBot(s, botId, patch));
    },
    [],
  );

  const armWorkflow = useCallback((automataId: string) => {
    setState((s) => armAutomata(s, automataId));
  }, []);

  const disarmWorkflow = useCallback((automataId: string) => {
    setState((s) => disarmAutomata(s, automataId));
  }, []);

  const runWorkflow = useCallback((automataId: string) => {
    setState((s) =>
      runAutomataTick(s, automataId, {
        visibleOffers: visibleOffers(s),
        exposure: computeExposure(s),
      }),
    );
  }, []);

  const installWorkflow = useCallback((automataId: string) => {
    setState((s) => installAutomata(s, automataId));
  }, []);

  const uninstallWorkflow = useCallback((automataId: string) => {
    setState((s) => uninstallAutomata(s, automataId));
  }, []);

  const configureWorkflow = useCallback(
    (automataId: string, patch: Record<string, string | number | boolean>) => {
      setState((s) => configureAutomata(s, automataId, patch));
    },
    [],
  );

  const updateRisk = useCallback((patch: Partial<DeskRiskControls>) => {
    setState((s) => updateDeskRiskControls(s, patch));
  }, []);

  const armKillSwitch = useCallback((armed: boolean, reason?: string) => {
    setState((s) => setKillSwitch(s, armed, reason));
  }, []);

  const pullAllQuotes = useCallback((reason?: string) => {
    setState((s) => cancelAllLiveQuotes(s, reason ?? 'Manual pull from Risk desk'));
  }, []);

  const openExecTerminal = useCallback((offerId?: string) => {
    if (offerId) setExecTerminalOfferId(offerId);
    setExecTerminalMinimized(false);
    setExecTerminalOpen(true);
  }, []);

  const closeExecTerminal = useCallback(() => {
    setExecTerminalOpen(false);
    setExecTerminalMinimized(false);
  }, []);

  const value = useMemo<DeskContextValue>(
    () => ({
      state,
      activeNav,
      setActiveNav,
      profileSection,
      setProfileSection,
      openProfile,
      selectedOfferId,
      setSelectedOfferId,
      makerPathwayFilter,
      setMakerPathwayFilter,
      commitWizardOfferId,
      openCommitWizard: (id) => setCommitWizardOfferId(id),
      closeCommitWizard: () => setCommitWizardOfferId(null),
      offers: visibleOffers(state),
      exposure: computeExposure(state),
      execution: computeExecutionMetrics(state),
      commit,
      quote,
      fill,
      claim,
      withdraw,
      connectVenue,
      disconnectVenue,
      attachRouter,
      registerBot,
      toggleBot,
      installBot,
      uninstallBot,
      configureBot,
      armWorkflow,
      disarmWorkflow,
      runWorkflow,
      installWorkflow,
      uninstallWorkflow,
      configureWorkflow,
      updateRisk,
      armKillSwitch,
      pullAllQuotes,
      riskGate: evaluateRiskGate(state, 'quote'),
      execTerminalOpen,
      execTerminalMinimized,
      execTerminalOfferId,
      openExecTerminal,
      closeExecTerminal,
      setExecTerminalMinimized,
      busLive,
    }),
    [
      state,
      activeNav,
      selectedOfferId,
      profileSection,
      openProfile,
      makerPathwayFilter,
      commitWizardOfferId,
      commit,
      quote,
      fill,
      claim,
      withdraw,
      connectVenue,
      disconnectVenue,
      attachRouter,
      registerBot,
      toggleBot,
      installBot,
      uninstallBot,
      configureBot,
      armWorkflow,
      disarmWorkflow,
      runWorkflow,
      installWorkflow,
      uninstallWorkflow,
      configureWorkflow,
      updateRisk,
      armKillSwitch,
      pullAllQuotes,
      execTerminalOpen,
      execTerminalMinimized,
      execTerminalOfferId,
      openExecTerminal,
      closeExecTerminal,
      busLive,
    ],
  );

  return <DeskContext.Provider value={value}>{children}</DeskContext.Provider>;
}

export function useDesk() {
  const ctx = useContext(DeskContext);
  if (!ctx) throw new Error('useDesk requires DeskProvider');
  return ctx;
}
