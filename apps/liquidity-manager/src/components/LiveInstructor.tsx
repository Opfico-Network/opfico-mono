import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  ChevronRight,
  MessageCircle,
  Minimize2,
  Radio,
  X,
} from 'lucide-react';
import { scrollTourTarget } from './scrollTourTarget';

export type InstructorContext = {
  routerReady: boolean;
  activeNav: string;
  routerView: 'home' | 'config';
  /** Current router wizard step index when in config (0–4), else null */
  routerStep: number | null;
  /** Integration stack tech-profile submenu id when on step 0 */
  techPanel: string | null;
  /** Post-configure desk hydrate phase */
  deskSyncPhase:
    | 'router'
    | 'markets'
    | 'tape'
    | 'requestbook'
    | 'providers'
    | 'workspace'
    | 'ready'
    | null;
  /** 0–100 while desk is syncing after router configure */
  deskSyncProgress: number;
  /** Requestbook coach surface */
  rbMode: 'marketplace' | 'create' | 'detail' | null;
  rbIntent: 'campaign' | 'broadcast' | null;
  rbStep: number | null;
  rbHasContracts: boolean;
  clearingMode: 'pipeline' | 'providers' | 'surveillance' | 'activity' | null;
  labTab:
    | 'overview'
    | 'surveillance'
    | 'reports'
    | 'tasks'
    | 'consensus'
    | 'multisig'
    | null;
};

type Beat = {
  id: string;
  say: string;
  tip?: string;
  /** CSS selector for spotlight target inside the app */
  target?: string;
  primaryLabel: string;
  secondaryLabel?: string;
  /** Dispatch app action */
  action?:
    | 'open-router'
    | 'open-router-home'
    | 'open-workspace'
    | 'open-requestbook'
    | 'open-markets'
    | 'open-force'
    | 'open-clearing'
    | 'open-lab'
    | 'open-lab-tab'
    | 'continue-protocol'
    | 'quickfill'
    | 'continue'
    | 'dismiss'
    | 'next'
    | 'wait'
    | 'click'
    | 'express-next';
  /** When action is open-lab-tab */
  labTab?: NonNullable<InstructorContext['labTab']>;
  secondaryAction?: 'skip' | 'minimize' | 'back';
};

const STACK_PANELS = [
  'engine',
  'database',
  'streaming',
  'endpoints',
  'language',
  'environment',
] as const;

const STACK_PANEL_BEATS: Record<
  (typeof STACK_PANELS)[number],
  { say: string; tip: string; primaryLabel: string; nextLabel: string; target: string }
> = {
  engine: {
    say: 'Engine — name the venue and pick how it matches orders.',
    tip: 'One Tech Profile item at a time.',
    primaryLabel: 'Fill Engine',
    nextLabel: 'Next: Database',
    target: '[data-lm-tour="router-tech-engine"]',
  },
  database: {
    say: 'Database — Opfico uses your APIs, not direct DB access.',
    tip: 'Nothing to type here.',
    primaryLabel: 'Continue',
    nextLabel: 'Next: Streaming',
    target: '[data-lm-tour="router-tech-database"]',
  },
  streaming: {
    say: 'Streaming — live quotes and fills need a real-time transport.',
    tip: 'Usually WebSocket.',
    primaryLabel: 'Fill Streaming',
    nextLabel: 'Next: Endpoints',
    target: '[data-lm-tour="router-tech-streaming"]',
  },
  endpoints: {
    say: 'Endpoints — orders and balances need a request path (REST).',
    tip: 'Pairs with streaming.',
    primaryLabel: 'Fill Endpoints',
    nextLabel: 'Next: Language',
    target: '[data-lm-tour="router-tech-endpoints"]',
  },
  language: {
    say: 'Language — labels SDK helpers for your engineers.',
    tip: 'TypeScript for this demo.',
    primaryLabel: 'Fill Language',
    nextLabel: 'Next: Environment',
    target: '[data-lm-tour="router-tech-language"]',
  },
  environment: {
    say: 'Environment — Sandbox keeps this off live capital.',
    tip: 'Then we authorize.',
    primaryLabel: 'Fill Environment',
    nextLabel: 'Continue to Authorize',
    target: '[data-lm-tour="router-tech-environment"]',
  },
};

