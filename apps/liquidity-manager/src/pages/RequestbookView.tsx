import { useEffect, useMemo, useState, type ComponentType } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crosshair,
  Landmark,
  Layers3,
  Megaphone,
  Pause,
  Play,
  Plus,
  Radio,
  Search,
  Sparkles,
  Target,
  Trash2,
  type LucideProps,
} from 'lucide-react';
import { EmptyGuide } from '../components/EmptyGuide';
import { KpiStrip } from '../components/BoardPrimitives';
import { ViewStage } from '../components/LoadingPrimitives';
import { ScrollHint } from '../components/ScrollHint';
import { DirectionCue, StatusProgress } from '../components/StatusPrimitives';
import { useBusyAction } from '../hooks/useBusyAction';
import { eligibleProviders } from '../providers/model';
import type { NetworkProvider, ProviderMonitorState } from '../providers/types';
import {
  broadcastStatusPill,
  campaignStatusPill,
  createBroadcast,
  createCampaign,
  formatUsd,
  objectiveLabel,
  PATHWAY_OPTIONS,
  procurementLabel,
  spawnCampaignBroadcasts,
} from '../requestbook/model';
import {
  analyzeContract,
  filterOps,
  summarizeOps,
  type ContractOps,
  type OpsFilter,
  type OpsPrimaryAction,
} from '../requestbook/ops';
import { scheduleLabel } from '../requestbook/procurement';
import type {
  BroadcastContract,
  CreateIntent,
  LabLineage,
  LiquidityCampaign,
  ProcurementMode,
  RequestbookState,
} from '../requestbook/types';
import { syncMarketsFromRouters } from '../markets/catalog';
import type { ConfiguredRouter } from './RouterHomeView';
import {
  BroadcastWizard,
  CampaignWizard,
  type BroadcastSubmitPayload,
  type CampaignSubmitPayload,
} from './RequestbookWizards';
import { AmbientBars, PathwayMark } from '../visuals/deskMarks';
import { PathwayThumb } from '../visuals/thumbs';
import { pathwayMeta, type MakerPathway } from '@opfico/liquidity-domain';type ViewMode = 'marketplace' | 'create' | 'detail';
type BookTab = 'all' | 'campaigns' | 'broadcasts';

type RequestbookViewProps = {
  routers: ConfiguredRouter[];
  state: RequestbookState;
  onChange: (next: RequestbookState) => void;
  onConfigureRouter: () => void;
  onOpenMarkets: () => void;
  onOpenClearing?: () => void;
  onOpenForce?: () => void;
  providerMonitor?: ProviderMonitorState;
  onLaunchForceSeed?: (input: {
    requestId: string;
    targetUsd: number;
    providerIds: string[];
    minSlots: number;
  }) => void;
  seedMarketId?: string | null;
  seedMarketIds?: string[] | null;
  seedExcludedProviderIds?: string[] | null;
  seedLineage?: LabLineage | null;
  onSeedHandled?: () => void;
  focusRequestId?: string | null;
  onFocusHandled?: () => void;
  initialIntent?: CreateIntent;
  seedIntent?: CreateIntent;
  seedNotional?: number | null;
  seedNotes?: string | null;
  seedProcurement?: ProcurementMode | string | null;
  /** Sandbox instructor — report create/view mode for coaching */
  onCoachChange?: (info: {
    mode: ViewMode;
    intent: CreateIntent;
    step: number | null;
    hasContracts: boolean;
  }) => void;
};

