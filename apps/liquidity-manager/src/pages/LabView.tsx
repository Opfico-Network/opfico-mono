import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ClipboardList,
  FileText,
  FlaskConical,
  PenLine,
  Radar,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { ColHead, TextLink } from '../components/BoardPrimitives';
import { EmptyGuide } from '../components/EmptyGuide';
import { ProviderRiskSheet } from '../components/ProviderRiskSheet';
import { ScrollHint } from '../components/ScrollHint';
import {
  DirectionCue,
  StatusProgress,
} from '../components/StatusPrimitives';
import {
  addReportComment,
  buildProcurementBrief,
  cancelMultisig,
  collectDeskApprovals,
  collectDeskSignatures,
  createDecision,
  createEvidencePack,
  createMultisig,
  createReport,
  createSurveillanceFromMarket,
  createTask,
  decisionApprovals,
  formatBriefNotes,
  formatUsd,
  gradePill,
  markPackReady,
  multisigKindLabel,
  multisigProgress,
  openCriticalFindings,
  promoteFinding,
  reportStatusPill,
  resolveFinding,
  reviseDecision,
  setReportStatus,
  taskStatusPill,
  tasksFromRejectedDecision,
  waiveFinding,
  acceptFinding,
} from '../lab/model';
import type {
  ConsensusDecision,
  LabFinding,
  LabState,
  MultisigKind,
  MultisigProposal,
  ProcurementBrief,
} from '../lab/types';
import { syncMarketsFromRouters } from '../markets/catalog';
import {
  criticalProviderCount,
  formatProviderUsd,
  riskTone,
  signalLabel,
  statusPill,
  watchedProviders,
} from '../providers/model';
import type { ProviderAction, ProviderMonitorState } from '../providers/types';
import { useOptionalStatus } from '../status/StatusContext';
import type { ConfiguredRouter } from './RouterHomeView';

type LabTab =
  | 'overview'
  | 'surveillance'
  | 'reports'
  | 'tasks'
  | 'consensus'
  | 'multisig';

type LabViewProps = {
  routers: ConfiguredRouter[];
  state: LabState;
  onChange: (next: LabState) => void;
  providerMonitor: ProviderMonitorState;
  onProviderAction: (providerId: string, action: ProviderAction) => void;
  onConfigureRouter: () => void;
  onOpenMarkets: () => void;
  onOpenRequestbook: () => void;
  onOpenForce?: () => void;
  onExecuteToRequestbook?: (payload: {
    intent: 'campaign' | 'broadcast';
    marketId?: string;
    marketIds?: string[];
    title?: string;
    notional?: number;
    kind?: string;
    brief?: ProcurementBrief;
    notes?: string;
  }) => void;
  initialTab?: LabTab | null;
  onInitialTabHandled?: () => void;
  onCoachChange?: (info: { tab: LabTab }) => void;
};

const CURRENT_USER = 'Asha Menon';