const DESK_SYNC_BEATS: Record<
  NonNullable<InstructorContext['deskSyncPhase']>,
  { say: string; tip: string; primaryLabel: string; action: Beat['action'] }
> = {
  router: {
    say: 'Router is live — binding it to the desk.',
    tip: 'Hydrating connected surfaces.',
    primaryLabel: 'Syncing…',
    action: 'wait',
  },
  markets: {
    say: 'Syncing market data into Markets.',
    tip: 'Books and quotes.',
    primaryLabel: 'Syncing…',
    action: 'wait',
  },
  tape: {
    say: 'Syncing trade tape for Lab and Clearing.',
    tip: 'Fills and cancels.',
    primaryLabel: 'Syncing…',
    action: 'wait',
  },
  requestbook: {
    say: 'Warming Requestbook against your venue.',
    tip: 'Demand can target it now.',
    primaryLabel: 'Syncing…',
    action: 'wait',
  },
  providers: {
    say: 'Refreshing providers and Force capacity.',
    tip: 'Who can fill demand.',
    primaryLabel: 'Syncing…',
    action: 'wait',
  },
  workspace: {
    say: 'Workspace coming online.',
    tip: 'Almost ready.',
    primaryLabel: 'Syncing…',
    action: 'wait',
  },
  ready: {
    say: 'Desk is live. Quick hop through each module — then back to sandbox for Protocol.',
    tip: 'About a minute. Explore free anytime.',
    primaryLabel: 'Start module hop',
    action: 'open-markets',
  },
};

/** Short sandbox path — integration first, then each desk module → Protocol. */
const EXPRESS_HOPS: Beat[] = [
  {
    id: 'x-int',
    say: 'Integration — your live Router links the venue to Opfico. Everything else waits on this.',
    tip: 'Does: exchange connect. Why: Markets, Requestbook, and Force sync from it.',
    target: '[data-lm-tour="mod-router"], [data-lm-tour="router-home"], .lm-router-home',
    primaryLabel: 'Workspace',
    action: 'open-workspace',
  },
  {
    id: 'x-ws',
    say: 'Workspace — command center once the integration is live.',
    tip: 'Does: overview. Why: every module hangs off this desk.',
    target: '[data-lm-tour="workspace-requestbook"], .lm-board--home',
    primaryLabel: 'Markets',
    action: 'open-markets',
  },
  {
    id: 'x-mkt',
    say: 'Markets — books and depth synced from your venue.',
    tip: 'Does: see inventory. Why: demand targets thin books.',
    target: '[data-lm-tour="mod-markets"], .lm-markets',
    primaryLabel: 'Requestbook',
    action: 'open-requestbook',
  },
  {
    id: 'x-rb',
    say: 'Requestbook — where liquidity demand is created. Campaign = multi-market basket. Broadcast = one market request.',
    tip: 'We’ll create a Broadcast together — the simplest liquidity request.',
    target:
      '[data-lm-tour="rb-ops-new-broadcast"], [data-lm-tour="rb-start-open_clob"], [data-lm-tour="rb-chooser"]',
    primaryLabel: 'Create Broadcast',
    action: 'click',
  },
  {
    id: 'x-rb-live',
    say: 'Demand is live — this request hits Makerbook on Protocol. Force seats capacity next.',
    tip: 'Does: publish demand. Why: makers only fill what you request.',
    target: '[data-lm-tour="rb-ops-desk"], [data-lm-tour="rb-detail"], [data-lm-tour="rb-ops-first"]',
    primaryLabel: 'Force',
    action: 'open-force',
  },
  {
    id: 'x-force',
    say: 'Force — live demand lines with provider slots. Assign capacity before Clearing.',
    tip: 'Does: seat makers. Why: coverage before settlement.',
    target: '[data-lm-tour="mod-force"], .lm-force',
    primaryLabel: 'Clearing',
    action: 'open-clearing',
  },
  {
    id: 'x-ch',
    say: 'Clearing House — escrow, settlement, incentives.',
    tip: 'Does: move money. Why: makers claim after clear.',
    target: '[data-lm-tour="ch-command"], [data-lm-tour="sidebar-clearing"]',
    primaryLabel: 'Lab',
    action: 'open-lab',
  },
  {
    id: 'x-lab',
    say: 'Lab — surveillance, consensus, multisig before spend.',
    tip: 'Manager pass done — Protocol is next.',
    target: '[data-lm-tour="lab-root"], [data-lm-tour="header-lab"]',
    primaryLabel: 'Continue to Protocol',
    action: 'continue-protocol',
  },
];

