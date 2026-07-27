import {
  bookImbalance,
  liquidityEfficiency,
  spreadCents,
} from '../liquidity/analytics';
import type { SyncedMarket } from '../markets/types';
import type {
  ConsensusDecision,
  EvidencePack,
  HealthGrade,
  LabFinding,
  LabIssue,
  LabReport,
  LabReportComment,
  LabState,
  LabTask,
  MarketSurveillance,
  MultisigKind,
  MultisigProposal,
  ProcurementBrief,
  ReportStatus,
  TaskStatus,
} from './types';

export const LAB_STORAGE_KEY = 'opfico.lm.lab.v2';

export const LAB_MEMBERS = [
  { name: 'Asha Menon', role: 'Workspace Owner' },
  { name: 'Jonah Reed', role: 'Operator' },
  { name: 'Priya Shah', role: 'Approver' },
  { name: 'Luis Ortega', role: 'Analyst' },
] as const;

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
}

export function emptyLabState(): LabState {
  return {
    surveillance: [],
    findings: [],
    packs: [],
    reports: [],
    tasks: [],
    decisions: [],
    multisigs: [],
  };
}

export function loadLab(): LabState {
  try {
    const raw =
      window.localStorage.getItem(LAB_STORAGE_KEY) ??
      window.localStorage.getItem('opfico.lm.lab.v1');
    if (!raw) return seedLabState();
    const parsed = JSON.parse(raw) as Partial<LabState>;
    return {
      surveillance: Array.isArray(parsed.surveillance) ? parsed.surveillance : [],
      findings: Array.isArray(parsed.findings) ? parsed.findings : [],
      packs: Array.isArray(parsed.packs) ? parsed.packs : [],
      reports: Array.isArray(parsed.reports)
        ? parsed.reports.map((r) => ({
            ...r,
            comments: Array.isArray(r.comments) ? r.comments : [],
          }))
        : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      decisions: Array.isArray(parsed.decisions)
        ? parsed.decisions.map((d) => ({
            ...d,
            findingIds: Array.isArray(d.findingIds) ? d.findingIds : [],
          }))
        : [],
      multisigs: Array.isArray(parsed.multisigs) ? parsed.multisigs : [],
    };
  } catch {
    return seedLabState();
  }
}

