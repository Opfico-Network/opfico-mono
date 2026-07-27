import { useMemo, useState, useEffect } from 'react';
import {
  formatContractType,
  formatUsd,
  inferPathway,
  isInvited,
  marketContractType,
  pathwayMeta,
} from '@opfico/liquidity-domain';
import {
  Flame,
  Gauge,
  Lock,
  Radar,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import { ColHead, Eyebrow } from '../components/desk/BoardPrimitives';
import { DeskPager, usePagination } from '../components/desk/DeskPager';
import { EmptyGuide } from '../components/desk/EmptyGuide';
import { InspectSplit } from '../components/desk/InspectSplit';
import { PathwayLauncher } from '../components/desk/PathwayLauncher';
import { StatusProgress } from '../components/desk/StatusPrimitives';
import { useDesk } from '../domain/DeskContext';
import {
  computeMakerAwareness,
  EDGE_TAG_LABEL,
  estimateEarnUsd,
  type EdgeTag,
  type ScoredOpportunity,
} from '../live/makerAwareness';
import { useNetworkPulse } from '../live/NetworkPulseContext';
import { MANAGER_APP_URL } from '../urls';
import { PathwayThumb, CategoryThumb } from '../visuals/thumbs';

type ExploreLane = 'explore' | 'for-you' | 'hottest' | 'earn';
type SortKey = 'edge' | 'earn' | 'capital' | 'room' | 'heat';
type CapitalBand = 'all' | 'starter' | 'desk' | 'agency';
type SignalFilter = 'all' | EdgeTag;

const LANES: { id: ExploreLane; label: string; hint: string }[] = [
  { id: 'explore', label: 'Explore', hint: 'Full book' },
  { id: 'for-you', label: 'For you', hint: 'Fit + ports' },
  { id: 'hottest', label: 'Hottest', hint: 'Flow heat' },
  { id: 'earn', label: 'Earn', hint: 'Est. USD' },
];

const SORTS: { id: SortKey; label: string }[] = [
  { id: 'edge', label: 'Best edge' },
  { id: 'earn', label: 'Highest earn' },
  { id: 'capital', label: 'Largest demand' },
  { id: 'room', label: 'Most fill room' },
  { id: 'heat', label: 'Hottest flow' },
];

const SIGNALS: { id: SignalFilter; label: string }[] = [
  { id: 'all', label: 'All signals' },
  { id: 'invite', label: 'Invites' },
  { id: 'thin', label: 'Thin books' },
  { id: 'rebate', label: 'High earn' },
  { id: 'hot', label: 'Hot flow' },
  { id: 'room', label: 'Early room' },
  { id: 'fit', label: 'Capital fit' },
];

const BANDS: { id: CapitalBand; label: string }[] = [
  { id: 'all', label: 'Any size' },
  { id: 'starter', label: 'Starter · <$25k' },
  { id: 'desk', label: 'Desk · $25–100k' },
  { id: 'agency', label: 'Agency · $100k+' },
];

function inBand(capitalUsd: number, band: CapitalBand) {
  if (band === 'starter') return capitalUsd < 25_000;
  if (band === 'desk') return capitalUsd >= 25_000 && capitalUsd < 100_000;
  if (band === 'agency') return capitalUsd >= 100_000;
  return true;
}

function sortRows(rows: ScoredOpportunity[], sort: SortKey) {
  const copy = [...rows];
  copy.sort((a, b) => {
    if (sort === 'earn') return b.earnEstUsd - a.earnEstUsd;
    if (sort === 'capital') return b.offer.capitalUsd - a.offer.capitalUsd;
    if (sort === 'room') return a.offer.fillPct - b.offer.fillPct;
    if (sort === 'heat') return b.heat - a.heat;
    return b.score - a.score;
  });
  return copy;
}

export function MakerbookView() {
  const {
    offers,
    selectedOfferId,
    setSelectedOfferId,
    openCommitWizard,
    openExecTerminal,
    setActiveNav,
    state,
    makerPathwayFilter: pathway,
    setMakerPathwayFilter: setPathway,
  } = useDesk();
  const { tick } = useNetworkPulse();
  const [query, setQuery] = useState('');
  const [venueId, setVenueId] = useState<string>('all');
  const [category, setCategory] = useState<string>('all');
  const [lane, setLane] = useState<ExploreLane>('explore');
  const [sort, setSort] = useState<SortKey>('edge');
  const [signal, setSignal] = useState<SignalFilter>('all');
  const [band, setBand] = useState<CapitalBand>('all');
  const [contract, setContract] = useState<string>('all');

  const connectedPorts = useMemo(
    () => state.ports.filter((p) => p.status === 'connected'),
    [state.ports],
  );

  const familiarVenueIds = useMemo(() => {
    const set = new Set<string>();
    for (const p of state.positions) {
      if (p.status !== 'closed' && p.venueId) set.add(p.venueId);
    }
    for (const port of connectedPorts) set.add(port.id);
    return set;
  }, [state.positions, connectedPorts]);

  const connectedVenueIds = useMemo(
    () => new Set(connectedPorts.map((p) => p.id)),
    [connectedPorts],
  );

  const awareness = useMemo(
    () =>
      computeMakerAwareness(offers, {
        availableUsd: state.wallet.availableUsd,
        connectedVenueIds,
        providerId: state.provider.id,
        familiarVenueIds,
        tick,
      }),
    [
      offers,
      state.wallet.availableUsd,
      connectedVenueIds,
      state.provider.id,
      familiarVenueIds,
      tick,
    ],
  );

  const scoreById = useMemo(() => {
    const map = new Map<string, ScoredOpportunity>();
    for (const row of awareness.opportunities) map.set(row.offer.requestId, row);
    return map;
  }, [awareness.opportunities]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const o of offers) {
      for (const m of o.markets) set.add(m.category);
    }
    return [...set].sort();
  }, [offers]);

  const contracts = useMemo(() => {
    const set = new Set<string>();
    for (const o of offers) {
      for (const m of o.markets) set.add(formatContractType(marketContractType(m)));
    }
    return [...set].sort();
  }, [offers]);

  const pathwayCounts = useMemo(() => {
    const map: Record<string, number> = { all: offers.length };
    for (const o of offers) {
      const id = inferPathway(o);
      map[id] = (map[id] ?? 0) + 1;
    }
    return map;
  }, [offers]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    let base: ScoredOpportunity[] =
      lane === 'for-you'
        ? awareness.forYou
        : lane === 'hottest'
          ? awareness.hottest
          : lane === 'earn'
            ? awareness.earnLeaders
            : awareness.opportunities;

    // Lane lists are capped — explore uses full scored set; also include locked for explore catalog.
    if (lane === 'explore') {
      const scoredIds = new Set(base.map((r) => r.offer.requestId));
      const extras = offers
        .filter((o) => !scoredIds.has(o.requestId))
        .map((o) => scoreById.get(o.requestId) ?? {
          offer: o,
          score: 0,
          edgeBps: 0,
          earnEstUsd: 0,
          fitPct: 0,
          why: 'Upcoming or locked pathway',
          tag: 'fit' as EdgeTag,
          heat: 0,
        });
      base = [...base, ...extras];
    }

    const rows = base.filter((row) => {
      const o = row.offer;
      const path = inferPathway(o);
      if (pathway !== 'all' && path !== pathway) return false;
      if (venueId !== 'all' && o.venueId !== venueId) return false;
      if (category !== 'all' && !o.markets.some((m) => m.category === category)) return false;
      if (contract !== 'all' && !o.markets.some((m) => formatContractType(marketContractType(m)) === contract))
        return false;
      if (!inBand(o.capitalUsd, band)) return false;
      if (signal !== 'all' && row.tag !== signal) return false;
      if (!q) return true;
      const meta = pathwayMeta(path);
      return (
        o.title.toLowerCase().includes(q) ||
        o.venueName.toLowerCase().includes(q) ||
        path.toLowerCase().includes(q) ||
        meta.label.toLowerCase().includes(q) ||
        EDGE_TAG_LABEL[row.tag].toLowerCase().includes(q) ||
        o.markets.some(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.category.toLowerCase().includes(q) ||
            (m.subcategory ?? '').toLowerCase().includes(q),
        )
      );
    });

    return sortRows(rows, sort);
  }, [
    awareness,
    lane,
    offers,
    scoreById,
    pathway,
    venueId,
    category,
    contract,
    band,
    signal,
    query,
    sort,
  ]);

  const filtered = useMemo(() => filteredRows.map((r) => r.offer), [filteredRows]);

  const selected =
    filtered.find((o) => o.requestId === selectedOfferId) ?? filtered[0] ?? null;
  const selectedScore = selected ? scoreById.get(selected.requestId) : undefined;
  const selectedPath = selected ? inferPathway(selected) : null;
  const selectedMeta = selectedPath ? pathwayMeta(selectedPath) : null;
  const locked = Boolean(selected?.pathwayLocked || selectedMeta?.upcoming);
  const selectedEarn = selected
    ? estimateEarnUsd(selected, Math.min(state.wallet.availableUsd, 25_000) || 5_000)
    : 0;

  const filterKey = `${pathway}|${venueId}|${category}|${contract}|${band}|${signal}|${lane}|${sort}|${query}`;
  const pager = usePagination(filtered.length, 12, filterKey);
  const pageItems = pager.slice(filteredRows);

  useEffect(() => {
    if (!selectedOfferId) return;
    const idx = filtered.findIndex((o) => o.requestId === selectedOfferId);
    if (idx < 0) return;
    pager.setPage(Math.floor(idx / pager.pageSize) + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOfferId, filterKey]);

  const openPositionsHere = selected
    ? state.positions.filter((p) => p.offerId === selected.requestId && p.status !== 'closed')
    : [];

  return (
    <div className="pp-view pp-offers" data-protocol-tour="dash-makerbook">
      {!offers.length ? (
        <EmptyGuide
          icon={Target}
          title="Waiting on venue demand"
          description="Makerbook fills for venues you have connected — open CLOB, directed contracts, RFQs, campaigns, co-MM seats, and funds."
          tone="accent"
          actions={[
            {
              label: 'Manage ports',
              primary: true,
              onClick: () => setActiveNav('ports'),
            },
            {
              label: 'Open Manager',
              onClick: () => window.open(MANAGER_APP_URL, '_blank'),
            },
          ]}
        />
      ) : (
        <>
          <header className="lm-command pp-offers__command">
            <div className="pp-command__who">
              <strong className="pp-command__live">
                <em>{filtered.length}</em>
                Earn-ready listings
              </strong>
              <small className="pp-command__meta">
                <span data-numeric>{connectedPorts.length} ports live</span>
                <span aria-hidden="true">·</span>
                <span data-numeric>~{formatUsd(awareness.estEdgeUsd)} edge in view</span>
                <span aria-hidden="true">·</span>
                <span>Pathways, books, categories, signals</span>
              </small>
            </div>
            <label className="pp-search pp-search--command">
              <Search size={14} strokeWidth={1.85} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pathways, venues, markets, signals…"
              />
            </label>
          </header>

          <div className="pp-offers__utility" aria-label="Maker earn utilities">
            <button type="button" className="pp-offers__util" onClick={() => setLane('earn')}>
              <Sparkles size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                <strong data-numeric>{formatUsd(awareness.estEdgeUsd)}</strong>
                <em>Est. edge · top fits</em>
              </span>
            </button>
            <button type="button" className="pp-offers__util" onClick={() => setLane('hottest')}>
              <Flame size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                <strong data-numeric>{awareness.hotMarkets.length}</strong>
                <em>Hot markets to watch</em>
              </span>
            </button>
            <button type="button" className="pp-offers__util" onClick={() => setLane('for-you')}>
              <Radar size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                <strong data-numeric>{awareness.forYou.length}</strong>
                <em>Matched to your desk</em>
              </span>
            </button>
            <button
              type="button"
              className="pp-offers__util"
              onClick={() => setActiveNav('wallet')}
            >
              <Wallet size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                <strong data-numeric>{formatUsd(awareness.deployableUsd)}</strong>
                <em>Deployable capital</em>
              </span>
            </button>
          </div>

          {awareness.hotMarkets.length ? (
            <div className="pp-offers__watch" aria-label="Watch edges">
              <span className="pp-offers__watch-label">
                <TrendingUp size={12} strokeWidth={2} aria-hidden="true" />
                Watch
              </span>
              <ul>
                {awareness.hotMarkets.slice(0, 6).map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOfferId(m.offerId);
                        setLane('hottest');
                      }}
                    >
                      <strong>{m.title}</strong>
                      <em>
                        {m.category} · {m.edgeHintBps} bps
                      </em>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="pp-offers__lanes" role="tablist" aria-label="Exploration lanes">
            {LANES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={lane === item.id}
                className={lane === item.id ? 'is-active' : undefined}
                onClick={() => setLane(item.id)}
              >
                <strong>{item.label}</strong>
                <em>{item.hint}</em>
              </button>
            ))}
          </div>

          <PathwayLauncher
            value={pathway}
            onChange={setPathway}
            counts={pathwayCounts}
          />

          <div className="pp-offers__filters">
            <label className="pp-filter">
              <span>Venue</span>
              <select value={venueId} onChange={(e) => setVenueId(e.target.value)}>
                <option value="all">All ports</option>
                {connectedPorts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.shortName} ({p.openDemand})
                  </option>
                ))}
              </select>
            </label>
            <label className="pp-filter">
              <span>Category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="all">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="pp-filter">
              <span>Contract</span>
              <select value={contract} onChange={(e) => setContract(e.target.value)}>
                <option value="all">All contracts</option>
                {contracts.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="pp-filter">
              <span>Demand size</span>
              <select value={band} onChange={(e) => setBand(e.target.value as CapitalBand)}>
                {BANDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="pp-filter">
              <span>Signal</span>
              <select value={signal} onChange={(e) => setSignal(e.target.value as SignalFilter)}>
                {SIGNALS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="pp-filter">
              <span>Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <InspectSplit
            open={Boolean(selected)}
            className="pp-offers__split"
            main={
              <section className="pp-plane">
                <ColHead
                  title="Listings"
                  meta={`${filtered.length} live · ${lane === 'explore' ? 'full book' : lane}`}
                />
                {!filtered.length ? (
                  <p className="lm-empty-inline">
                    No listings match these exploration filters. Widen venue, signal, or lane.
                  </p>
                ) : (
                  <>
                    <ul className="pp-market-list">
                      {pageItems.map((row) => {
                        const offer = row.offer;
                        const path = inferPathway(offer);
                        const meta = pathwayMeta(path);
                        const invited = isInvited(offer.procurementPlan, state.provider.id);
                        const active = selected?.requestId === offer.requestId;
                        const cats = [...new Set(offer.markets.map((m) => m.category))].slice(
                          0,
                          2,
                        );
                        return (
                          <li key={offer.requestId}>
                            <button
                              type="button"
                              className={['pp-market-row', active ? 'is-active' : '']
                                .filter(Boolean)
                                .join(' ')}
                              data-accent={meta.accent}
                              onClick={() => setSelectedOfferId(offer.requestId)}
                            >
                              <PathwayThumb
                                id={path}
                                size="md"
                                className="pp-market-row__thumb"
                              />
                              <div className="pp-market-row__main">
                                <div className="pp-market-row__tags">
                                  <span className="lm-chip lm-chip--live">{offer.venueName}</span>
                                  <span className="lm-chip pp-market-row__signal" data-tag={row.tag}>
                                    {EDGE_TAG_LABEL[row.tag]}
                                  </span>
                                  {offer.pathwayLocked || meta.upcoming ? (
                                    <span className="lm-chip">Upcoming</span>
                                  ) : null}
                                  {invited ? (
                                    <span className="lm-chip lm-chip--live">Invited</span>
                                  ) : null}
                                </div>
                                <strong className="lm-row-title">{offer.title}</strong>
                                <span className="lm-row-meta">
                                  {cats.join(' · ') || meta.shortLabel} · {offer.markets.length}{' '}
                                  market{offer.markets.length === 1 ? '' : 's'}
                                  {row.edgeBps > 0 ? ` · ${row.edgeBps} bps` : ''}
                                </span>
                              </div>
                              <div className="pp-market-row__side">
                                <strong data-numeric>{formatUsd(offer.capitalUsd)}</strong>
                                <em className="pp-market-row__earn" data-numeric>
                                  ~{formatUsd(row.earnEstUsd)}
                                </em>
                                <StatusProgress value={offer.fillPct} compact tone="info" />
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <DeskPager
                      page={pager.page}
                      pageCount={pager.pageCount}
                      total={pager.total}
                      from={pager.from}
                      to={pager.to}
                      onPage={pager.setPage}
                      onPrev={pager.prev}
                      onNext={pager.next}
                      noun="listings"
                    />
                  </>
                )}
              </section>
            }
            inspect={
              selected && selectedMeta ? (
                <article className="pp-inspect pp-inspect--earn">
                  <div className="pp-inspect__cover">
                    <PathwayThumb id={selectedPath ?? undefined} size="hero" />
                  </div>
                  <header className="pp-inspect__head">
                    <Eyebrow>
                      {selected.venueName} · {selectedMeta.shortLabel}
                      {selectedScore ? ` · ${EDGE_TAG_LABEL[selectedScore.tag]}` : ''}
                    </Eyebrow>
                    <h2 className="lm-row-title">{selected.title}</h2>
                    <p className="pp-muted">
                      {selectedScore?.why ?? selectedMeta.blurb}
                    </p>
                  </header>

                  <div className="pp-inspect__earn-strip" aria-label="Money signals">
                    <div>
                      <span>Est. earn</span>
                      <strong data-numeric>~{formatUsd(selectedScore?.earnEstUsd ?? selectedEarn)}</strong>
                    </div>
                    <div>
                      <span>Edge</span>
                      <strong data-numeric>{selectedScore?.edgeBps ?? 0} bps</strong>
                    </div>
                    <div>
                      <span>Fit</span>
                      <strong data-numeric>{selectedScore?.fitPct ?? 0}%</strong>
                    </div>
                    <div>
                      <span>Heat</span>
                      <strong data-numeric>{selectedScore?.heat ?? 0}</strong>
                    </div>
                  </div>

                  <div className="pp-inspect__actions">
                    <button
                      type="button"
                      className="lm-btn lm-btn--primary"
                      disabled={locked}
                      onClick={() => openCommitWizard(selected.requestId)}
                    >
                      {locked ? (
                        <>
                          <Lock size={14} strokeWidth={2} /> Upcoming
                        </>
                      ) : (
                        <>
                          <Zap size={14} strokeWidth={2} />
                          {selectedMeta.cta}
                        </>
                      )}
                    </button>
                    {openPositionsHere.length ? (
                      <button
                        type="button"
                        className="lm-btn lm-btn--ghost"
                        onClick={() => openExecTerminal(selected.requestId)}
                      >
                        <Gauge size={14} strokeWidth={2} />
                        Continue execution
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="lm-btn lm-btn--ghost"
                        disabled={locked}
                        onClick={() => openCommitWizard(selected.requestId)}
                      >
                        Size & accept terms
                      </button>
                    )}
                  </div>

                  <StatusProgress
                    value={selected.fillPct}
                    label="Fill captured"
                    tone={selected.fillPct >= selected.kpi.partialFillPct ? 'success' : 'info'}
                  />

                  <ul className="lm-sheet__facts">
                    <li>
                      <span>Best for</span>
                      <strong>{selectedMeta.bestFor}</strong>
                    </li>
                    <li>
                      <span>Demand</span>
                      <strong data-numeric>{formatUsd(selected.capitalUsd)}</strong>
                    </li>
                    <li>
                      <span>Reward pool</span>
                      <strong data-numeric>{formatUsd(selected.rewardPoolUsd)}</strong>
                    </li>
                    <li>
                      <span>Max spread</span>
                      <strong data-numeric>{selected.maxSpreadBps} bps</strong>
                    </li>
                    <li>
                      <span>Escrow</span>
                      <strong data-numeric>{formatUsd(selected.escrow.requiredUsd)}</strong>
                    </li>
                    <li>
                      <span>Competition</span>
                      <strong data-numeric>{selected.providersInterested} desks</strong>
                    </li>
                    <li>
                      <span>Depth rebate</span>
                      <strong data-numeric>{selected.incentives.depthRebateBps} bps</strong>
                    </li>
                    <li>
                      <span>Spread rebate</span>
                      <strong data-numeric>{selected.incentives.spreadRebateBps} bps</strong>
                    </li>
                    <li>
                      <span>RFQ window</span>
                      <strong data-numeric>
                        {selected.procurementPlan.rfqDeadlineHours
                          ? `${selected.procurementPlan.rfqDeadlineHours}h`
                          : '—'}
                      </strong>
                    </li>
                    <li>
                      <span>KPI fill</span>
                      <strong data-numeric>{selected.kpi.partialFillPct}%</strong>
                    </li>
                  </ul>

                  <div className="pp-inspect__block">
                    <h3>Markets & books</h3>
                    <ul className="pp-markets">
                      {selected.markets.map((m) => {
                        const weight = selected.allocations?.find(
                          (a) => a.marketId === m.id,
                        )?.weightPct;
                        return (
                          <li key={m.id} className="pp-markets__item">
                            <CategoryThumb
                              category={m.category}
                              seed={m.id}
                              size="sm"
                              className="pp-markets__thumb"
                            />
                            <div>
                              <strong className="lm-row-title">{m.title}</strong>
                              <span className="lm-row-meta">
                                {formatContractType(marketContractType(m))} · {m.category}
                                {m.subcategory ? ` / ${m.subcategory}` : ''}
                                {weight != null ? ` · ${weight}%` : ''}
                              </span>
                              <span className="lm-row-meta">
                                {m.volume24h != null ? `${formatUsd(m.volume24h)} vol` : 'Vol —'}
                                {m.liquidityUsd != null
                                  ? ` · ${formatUsd(m.liquidityUsd)} book`
                                  : ''}
                                {m.imbalancePct != null
                                  ? ` · ${m.imbalancePct > 0 ? '+' : ''}${m.imbalancePct.toFixed(0)}% imb`
                                  : ''}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="pp-inspect__block">
                    <h3>Participation path</h3>
                    <ol className="pp-inspect__path">
                      <li className={locked ? undefined : 'is-next'}>
                        <strong>1. Commit capacity</strong>
                        <span>Size clip, accept escrow & SLA, lock Force slot</span>
                      </li>
                      <li className={openPositionsHere.length ? 'is-next' : undefined}>
                        <strong>2. Execute consecutively</strong>
                        <span>
                          {selectedPath === 'competitive_rfq' || selectedPath === 'private_rfq'
                            ? 'Post RFQ quote in the execution terminal'
                            : selectedPath === 'managed_fund'
                              ? 'Passive fund sleeve — monitor fills & PnL'
                              : 'Quote, tighten, and fill from the floating terminal'}
                        </span>
                      </li>
                      <li>
                        <strong>3. Clear & earn</strong>
                        <span>Rebates + pool share settle through Clearance</span>
                      </li>
                    </ol>
                  </div>

                  {selected.notes ? <p className="pp-muted">{selected.notes}</p> : null}
                </article>
              ) : (
                <p className="lm-empty-inline">
                  Select a listing to inspect earn signals, markets, and commit path.
                </p>
              )
            }
          />
        </>
      )}
    </div>
  );
}