const RB_CREATE_HOP = EXPRESS_HOPS.findIndex((h) => h.id === 'x-rb');
const RB_LIVE_HOP = EXPRESS_HOPS.findIndex((h) => h.id === 'x-rb-live');

/** Condensed Broadcast create — one beat per wizard step. */
const BCAST_CREATE_BEATS: Array<{ say: string; tip: string }> = [
  {
    say: 'Create request · Market — pick the book that needs depth.',
    tip: 'One market = one Broadcast liquidity request.',
  },
  {
    say: 'Create request · Contract — depth floors and side bias.',
    tip: 'What makers must post to qualify.',
  },
  {
    say: 'Create request · Incentives — reward pool for fills.',
    tip: 'Why makers show up.',
  },
  {
    say: 'Create request · Path — open broadcast vs directed seats.',
    tip: 'Who can answer this demand.',
  },
  {
    say: 'Create request · Capacity — Force seats and escrow.',
    tip: 'Capital reserved before go-live.',
  },
  {
    say: 'Create request · Launch — publish to the network.',
    tip: 'Live demand appears in Force and on Protocol Makerbook.',
  },
];

function broadcastCreateBeat(step: number): Beat {
  const i = Math.min(Math.max(0, step), BCAST_CREATE_BEATS.length - 1);
  const copy = BCAST_CREATE_BEATS[i];
  const last = i >= BCAST_CREATE_BEATS.length - 1;
  return {
    id: `x-rb-wiz-${i}`,
    say: copy.say,
    tip: copy.tip,
    target: last
      ? '[data-lm-tour="rb-wizard-launch"]'
      : '[data-lm-tour="rb-wizard-continue"]',
    primaryLabel: last ? 'Launch request' : 'Continue',
    action: 'click',
  };
}

function beatsFor(ctx: InstructorContext): Beat[] {
  if (ctx.routerReady) {
    const phase = ctx.deskSyncPhase;
    if (phase && phase !== 'ready') {
      const copy = DESK_SYNC_BEATS[phase];
      return [
        {
          id: `desk-${phase}`,
          say: copy.say,
          tip: copy.tip,
          primaryLabel: copy.primaryLabel,
          action: copy.action,
        },
      ];
    }

    // Express module hop is resolved in LiveInstructor (EXPRESS_HOPS).
    return [EXPRESS_HOPS[0]];
  }

  if (ctx.activeNav === 'router' && ctx.routerView === 'config') {
    const step = ctx.routerStep ?? 0;
    if (step >= 5) {
      return [
        {
          id: 'r-done',
          say: 'Integration live — desk hydrate starts next.',
          tip: 'Router is connected. Modules unlock after sync.',
          primaryLabel: 'Back to Workspace',
          action: 'dismiss',
        },
      ];
    }
    if (step === 0) {
      const panelRaw = ctx.techPanel ?? 'engine';
      const panel = (STACK_PANELS as readonly string[]).includes(panelRaw)
        ? (panelRaw as (typeof STACK_PANELS)[number])
        : 'engine';
      const copy = STACK_PANEL_BEATS[panel];
      const panelIdx = STACK_PANELS.indexOf(panel) + 1;
      return [
        {
          id: `r0-${panel}`,
          say: `Integration · Tech Profile (${panelIdx}/${STACK_PANELS.length}) — ${copy.say}`,
          tip: copy.tip,
          target: copy.target,
          primaryLabel: copy.primaryLabel,
          action: 'quickfill',
        },
      ];
    }
    const stepBeats: Beat[] = [
      {
        id: 'r1',
        say: 'Integration · Authorize — prove who calls the venue.',
        tip: 'Demo keys only.',
        target: '[data-lm-tour="router-auth-method"]',
        primaryLabel: 'Fill auth',
        action: 'quickfill',
      },
      {
        id: 'r2',
        say: 'Integration · Endpoints — what Opfico can call on your venue.',
        tip: 'Standards handshake.',
        target: '[data-lm-tour="router-interface"]',
        primaryLabel: 'Fill endpoints',
        action: 'quickfill',
      },
      {
        id: 'r3',
        say: 'Integration · Policies — default risk and routing for demand.',
        tip: 'Required before deploy.',
        target: '[data-lm-tour="router-policies-routing"]',
        primaryLabel: 'Fill policies',
        action: 'quickfill',
      },
      {
        id: 'r4',
        say: 'Integration · Deploy — ship the Router and unlock the desk.',
        tip: 'Then Workspace hydrates.',
        target: '[data-lm-tour="router-deploy"]',
        primaryLabel: 'Fill deploy',
        action: 'quickfill',
      },
    ];
    return [stepBeats[Math.min(step - 1, stepBeats.length - 1)]];
  }

  return [
    {
      id: 'w0',
      say: 'First — the integration. A Router connects your exchange to Opfico.',
      tip: 'Without it, Markets and Requestbook stay dark.',
      primaryLabel: 'Continue',
      action: 'next',
    },
    {
      id: 'w1',
      say: 'I’ll walk the integration: Tech Profile → Auth → Endpoints → Policies → Deploy.',
      tip: 'Demo quick-fills — you tap, I fill.',
      primaryLabel: 'Show me where',
      action: 'next',
    },
    {
      id: 'w2',
      say: 'Open Configure Router — start the venue integration.',
      tip: 'Follow the spotlight.',
      target: '[data-lm-tour="workspace-configure"]',
      primaryLabel: 'Configure Router',
      action: 'open-router',
    },
  ];
}