export function persistLab(state: LabState) {
  try {
    window.localStorage.setItem(LAB_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function gradeFromScore(score: number): HealthGrade {
  if (score >= 80) return 'healthy';
  if (score >= 55) return 'watch';
  if (score > 0) return 'critical';
  return 'unknown';
}

export function gradePill(grade: HealthGrade) {
  if (grade === 'healthy') return 'lm-pill--live';
  if (grade === 'watch') return 'lm-pill--watch';
  if (grade === 'critical') return 'lm-pill--danger';
  return 'lm-pill--draft';
}

export function reportStatusPill(status: ReportStatus) {
  if (status === 'published') return 'lm-pill--live';
  if (status === 'in_review') return 'lm-pill--watch';
  if (status === 'archived') return 'lm-pill--draft';
  return 'lm-pill--draft';
}

export function taskStatusPill(status: TaskStatus) {
  if (status === 'done') return 'lm-pill--live';
  if (status === 'blocked') return 'lm-pill--danger';
  if (status === 'in_progress') return 'lm-pill--watch';
  return 'lm-pill--draft';
}

export function findingStatusPill(status: LabFinding['status']) {
  if (status === 'resolved' || status === 'accepted') return 'lm-pill--live';
  if (status === 'waived') return 'lm-pill--draft';
  return 'lm-pill--watch';
}

export function decisionApprovals(decision: ConsensusDecision) {
  const approve = decision.votes.filter((v) => v.choice === 'approve').length;
  const reject = decision.votes.filter((v) => v.choice === 'reject').length;
  const abstain = decision.votes.filter((v) => v.choice === 'abstain').length;
  const cast = decision.votes.filter((v) => v.choice != null).length;
  return { approve, reject, abstain, cast, total: decision.votes.length };
}

export function multisigProgress(item: MultisigProposal) {
  const signed = item.signatures.filter((s) => s.signed).length;
  return { signed, required: item.required, total: item.signatures.length };
}

export function multisigKindLabel(kind: MultisigKind) {
  switch (kind) {
    case 'procure-campaign':
      return 'Procure campaign';
    case 'procure-broadcast':
      return 'Procure broadcast';
    case 'budget':
      return 'Budget release';
    case 'pause-router':
      return 'Pause router';
    case 'policy-change':
      return 'Policy change';
    default:
      return kind;
  }
}

function buildIssuesFromMarket(market: SyncedMarket): LabIssue[] {
  const issues: LabIssue[] = [];
  const cents = spreadCents(market);
  const imbalance = Math.abs(bookImbalance(market));
  const depth = market.liquidityUsd;
  const bids = market.orderbook?.bids.length ?? 0;
  const asks = market.orderbook?.asks.length ?? 0;

  if (depth < 120_000) {
    issues.push({
      id: uid('iss'),
      title: 'Depth below desk SLA',
      severity: depth < 60_000 ? 'critical' : 'high',
      detail: `Standing depth ${Math.round(depth).toLocaleString()} USD — recommend RFQ or directed invite before open broadcast.`,
    });
  }
  if (cents != null && cents >= 3.5) {
    issues.push({
      id: uid('iss'),
      title: 'Spread drift above target',
      severity: cents >= 5.5 ? 'critical' : 'watch',
      detail: `Observed ${cents.toFixed(1)}¢ vs ≤3.0¢ campaign max — adverse selection risk if you buy network liquidity cold.`,
    });
  }
  if (imbalance >= 0.35) {
    issues.push({
      id: uid('iss'),
      title: 'Book imbalance',
      severity: imbalance >= 0.5 ? 'high' : 'watch',
      detail: `Bid/ask notional skew ${(imbalance * 100).toFixed(0)}% — procurement should bias the thin side.`,
    });
  }
  if (bids + asks < 4) {
    issues.push({
      id: uid('iss'),
      title: 'Thin ladder',
      severity: 'high',
      detail: `Only ${bids + asks} visible levels — hybrid procurement preferred over open broadcast.`,
    });
  }
  if (market.status !== 'open') {
    issues.push({
      id: uid('iss'),
      title: 'Market not open',
      severity: 'critical',
      detail: `Status is ${market.status} — do not authorize spend until the book is live.`,
    });
  }
  return issues;
}

/** Derive surveillance from live synced market — not random theater. */
export function createSurveillanceFromMarket(
  market: SyncedMarket,
  analyst = 'Luis Ortega',
): MarketSurveillance {
  const cents = spreadCents(market) ?? 4;
  const depth = market.liquidityUsd;
  const efficiency = liquidityEfficiency(market.volume24h, depth);
  const imbalance = Math.abs(bookImbalance(market));

  let liquidityScore = 42;
  if (depth > 1_500_000) liquidityScore += 40;
  else if (depth > 500_000) liquidityScore += 28;
  else if (depth > 200_000) liquidityScore += 16;
  else if (depth < 80_000) liquidityScore -= 18;

  let qualityScore = 50;
  if (cents <= 1.5) qualityScore += 28;
  else if (cents <= 3) qualityScore += 14;
  else if (cents >= 5) qualityScore -= 22;
  if (imbalance < 0.12) qualityScore += 10;
  else if (imbalance > 0.4) qualityScore -= 14;
  if (efficiency >= 1.2) qualityScore += 8;

  liquidityScore = Math.max(8, Math.min(99, Math.round(liquidityScore)));
  qualityScore = Math.max(8, Math.min(99, Math.round(qualityScore)));
  const healthScore = Math.round((liquidityScore + qualityScore) / 2);
  const grade = gradeFromScore(healthScore);
  const issues = buildIssuesFromMarket(market);

  return {
    id: uid('surv'),
    marketId: market.id,
    marketTitle: market.title,
    category: market.category,
    liquidityScore,
    qualityScore,
    healthScore,
    grade,
    spreadBps: Math.round(cents * 100),
    depthUsd: depth,
    issues,
    updatedAt: new Date().toISOString(),
    analyst,
  };
}

/** @deprecated prefer createSurveillanceFromMarket */
export function createSurveillance(input: {
  marketId: string;
  marketTitle: string;
  category: string;
  analyst?: string;
}): MarketSurveillance {
  const stub: SyncedMarket = {
    id: input.marketId,
    slug: input.marketId,
    title: input.marketTitle,
    eventTitle: input.marketTitle,
    description: '',
    status: 'open',
    conditionId: '',
    outcomes: [],
    resolution: null,
    quote: { bid: 0.48, ask: 0.52, mid: 0.5, last: 0.5, change24h: 0, ts: new Date().toISOString() },
    orderbook: {
      bids: [
        { price: 0.48, size: 1200, orders: 2 },
        { price: 0.47, size: 800, orders: 1 },
      ],
      asks: [
        { price: 0.52, size: 1100, orders: 2 },
        { price: 0.53, size: 900, orders: 1 },
      ],
      ts: new Date().toISOString(),
    },
    lastTrade: null,
    routerId: '',
    routerName: '',
    category: input.category,
    subcategory: '',
    venue: '',
    tags: [],
    endDate: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    syncedAt: new Date().toISOString(),
    volume24h: 180_000,
    volumeTotal: 180_000,
    openInterest: 0,
    liquidityUsd: 220_000,
    tradeCount24h: 40,
    feeBps: 0,
    tickSize: 0.01,
    minSize: 1,
    oracle: '',
    resolutionSource: '',
  };
  const scan = createSurveillanceFromMarket(stub, input.analyst);
  return { ...scan, marketId: input.marketId, marketTitle: input.marketTitle, category: input.category };
}

export function promoteFinding(
  scan: MarketSurveillance,
  issue: LabIssue,
): LabFinding {
  const now = new Date().toISOString();
  return {
    id: uid('find'),
    surveillanceId: scan.id,
    marketId: scan.marketId,
    marketTitle: scan.marketTitle,
    title: issue.title,
    severity: issue.severity,
    detail: issue.detail,
    status: 'open',
    createdAt: now,
    updatedAt: now,
  };
}

export function waiveFinding(finding: LabFinding, note: string): LabFinding {
  return {
    ...finding,
    status: 'waived',
    waiveNote: note.trim() || 'Waived by desk',
    updatedAt: new Date().toISOString(),
  };
}

export function resolveFinding(finding: LabFinding): LabFinding {
  return { ...finding, status: 'resolved', updatedAt: new Date().toISOString() };
}

export function acceptFinding(finding: LabFinding): LabFinding {
  return { ...finding, status: 'accepted', updatedAt: new Date().toISOString() };
}

export function createEvidencePack(input: {
  title: string;
  summary?: string;
  marketIds?: string[];
  surveillanceIds?: string[];
  findingIds?: string[];
  reportIds?: string[];
  providerIds?: string[];
}): EvidencePack {
  const now = new Date().toISOString();
  return {
    id: uid('pack'),
    title: input.title.trim() || 'Pre-procurement evidence pack',
    status: 'assembling',
    marketIds: input.marketIds ?? [],
    surveillanceIds: input.surveillanceIds ?? [],
    findingIds: input.findingIds ?? [],
    reportIds: input.reportIds ?? [],
    providerIds: input.providerIds ?? [],
    summary: input.summary?.trim() ?? '',
    createdAt: now,
    updatedAt: now,
  };
}

export function markPackReady(pack: EvidencePack): EvidencePack {
  return { ...pack, status: 'ready', updatedAt: new Date().toISOString() };
}

export function openCriticalFindings(state: LabState) {
  return state.findings.filter(
    (f) =>
      f.status === 'open' &&
      (f.severity === 'critical' || f.severity === 'high'),
  );
}

export function createReport(input: {
  title: string;
  summary: string;
  marketIds: string[];
  author?: string;
  collaborators?: string[];
  publish?: boolean;
  status?: ReportStatus;
}): LabReport {
  const now = new Date().toISOString();
  const status: ReportStatus = input.status
    ? input.status
    : input.publish
      ? 'published'
      : 'draft';
  return {
    id: uid('rep'),
    title: input.title.trim() || 'Untitled report',
    summary: input.summary.trim(),
    status,
    marketIds: input.marketIds,
    author: input.author ?? 'Luis Ortega',
    collaborators: input.collaborators ?? ['Asha Menon', 'Priya Shah'],
    comments: [],
    createdAt: now,
    updatedAt: now,
    publishedAt: status === 'published' ? now : undefined,
  };
}

export function setReportStatus(report: LabReport, status: ReportStatus): LabReport {
  const now = new Date().toISOString();
  return {
    ...report,
    status,
    updatedAt: now,
    publishedAt: status === 'published' ? now : report.publishedAt,
  };
}

export function addReportComment(
  report: LabReport,
  author: string,
  body: string,
): LabReport {
  const comment: LabReportComment = {
    id: uid('cmt'),
    author,
    body: body.trim(),
    at: new Date().toISOString(),
  };
  return {
    ...report,
    comments: [...report.comments, comment],
    updatedAt: comment.at,
  };
}

export function createTask(input: {
  title: string;
  detail: string;
  assignee: string;
  dueLabel?: string;
  relatedDecisionId?: string;
  relatedFindingId?: string;
  status?: TaskStatus;
}): LabTask {
  return {
    id: uid('task'),
    title: input.title.trim() || 'Untitled task',
    detail: input.detail.trim(),
    assignee: input.assignee,
    status: input.status ?? 'todo',
    relatedDecisionId: input.relatedDecisionId,
    relatedFindingId: input.relatedFindingId,
    dueLabel: input.dueLabel ?? 'This week',
    createdAt: new Date().toISOString(),
  };
}

export function createDecision(input: {
  title: string;
  proposal: string;
  threshold?: number;
  linkedMarketIds?: string[];
  packId?: string;
  findingIds?: string[];
}): ConsensusDecision {
  const now = new Date().toISOString();
  return {
    id: uid('dec'),
    title: input.title.trim() || 'Untitled decision',
    proposal: input.proposal.trim(),
    status: 'voting',
    threshold: input.threshold ?? 2,
    votes: LAB_MEMBERS.map((m) => ({
      member: m.name,
      role: m.role,
      choice: null,
    })),
    linkedMarketIds: input.linkedMarketIds ?? [],
    packId: input.packId,
    findingIds: input.findingIds ?? [],
    createdAt: now,
    updatedAt: now,
  };
}

export function createMultisig(input: {
  title: string;
  kind: MultisigKind;
  detail: string;
  required?: number;
  decisionId?: string;
  packId?: string;
}): MultisigProposal {
  const now = new Date().toISOString();
  const required = input.required ?? 2;
  return {
    id: uid('msig'),
    title: input.title.trim() || 'Untitled multisig',
    kind: input.kind,
    detail: input.detail.trim(),
    status: 'collecting',
    required,
    signatures: LAB_MEMBERS.slice(0, 4).map((m) => ({
      member: m.name,
      role: m.role,
      signed: false,
    })),
    decisionId: input.decisionId,
    packId: input.packId,
    createdAt: now,
    updatedAt: now,
  };
}

export function collectDeskApprovals(
  decision: ConsensusDecision,
  actingMember: string,
): ConsensusDecision {
  const now = new Date().toISOString();
  const votes = decision.votes.map((vote) => {
    if (vote.choice != null) return vote;
    if (vote.member === actingMember) return vote;
    return {
      ...vote,
      choice: 'approve' as const,
      at: now,
      note: 'Collected via desk quorum relay',
    };
  });
  const approve = votes.filter((v) => v.choice === 'approve').length;
  const reject = votes.filter((v) => v.choice === 'reject').length;
  let status = decision.status;
  if (approve >= decision.threshold) status = 'approved';
  else if (reject > decision.votes.length - decision.threshold) status = 'rejected';
  else status = 'voting';
  return { ...decision, votes, status, updatedAt: now };
}

export function collectDeskSignatures(
  item: MultisigProposal,
  actingMember: string,
): MultisigProposal {
  const now = new Date().toISOString();
  const signatures = item.signatures.map((sig) => {
    if (sig.signed) return sig;
    if (sig.member === actingMember) return sig;
    return { ...sig, signed: true, at: now };
  });
  const signed = signatures.filter((s) => s.signed).length;
  return {
    ...item,
    signatures,
    status: signed >= item.required ? 'ready' : 'collecting',
    updatedAt: now,
  };
}

export function cancelMultisig(item: MultisigProposal): MultisigProposal {
  return { ...item, status: 'cancelled', updatedAt: new Date().toISOString() };
}

/** Reject closes the vote; spawn follow-up work via caller. */
export function markDecisionRejected(decision: ConsensusDecision): ConsensusDecision {
  return { ...decision, status: 'rejected', updatedAt: new Date().toISOString() };
}

/** Supersede old decision and open a revised vote. */
export function reviseDecision(
  previous: ConsensusDecision,
  patch?: { title?: string; proposal?: string },
): { previous: ConsensusDecision; next: ConsensusDecision } {
  const next = createDecision({
    title: patch?.title ?? `Revise: ${previous.title}`,
    proposal:
      patch?.proposal ??
      `${previous.proposal}\n\n— Revised after reject. Address prior objections before spend.`,
    linkedMarketIds: previous.linkedMarketIds,
    packId: previous.packId,
    findingIds: previous.findingIds,
    threshold: previous.threshold,
  });
  next.supersedesId = previous.id;
  return {
    previous: { ...previous, status: 'superseded', updatedAt: new Date().toISOString() },
    next,
  };
}

export function tasksFromRejectedDecision(decision: ConsensusDecision): LabTask[] {
  const dissenters = decision.votes.filter((v) => v.choice === 'reject');
  return [
    createTask({
      title: `Address reject on “${decision.title}”`,
      detail:
        dissenters.length > 0
          ? `Rejected by ${dissenters.map((d) => d.member).join(', ')}. Revise evidence pack and re-open consensus.`
          : 'Decision rejected — revise proposal and evidence before re-voting.',
      assignee: 'Jonah Reed',
      dueLabel: 'Today',
      relatedDecisionId: decision.id,
      status: 'blocked',
    }),
  ];
}

export function buildProcurementBrief(
  state: LabState,
  multisigId: string,
  excludedProviderIds: string[] = [],
): ProcurementBrief | null {
  const item = state.multisigs.find((m) => m.id === multisigId);
  if (!item) return null;
  const decision = item.decisionId
    ? state.decisions.find((d) => d.id === item.decisionId)
    : undefined;
  const pack = item.packId
    ? state.packs.find((p) => p.id === item.packId)
    : state.packs.find((p) => p.decisionId === decision?.id);
  const marketIds =
    decision?.linkedMarketIds?.length
      ? decision.linkedMarketIds
      : pack?.marketIds?.length
        ? pack.marketIds
        : state.surveillance.slice(0, 2).map((s) => s.marketId);
  const openFindings = openCriticalFindings(state).filter((f) =>
    marketIds.includes(f.marketId),
  );
  const waivers = state.findings
    .filter((f) => f.status === 'waived' && marketIds.includes(f.marketId))
    .map((f) => f.waiveNote || f.title);
  const published = state.reports.find(
    (r) => r.status === 'published' && r.marketIds.some((id) => marketIds.includes(id)),
  );
  const intent =
    item.kind === 'procure-broadcast' ? ('broadcast' as const) : ('campaign' as const);
  const hasThin = openFindings.some(
    (f) => f.title.toLowerCase().includes('depth') || f.title.toLowerCase().includes('thin'),
  );
  const recommendedProcurement = hasThin
    ? ('rfq' as const)
    : openFindings.length > 0
      ? ('hybrid' as const)
      : ('open-broadcast' as const);

  return {
    packId: pack?.id,
    decisionId: decision?.id ?? '',
    multisigId: item.id,
    title: item.title,
    summary:
      pack?.summary ||
      decision?.proposal ||
      'Lab-authorized procurement after surveillance, consensus, and multisig.',
    marketIds,
    recommendedProcurement,
    recommendedNotional: intent === 'campaign' ? 250_000 : 50_000,
    intent,
    findingIds: [
      ...(decision?.findingIds ?? []),
      ...openFindings.map((f) => f.id),
    ].filter((id, i, arr) => arr.indexOf(id) === i),
    reportId: published?.id,
    excludedProviderIds,
    waivers,
  };
}

export function formatBriefNotes(brief: ProcurementBrief): string {
  const lines = [
    `Lab authorization: ${brief.title}`,
    brief.decisionId ? `Decision: ${brief.decisionId}` : null,
    brief.multisigId ? `Multisig: ${brief.multisigId}` : null,
    `Recommended mode: ${brief.recommendedProcurement}`,
    brief.summary,
    brief.waivers.length ? `Waivers: ${brief.waivers.join('; ')}` : null,
    brief.excludedProviderIds.length
      ? `Excluded providers: ${brief.excludedProviderIds.join(', ')}`
      : null,
  ].filter(Boolean);
  return lines.join('\n');
}

export function formatUsd(value: number) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function seedLabState(): LabState {
  const now = new Date().toISOString();
  const survA = createSurveillance({
    marketId: 'mkt_elec',
    marketTitle: 'Will the Democratic nominee win the 2028 US presidential election?',
    category: 'Politics',
  });
  const survB = createSurveillance({
    marketId: 'mkt_fed',
    marketTitle: 'Will the Fed hold the federal funds rate through the September 2026 FOMC?',
    category: 'Macro',
  });

  const findings = survA.issues.slice(0, 2).map((issue) => promoteFinding(survA, issue));
  const pack = createEvidencePack({
    title: 'Macro + Politics pre-spend pack',
    summary:
      'Scans on election + Fed path. Thin No-side depth flagged — RFQ/hybrid recommended before open broadcast.',
    marketIds: [survA.marketId, survB.marketId],
    surveillanceIds: [survA.id, survB.id],
    findingIds: findings.map((f) => f.id),
  });

  const decision = createDecision({
    title: 'Approve Macro depth campaign',
    proposal:
      'Proceed to Requestbook with hybrid procurement on Fed + CPI after Lab sign-off. Election No-side stays directed-invite only until depth SLA clears.',
    linkedMarketIds: ['mkt_fed', 'mkt_cpi'],
    packId: pack.id,
    findingIds: findings.map((f) => f.id),
    threshold: 2,
  });
  decision.votes = decision.votes.map((v) =>
    v.member === 'Luis Ortega'
      ? { ...v, choice: 'approve', at: now, note: 'Health adequate for RFQ-first hybrid.' }
      : v,
  );

  const multisig = createMultisig({
    title: 'Initiate Macro depth campaign',
    kind: 'procure-campaign',
    detail: 'Requires desk quorum signatures before Requestbook launch.',
    required: 2,
    decisionId: decision.id,
    packId: pack.id,
  });
  multisig.signatures = multisig.signatures.map((s) =>
    s.member === 'Luis Ortega' ? { ...s, signed: true, at: now } : s,
  );

  const report = createReport({
    title: 'Politics liquidity week — pre-procurement brief',
    summary:
      'Election market depth adequate on Yes; No side thin. Recommend directed invite before open broadcast.',
    marketIds: ['mkt_elec'],
    publish: true,
  });

  return {
    surveillance: [survA, survB],
    findings,
    packs: [pack],
    reports: [report],
    tasks: [
      createTask({
        title: 'Review election No-side depth',
        detail: 'Confirm whether directed invite list covers three desks.',
        assignee: 'Jonah Reed',
        dueLabel: 'Today',
        relatedFindingId: findings[0]?.id,
      }),
      createTask({
        title: 'Collect Priya vote on Macro campaign',
        detail: 'Consensus threshold is 2 — one approve already cast.',
        assignee: 'Asha Menon',
        dueLabel: 'Tomorrow',
        relatedDecisionId: decision.id,
      }),
    ],
    decisions: [decision],
    multisigs: [multisig],
  };
}