export function LabView({
  routers,
  state,
  onChange,
  providerMonitor,
  onProviderAction,
  onConfigureRouter,
  onOpenMarkets,
  onOpenRequestbook,
  onOpenForce,
  onExecuteToRequestbook,
  initialTab = null,
  onInitialTabHandled,
  onCoachChange,
}: LabViewProps) {
  const status = useOptionalStatus();
  const hasRouter = routers.length > 0;
  const markets = useMemo(() => {
    const live = syncMarketsFromRouters(routers);
    if (live.length) return live;
    return syncMarketsFromRouters(
      routers.map((router) => ({ ...router, status: 'live' as const })),
    );
  }, [routers]);
  const openMarkets = markets.filter((m) => m.status === 'open');

  const [tab, setTab] = useState<LabTab>('overview');
  const [inspectProviderId, setInspectProviderId] = useState<string | null>(null);

  useEffect(() => {
    onCoachChange?.({ tab });
  }, [tab, onCoachChange]);

  useEffect(() => {
    if (!initialTab) return;
    setTab(initialTab);
    onInitialTabHandled?.();
  }, [initialTab, onInitialTabHandled]);

  const stats = {
    watch: state.surveillance.filter((s) => s.grade === 'watch' || s.grade === 'critical').length,
    findings: openCriticalFindings(state).length,
    providers: criticalProviderCount(providerMonitor),
    reports: state.reports.filter((r) => r.status === 'published' || r.status === 'in_review')
      .length,
    tasksOpen: state.tasks.filter((t) => t.status !== 'done').length,
    voting: state.decisions.filter((d) => d.status === 'voting').length,
    multisig: state.multisigs.filter((m) => m.status === 'collecting' || m.status === 'ready')
      .length,
    packs: state.packs.filter((p) => p.status === 'assembling' || p.status === 'ready').length,
  };

  const inspectProvider =
    providerMonitor.providers.find((p) => p.id === inspectProviderId) ?? null;

  function runSurveillance() {
    if (openMarkets.length === 0) {
      onOpenMarkets();
      return;
    }
    const picks = openMarkets.slice(0, 4);
    const nextScans = picks.map((market) => createSurveillanceFromMarket(market));
    const promoted: LabFinding[] = [];
    for (const scan of nextScans) {
      for (const issue of scan.issues) {
        if (issue.severity === 'critical' || issue.severity === 'high') {
          promoted.push(promoteFinding(scan, issue));
        }
      }
    }
    const pack =
      promoted.length > 0
        ? createEvidencePack({
            title: `Scan pack · ${new Date().toLocaleDateString()}`,
            summary: `${nextScans.length} markets scanned · ${promoted.length} findings promoted for pre-spend review.`,
            marketIds: nextScans.map((s) => s.marketId),
            surveillanceIds: nextScans.map((s) => s.id),
            findingIds: promoted.map((f) => f.id),
            providerIds: watchedProviders(providerMonitor)
              .slice(0, 3)
              .map((p) => p.id),
          })
        : null;
    onChange({
      ...state,
      surveillance: [...nextScans, ...state.surveillance],
      findings: [...promoted, ...state.findings],
      packs: pack ? [pack, ...state.packs] : state.packs,
    });
    status?.push({
      tone: promoted.length ? 'warn' : 'success',
      title: promoted.length
        ? `${promoted.length} findings promoted from scan`
        : 'Scan complete — books within SLA',
      detail: pack
        ? 'Evidence pack assembling — accept, waive, or resolve findings before consensus.'
        : 'No critical/high issues. Safe to draft consensus when ready.',
    });
    setTab('surveillance');
  }

  function publishQuickReport() {
    const marketIds = state.surveillance.slice(0, 2).map((s) => s.marketId);
    const report = createReport({
      title: 'Desk brief — pre-procurement',
      summary:
        'Lab surveillance summary for mutual review. Publish before opening Requestbook demand.',
      marketIds: marketIds.length ? marketIds : openMarkets.slice(0, 1).map((m) => m.id),
      publish: true,
    });
    onChange({ ...state, reports: [report, ...state.reports] });
    setTab('reports');
  }

  function addTask() {
    const task = createTask({
      title: 'Validate health before broadcast',
      detail: 'Confirm watch issues are acceptable or escalate to consensus.',
      assignee: 'Jonah Reed',
    });
    onChange({ ...state, tasks: [task, ...state.tasks] });
    setTab('tasks');
  }

  function startConsensus() {
    const openFindings = openCriticalFindings(state);
    const readyPack =
      state.packs.find((p) => p.status === 'ready' || p.status === 'assembling') ?? null;
    const decision = createDecision({
      title: 'Authorize next procurement',
      proposal: readyPack
        ? `Team agrees evidence pack “${readyPack.title}” is sufficient to initiate Requestbook under the recommended procurement mode.`
        : 'Team agrees Lab findings are sufficient to initiate Requestbook procurement under hybrid mode.',
      linkedMarketIds: readyPack?.marketIds?.length
        ? readyPack.marketIds
        : state.surveillance.slice(0, 2).map((s) => s.marketId),
      packId: readyPack?.id,
      findingIds: openFindings.map((f) => f.id),
    });
    onChange({ ...state, decisions: [decision, ...state.decisions] });
    setTab('consensus');
  }

  function startMultisig(kind: MultisigKind = 'procure-campaign') {
    const approved = state.decisions.find((d) => d.status === 'approved');
    if (!approved) {
      status?.push({
        tone: 'warn',
        title: 'No approved consensus',
        detail: 'Approve a decision before opening multisig for spend.',
      });
      setTab('consensus');
      return;
    }
    const item = createMultisig({
      title:
        kind === 'procure-broadcast'
          ? 'Initiate contract broadcast'
          : 'Initiate liquidity campaign',
      kind,
      detail:
        'Multi-party signatures required before this transaction can move into Requestbook.',
      decisionId: approved.id,
      packId: approved.packId,
    });
    onChange({ ...state, multisigs: [item, ...state.multisigs] });
    setTab('multisig');
  }

  function castVote(
    decisionId: string,
    choice: 'approve' | 'reject' | 'abstain',
  ) {
    onChange({
      ...state,
      decisions: state.decisions.map((decision) => {
        if (decision.id !== decisionId) return decision;
        const votes = decision.votes.map((vote) =>
          vote.member === CURRENT_USER
            ? { ...vote, choice, at: new Date().toISOString() }
            : vote,
        );
        const approve = votes.filter((v) => v.choice === 'approve').length;
        const reject = votes.filter((v) => v.choice === 'reject').length;
        let status = decision.status;
        if (approve >= decision.threshold) status = 'approved';
        else if (reject > decision.votes.length - decision.threshold) status = 'rejected';
        else status = 'voting';
        return {
          ...decision,
          votes,
          status,
          updatedAt: new Date().toISOString(),
        };
      }),
    });
  }

  function collectVotes(decisionId: string) {
    onChange({
      ...state,
      decisions: state.decisions.map((decision) =>
        decision.id === decisionId
          ? collectDeskApprovals(decision, CURRENT_USER)
          : decision,
      ),
    });
  }

  function handleRejectFollowUp(decisionId: string) {
    const decision = state.decisions.find((d) => d.id === decisionId);
    if (!decision) return;
    const followUps = tasksFromRejectedDecision(decision);
    onChange({
      ...state,
      tasks: [...followUps, ...state.tasks],
      multisigs: state.multisigs.map((m) =>
        m.decisionId === decisionId && m.status === 'collecting'
          ? cancelMultisig(m)
          : m,
      ),
    });
    status?.push({
      tone: 'warn',
      title: 'Reject follow-up opened',
      detail: 'Blocked tasks created; collecting multisigs cancelled.',
    });
    setTab('tasks');
  }

  function handleRevise(decisionId: string) {
    const decision = state.decisions.find((d) => d.id === decisionId);
    if (!decision) return;
    const { previous, next } = reviseDecision(decision);
    onChange({
      ...state,
      decisions: [
        next,
        ...state.decisions.map((d) => (d.id === previous.id ? previous : d)),
      ],
    });
    status?.push({
      tone: 'info',
      title: 'Decision revised',
      detail: 'Prior vote superseded — cast fresh approvals.',
    });
    setTab('consensus');
  }

  function signMultisig(id: string) {
    onChange({
      ...state,
      multisigs: state.multisigs.map((item) => {
        if (item.id !== id) return item;
        const signatures = item.signatures.map((sig) =>
          sig.member === CURRENT_USER
            ? { ...sig, signed: true, at: new Date().toISOString() }
            : sig,
        );
        const signed = signatures.filter((s) => s.signed).length;
        return {
          ...item,
          signatures,
          status: signed >= item.required ? 'ready' : 'collecting',
          updatedAt: new Date().toISOString(),
        };
      }),
    });
  }

  function collectSignatures(id: string) {
    onChange({
      ...state,
      multisigs: state.multisigs.map((item) =>
        item.id === id ? collectDeskSignatures(item, CURRENT_USER) : item,
      ),
    });
  }

  function executeMultisig(id: string) {
    const item = state.multisigs.find((m) => m.id === id);
    if (!item || item.status !== 'ready') return;
    const decision = item.decisionId
      ? state.decisions.find((d) => d.id === item.decisionId)
      : undefined;
    if (decision && decision.status !== 'approved') {
      status?.push({
        tone: 'warn',
        title: 'Consensus not approved',
        detail: 'Cannot execute until the linked decision is approved.',
      });
      return;
    }
    const marketIds = decision?.linkedMarketIds ?? [];
    const blocking = openCriticalFindings(state).filter((f) =>
      marketIds.length ? marketIds.includes(f.marketId) : true,
    );
    if (blocking.length > 0) {
      status?.push({
        tone: 'danger',
        title: `${blocking.length} open critical/high findings`,
        detail: 'Waive or resolve findings before spending network capital.',
        actionLabel: 'Open surveillance',
        onAction: () => setTab('surveillance'),
      });
      return;
    }
    const excluded = providerMonitor.providers
      .filter((p) => p.status === 'banned' || p.status === 'paused')
      .map((p) => p.id);
    const brief = buildProcurementBrief(state, id, excluded);
    if (!brief) return;
    onChange({
      ...state,
      multisigs: state.multisigs.map((row) =>
        row.id === id
          ? { ...row, status: 'executed', updatedAt: new Date().toISOString() }
          : row,
      ),
      packs: state.packs.map((p) =>
        p.id === brief.packId
          ? {
              ...p,
              status: 'handed_off' as const,
              multisigId: id,
              updatedAt: new Date().toISOString(),
            }
          : p,
      ),
    });
    if (onExecuteToRequestbook) {
      onExecuteToRequestbook({
        intent: brief.intent,
        marketId: brief.marketIds[0],
        marketIds: brief.marketIds,
        title: brief.title,
        notional: brief.recommendedNotional,
        kind: item.kind,
        brief,
        notes: formatBriefNotes(brief),
      });
      return;
    }
    onOpenRequestbook();
  }

  function patchFinding(
    id: string,
    action: 'accept' | 'waive' | 'resolve',
  ) {
    onChange({
      ...state,
      findings: state.findings.map((f) => {
        if (f.id !== id) return f;
        if (action === 'accept') return acceptFinding(f);
        if (action === 'resolve') return resolveFinding(f);
        return waiveFinding(f, 'Waived after desk review — proceed with caution');
      }),
    });
  }

  function taskFromFinding(finding: LabFinding) {
    const task = createTask({
      title: `Resolve: ${finding.title}`,
      detail: finding.detail,
      assignee: 'Jonah Reed',
      dueLabel: 'Today',
      relatedFindingId: finding.id,
    });
    onChange({
      ...state,
      tasks: [task, ...state.tasks],
      findings: state.findings.map((f) =>
        f.id === finding.id ? { ...f, relatedTaskId: task.id } : f,
      ),
    });
    setTab('tasks');
  }

  function promoteScanIssue(scanId: string, issueId: string) {
    const scan = state.surveillance.find((s) => s.id === scanId);
    const issue = scan?.issues.find((i) => i.id === issueId);
    if (!scan || !issue) return;
    const finding = promoteFinding(scan, issue);
    onChange({ ...state, findings: [finding, ...state.findings] });
    status?.push({
      tone: 'info',
      title: 'Finding promoted',
      detail: finding.title,
    });
  }

  function readyPack(packId: string) {
    onChange({
      ...state,
      packs: state.packs.map((p) => (p.id === packId ? markPackReady(p) : p)),
    });
    status?.push({
      tone: 'success',
      title: 'Evidence pack ready',
      detail: 'Pack can attach to consensus and gate multisig execute.',
    });
  }

  function patchTask(id: string, status: LabState['tasks'][number]['status']) {
    onChange({
      ...state,
      tasks: state.tasks.map((task) => (task.id === id ? { ...task, status } : task)),
    });
  }

  if (!hasRouter) {
    return (
      <div className="lm-board lm-board--nested lm-lab">
        <EmptyGuide
          tone="accent"
          icon={FlaskConical}
          title="Configure a router to use Lab"
          description="Surveillance attaches to synced venue markets."
          actions={[
            { label: 'Configure Router', onClick: onConfigureRouter, primary: true },
          ]}
        />
      </div>
    );
  }

  const labSections = [
    ['overview', 'Overview', FlaskConical],
    ['surveillance', 'Surveillance', Radar],
    ['reports', 'Reports', FileText],
    ['tasks', 'Tasks', ClipboardList],
    ['consensus', 'Consensus', Users],
    ['multisig', 'Multisig', ShieldCheck],
  ] as const;

  return (
    <div className="lm-board lm-board--nested lm-lab" data-lm-tour="lab-root">
      <div className="lm-lab__layout">
        <nav className="lm-lab__spine" aria-label="Lab sections" data-lm-tour="lab-spine">
          <p className="lm-lab__spine-label">Desk</p>
          {labSections.map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              data-lm-tour={`lab-tab-${id}`}
              className={tab === id ? 'is-active' : undefined}
              onClick={() => setTab(id)}
            >
              <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="lm-lab__body">
          <div className="lm-board__toolbar">
            {/* Stats live in Overview “Needs action” — avoid repeating chips here */}
            <div className="lm-board__toolbar-actions">
              <button
                type="button"
                className="lm-btn lm-btn--ghost lm-btn--compact"
                data-lm-tour="lab-run-scan"
                onClick={runSurveillance}
              >
                <Radar size={14} strokeWidth={1.75} />
                Run scan
              </button>
              <button
                type="button"
                className="lm-btn lm-btn--primary lm-btn--compact"
                data-lm-tour="lab-new-multisig"
                onClick={() => startMultisig('procure-campaign')}
              >
                <ShieldCheck size={14} strokeWidth={1.75} />
                New multisig
              </button>
            </div>
          </div>

          <ScrollHint
            className="lm-lab__stage-scroll"
            fadeColor="#ffffff"
            cue="Scroll Lab"
          >
          <div className="lm-lab__stage">
        {tab === 'overview' ? (
          <OverviewPane
            state={state}
            stats={stats}
            onRunScan={runSurveillance}
            onReport={publishQuickReport}
            onTask={addTask}
            onConsensus={startConsensus}
            onOpenRequestbook={onOpenRequestbook}
            onGoto={setTab}
            onReadyPack={readyPack}
            onFinding={patchFinding}
          />
        ) : null}

        {tab === 'surveillance' ? (
          <SurveillancePane
            items={state.surveillance}
            findings={state.findings}
            providers={providerMonitor}
            onRun={runSurveillance}
            onOpenMarkets={onOpenMarkets}
            onInspectProvider={setInspectProviderId}
            onPromoteIssue={promoteScanIssue}
            onFinding={patchFinding}
            onTaskFromFinding={taskFromFinding}
          />
        ) : null}

        {tab === 'reports' ? (
          <ReportsPane
            items={state.reports}
            onPublish={publishQuickReport}
            onOpenMarkets={onOpenMarkets}
            onStatus={(id, next) =>
              onChange({
                ...state,
                reports: state.reports.map((r) =>
                  r.id === id ? setReportStatus(r, next) : r,
                ),
              })
            }
            onComment={(id, body) =>
              onChange({
                ...state,
                reports: state.reports.map((r) =>
                  r.id === id ? addReportComment(r, CURRENT_USER, body) : r,
                ),
              })
            }
          />
        ) : null}

        {tab === 'tasks' ? (
          <TasksPane items={state.tasks} onAdd={addTask} onPatch={patchTask} />
        ) : null}

        {tab === 'consensus' ? (
          <ConsensusPane
            items={state.decisions}
            onStart={startConsensus}
            onVote={castVote}
            onCollectVotes={collectVotes}
            onRejectFollowUp={handleRejectFollowUp}
            onRevise={handleRevise}
            onCreateMultisig={(decision) => {
              const item = createMultisig({
                title: `Execute: ${decision.title}`,
                kind: 'procure-campaign',
                detail:
                  'Consensus approved — collect multisig signatures before Requestbook.',
                decisionId: decision.id,
                packId: decision.packId,
              });
              onChange({ ...state, multisigs: [item, ...state.multisigs] });
              setTab('multisig');
            }}
          />
        ) : null}

        {tab === 'multisig' ? (
          <MultisigPane
            items={state.multisigs}
            decisions={state.decisions}
            onStart={() => startMultisig('procure-campaign')}
            onSign={signMultisig}
            onCollectSignatures={collectSignatures}
            onExecute={executeMultisig}
            onCancel={(id) =>
              onChange({
                ...state,
                multisigs: state.multisigs.map((m) =>
                  m.id === id ? cancelMultisig(m) : m,
                ),
              })
            }
            onOpenRequestbook={onOpenRequestbook}
          />
        ) : null}
          </div>
          </ScrollHint>
        </div>
      </div>

      <ProviderRiskSheet
        provider={inspectProvider}
        open={inspectProviderId != null}
        onClose={() => setInspectProviderId(null)}
        onAction={(id, action) => {
          onProviderAction(id, action);
        }}
        onOpenForce={onOpenForce}
      />
    </div>
  );
}

function OverviewPane({
  state,
  stats,
  onRunScan,
  onReport,
  onTask,
  onConsensus,
  onOpenRequestbook,
  onGoto,
  onReadyPack,
  onFinding,
}: {
  state: LabState;
  stats: {
    watch: number;
    findings: number;
    providers: number;
    reports: number;
    tasksOpen: number;
    voting: number;
    multisig: number;
    packs: number;
  };
  onRunScan: () => void;
  onReport: () => void;
  onTask: () => void;
  onConsensus: () => void;
  onOpenRequestbook: () => void;
  onGoto: (tab: LabTab) => void;
  onReadyPack: (packId: string) => void;
  onFinding: (id: string, action: 'accept' | 'waive' | 'resolve') => void;
}) {
  const openFindings = state.findings.filter((f) => f.status === 'open').slice(0, 4);
  const cue =
    stats.findings > 0
      ? {
          tone: 'warn' as const,
          title: `${stats.findings} open high/critical findings block spend`,
          detail: 'Accept, waive, or resolve findings — then mark the evidence pack ready before consensus.',
          actionLabel: 'Review findings',
          onAction: () => onGoto('surveillance'),
        }
      : stats.voting > 0
        ? {
            tone: 'info' as const,
            title: `${stats.voting} consensus vote${stats.voting === 1 ? '' : 's'} open`,
            detail: 'Agree or disagree on procurement — reject spawns follow-up work.',
            actionLabel: 'Open consensus',
            onAction: () => onGoto('consensus'),
          }
        : stats.multisig > 0
          ? {
              tone: 'info' as const,
              title: `${stats.multisig} multisig awaiting signatures`,
              detail: 'Collect quorum, then execute to hand a procurement brief into Requestbook.',
              actionLabel: 'Open multisig',
              onAction: () => onGoto('multisig'),
            }
          : state.surveillance.length === 0
            ? {
                tone: 'info' as const,
                title: 'Run book surveillance before you spend',
                detail: 'Scans derive depth, spread, and imbalance from live markets — not placeholders.',
                actionLabel: 'Run scan',
                onAction: onRunScan,
              }
            : {
                tone: 'success' as const,
                title: 'Lab clear to draft procurement consensus',
                detail: 'Produce a report, open a vote, then multisig → Requestbook with an evidence brief.',
                actionLabel: 'Start consensus',
                onAction: onConsensus,
              };

  return (
    <div className="lm-lab__overview" data-lm-tour="lab-overview">
      <DirectionCue
        tone={cue.tone}
        title={cue.title}
        detail={cue.detail}
        actionLabel={cue.actionLabel}
        onAction={cue.onAction}
      />

      <section className="lm-lab__rail" aria-label="Lab compose">
        <button type="button" onClick={onRunScan}>
          <Radar size={15} strokeWidth={1.75} />
          Scan
        </button>
        <button type="button" onClick={onReport}>
          <FileText size={15} strokeWidth={1.75} />
          Report
        </button>
        <button type="button" onClick={onTask}>
          <ClipboardList size={15} strokeWidth={1.75} />
          Task
        </button>
        <button type="button" onClick={onConsensus}>
          <Users size={15} strokeWidth={1.75} />
          Vote
        </button>
        <button type="button" onClick={onOpenRequestbook}>
          <Sparkles size={15} strokeWidth={1.75} />
          Requestbook
        </button>
      </section>

      <div className="lm-lab__dash">
        <section className="lm-lab__plane">
          <ColHead index="01" title="Needs action" icon={Sparkles} />
          <ul className="lm-lab__attn">
            <li>
              <strong>{stats.findings}</strong>
              <span>
                <Radar size={11} strokeWidth={2} aria-hidden="true" />
                Findings
              </span>
              <button type="button" onClick={() => onGoto('surveillance')}>
                Triage
              </button>
            </li>
            <li>
              <strong>{stats.packs}</strong>
              <span>Packs</span>
              <button type="button" onClick={() => onGoto('surveillance')}>
                Evidence
              </button>
            </li>
            <li>
              <strong>{stats.voting}</strong>
              <span>
                <Users size={11} strokeWidth={2} aria-hidden="true" />
                Votes
              </span>
              <button type="button" onClick={() => onGoto('consensus')}>
                Open
              </button>
            </li>
            <li>
              <strong>{stats.multisig}</strong>
              <span>
                <ShieldCheck size={11} strokeWidth={2} aria-hidden="true" />
                Sign
              </span>
              <button type="button" onClick={() => onGoto('multisig')}>
                Open
              </button>
            </li>
            <li>
              <strong>{stats.providers}</strong>
              <span>Risk</span>
              <button type="button" onClick={() => onGoto('surveillance')}>
                Review
              </button>
            </li>
            <li>
              <strong>{stats.tasksOpen}</strong>
              <span>
                <ClipboardList size={11} strokeWidth={2} aria-hidden="true" />
                Tasks
              </span>
              <button type="button" onClick={() => onGoto('tasks')}>
                Open
              </button>
            </li>
          </ul>

          {openFindings.length > 0 ? (
            <>
              <ColHead
                className="lm-ch__col-head--sub"
                index="01b"
                title="Open findings"
                icon={Radar}
                meta="Must clear before execute"
              />
              <ul className="lm-lab__finding-list">
                {openFindings.map((f) => (
                  <li key={f.id}>
                    <div>
                      <strong>{f.title}</strong>
                      <small>
                        {f.marketTitle.slice(0, 42)} · {f.severity}
                      </small>
                    </div>
                    <div className="lm-lab__finding-actions">
                      <button
                        type="button"
                        className="lm-btn lm-btn--ghost lm-btn--compact"
                        onClick={() => onFinding(f.id, 'waive')}
                      >
                        Waive
                      </button>
                      <button
                        type="button"
                        className="lm-btn lm-btn--primary lm-btn--compact"
                        onClick={() => onFinding(f.id, 'resolve')}
                      >
                        Resolve
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>

        <section className="lm-lab__plane">
          <ColHead index="02" title="Evidence packs" icon={FileText} />
          {state.packs.length === 0 ? (
            <p className="lm-desk__empty">
              Run a scan — critical findings assemble into an evidence pack automatically.
            </p>
          ) : (
            <ul className="lm-lab__pack-list">
              {state.packs.slice(0, 4).map((pack) => (
                <li key={pack.id}>
                  <div>
                    <strong>{pack.title}</strong>
                    <small>
                      {pack.status} · {pack.findingIds.length} findings ·{' '}
                      {pack.marketIds.length} markets
                    </small>
                    {pack.summary ? <p>{pack.summary}</p> : null}
                  </div>
                  {pack.status === 'assembling' ? (
                    <button
                      type="button"
                      className="lm-btn lm-btn--primary lm-btn--compact"
                      onClick={() => onReadyPack(pack.id)}
                    >
                      Mark ready
                    </button>
                  ) : (
                    <span className={['lm-pill', pack.status === 'ready' ? 'lm-pill--live' : 'lm-pill--draft'].join(' ')}>
                      {pack.status}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}

          <header className="lm-lab__plane-head" style={{ marginTop: '1rem' }}>
            <ColHead index="03" title="Surveillance" icon={Radar} />
            <TextLink onClick={() => onGoto('surveillance')}>
              Full list
              <ArrowRight size={11} strokeWidth={2} />
            </TextLink>
          </header>
          {state.surveillance.length === 0 ? (
            <p className="lm-desk__empty">No scans yet</p>
          ) : (
            <ul className="lm-lab__surv-peek">
              {state.surveillance.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <span>{item.marketTitle}</span>
                  <small data-numeric>
                    L{item.liquidityScore} · Q{item.qualityScore} · H{item.healthScore}
                  </small>
                  <em className={['lm-pill', gradePill(item.grade)].join(' ')}>{item.grade}</em>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
function SurveillancePane({
  items,
  findings,
  providers,
  onRun,
  onOpenMarkets,
  onInspectProvider,
  onPromoteIssue,
  onFinding,
  onTaskFromFinding,
}: {
  items: LabState['surveillance'];
  findings: LabFinding[];
  providers: ProviderMonitorState;
  onRun: () => void;
  onOpenMarkets: () => void;
  onInspectProvider: (id: string) => void;
  onPromoteIssue: (scanId: string, issueId: string) => void;
  onFinding: (id: string, action: 'accept' | 'waive' | 'resolve') => void;
  onTaskFromFinding: (finding: LabFinding) => void;
}) {
  const riskList = watchedProviders(providers);
  const openFindings = findings.filter((f) => f.status === 'open');

  if (items.length === 0 && riskList.length === 0) {
    return (
      <EmptyGuide
        tone="neutral"
        icon={Radar}
        title="No scans yet"
        actions={[
          { label: 'Run scan', onClick: onRun, primary: true },
          { label: 'Markets', onClick: onOpenMarkets },
        ]}
      />
    );
  }

  return (
    <div className="lm-lab__panel-stack" data-lm-tour="lab-surv">
      {openFindings.length > 0 ? (
        <section className="lm-lab__prov-block" aria-label="Open findings">
          <div className="lm-lab__panel-actions">
            <p>
              Findings promoted from book math — waive only with intent; unresolved criticals
              block multisig execute.
            </p>
            <span className="lm-chip">
              Open <strong>{openFindings.length}</strong>
            </span>
          </div>
          <ul className="lm-lab__finding-list">
            {openFindings.map((f) => (
              <li key={f.id}>
                <div>
                  <strong>{f.title}</strong>
                  <small>
                    {f.marketTitle} · {f.severity} · {f.detail}
                  </small>
                </div>
                <div className="lm-lab__finding-actions">
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={() => onTaskFromFinding(f)}
                  >
                    Task
                  </button>
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={() => onFinding(f.id, 'waive')}
                  >
                    Waive
                  </button>
                  <button
                    type="button"
                    className="lm-btn lm-btn--primary lm-btn--compact"
                    onClick={() => onFinding(f.id, 'resolve')}
                  >
                    Resolve
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="lm-lab__prov-block" aria-label="Provider risk monitor" data-lm-tour="lab-surv-providers">
        <div className="lm-lab__panel-actions">
          <p>
            Malicious / adverse providers — review before authorizing spend. Enforcement cuts Force
            and fill velocity.
          </p>
          <span className="lm-chip">
            Hot <strong>{criticalProviderCount(providers)}</strong>
          </span>
        </div>
        {riskList.length === 0 ? (
          <p className="lm-lab__ok">No elevated provider risk on the network.</p>
        ) : (
          <ul className="lm-lab__prov-grid">
            {riskList.map((provider, index) => {
              const top = provider.signals[0];
              const tone = riskTone(provider.riskScore);
              return (
                <li key={provider.id} className={`is-${tone}`}>
                  <button
                    type="button"
                    data-lm-tour={index === 0 ? 'lab-surv-provider-first' : undefined}
                    onClick={() => onInspectProvider(provider.id)}
                  >
                    <header>
                      <div>
                        <strong>{provider.name}</strong>
                        <small>
                          {provider.region} · {provider.desk}
                        </small>
                      </div>
                      <span className={['lm-pill', statusPill(provider.status)].join(' ')}>
                        {provider.status}
                      </span>
                    </header>
                    <dl>
                      <div>
                        <dt>Risk</dt>
                        <dd data-numeric>{provider.riskScore}</dd>
                      </div>
                      <div>
                        <dt>Share</dt>
                        <dd data-numeric>{provider.fillSharePct}%</dd>
                      </div>
                      <div>
                        <dt>24h</dt>
                        <dd data-numeric>{formatProviderUsd(provider.volume24hUsd)}</dd>
                      </div>
                    </dl>
                    {top ? (
                      <p className="lm-lab__prov-signal">
                        <em>{signalLabel(top.kind)}</em> — {top.title}
                      </p>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {items.length > 0 ? (
        <>
          <div className="lm-lab__panel-actions">
            <p>
              Market liquidity · quality · health derived from live books — promote issues into
              findings.
            </p>
            <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" onClick={onRun}>
              <Radar size={14} strokeWidth={1.75} />
              Rescan
            </button>
          </div>
          <ul className="lm-lab__surv-grid">
            {items.map((item) => (
              <li key={item.id}>
                <header>
                  <div>
                    <strong>{item.marketTitle}</strong>
                    <small>
                      {item.category} · {item.analyst}
                    </small>
                  </div>
                  <span className={['lm-pill', gradePill(item.grade)].join(' ')}>{item.grade}</span>
                </header>
                <div className="lm-lab__meters">
                  <div className="lm-lab__meter">
                    <div>
                      <span>Liquidity</span>
                      <em>{item.liquidityScore}</em>
                    </div>
                    <StatusProgress value={item.liquidityScore} compact />
                  </div>
                  <div className="lm-lab__meter">
                    <div>
                      <span>Quality</span>
                      <em>{item.qualityScore}</em>
                    </div>
                    <StatusProgress value={item.qualityScore} compact />
                  </div>
                  <div className="lm-lab__meter">
                    <div>
                      <span>Health</span>
                      <em>{item.healthScore}</em>
                    </div>
                    <StatusProgress
                      value={item.healthScore}
                      tone={item.grade === 'critical' ? 'danger' : item.grade === 'watch' ? 'warn' : 'success'}
                      compact
                    />
                  </div>
                </div>
                <dl>
                  <div>
                    <dt>Spread</dt>
                    <dd>{item.spreadBps} bps</dd>
                  </div>
                  <div>
                    <dt>Depth</dt>
                    <dd>{formatUsd(item.depthUsd)}</dd>
                  </div>
                </dl>
                {item.issues.length > 0 ? (
                  <ul className="lm-lab__issues">
                    {item.issues.map((issue) => (
                      <li key={issue.id} className={`is-${issue.severity}`}>
                        <div>
                          <strong>{issue.title}</strong>
                          <span>{issue.detail}</span>
                        </div>
                        <button
                          type="button"
                          className="lm-btn lm-btn--ghost lm-btn--compact"
                          onClick={() => onPromoteIssue(item.id, issue.id)}
                        >
                          Promote
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="lm-lab__ok">No open issues — clear for consensus.</p>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="lm-lab__panel-actions">
          <p>No market scans yet — run surveillance when books need a health check.</p>
          <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" onClick={onRun}>
            <Radar size={14} strokeWidth={1.75} />
            Run scan
          </button>
        </div>
      )}
    </div>
  );
}

function ReportsPane({
  items,
  onPublish,
  onOpenMarkets,
  onStatus,
  onComment,
}: {
  items: LabState['reports'];
  onPublish: () => void;
  onOpenMarkets: () => void;
  onStatus: (id: string, status: LabState['reports'][number]['status']) => void;
  onComment: (id: string, body: string) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  if (items.length === 0) {
    return (
      <EmptyGuide
        icon={FileText}
        title="No reports"
        actions={[
          { label: 'Publish brief', onClick: onPublish, primary: true },
          { label: 'Markets', onClick: onOpenMarkets },
        ]}
      />
    );
  }

  return (
    <div className="lm-lab__panel-stack" data-lm-tour="lab-reports">
      <div className="lm-lab__panel-actions">
        <p>Collaborate on desk briefs before consensus — review, comment, then publish.</p>
        <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" data-lm-tour="lab-publish-brief" onClick={onPublish}>
          <PenLine size={14} strokeWidth={1.75} />
          Publish brief
        </button>
      </div>
      <ul className="lm-lab__card-list lm-lab__report-list">
        {items.map((report) => (
          <li key={report.id}>
            <div className="lm-lab__report-body">
              <header>
                <div>
                  <strong>{report.title}</strong>
                  <p>{report.summary}</p>
                  <small>
                    {report.author} · {report.collaborators.join(', ')} ·{' '}
                    {report.marketIds.length} markets
                  </small>
                </div>
                <span className={['lm-pill', reportStatusPill(report.status)].join(' ')}>
                  {report.status.replace('_', ' ')}
                </span>
              </header>
              {report.comments.length > 0 ? (
                <ul className="lm-lab__comments">
                  {report.comments.map((c) => (
                    <li key={c.id}>
                      <strong>{c.author}</strong>
                      <span>{c.body}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {report.status !== 'archived' ? (
                <div className="lm-lab__comment-compose">
                  <input
                    type="text"
                    value={drafts[report.id] ?? ''}
                    placeholder="Add a desk note…"
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [report.id]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter') return;
                      const body = (drafts[report.id] ?? '').trim();
                      if (!body) return;
                      onComment(report.id, body);
                      setDrafts((prev) => ({ ...prev, [report.id]: '' }));
                    }}
                  />
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    disabled={!((drafts[report.id] ?? '').trim())}
                    onClick={() => {
                      const body = (drafts[report.id] ?? '').trim();
                      if (!body) return;
                      onComment(report.id, body);
                      setDrafts((prev) => ({ ...prev, [report.id]: '' }));
                    }}
                  >
                    Comment
                  </button>
                </div>
              ) : null}
            </div>
            <div className="lm-lab__card-side">
              {report.status === 'draft' ? (
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  onClick={() => onStatus(report.id, 'in_review')}
                >
                  Send to review
                </button>
              ) : null}
              {report.status === 'in_review' ? (
                <button
                  type="button"
                  className="lm-btn lm-btn--primary lm-btn--compact"
                  onClick={() => onStatus(report.id, 'published')}
                >
                  Publish
                </button>
              ) : null}
              {report.status === 'published' ? (
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  onClick={() => onStatus(report.id, 'archived')}
                >
                  Archive
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TasksPane({
  items,
  onAdd,
  onPatch,
}: {
  items: LabState['tasks'];
  onAdd: () => void;
  onPatch: (id: string, status: LabState['tasks'][number]['status']) => void;
}) {
  if (items.length === 0) {
    return (
      <EmptyGuide
        icon={ClipboardList}
        title="No tasks"
        actions={[{ label: 'Add task', onClick: onAdd, primary: true }]}
      />
    );
  }

  return (
    <div className="lm-lab__panel-stack" data-lm-tour="lab-tasks">
      <div className="lm-lab__panel-actions">
        <p>Work items from findings, rejects, and desk ops — unblock before spend.</p>
        <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" onClick={onAdd}>
          Add task
        </button>
      </div>
      <ul className="lm-lab__card-list">
        {items.map((task) => (
          <li key={task.id}>
            <div>
              <strong>{task.title}</strong>
              <p>{task.detail}</p>
              <small>
                {task.assignee} · Due {task.dueLabel}
                {task.relatedFindingId ? ' · from finding' : ''}
                {task.relatedDecisionId ? ' · from decision' : ''}
              </small>
            </div>
            <div className="lm-lab__card-side">
              <span className={['lm-pill', taskStatusPill(task.status)].join(' ')}>
                {task.status.replace('_', ' ')}
              </span>
              {task.status !== 'done' ? (
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  onClick={() =>
                    onPatch(
                      task.id,
                      task.status === 'todo'
                        ? 'in_progress'
                        : task.status === 'blocked'
                          ? 'in_progress'
                          : 'done',
                    )
                  }
                >
                  {task.status === 'todo'
                    ? 'Start'
                    : task.status === 'blocked'
                      ? 'Unblock'
                      : 'Complete'}
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ConsensusPane({
  items,
  onStart,
  onVote,
  onCollectVotes,
  onRejectFollowUp,
  onRevise,
  onCreateMultisig,
}: {
  items: ConsensusDecision[];
  onStart: () => void;
  onVote: (id: string, choice: 'approve' | 'reject' | 'abstain') => void;
  onCollectVotes: (id: string) => void;
  onRejectFollowUp: (id: string) => void;
  onRevise: (id: string) => void;
  onCreateMultisig: (decision: ConsensusDecision) => void;
}) {
  if (items.length === 0) {
    return (
      <EmptyGuide
        icon={Users}
        title="No decisions"
        actions={[{ label: 'Start decision', onClick: onStart, primary: true }]}
      />
    );
  }

  return (
    <div className="lm-lab__panel-stack" data-lm-tour="lab-consensus">
      <div className="lm-lab__panel-actions">
        <p>
          Agree, disagree, or abstain — reject opens follow-up tasks; revise restarts the vote.
        </p>
        <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" onClick={onStart}>
          New decision
        </button>
      </div>
      <ul className="lm-lab__decision-list">
        {items.map((decision) => {
          const tally = decisionApprovals(decision);
          const myVote = decision.votes.find((v) => v.member === CURRENT_USER);
          return (
            <li key={decision.id}>
              <header>
                <div>
                  <strong>{decision.title}</strong>
                  <p>{decision.proposal}</p>
                  {decision.findingIds?.length ? (
                    <small>{decision.findingIds.length} linked findings</small>
                  ) : null}
                </div>
                <span
                  className={[
                    'lm-pill',
                    decision.status === 'approved'
                      ? 'lm-pill--live'
                      : decision.status === 'rejected'
                        ? 'lm-pill--danger'
                        : decision.status === 'superseded'
                          ? 'lm-pill--draft'
                          : 'lm-pill--watch',
                  ].join(' ')}
                >
                  {decision.status}
                </span>
              </header>
              <div className="lm-lab__vote-meta">
                <span>
                  {tally.approve}/{decision.threshold} approves · {tally.cast}/{tally.total}{' '}
                  cast
                  {tally.abstain ? ` · ${tally.abstain} abstain` : ''}
                </span>
              </div>
              <ul className="lm-lab__voters">
                {decision.votes.map((vote) => (
                  <li key={vote.member} className={vote.choice ? `is-${vote.choice}` : undefined}>
                    <strong>{vote.member}</strong>
                    <small>{vote.role}</small>
                    <em>{vote.choice ?? 'pending'}</em>
                  </li>
                ))}
              </ul>
              <div className="lm-lab__card-side">
                {decision.status === 'voting' ? (
                  <>
                    <button
                      type="button"
                      className="lm-btn lm-btn--primary lm-btn--compact"
                      disabled={myVote?.choice === 'approve'}
                      onClick={() => onVote(decision.id, 'approve')}
                    >
                      <Check size={14} strokeWidth={2} />
                      Approve
                    </button>
                    <button
                      type="button"
                      className="lm-btn lm-btn--ghost lm-btn--compact"
                      disabled={myVote?.choice === 'reject'}
                      onClick={() => onVote(decision.id, 'reject')}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="lm-btn lm-btn--ghost lm-btn--compact"
                      disabled={myVote?.choice === 'abstain'}
                      onClick={() => onVote(decision.id, 'abstain')}
                    >
                      Abstain
                    </button>
                    {myVote?.choice != null && tally.approve < decision.threshold ? (
                      <button
                        type="button"
                        className="lm-btn lm-btn--ghost lm-btn--compact"
                        onClick={() => onCollectVotes(decision.id)}
                      >
                        Collect desk votes
                      </button>
                    ) : null}
                  </>
                ) : null}
                {decision.status === 'approved' ? (
                  <button
                    type="button"
                    className="lm-btn lm-btn--primary lm-btn--compact"
                    onClick={() => onCreateMultisig(decision)}
                  >
                    Open multisig
                    <ArrowRight size={14} strokeWidth={1.75} />
                  </button>
                ) : null}
                {decision.status === 'rejected' ? (
                  <>
                    <button
                      type="button"
                      className="lm-btn lm-btn--primary lm-btn--compact"
                      onClick={() => onRejectFollowUp(decision.id)}
                    >
                      Open follow-up tasks
                    </button>
                    <button
                      type="button"
                      className="lm-btn lm-btn--ghost lm-btn--compact"
                      onClick={() => onRevise(decision.id)}
                    >
                      Revise &amp; revote
                    </button>
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MultisigPane({
  items,
  decisions,
  onStart,
  onSign,
  onCollectSignatures,
  onExecute,
  onCancel,
  onOpenRequestbook,
}: {
  items: MultisigProposal[];
  decisions: ConsensusDecision[];
  onStart: () => void;
  onSign: (id: string) => void;
  onCollectSignatures: (id: string) => void;
  onExecute: (id: string) => void;
  onCancel: (id: string) => void;
  onOpenRequestbook: () => void;
}) {
  if (items.length === 0) {
    return (
      <EmptyGuide
        tone="accent"
        icon={ShieldCheck}
        title="No multisigs"
        actions={[
          { label: 'Create multisig', onClick: onStart, primary: true },
          { label: 'Requestbook', onClick: onOpenRequestbook },
        ]}
      />
    );
  }

  return (
    <div className="lm-lab__panel-stack" data-lm-tour="lab-multisig">
      <div className="lm-lab__panel-actions">
        <p>
          Sign only after approved consensus. Execute is blocked while critical findings remain
          open.
        </p>
        <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" onClick={onStart}>
          New multisig
        </button>
      </div>
      <ul className="lm-lab__decision-list">
        {items.map((item) => {
          const progress = multisigProgress(item);
          const mine = item.signatures.find((s) => s.member === CURRENT_USER);
          const linked = item.decisionId
            ? decisions.find((d) => d.id === item.decisionId)
            : undefined;
          return (
            <li key={item.id}>
              <header>
                <div>
                  <strong>{item.title}</strong>
                  <p>
                    {multisigKindLabel(item.kind)} — {item.detail}
                  </p>
                  {linked ? (
                    <small>
                      Linked decision: {linked.title} ({linked.status})
                    </small>
                  ) : null}
                </div>
                <span
                  className={[
                    'lm-pill',
                    item.status === 'executed'
                      ? 'lm-pill--live'
                      : item.status === 'cancelled'
                        ? 'lm-pill--danger'
                        : item.status === 'ready'
                          ? 'lm-pill--watch'
                          : 'lm-pill--draft',
                  ].join(' ')}
                >
                  {item.status}
                </span>
              </header>
              <div className="lm-lab__vote-meta">
                <span>
                  {progress.signed}/{progress.required} signatures required · {progress.total}{' '}
                  parties
                </span>
                <div className="lm-lab__sig-bar">
                  <i
                    style={{
                      width: `${Math.min(100, (progress.signed / Math.max(1, progress.required)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
              <ul className="lm-lab__voters">
                {item.signatures.map((sig) => (
                  <li key={sig.member} className={sig.signed ? 'is-approve' : undefined}>
                    <strong>{sig.member}</strong>
                    <small>{sig.role}</small>
                    <em>{sig.signed ? 'signed' : 'awaiting'}</em>
                  </li>
                ))}
              </ul>
              <div className="lm-lab__card-side">
                {item.status === 'collecting' && !mine?.signed ? (
                  <button
                    type="button"
                    className="lm-btn lm-btn--primary lm-btn--compact"
                    onClick={() => onSign(item.id)}
                  >
                    <PenLine size={14} strokeWidth={1.75} />
                    Sign as {CURRENT_USER.split(' ')[0]}
                  </button>
                ) : null}
                {item.status === 'collecting' && mine?.signed ? (
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={() => onCollectSignatures(item.id)}
                  >
                    Collect remaining signatures
                  </button>
                ) : null}
                {item.status === 'collecting' || item.status === 'ready' ? (
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={() => onCancel(item.id)}
                  >
                    Cancel
                  </button>
                ) : null}
                {item.status === 'ready' ? (
                  <button
                    type="button"
                    className="lm-btn lm-btn--primary lm-btn--compact"
                    data-lm-tour="lab-execute"
                    onClick={() => onExecute(item.id)}
                  >
                    Execute → Requestbook
                    <ArrowRight size={14} strokeWidth={1.75} />
                  </button>
                ) : null}
                {item.status === 'executed' ? (
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={onOpenRequestbook}
                  >
                    Open Requestbook
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