function useTyped(text: string, key: string) {
  const [typed, setTyped] = useState('');
  const [done, setDone] = useState(false);
  useEffect(() => {
    setTyped('');
    setDone(false);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTyped(text);
      setDone(true);
      return;
    }
    let i = 0;
    // ~45 CPS — snappy for short sandbox coaching
    const id = window.setInterval(() => {
      i += 1;
      setTyped(text.slice(0, i));
      if (i >= text.length) {
        window.clearInterval(id);
        setDone(true);
      }
    }, 22);
    return () => window.clearInterval(id);
  }, [text, key]);
  return { typed, done };
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function Spotlight({ selector }: { selector?: string }) {
  const [box, setBox] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!selector) {
      setBox(null);
      return;
    }
    const measure = () => {
      const el = document.querySelector(selector);
      if (!el) {
        setBox(null);
        return;
      }
      setBox(el.getBoundingClientRect());
      el.classList.add('lm-instructor-target');
    };
    // Scroll every nested pane so the target is on-screen, then measure.
    scrollTourTarget(selector);
    measure();
    const id = window.setInterval(measure, 200);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      document.querySelectorAll('.lm-instructor-target').forEach((node) => {
        node.classList.remove('lm-instructor-target');
      });
    };
  }, [selector]);

  if (!box) {
    return <div className="lm-instructor__dim" aria-hidden="true" />;
  }

  const pad = 10;
  const style = {
    top: Math.max(8, box.top - pad),
    left: Math.max(8, box.left - pad),
    width: box.width + pad * 2,
    height: box.height + pad * 2,
  };

  return (
    <>
      <div className="lm-instructor__spotlight" style={style} aria-hidden="true" />
      <div className="lm-instructor__pulse" style={style} aria-hidden="true" />
    </>
  );
}

type FillItem = {
  index: number;
  total: number;
  label: string;
  happening: string;
  does: string;
  why: string;
  value: string;
  target: string;
  status: 'pending' | 'active' | 'done';
};