export function RequestbookView({
  routers,
  state,
  onChange,
  onConfigureRouter,
  onOpenMarkets,
  onOpenClearing,
  onOpenForce,
  providerMonitor,
  onLaunchForceSeed,
  seedMarketId = null,
  seedMarketIds = null,
  seedExcludedProviderIds = null,
  seedLineage = null,
  onSeedHandled,
  focusRequestId = null,
  onFocusHandled,
  initialIntent = null,
  seedIntent = null,
  seedNotional = null,
  seedNotes = null,
  seedProcurement = null,
  onCoachChange,
}: RequestbookViewProps) {
  const hasRouter = routers.length > 0;
  const markets = useMemo(() => syncMarketsFromRouters(routers), [routers]);
  const openMarkets = markets.filter((m) => m.status === 'open');
  const providers: NetworkProvider[] = providerMonitor?.providers ?? [];

  const [mode, setMode] = useState<ViewMode>('marketplace');
  const [intent, setIntent] = useState<CreateIntent>(null);
  const [wizardStep, setWizardStep] = useState(0);
  const [bookTab, setBookTab] = useState<BookTab>('all');
  const [opsFilter, setOpsFilter] = useState<OpsFilter>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { busy: submitting, run: runSubmit, progress: submitProgress, remainingMs: submitRemaining } =
    useBusyAction(420);
  const [wizardSeedKey, setWizardSeedKey] = useState(0);
  const [campSeed, setCampSeed] = useState<
    | {
        title?: string;
        marketIds?: string[];
        notional?: number;
        procurement?: ProcurementMode;
        notes?: string;
        excludedProviderIds?: string[];
        lineage?: LabLineage;
      }
    | undefined
  >();
  const [bcastSeed, setBcastSeed] = useState<
    | {
        title?: string;
        marketId?: string;
        depth?: number;
        procurement?: ProcurementMode;
        notes?: string;
        excludedProviderIds?: string[];
        lineage?: LabLineage;
      }
    | undefined
  >();

  function normalizeMode(raw: string | null | undefined): ProcurementMode | undefined {
    if (
      raw === 'open-broadcast' ||
      raw === 'directed' ||
      raw === 'rfq' ||
      raw === 'hybrid'
    ) {
      return raw;
    }
    return undefined;
  }

  useEffect(() => {
    if (initialIntent) startCreate(initialIntent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!seedMarketId && !seedIntent && !seedMarketIds?.length) return;
    const mode = normalizeMode(seedProcurement ?? undefined);
    const excluded = seedExcludedProviderIds ?? [];
    const lineage = seedLineage ?? undefined;
    const ids =
      seedMarketIds?.length
        ? seedMarketIds
        : seedMarketId
          ? [seedMarketId]
          : [];
    const intent = seedIntent === 'campaign' ? 'campaign' : seedIntent === 'broadcast' ? 'broadcast' : ids.length > 1 ? 'campaign' : 'broadcast';
    if (intent === 'campaign') {
      setCampSeed({
        title: ids.length ? `${openMarkets.find((m) => m.id === ids[0])?.category ?? 'Desk'} basket` : undefined,
        marketIds: ids.length ? ids : undefined,
        notional: seedNotional ?? undefined,
        procurement: mode,
        notes: seedNotes ?? undefined,
        excludedProviderIds: excluded,
        lineage,
      });
      setIntent('campaign');
      setMode('create');
      setWizardSeedKey((k) => k + 1);
    } else {
      const mid = ids[0] ?? openMarkets[0]?.id;
      const m = openMarkets.find((x) => x.id === mid);
      setBcastSeed({
        title: m?.title,
        marketId: mid,
        depth: seedNotional ?? undefined,
        procurement: mode,
        notes: seedNotes ?? undefined,
        excludedProviderIds: excluded,
        lineage,
      });
      setIntent('broadcast');
      setMode('create');
      setWizardSeedKey((k) => k + 1);
    }
    onSeedHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedMarketId, seedMarketIds, seedIntent, seedNotional, seedNotes, seedProcurement, seedExcludedProviderIds, seedLineage, markets]);

  useEffect(() => {
    if (!focusRequestId) return;
    const exists =
      state.campaigns.some((item) => item.id === focusRequestId) ||
      state.broadcasts.some((item) => item.id === focusRequestId);
    if (exists) {
      setSelectedId(focusRequestId);
      setMode('detail');
      setIntent(null);
    }
    onFocusHandled?.();
  }, [focusRequestId, state.campaigns, state.broadcasts, onFocusHandled]);

  const items = useMemo(() => {
    return [...state.campaigns, ...state.broadcasts].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  }, [state]);

  useEffect(() => {
    onCoachChange?.({
      mode,
      intent,
      step: mode === 'create' ? wizardStep : null,
      hasContracts: items.length > 0,
    });
  }, [mode, intent, wizardStep, items.length, onCoachChange]);

  const opsAll = useMemo(() => items.map(analyzeContract), [items]);

  const filteredOps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return filterOps(opsAll, items.length ? opsFilter : 'all', bookTab).filter((row) => {
      if (!q) return true;
      const item = row.item;
      if (item.kind === 'campaign') {
        return (
          item.title.toLowerCase().includes(q) ||
          item.markets.some((m) => m.title.toLowerCase().includes(q)) ||
          row.healthLabel.toLowerCase().includes(q) ||
          row.reason.toLowerCase().includes(q)
        );
      }
      return (
        item.title.toLowerCase().includes(q) ||
        item.market.title.toLowerCase().includes(q) ||
        row.healthLabel.toLowerCase().includes(q) ||
        row.reason.toLowerCase().includes(q)
      );
    });
  }, [opsAll, opsFilter, bookTab, query, items.length]);

  const deskSummary = useMemo(() => summarizeOps(opsAll), [opsAll]);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    return (
      state.campaigns.find((c) => c.id === selectedId) ??
      state.broadcasts.find((b) => b.id === selectedId) ??
      null
    );
  }, [selectedId, state]);

  const stats = {
    campaigns: state.campaigns.length,
    broadcasts: state.broadcasts.length,
    live: deskSummary.live,
    draft: deskSummary.drafts,
  };

  function openInspect(id: string) {
    setSelectedId(id);
    setMode('detail');
  }

  function runOpsAction(row: ContractOps, action: OpsPrimaryAction = row.primary) {
    const item = row.item;
    if (action === 'inspect') {
      openInspect(item.id);
      return;
    }
    if (action === 'force') {
      onOpenForce?.();
      return;
    }
    if (action === 'clearing') {
      onOpenClearing?.();
      return;
    }
    if (action === 'pause') {
      if (item.kind === 'campaign') patchCampaign(item.id, { status: 'paused' });
      else patchBroadcast(item.id, { status: 'paused', published: false });
      return;
    }
    if (action === 'resume') {
      if (item.kind === 'campaign') {
        patchCampaign(item.id, { status: 'open' });
        seedForceIfNeeded(
          item.id,
          item.targetNotional * (item.capacity.targetCoveragePct / 100),
          {
            inviteProviderIds: item.procurementPlan.inviteProviderIds,
            minProviders: item.procurementPlan.minProviders,
            autoSeed: item.capacity.autoSeedForce,
            excluded: item.procurementPlan.excludedProviderIds,
          },
        );
      } else {
        patchBroadcast(item.id, { status: 'broadcast', published: true });
        seedForceIfNeeded(
          item.id,
          item.targetDepth * (item.capacity.targetCoveragePct / 100),
          {
            inviteProviderIds: item.procurementPlan.inviteProviderIds,
            minProviders: item.procurementPlan.minProviders,
            autoSeed: item.capacity.autoSeedForce,
            excluded: item.procurementPlan.excludedProviderIds,
          },
        );
      }
      return;
    }
    if (action === 'launch') {
      if (item.kind === 'campaign') {
        let next = {
          ...state,
          campaigns: state.campaigns.map((c) =>
            c.id === item.id
              ? { ...c, status: 'open' as const, updatedAt: new Date().toISOString() }
              : c,
          ),
        };
        const launched = next.campaigns.find((c) => c.id === item.id);
        if (launched) {
          next = spawnCampaignBroadcasts(next, launched, openMarkets);
          seedForceIfNeeded(
            launched.id,
            launched.targetNotional * (launched.capacity.targetCoveragePct / 100),
            {
              inviteProviderIds: launched.procurementPlan.inviteProviderIds,
              minProviders: launched.procurementPlan.minProviders,
              autoSeed: launched.capacity.autoSeedForce,
              excluded: launched.procurementPlan.excludedProviderIds,
            },
          );
        }
        onChange(next);
      } else {
        patchBroadcast(item.id, { status: 'broadcast', published: true });
        seedForceIfNeeded(
          item.id,
          item.targetDepth * (item.capacity.targetCoveragePct / 100),
          {
            inviteProviderIds: item.procurementPlan.inviteProviderIds,
            minProviders: item.procurementPlan.minProviders,
            autoSeed: item.capacity.autoSeedForce,
            excluded: item.procurementPlan.excludedProviderIds,
          },
        );
      }
    }
  }

  function startCreate(next: Exclude<CreateIntent, null>) {
    if (!hasRouter) {
      onConfigureRouter();
      return;
    }
    setCampSeed(undefined);
    setBcastSeed(undefined);
    setIntent(next);
    setMode('create');
    setWizardStep(0);
    setSelectedId(null);
    setWizardSeedKey((k) => k + 1);
  }

  function startPathway(pathwayId: (typeof PATHWAY_OPTIONS)[number]['id']) {
    if (!hasRouter) {
      onConfigureRouter();
      return;
    }
    const path = PATHWAY_OPTIONS.find((p) => p.id === pathwayId);
    if (!path) return;
    if (path.mapsTo === 'campaign') {
      setCampSeed({
        title: path.label,
        procurement: path.procurement,
        notes: path.hint,
      });
      setBcastSeed(undefined);
      setIntent('campaign');
    } else {
      setBcastSeed({
        title: path.label,
        procurement: path.procurement,
        notes: path.hint,
      });
      setCampSeed(undefined);
      setIntent('broadcast');
    }
    setMode('create');
    setWizardStep(0);
    setSelectedId(null);
    setWizardSeedKey((k) => k + 1);
  }

  function backToMarketplace() {
    setMode('marketplace');
    setIntent(null);
    setWizardStep(0);
    setSelectedId(null);
    setCampSeed(undefined);
    setBcastSeed(undefined);
  }

  function seedForceIfNeeded(
    requestId: string,
    targetUsd: number,
    plan: { inviteProviderIds: string[]; minProviders: number; autoSeed: boolean; excluded: string[] },
  ) {
    if (!plan.autoSeed || !onLaunchForceSeed) return;
    const eligible = eligibleProviders(
      providerMonitor ?? { providers: [], updatedAt: '' },
    ).filter((p) => !plan.excluded.includes(p.id));
    const invited = plan.inviteProviderIds.length
      ? eligible.filter((p) => plan.inviteProviderIds.includes(p.id))
      : eligible;
    const picks = (invited.length ? invited : eligible).slice(0, Math.max(plan.minProviders, 2));
    if (!picks.length) return;
    onLaunchForceSeed({
      requestId,
      targetUsd,
      providerIds: picks.map((p) => p.id),
      minSlots: plan.minProviders,
    });
  }

  function submitCampaign(payload: CampaignSubmitPayload, launch: boolean) {
    void runSubmit(() => {
      const selectedMarkets = openMarkets.filter((m) => payload.marketIds.includes(m.id));
      if (selectedMarkets.length < 2) return;
      const routerId = selectedMarkets[0]?.routerId ?? routers[0]?.id ?? '';
      let campaign = createCampaign({
        ...payload,
        markets: selectedMarkets,
        routerId,
        launch,
      });
      let next = { ...state, campaigns: [campaign, ...state.campaigns] };
      if (launch) {
        next = spawnCampaignBroadcasts(next, campaign, openMarkets);
        seedForceIfNeeded(campaign.id, campaign.targetNotional * (campaign.capacity.targetCoveragePct / 100), {
          inviteProviderIds: campaign.procurementPlan.inviteProviderIds,
          minProviders: campaign.procurementPlan.minProviders,
          autoSeed: campaign.capacity.autoSeedForce,
          excluded: campaign.procurementPlan.excludedProviderIds,
        });
      }
      onChange(next);
      setSelectedId(campaign.id);
      setMode('detail');
      setIntent(null);
    });
  }

  function submitBroadcast(payload: BroadcastSubmitPayload, launch: boolean) {
    void runSubmit(() => {
      const market = openMarkets.find((m) => m.id === payload.marketId);
      if (!market) return;
      const item = createBroadcast({
        ...payload,
        market,
        routerId: market.routerId,
        launch,
      });
      onChange({ ...state, broadcasts: [item, ...state.broadcasts] });
      if (launch) {
        seedForceIfNeeded(item.id, item.targetDepth * (item.capacity.targetCoveragePct / 100), {
          inviteProviderIds: item.procurementPlan.inviteProviderIds,
          minProviders: item.procurementPlan.minProviders,
          autoSeed: item.capacity.autoSeedForce,
          excluded: item.procurementPlan.excludedProviderIds,
        });
      }
      setSelectedId(item.id);
      setMode('detail');
      setIntent(null);
    });
  }

  function patchCampaign(id: string, patch: Partial<LiquidityCampaign>) {
    onChange({
      ...state,
      campaigns: state.campaigns.map((c) =>
        c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c,
      ),
    });
  }

  function patchBroadcast(id: string, patch: Partial<BroadcastContract>) {
    onChange({
      ...state,
      broadcasts: state.broadcasts.map((b) =>
        b.id === id ? { ...b, ...patch, updatedAt: new Date().toISOString() } : b,
      ),
    });
  }

  function removeSelected() {
    if (!selected) return;
    if (selected.kind === 'campaign') {
      onChange({
        ...state,
        campaigns: state.campaigns.filter((c) => c.id !== selected.id),
      });
    } else {
      onChange({
        ...state,
        broadcasts: state.broadcasts.filter((b) => b.id !== selected.id),
      });
    }
    backToMarketplace();
  }

  if (!hasRouter) {
    return (
      <div className="lm-board lm-board--nested lm-rb">
        <EmptyGuide
          tone="accent"
          icon={Target}
          title="Configure a router to procure"
          description="Then return to launch a campaign or broadcast."
          actions={[{ label: 'Configure Router', onClick: onConfigureRouter, primary: true }]}
        />
      </div>
    );
  }

  if (mode === 'create' && intent === 'campaign') {
    return (
      <CampaignWizard
        key={`camp-${wizardSeedKey}`}
        markets={openMarkets}
        providers={providers}
        seed={campSeed}
        submitting={submitting}
        submitProgress={submitProgress}
        submitRemainingMs={submitRemaining}
        onCancel={backToMarketplace}
        onOpenMarkets={onOpenMarkets}
        onConfigureRouter={onConfigureRouter}
        onStepChange={setWizardStep}
        onSubmit={submitCampaign}
      />
    );
  }

  if (mode === 'create' && intent === 'broadcast') {
    return (
      <BroadcastWizard
        key={`bcast-${wizardSeedKey}`}
        markets={openMarkets}
        providers={providers}
        seed={bcastSeed}
        submitting={submitting}
        submitProgress={submitProgress}
        submitRemainingMs={submitRemaining}
        onCancel={backToMarketplace}
        onBrowseMarkets={onOpenMarkets}
        onStepChange={setWizardStep}
        onSubmit={submitBroadcast}
      />
    );
  }

  if (mode === 'detail' && selected) {
    return (
      <ViewStage stageKey={`detail-${selected.id}`} variant="rise">
      <DetailPane
        item={selected}
        onBack={backToMarketplace}
        onRemove={removeSelected}
        onPause={() => {
          if (selected.kind === 'campaign') patchCampaign(selected.id, { status: 'paused' });
          else patchBroadcast(selected.id, { status: 'paused', published: false });
        }}
        onResume={() => {
          if (selected.kind === 'campaign') patchCampaign(selected.id, { status: 'open' });
          else patchBroadcast(selected.id, { status: 'broadcast', published: true });
        }}
        onOpenForce={onOpenForce}
        onOpenClearing={onOpenClearing}
      />
      </ViewStage>
    );
  }

  const top = deskSummary.top;
  const cueTone =
    top?.tone === 'critical'
      ? 'danger'
      : top?.tone === 'watch'
        ? 'warn'
        : top?.tone === 'ok' && top.needsAction
          ? 'success'
          : 'info';

  return (
    <div className="lm-board lm-board--nested lm-rb lm-rb--ops">
      <ViewStage stageKey={items.length === 0 ? 'chooser' : 'ops'} variant="fade">
      {items.length === 0 ? (
        <section className="lm-rb__chooser" aria-label="How to procure liquidity" data-lm-tour="rb-chooser">
            <header className="lm-rb__chooser-head">
              <AmbientBars className="lm-rb__chooser-mark" />
              <p className="lm-rb__chooser-eyebrow">No live demand yet</p>
              <h2>How do you want to buy liquidity?</h2>
              <p>
                Pick a maker pathway — open CLOB programs, private contracts, RFQ, campaign
                baskets, co-MM seats, or managed funds — then set KPIs, incentives, and escrow.
              </p>
            </header>
            <div className="lm-rb__paths lm-rb__paths--pathways">
              {PATHWAY_OPTIONS.map((path) => {
                const isCampaign = path.mapsTo === 'campaign';
                const meta = pathwayMeta(path.id as MakerPathway);
                return (
                  <article
                    key={path.id}
                    className="lm-rb__path lm-rb__path--neutral lm-rb__path--compact lm-rb__path--media"
                    data-lm-tour={`rb-path-${path.id}`}
                    data-pathway={path.id}
                    data-accent={meta.accent}
                  >
                    <PathwayThumb id={path.id as MakerPathway} size="lg" className="lm-rb__path-thumb" />
                    <div className="lm-rb__path-body">
                      <div className="lm-rb__path-top">
                        <PathwayMark id={path.id as MakerPathway} size={14} />
                        <span className="lm-rb__path-best">{meta.bestFor}</span>
                      </div>
                      <div className="lm-rb__path-copy">
                        <h2>{path.label}</h2>
                        <p>{path.hint}</p>
                      </div>
                      <button
                        type="button"
                        className={`lm-btn lm-btn--compact ${isCampaign ? 'lm-btn--primary' : 'lm-btn--ghost'}`}
                        data-lm-tour={`rb-start-${path.id}`}
                        onClick={() => startPathway(path.id)}
                      >
                        Start
                        <ArrowRight size={14} strokeWidth={1.75} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
      ) : (
        <>
          <header className="lm-command lm-rb__ops-command" data-lm-tour="rb-ops-desk">
            <div className="lm-rb__ops-who">
              <p className="lm-rb__ops-eyebrow">Liquidity demand desk</p>
              <p className="lm-rb__ops-lede">
                Monitor every campaign and broadcast — fill vs KPI, escrow, incentives, and the
                next action to take.
              </p>
            </div>
            <div data-lm-tour="rb-ops-kpis">
              <KpiStrip
                label="Requestbook pulse"
                columns={5}
                className="lm-rb__ops-kpis"
                items={[
                  {
                    id: 'attn',
                    label: 'Needs action',
                    value: deskSummary.attention,
                    warn: deskSummary.attention > 0,
                    onClick: () => setOpsFilter('attention'),
                  },
                  {
                    id: 'live',
                    label: 'Live',
                    value: deskSummary.live,
                    onClick: () => setOpsFilter('live'),
                  },
                  {
                    id: 'fill',
                    label: 'Avg fill',
                    value: `${Math.round(deskSummary.avgFill)}%`,
                    onClick: () => setOpsFilter('stalled'),
                  },
                  {
                    id: 'cap',
                    label: 'Capital live',
                    value: formatUsd(deskSummary.capitalLive),
                    onClick: () => setOpsFilter('live'),
                  },
                  {
                    id: 'clr',
                    label: 'Clearing ready',
                    value: deskSummary.clearing,
                    onClick: () => setOpsFilter('clearing'),
                  },
                ]}
              />
            </div>
            <div className="lm-rb__ops-create">
              <button
                type="button"
                className="lm-btn lm-btn--ghost lm-btn--compact"
                data-lm-tour="rb-ops-new-broadcast"
                onClick={() => startCreate('broadcast')}
              >
                <Megaphone size={14} strokeWidth={1.75} />
                Broadcast
              </button>
              <button
                type="button"
                className="lm-btn lm-btn--primary lm-btn--compact"
                data-lm-tour="rb-ops-new-campaign"
                onClick={() => startCreate('campaign')}
              >
                <Plus size={14} strokeWidth={1.75} />
                Campaign
              </button>
            </div>
          </header>

          {top ? (
            <DirectionCue
              tone={cueTone}
              title={
                top.needsAction
                  ? `${top.healthLabel}: ${top.item.title}`
                  : `Tracking ${deskSummary.live} live contract${deskSummary.live === 1 ? '' : 's'}`
              }
              detail={top.reason}
              actionLabel={top.primaryLabel}
              onAction={() => runOpsAction(top)}
            />
          ) : null}

          <div className="lm-rb__ops-layout">
            <div className="lm-rb__ops-main">
              <div className="lm-rb__ops-toolbar">
                <div
                  className="lm-rb__ops-filters"
                  role="tablist"
                  aria-label="Ops filters"
                  data-lm-tour="rb-ops-filters"
                >
                  {(
                    [
                      ['all', 'All'],
                      ['attention', 'Needs action'],
                      ['live', 'Live'],
                      ['stalled', 'Behind'],
                      ['clearing', 'Clearing ready'],
                      ['drafts', 'Drafts'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      data-lm-tour={id === 'attention' ? 'rb-ops-filter-attention' : undefined}
                      className={opsFilter === id ? 'is-active' : undefined}
                      onClick={() => setOpsFilter(id)}
                    >
                      {label}
                      {id === 'attention' && deskSummary.attention > 0 ? (
                        <em>{deskSummary.attention}</em>
                      ) : null}
                    </button>
                  ))}
                </div>
                <div className="lm-rb__ops-toolbar-right" data-lm-tour="rb-ops-kinds">
                  <div className="lm-text-nav lm-rb__tabs" role="tablist">
                    {(
                      [
                        ['all', 'All kinds'],
                        ['campaigns', 'Campaigns'],
                        ['broadcasts', 'Broadcasts'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        className={bookTab === id ? 'is-active' : undefined}
                        onClick={() => setBookTab(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <label className="lm-inline-search" data-lm-tour="rb-ops-search">
                    <Search size={14} strokeWidth={1.75} />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Find contract"
                      aria-label="Search contracts"
                    />
                  </label>
                </div>
              </div>

              {filteredOps.length === 0 ? (
                <EmptyGuide
                  compact
                  icon={Sparkles}
                  title="Nothing in this view"
                  actions={[
                    {
                      label: 'Show all contracts',
                      onClick: () => {
                        setOpsFilter('all');
                        setBookTab('all');
                        setQuery('');
                      },
                      primary: true,
                    },
                  ]}
                />
              ) : (
                <ScrollHint className="lm-rb__book-scroll" fadeColor="#ffffff" cue="More contracts">
                  <ul className="lm-rb__ops-grid" data-lm-tour="rb-ops-grid">
                    {filteredOps.map((row, index) => (
                      <li key={row.item.id} data-lm-tour={index === 0 ? 'rb-ops-first' : undefined}>
                        <ContractOpsCard
                          row={row}
                          onInspect={() => openInspect(row.item.id)}
                          onPrimary={() => runOpsAction(row)}
                          onSecondary={(action) => runOpsAction(row, action)}
                        />
                      </li>
                    ))}
                  </ul>
                </ScrollHint>
              )}
            </div>

            <aside className="lm-rb__ops-aside">
              <section className="lm-rb__ops-queue" aria-label="Action queue" data-lm-tour="rb-ops-queue">
                <header>
                  <h3>Act now</h3>
                  <p>Prioritized by capacity risk, KPI lag, and escrow release.</p>
                </header>
                {opsAll.filter((o) => o.needsAction).length === 0 ? (
                  <p className="lm-rb__ops-queue-empty">
                    No blockers — live contracts are tracking within gates.
                  </p>
                ) : (
                  <ul>
                    {opsAll
                      .filter((o) => o.needsAction)
                      .slice(0, 6)
                      .map((row) => (
                        <li key={row.item.id}>
                          <button type="button" onClick={() => runOpsAction(row)}>
                            <span className={`lm-rb__ops-dot is-${row.tone}`} aria-hidden="true" />
                            <span>
                              <strong>{row.item.title}</strong>
                              <small>{row.reason}</small>
                            </span>
                            <em>{row.primaryLabel}</em>
                          </button>
                        </li>
                      ))}
                  </ul>
                )}
              </section>

              <section className="lm-rb__ops-pulse" aria-label="Desk pulse">
                <h3>In flight</h3>
                <dl>
                  <div>
                    <dt>Incentive pool (live)</dt>
                    <dd data-numeric>{formatUsd(deskSummary.incentivesLive)}</dd>
                  </div>
                  <div>
                    <dt>Campaigns · Broadcasts</dt>
                    <dd data-numeric>
                      {stats.campaigns} · {stats.broadcasts}
                    </dd>
                  </div>
                </dl>
              </section>

              <div className="lm-rb__ops-links" data-lm-tour="rb-ops-links">
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact lm-btn--full"
                  data-lm-tour="rb-ops-link-markets"
                  onClick={onOpenMarkets}
                >
                  Markets
                  <ArrowRight size={14} strokeWidth={1.75} />
                </button>
                {onOpenForce ? (
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact lm-btn--full"
                    data-lm-tour="rb-ops-link-force"
                    onClick={onOpenForce}
                  >
                    <Crosshair size={14} strokeWidth={1.75} />
                    Force capacity
                  </button>
                ) : null}
                {onOpenClearing ? (
                  <button
                    type="button"
                    className="lm-btn lm-btn--primary lm-btn--compact lm-btn--full"
                    data-lm-tour="rb-ops-link-clearing"
                    onClick={onOpenClearing}
                  >
                    <Landmark size={14} strokeWidth={1.75} />
                    Clearing House
                  </button>
                ) : null}
              </div>
            </aside>
          </div>
        </>
      )}
      </ViewStage>
    </div>
  );
}

function ContractOpsCard({
  row,
  onInspect,
  onPrimary,
  onSecondary,
}: {
  row: ContractOps;
  onInspect: () => void;
  onPrimary: () => void;
  onSecondary: (action: OpsPrimaryAction) => void;
}) {
  const item = row.item;
  const KindIcon = item.kind === 'campaign' ? Layers3 : Radio;
  const progressTone =
    row.tone === 'critical' ? 'critical' : row.tone === 'watch' ? 'warn' : 'success';

  return (
    <article className={`lm-rb__ops-card is-${row.tone}`}>
      <header className="lm-rb__ops-card-head">
        <span className={`lm-rb__ops-kind is-${item.kind}`} aria-hidden="true">
          <KindIcon size={15} strokeWidth={1.75} />
        </span>
        <div className="lm-rb__ops-card-title">
          <strong>{item.title}</strong>
          <small>
            {item.kind === 'campaign' ? 'Campaign' : 'Broadcast'} · {row.marketLabel} ·{' '}
            {procurementLabel(item.procurement)}
          </small>
        </div>
        <span className={`lm-rb__ops-health is-${row.tone}`}>{row.healthLabel}</span>
      </header>

      <p className="lm-rb__ops-card-reason">{row.reason}</p>

      <div className="lm-rb__ops-card-metrics">
        <div>
          <span>Fill vs KPI</span>
          <StatusProgress
            value={item.fillPct}
            tone={progressTone}
            showValue
            suffix={`% / ${row.kpiTarget}%`}
          />
        </div>
        <dl>
          <div>
            <dt>Capital</dt>
            <dd data-numeric>{formatUsd(row.capitalUsd)}</dd>
          </div>
          <div>
            <dt>Escrow</dt>
            <dd data-numeric>{formatUsd(row.escrowUsd)}</dd>
          </div>
          <div>
            <dt>Incentives</dt>
            <dd data-numeric>{formatUsd(row.incentiveUsd)}</dd>
          </div>
          <div>
            <dt>Provisioners</dt>
            <dd data-numeric>
              {row.providers}
              <small> / min {item.procurementPlan.minProviders}</small>
            </dd>
          </div>
        </dl>
      </div>

      <footer className="lm-rb__ops-card-actions">
        <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" onClick={onPrimary}>
          {row.primaryLabel}
          <ArrowRight size={12} strokeWidth={2} />
        </button>
        <button
          type="button"
          className="lm-btn lm-btn--ghost lm-btn--compact"
          data-lm-tour="rb-inspect"
          onClick={onInspect}
        >
          Inspect
        </button>
        {row.isLive && row.primary !== 'pause' ? (
          <button
            type="button"
            className="lm-btn lm-btn--ghost lm-btn--compact"
            onClick={() => onSecondary('pause')}
          >
            <Pause size={13} strokeWidth={1.75} />
            Pause
          </button>
        ) : null}
        {row.clearingReady && row.primary !== 'clearing' ? (
          <button
            type="button"
            className="lm-btn lm-btn--ghost lm-btn--compact"
            onClick={() => onSecondary('clearing')}
          >
            Clearing
          </button>
        ) : null}
      </footer>
    </article>
  );
}

function DetailPane({
  item,
  onBack,
  onRemove,
  onPause,
  onResume,
  onOpenForce,
  onOpenClearing,
}: {
  item: LiquidityCampaign | BroadcastContract;
  onBack: () => void;
  onRemove: () => void;
  onPause: () => void;
  onResume: () => void;
  onOpenForce?: () => void;
  onOpenClearing?: () => void;
}) {
  const isLive =
    item.kind === 'campaign'
      ? item.status === 'open' || item.status === 'filling'
      : item.status === 'broadcast' || item.status === 'partial';
  const Icon: ComponentType<LucideProps> =
    item.kind === 'campaign' ? Layers3 : Megaphone;

  return (
    <div className="lm-board lm-board--nested lm-rb lm-rb--detail" data-lm-tour="rb-detail">
      <div className="lm-board__toolbar">
        <button type="button" className="lm-rb__back" data-lm-tour="rb-detail-back" onClick={onBack}>
          <ArrowLeft size={15} strokeWidth={1.85} />
          Book
        </button>
        <div className="lm-rb__wizard-title">
          <strong>{item.title}</strong>
          <span>
            {item.kind === 'campaign' ? 'Campaign' : 'Broadcast'} ·{' '}
            {procurementLabel(item.procurement)}
          </span>
        </div>
        <div className="lm-board__toolbar-actions" data-lm-tour="rb-detail-actions">
          {isLive ? (
            <button type="button" className="lm-btn lm-btn--ghost lm-btn--compact" onClick={onPause}>
              <Pause size={14} strokeWidth={1.75} />
              Pause
            </button>
          ) : (
            <button
              type="button"
              className="lm-btn lm-btn--primary lm-btn--compact"
              onClick={onResume}
            >
              <Play size={14} strokeWidth={1.75} />
              {item.kind === 'campaign' ? 'Resume' : 'Broadcast'}
            </button>
          )}
          <button type="button" className="lm-btn lm-btn--ghost lm-btn--compact" onClick={onRemove}>
            <Trash2 size={14} strokeWidth={1.75} />
            Remove
          </button>
        </div>
      </div>

      <div className="lm-rb__detail-grid">
        <section className="lm-panel lm-panel--fill" data-lm-tour="rb-detail-terms">
          <div className="lm-panel__head">
            <div>
              <h2>
                <Icon size={16} strokeWidth={1.75} /> {item.title}
              </h2>
              <p>
                Status{' '}
                <span
                  className={[
                    'lm-pill',
                    item.kind === 'campaign'
                      ? campaignStatusPill(item.status)
                      : broadcastStatusPill(item.status),
                  ].join(' ')}
                >
                  {item.status}
                </span>
              </p>
            </div>
          </div>
          <dl className="lm-rb__detail-dl">
            {item.kind === 'campaign' ? (
              <>
                <div>
                  <dt>Objective / KPI</dt>
                  <dd>
                    {objectiveLabel(item.objective)} · {item.kpi.primaryMetric} · success{' '}
                    {item.kpi.successFillPct}%
                  </dd>
                </div>
                <div>
                  <dt>Target notional</dt>
                  <dd>{formatUsd(item.targetNotional)}</dd>
                </div>
                <div>
                  <dt>Incentive pool</dt>
                  <dd>
                    {formatUsd(item.incentives.poolUsd)} · {scheduleLabel(item.incentives.schedule)}
                  </dd>
                </div>
                <div>
                  <dt>Rules</dt>
                  <dd>
                    ≤{item.rules.maxSpreadBps} bps · min {item.rules.minQuoteSize} · cancel ≤
                    {item.rules.maxCancelRatePct}%
                  </dd>
                </div>
                <div>
                  <dt>Basket</dt>
                  <dd>
                    {item.markets.length} markets ·{' '}
                    {item.allocations.map((a) => `${a.weightPct}%`).join(' / ')}
                  </dd>
                </div>
              </>
            ) : (
              <>
                <div>
                  <dt>Market</dt>
                  <dd>{item.market.title}</dd>
                </div>
                <div>
                  <dt>Contract</dt>
                  <dd>
                    {item.market.contractType ?? 'binary'} ·{' '}
                    {(item.market.outcomes ?? [])
                      .map((o) => o.label)
                      .join(' / ') || 'Yes / No'}
                  </dd>
                </div>
                <div>
                  <dt>Depth floors</dt>
                  <dd>
                    {formatUsd(item.targetDepth)}
                    {item.outcomeDepths?.length
                      ? ` · ${item.outcomeDepths
                          .map((d) => `${d.label} ${formatUsd(d.minDepthUsd)}`)
                          .join(' / ')}`
                      : ` · Yes ${formatUsd(item.minYesDepthUsd)} / No ${formatUsd(item.minNoDepthUsd)}`}
                  </dd>
                </div>
                <div>
                  <dt>Budget</dt>
                  <dd>
                    {formatUsd(item.incentives.poolUsd)} · {scheduleLabel(item.incentives.schedule)}
                  </dd>
                </div>
                <div>
                  <dt>Rules</dt>
                  <dd>
                    ≤{item.rules.maxSpreadBps} bps · skew ≤{item.rules.inventorySkewPct}%
                  </dd>
                </div>
              </>
            )}
            <div>
              <dt>Path</dt>
              <dd>
                {procurementLabel(item.procurementPlan.mode)} · ≥
                {item.procurementPlan.minProviders} providers ·{' '}
                {item.procurementPlan.inviteProviderIds.length} invited
              </dd>
            </div>
            <div>
              <dt>Escrow / Force</dt>
              <dd>
                {formatUsd(item.escrow.requiredUsd)} · release @{item.escrow.releaseAtFillPct}% ·
                cover {item.capacity.targetCoveragePct}%
              </dd>
            </div>
            <div>
              <dt>SLA</dt>
              <dd>
                {item.sla.quoteUptimePct}% uptime · {item.sla.maxResponseMins}m ·{' '}
                {item.sla.windowDays}d
              </dd>
            </div>
            <div>
              <dt>Providers / fill</dt>
              <dd>
                {item.providersInterested} interested · {item.fillPct}%
              </dd>
            </div>
          </dl>
          {item.notes ? <p className="lm-rb__notes">{item.notes}</p> : null}
        </section>

        <aside className="lm-rb__detail-aside">
          {item.kind === 'campaign' ? (
            <section className="lm-panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Basket</h2>
                  <p>Weighted markets</p>
                </div>
              </div>
              <ul className="lm-rb__basket">
                {item.markets.map((m) => {
                  const w = item.allocations.find((a) => a.marketId === m.id)?.weightPct;
                  return (
                    <li key={m.id}>
                      <strong>{m.title}</strong>
                      <small>
                        {m.category}
                        {w != null ? ` · ${w}%` : ''}
                      </small>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : (
            <section className="lm-panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Network signal</h2>
                  <p>Provider-facing contract summary</p>
                </div>
              </div>
              <p className="lm-rb__signal">
                {procurementLabel(item.procurement)} · {item.market.category} · max{' '}
                {item.maxSpreadBps} bps · {item.sideBias}
              </p>
            </section>
          )}
          <section className="lm-panel" data-lm-tour="rb-detail-fill">
            <div className="lm-panel__head">
              <div>
                <h2>Fill vs KPI</h2>
                <p>
                  Partial {item.kpi.partialFillPct}% · success {item.kpi.successFillPct}%
                </p>
              </div>
            </div>
            <div className="lm-rb__progress">
              <span style={{ width: `${Math.min(100, item.fillPct)}%` }} />
            </div>
            <small>{item.fillPct}% · {item.kpi.primaryMetric}</small>
          </section>
          {onOpenForce ? (
            <button
              type="button"
              className="lm-btn lm-btn--ghost lm-btn--compact lm-btn--full"
              data-lm-tour="rb-detail-force"
              onClick={onOpenForce}
            >
              Force capacity
            </button>
          ) : null}
          {onOpenClearing ? (
            <button
              type="button"
              className="lm-btn lm-btn--primary lm-btn--compact lm-btn--full"
              data-lm-tour="rb-detail-clearing"
              onClick={onOpenClearing}
            >
              Clearing escrow
            </button>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