export function LiveInstructor({
  open,
  context,
  sandboxSession = false,
  onOpenRouter,
  onOpenRouterHome,
  onOpenWorkspace,
  onOpenRequestbook,
  onOpenMarkets,
  onOpenForce,
  onOpenClearing,
  onOpenLab,
  onOpenLabTab,
  onContinueProtocol,
  onDismiss,
  onExploreFree,
}: {
  open: boolean;
  context: InstructorContext;
  /** Sandbox session — show Explore free / guided controls */
  sandboxSession?: boolean;
  onOpenRouter: () => void;
  /** Live router home (post-integration) */
  onOpenRouterHome?: () => void;
  onOpenWorkspace?: () => void;
  onOpenRequestbook?: () => void;
  onOpenMarkets?: () => void;
  onOpenForce?: () => void;
  onOpenClearing?: () => void;
  onOpenLab?: () => void;
  onOpenLabTab?: (tab: NonNullable<InstructorContext['labTab']>) => void;
  /** Manager tour done — hand off to website Protocol step */
  onContinueProtocol?: () => void;
  onDismiss: () => void;
  /** Quit guided coach and self-explore the desk */
  onExploreFree?: () => void;
}) {
  const [workspaceBeat, setWorkspaceBeat] = useState(0);
  const [expressHop, setExpressHop] = useState(0);
  const [minimized, setMinimized] = useState(false);
  const [pop, setPop] = useState(true);
  const [filling, setFilling] = useState(false);
  const [fillReady, setFillReady] = useState(false);
  const [fillItems, setFillItems] = useState<FillItem[]>([]);
  const [fillTarget, setFillTarget] = useState<string | undefined>();
  const [activeExplain, setActiveExplain] = useState<{
    label: string;
    happening: string;
    does: string;
    why: string;
  } | null>(null);
  const continueLockRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const rbPrevModeRef = useRef<InstructorContext['rbMode']>(null);
  const clock = useClock();

  const deskSyncingPhase =
    context.routerReady &&
    context.deskSyncPhase != null &&
    context.deskSyncPhase !== 'ready';

  const onExpressCoach = context.routerReady && !deskSyncingPhase;
  const creatingDemand =
    onExpressCoach &&
    expressHop === RB_CREATE_HOP &&
    context.activeNav === 'requestbook' &&
    context.rbMode === 'create';

  const sequence = useMemo(() => {
    if (creatingDemand) {
      return [broadcastCreateBeat(context.rbStep ?? 0)];
    }
    if (onExpressCoach) {
      return [EXPRESS_HOPS[Math.min(expressHop, EXPRESS_HOPS.length - 1)]];
    }
    return beatsFor(context);
  }, [context, onExpressCoach, expressHop, creatingDemand]);

  const beatIndex =
    context.routerReady ||
    (context.activeNav === 'router' && context.routerView === 'config') ||
    onExpressCoach
      ? 0
      : Math.min(workspaceBeat, sequence.length - 1);
  const beat = sequence[beatIndex] ?? sequence[0];
  const stackPanelId =
    context.routerStep === 0 &&
    context.techPanel &&
    (STACK_PANELS as readonly string[]).includes(context.techPanel)
      ? (context.techPanel as (typeof STACK_PANELS)[number])
      : null;
  const stackCopy = stackPanelId ? STACK_PANEL_BEATS[stackPanelId] : null;
  const activeFill = fillItems.find((item) => item.status === 'active');
  const speakKey = filling
    ? `fill-${activeFill?.index ?? 'x'}`
    : fillReady
      ? `ready-${beat?.id}`
      : `${beat?.id ?? 'x'}-x${expressHop}-${context.rbStep ?? ''}`;
  const speakText = filling
    ? activeExplain
      ? `${activeExplain.label}. ${activeExplain.does}`
      : 'Filling…'
    : fillReady
      ? stackCopy
        ? `Done. ${stackCopy.nextLabel} when ready.`
        : 'Done — continue when ready.'
      : beat?.say ?? '';
  const { typed, done } = useTyped(speakText, speakKey);
  const spotlight = filling ? fillTarget || beat?.target : beat?.target;

  useEffect(() => {
    if (context.deskSyncPhase === 'ready') setExpressHop(0);
  }, [context.deskSyncPhase]);

  /** Hop 0 = Integration — land on the live Router so the beat isn't talking to Workspace. */
  const openedIntegrationRef = useRef(false);
  useEffect(() => {
    if (!open || !onExpressCoach || expressHop !== 0) {
      if (expressHop !== 0) openedIntegrationRef.current = false;
      return;
    }
    if (openedIntegrationRef.current) return;
    openedIntegrationRef.current = true;
    onOpenRouterHome?.();
  }, [open, onExpressCoach, expressHop, onOpenRouterHome]);

  /** After Broadcast wizard launches, land on the “demand is live” hop. */
  useEffect(() => {
    if (!onExpressCoach || expressHop !== RB_CREATE_HOP) {
      rbPrevModeRef.current = context.rbMode;
      return;
    }
    const prev = rbPrevModeRef.current;
    const mode = context.rbMode;
    rbPrevModeRef.current = mode;
    if (prev === 'create' && mode != null && mode !== 'create') {
      setExpressHop(RB_LIVE_HOP);
    }
  }, [onExpressCoach, expressHop, context.rbMode]);

  useEffect(() => {
    if (!filling || !done) return;
    window.dispatchEvent(new CustomEvent('lm-instructor-speak-done'));
  }, [filling, done, speakKey]);

  useEffect(() => {
    if (!open) return;
    setPop(true);
    setMinimized(false);
    const id = window.setTimeout(() => setPop(false), 420);
    return () => window.clearTimeout(id);
  }, [
    open,
    beat?.id,
    context.activeNav,
    context.routerView,
    context.routerStep,
    context.techPanel,
    context.deskSyncPhase,
    expressHop,
    filling,
    fillReady,
  ]);

  useEffect(() => {
    if (context.activeNav === 'workspace' && !context.routerReady) {
      setWorkspaceBeat(0);
    }
    setFilling(false);
    setFillReady(false);
    setFillItems([]);
    setFillTarget(undefined);
    setActiveExplain(null);
    continueLockRef.current = false;
  }, [
    context.activeNav,
    context.routerReady,
    context.routerStep,
    context.techPanel,
    context.rbStep,
    expressHop,
  ]);

  useEffect(() => {
    const blankItem = (index: number, total: number): FillItem => ({
      index,
      total,
      label: `Item ${index + 1}`,
      happening: '',
      does: '',
      why: '',
      value: '',
      target: '',
      status: 'pending',
    });
    const onStart = (event: Event) => {
      const detail = (event as CustomEvent<{ total: number }>).detail;
      setFilling(true);
      setFillReady(false);
      setActiveExplain(null);
      setFillItems(Array.from({ length: detail.total }, (_, index) => blankItem(index, detail.total)));
      setMinimized(false);
    };
    const onTick = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          index: number;
          total: number;
          label: string;
          happening: string;
          does: string;
          why: string;
          value: string;
          target: string;
          status: 'active' | 'done';
        }>
      ).detail;
      if (detail.status === 'active') {
        setActiveExplain({
          label: detail.label,
          happening: detail.happening,
          does: detail.does,
          why: detail.why,
        });
      }
      if (detail.target) setFillTarget(detail.target);
      setFillItems((current) => {
        const next = current.length
          ? [...current]
          : Array.from({ length: detail.total }, (_, index) => blankItem(index, detail.total));
        while (next.length < detail.total) {
          next.push(blankItem(next.length, detail.total));
        }
        next[detail.index] = {
          index: detail.index,
          total: detail.total,
          label: detail.label,
          happening: detail.happening,
          does: detail.does,
          why: detail.why,
          value: detail.value,
          target: detail.target,
          status: detail.status === 'done' ? 'done' : 'active',
        };
        for (let i = 0; i < detail.index; i += 1) {
          if (next[i]) next[i] = { ...next[i], status: 'done' };
        }
        return next;
      });
    };
    const onDone = () => {
      setFilling(false);
      setFillReady(true);
      setFillTarget(undefined);
      setActiveExplain(null);
    };
    window.addEventListener('lm-instructor-fill-start', onStart);
    window.addEventListener('lm-instructor-fill-tick', onTick);
    window.addEventListener('lm-instructor-fill-done', onDone);
    return () => {
      window.removeEventListener('lm-instructor-fill-start', onStart);
      window.removeEventListener('lm-instructor-fill-tick', onTick);
      window.removeEventListener('lm-instructor-fill-done', onDone);
    };
  }, []);

  if (!open || typeof document === 'undefined') return null;

  function runPrimary() {
    if (filling) return;
    if (beat.action === 'wait') return;
    if (fillReady) {
      if (continueLockRef.current) return;
      continueLockRef.current = true;
      // Keep fillReady until routerStep advances — continue can race React state.
      window.dispatchEvent(new CustomEvent('lm-instructor-continue'));
      window.setTimeout(() => {
        // If step never advanced, unlock so the user can retry.
        continueLockRef.current = false;
      }, 2000);
      return;
    }
    const action = beat.action ?? 'next';
    if (action === 'dismiss') {
      onDismiss();
      return;
    }
    if (action === 'open-router') {
      onOpenRouter();
      return;
    }
    if (action === 'open-router-home') {
      onOpenRouterHome?.();
      setExpressHop((n) => Math.min(n + 1, EXPRESS_HOPS.length - 1));
      return;
    }
    if (action === 'open-workspace') {
      onOpenWorkspace?.();
      setExpressHop((n) => Math.min(n + 1, EXPRESS_HOPS.length - 1));
      return;
    }
    if (action === 'open-markets') {
      onOpenMarkets?.();
      setExpressHop((n) => Math.min(n + 1, EXPRESS_HOPS.length - 1));
      return;
    }
    if (action === 'open-requestbook') {
      onOpenRequestbook?.();
      setExpressHop((n) => Math.min(n + 1, EXPRESS_HOPS.length - 1));
      return;
    }
    if (action === 'open-force') {
      onOpenForce?.();
      setExpressHop((n) => Math.min(n + 1, EXPRESS_HOPS.length - 1));
      return;
    }
    if (action === 'open-clearing') {
      onOpenClearing?.();
      setExpressHop((n) => Math.min(n + 1, EXPRESS_HOPS.length - 1));
      return;
    }
    if (action === 'open-lab') {
      onOpenLab?.();
      setExpressHop((n) => Math.min(n + 1, EXPRESS_HOPS.length - 1));
      return;
    }
    if (action === 'open-lab-tab') {
      const tab = beat.labTab ?? 'surveillance';
      onOpenLabTab?.(tab);
      return;
    }
    if (action === 'continue-protocol') {
      onContinueProtocol?.();
      return;
    }
    if (action === 'express-next') {
      setExpressHop((n) => Math.min(n + 1, EXPRESS_HOPS.length - 1));
      return;
    }
    if (action === 'click') {
      const selector = beat.target;
      if (selector) {
        const el = document.querySelector(selector);
        if (el instanceof HTMLElement) el.click();
      }
      return;
    }
    if (action === 'quickfill') {
      window.dispatchEvent(new CustomEvent('lm-instructor-quickfill'));
      return;
    }
    if (action === 'continue') {
      window.dispatchEvent(new CustomEvent('lm-instructor-continue'));
      return;
    }
    setWorkspaceBeat((n) => Math.min(n + 1, sequence.length - 1));
  }

  const deskSyncing =
    context.routerReady &&
    context.deskSyncPhase != null &&
    context.deskSyncPhase !== 'ready';

  const primaryLabel = filling
    ? 'Filling…'
    : deskSyncing
      ? 'Syncing…'
      : fillReady
        ? stackCopy?.nextLabel ??
          (context.routerStep === 4 ? 'Deploy & finish' : 'Continue to next step')
        : beat.primaryLabel;

  const statusLabel = filling
    ? 'Filling live…'
    : deskSyncing
      ? 'Desk hydrating…'
      : fillReady
        ? 'Review, then continue'
        : done
          ? 'Waiting for you'
          : 'Speaking…';

  const body = minimized ? (
    <button
      type="button"
      className="lm-instructor__fab"
      onClick={() => setMinimized(false)}
      aria-label="Open live instructor"
    >
      <MessageCircle size={18} strokeWidth={1.75} />
      <span className="lm-instructor__fab-live">
        <i />
        Live
      </span>
    </button>
  ) : (
    <div className="lm-instructor" role="dialog" aria-label="Live instructor">
      <Spotlight selector={spotlight} />

      <div
        ref={dialogRef}
        className={[
          'lm-instructor__dialog',
          pop ? 'is-pop' : '',
          filling || fillReady || deskSyncing ? 'is-wide' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <header className="lm-instructor__head">
          <div className="lm-instructor__avatar" aria-hidden="true">
            <MessageCircle size={16} strokeWidth={1.75} />
            <span>
              <i />
              Live
            </span>
          </div>
          <div className="lm-instructor__who">
            <strong>Opfico instructor</strong>
            <em>
              <Radio size={11} strokeWidth={2.2} />
              {statusLabel}
              <span>{clock}</span>
            </em>
          </div>
          <div className="lm-instructor__tools">
            <button
              type="button"
              aria-label="Minimize instructor"
              onClick={() => setMinimized(true)}
            >
              <Minimize2 size={14} />
            </button>
            <button type="button" aria-label="Dismiss instructor" onClick={onDismiss}>
              <X size={14} />
            </button>
          </div>
        </header>

        <div className="lm-instructor__body">
          <p className="lm-instructor__say">
            {typed}
            {!done ? <span className="lm-instructor__caret" aria-hidden="true" /> : null}
          </p>
          {!filling && !fillReady && done && beat.tip ? (
            <p className="lm-instructor__tip">{beat.tip}</p>
          ) : null}

          {deskSyncing ? (
            <div className="lm-instructor__desk-sync" aria-live="polite">
              <div className="lm-instructor__desk-sync-meter" aria-hidden="true">
                <span
                  style={{
                    width: `${Math.max(context.deskSyncProgress, 4)}%`,
                  }}
                />
              </div>
              <ul className="lm-instructor__desk-sync-list">
                {(
                  [
                    ['router', 'Router live'],
                    ['markets', 'Market data'],
                    ['tape', 'Trade tape'],
                    ['requestbook', 'Requestbook'],
                    ['providers', 'Providers & Force'],
                    ['workspace', 'Workspace'],
                  ] as const
                ).map(([id, label]) => {
                  const order = [
                    'router',
                    'markets',
                    'tape',
                    'requestbook',
                    'providers',
                    'workspace',
                    'ready',
                  ] as const;
                  const current = context.deskSyncPhase ?? 'ready';
                  const currentIdx = order.indexOf(current);
                  const itemIdx = order.indexOf(id);
                  const state =
                    current === 'ready' || itemIdx < currentIdx
                      ? 'is-done'
                      : itemIdx === currentIdx
                        ? 'is-active'
                        : '';
                  return (
                    <li key={id} className={state}>
                      <span aria-hidden="true">
                        {state === 'is-done' ? '✓' : state === 'is-active' ? '●' : '○'}
                      </span>
                      {label}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {filling && activeExplain ? (
            <div className="lm-instructor__explain" aria-live="polite">
              <p>
                <strong>Does</strong>
                <span>{activeExplain.does}</span>
              </p>
              <p>
                <strong>Why</strong>
                <span>{activeExplain.why}</span>
              </p>
            </div>
          ) : null}

          {(filling || fillReady) && fillItems.length > 0 ? (
            <ul className="lm-instructor__fills" aria-label="What is being filled">
              {fillItems.map((item) => (
                <li
                  key={`${item.index}-${item.label}`}
                  className={[
                    item.status === 'active' ? 'is-active' : '',
                    item.status === 'done' ? 'is-done' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <span className="lm-instructor__fill-mark" aria-hidden="true">
                    {item.status === 'done' ? '✓' : item.status === 'active' ? '●' : '○'}
                  </span>
                  <span className="lm-instructor__fill-copy">
                    <strong>
                      {item.label}
                      {item.value ? <em>{item.value}</em> : null}
                    </strong>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <footer className="lm-instructor__foot">
          <div className="lm-instructor__foot-left">
            <span className="lm-instructor__step-meta">
              {filling
                ? `Fill ${Math.min(
                    (fillItems.find((i) => i.status === 'active')?.index ?? 0) + 1,
                    fillItems.length || 1,
                  )} / ${fillItems.length || '…'}`
                : deskSyncing
                  ? `Desk sync ${Math.round(context.deskSyncProgress)}%`
                  : onExpressCoach
                    ? creatingDemand
                      ? `Create ${(context.rbStep ?? 0) + 1} / ${BCAST_CREATE_BEATS.length}`
                      : `Module ${expressHop + 1} / ${EXPRESS_HOPS.length}`
                    : 'Guided live session'}
            </span>
            {sandboxSession && onExploreFree ? (
              <button
                type="button"
                className="lm-instructor__explore"
                onClick={onExploreFree}
                disabled={filling || deskSyncing}
              >
                Explore on my own
              </button>
            ) : null}
            {sandboxSession && onContinueProtocol ? (
              <button
                type="button"
                className="lm-instructor__protocol-skip"
                onClick={() => onContinueProtocol()}
                disabled={filling || deskSyncing}
              >
                Done with Manager — Protocol
              </button>
            ) : null}
          </div>
          <button
            type="button"
            className={[
              'lm-btn lm-btn--primary lm-btn--compact',
              done && !filling && !deskSyncing ? 'lm-instructor__cta-pulse' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={runPrimary}
            disabled={!done || filling || deskSyncing || beat.action === 'wait'}
          >
            {primaryLabel}
            {fillReady || beat.action === 'open-router' || beat.action === 'dismiss' ? (
              <ArrowRight size={14} strokeWidth={1.75} />
            ) : (
              <ChevronRight size={14} strokeWidth={1.75} />
            )}
          </button>
        </footer>
      </div>
    </div>
  );

  return createPortal(body, document.body);
}
