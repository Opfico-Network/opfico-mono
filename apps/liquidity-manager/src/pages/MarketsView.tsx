import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  Clapperboard,
  Coins,
  Cpu,
  Droplets,
  FilePlus2,
  Landmark,
  Layers3,
  LineChart,
  Megaphone,
  Radio,
  RefreshCw,
  Search,
  Store,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import {
  formatContractType,
  inferContractType,
} from '@opfico/liquidity-domain';
import { EmptyGuide } from '../components/EmptyGuide';
import { WaitMeter } from '../components/LoadingPrimitives';
import { StatusIndicator } from '../components/StatusPrimitives';
import { formatEta } from '../hooks/useBusyAction';
import {
  formatPct,
  formatUsdCompact,
  MARKET_CATALOG_REVISION,
  syncMarketsFromRouters,
  tickMarkets,
} from '../markets/catalog';
import type { ContractType, MarketStatus, SyncedMarket } from '../markets/types';
import { useOptionalStatus } from '../status/StatusContext';
import { AmbientBars, TypeMark } from '../visuals/deskMarks';
import { CategoryThumb } from '../visuals/thumbs';
import type { ConfiguredRouter } from './RouterHomeView';

type TypeFilter = 'all' | ContractType;
const MARKET_SYNC_MS = 1900;

export type { SyncedMarket } from '../markets/types';
export { syncMarketsFromRouters } from '../markets/catalog';

function formatTs(value: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function formatClock(value: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function midPrice(market: SyncedMarket) {
  if (market.quote?.mid != null) return market.quote.mid.toFixed(2);
  if (!market.quote) return null;
  return ((market.quote.bid + market.quote.ask) / 2).toFixed(2);
}

function changeClass(change: number) {
  if (change > 0) return 'is-up';
  if (change < 0) return 'is-down';
  return '';
}

function categoryIcon(category: string): LucideIcon {
  switch (category) {
    case 'Politics':
      return Landmark;
    case 'Macro':
      return LineChart;
    case 'Crypto':
      return Coins;
    case 'Sports':
      return Trophy;
    case 'Tech':
      return Cpu;
    case 'Commodities':
      return Droplets;
    case 'Culture':
      return Clapperboard;
    default:
      return Layers3;
  }
}

function OutcomeBars({ market }: { market: SyncedMarket }) {
  const outcomes = market.outcomes.slice(0, 4);
  return (
    <div className="lm-markets__spark-wrap" aria-hidden="true">
      <div className="lm-markets__spark">
        {outcomes.map((outcome) => (
          <i
            key={outcome.id}
            style={{ flexGrow: Math.max(0.08, outcome.price), flexBasis: 0 }}
            title={`${outcome.label} ${(outcome.price * 100).toFixed(0)}¢`}
          />
        ))}
      </div>
      {outcomes.length > 2 ? (
        <div className="lm-markets__spark-legend">
          {outcomes.map((outcome) => (
            <span key={outcome.id}>{outcome.label}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function MarketsView({
  routers,
  requestedMarketIds = [],
  publishedMarketIds = [],
  onConfigureRouter,
  onCreateRequest,
  onTogglePublish,
  autoSync = false,
  onAutoSyncHandled,
  focusMarketId = null,
  onFocusHandled,
}: {
  routers: ConfiguredRouter[];
  requestedMarketIds?: string[];
  publishedMarketIds?: string[];
  onConfigureRouter: () => void;
  onCreateRequest?: (market: SyncedMarket, published?: boolean) => void;
  onTogglePublish?: (market: SyncedMarket, published: boolean) => void;
  onOpenRequestbook?: () => void;
  autoSync?: boolean;
  onAutoSyncHandled?: () => void;
  focusMarketId?: string | null;
  onFocusHandled?: () => void;
}) {
  const requested = useMemo(() => new Set(requestedMarketIds), [requestedMarketIds]);
  const published = useMemo(() => new Set(publishedMarketIds), [publishedMarketIds]);
  const [markets, setMarkets] = useState<SyncedMarket[]>(() =>
    syncMarketsFromRouters(routers),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MarketStatus>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [syncing, setSyncing] = useState(false);
  const [initialSync, setInitialSync] = useState(false);
  const [syncPhase, setSyncPhase] = useState('');
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncRemainingMs, setSyncRemainingMs] = useState(MARKET_SYNC_MS);
  const [liveFeed, setLiveFeed] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(
    markets[0]?.syncedAt ?? null,
  );
  const [localPublished, setLocalPublished] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'trade' | 'book' | 'info'>('trade');
  const [showDesc, setShowDesc] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const statusApi = useOptionalStatus();
  const pushStatus = statusApi?.push;
  const pushStatusRef = useRef(pushStatus);
  pushStatusRef.current = pushStatus;
  const onAutoSyncHandledRef = useRef(onAutoSyncHandled);
  onAutoSyncHandledRef.current = onAutoSyncHandled;
  const routersRef = useRef(routers);
  routersRef.current = routers;

  useEffect(() => {
    if (!focusMarketId) return;
    if (markets.some((item) => item.id === focusMarketId)) {
      setSelectedId(focusMarketId);
      setQuery('');
      setStatusFilter('all');
      setDetailTab('trade');
    }
    onFocusHandled?.();
  }, [focusMarketId, markets, onFocusHandled]);

  useEffect(() => {
    if (autoSync || initialSync) return;
    const next = syncMarketsFromRouters(routers);
    setMarkets(next);
    setLastSyncedAt(next[0]?.syncedAt ?? null);
    setSelectedId((current) => {
      if (current && next.some((item) => item.id === current)) return current;
      return next[0]?.id ?? null;
    });
  }, [routers, autoSync, initialSync, MARKET_CATALOG_REVISION]);

  /*
   * Catalog auto-sync. Keep deps minimal and callbacks in refs — an unstable
   * onAutoSyncHandled / pushStatus used to cancel the completion timer while a
   * "handled" ref blocked restart (StrictMode + toast updates), freezing the
   * loader at ~8% forever.
   */
  useEffect(() => {
    if (!autoSync || routers.length === 0) return;

    let cancelled = false;
    let raf = 0;
    setInitialSync(true);
    setSyncing(true);
    setLiveFeed(false);
    setMarkets([]);
    setSelectedId(null);
    setSyncPhase('Connecting to venue catalog…');
    setSyncProgress(8);
    setSyncRemainingMs(MARKET_SYNC_MS);
    const started = performance.now();
    pushStatusRef.current?.({
      id: 'markets-sync',
      tone: 'progress',
      title: 'Syncing market catalog',
      detail: 'Connecting to venue…',
      progress: 12,
      remainingMs: MARKET_SYNC_MS,
      durationMs: 0,
    });

    const phases = [
      { at: 400, text: 'Pulling open markets & condition IDs…', progress: 38 },
      { at: 900, text: 'Hydrating quotes, books, and volume…', progress: 68 },
      { at: 1400, text: 'Binding oracle & resolution metadata…', progress: 88 },
    ] as const;

    const pulse = () => {
      if (cancelled) return;
      const elapsed = performance.now() - started;
      const remaining = Math.max(0, MARKET_SYNC_MS - elapsed);
      setSyncRemainingMs(remaining);
      setSyncProgress(Math.min(96, (elapsed / MARKET_SYNC_MS) * 100));
      if (elapsed < MARKET_SYNC_MS) raf = window.requestAnimationFrame(pulse);
    };
    raf = window.requestAnimationFrame(pulse);

    const timers = phases.map((phase) =>
      window.setTimeout(() => {
        if (cancelled) return;
        setSyncPhase(phase.text);
        pushStatusRef.current?.({
          id: 'markets-sync',
          tone: 'progress',
          title: 'Syncing market catalog',
          detail: phase.text,
          progress: phase.progress,
          remainingMs: Math.max(0, MARKET_SYNC_MS - phase.at),
          durationMs: 0,
        });
      }, phase.at),
    );

    const done = window.setTimeout(() => {
      if (cancelled) return;
      const next = syncMarketsFromRouters(routersRef.current);
      setMarkets(next);
      setLastSyncedAt(new Date().toISOString());
      setSelectedId(next[0]?.id ?? null);
      setSyncing(false);
      setInitialSync(false);
      setSyncPhase('');
      setSyncProgress(100);
      setSyncRemainingMs(0);
      setLiveFeed(true);
      setToast(`${next.length} markets synced · live feed on`);
      pushStatusRef.current?.({
        id: 'markets-sync',
        tone: 'success',
        title: `${next.length} markets synced`,
        detail: 'Live feed is on. Review tape and open Requestbook when ready.',
        progress: 100,
        remainingMs: 0,
        durationMs: 5200,
      });
      onAutoSyncHandledRef.current?.();
    }, MARKET_SYNC_MS);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      timers.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(done);
    };
  }, [autoSync, routers.length]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!liveFeed || routers.length === 0 || syncing || initialSync) return;
    const timer = window.setInterval(() => {
      setMarkets((current) => {
        if (current.length === 0) return current;
        const next = tickMarkets(current);
        setLastSyncedAt(new Date().toISOString());
        return next;
      });
    }, 1600);
    return () => window.clearInterval(timer);
  }, [liveFeed, routers.length, syncing, initialSync]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return markets.filter((market) => {
      if (statusFilter !== 'all' && market.status !== statusFilter) return false;
      const ctype =
        market.contractType ??
        inferContractType({
          outcomes: market.outcomes,
          tags: market.tags,
          title: market.title,
        });
      if (typeFilter !== 'all' && ctype !== typeFilter) return false;
      if (!q) return true;
      return (
        market.title.toLowerCase().includes(q) ||
        market.eventTitle.toLowerCase().includes(q) ||
        market.category.toLowerCase().includes(q) ||
        market.subcategory.toLowerCase().includes(q) ||
        market.routerName.toLowerCase().includes(q) ||
        market.slug.toLowerCase().includes(q) ||
        market.tags.some((tag) => tag.includes(q)) ||
        market.id.toLowerCase().includes(q) ||
        ctype.includes(q)
      );
    });
  }, [markets, query, statusFilter, typeFilter]);

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { all: markets.length };
    for (const market of markets) {
      const ctype =
        market.contractType ??
        inferContractType({
          outcomes: market.outcomes,
          tags: market.tags,
          title: market.title,
        });
      counts[ctype] = (counts[ctype] ?? 0) + 1;
    }
    return counts;
  }, [markets]);

  const searchSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [] as SyncedMarket[];
    return markets
      .filter((market) => {
        const hay = [
          market.title,
          market.eventTitle,
          market.category,
          market.slug,
          ...market.tags,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [markets, query]);

  const openCount = markets.filter((m) => m.status === 'open').length;
  const selected =
    filtered.find((item) => item.id === selectedId) ??
    markets.find((item) => item.id === selectedId) ??
    filtered[0] ??
    null;

  const bookMax = useMemo(() => {
    if (!selected?.orderbook) return 1;
    const sizes = [
      ...selected.orderbook.bids.map((l) => l.size),
      ...selected.orderbook.asks.map((l) => l.size),
    ];
    return Math.max(1, ...sizes);
  }, [selected]);

  function isPublished(marketId: string) {
    if (published.has(marketId)) return true;
    return localPublished[marketId] ?? false;
  }

  const selectedPublished = selected ? isPublished(selected.id) : false;
  const selectedRequested = selected ? requested.has(selected.id) : false;
  const SelectedIcon = selected ? categoryIcon(selected.category) : Layers3;

  function resync() {
    if (routers.length === 0) return;
    const total = 700;
    const started = performance.now();
    setSyncing(true);
    setSyncPhase('Refreshing venue catalog…');
    setSyncProgress(10);
    setSyncRemainingMs(total);
    pushStatus?.({
      id: 'markets-resync',
      tone: 'progress',
      title: 'Refreshing catalog',
      detail: 'Pulling latest venue inventory…',
      progress: 40,
      remainingMs: total,
      durationMs: 0,
    });
    let raf = 0;
    const pulse = () => {
      const elapsed = performance.now() - started;
      const remaining = Math.max(0, total - elapsed);
      setSyncRemainingMs(remaining);
      setSyncProgress(Math.min(96, (elapsed / total) * 100));
      if (elapsed < total) raf = window.requestAnimationFrame(pulse);
    };
    raf = window.requestAnimationFrame(pulse);
    window.setTimeout(() => {
      window.cancelAnimationFrame(raf);
      const next = syncMarketsFromRouters(routers);
      setMarkets(next);
      setLastSyncedAt(new Date().toISOString());
      setSyncing(false);
      setSyncPhase('');
      setSyncProgress(100);
      setSyncRemainingMs(0);
      setToast('Catalog refreshed · live feed resumed');
      setLiveFeed(true);
      pushStatus?.({
        id: 'markets-resync',
        tone: 'success',
        title: 'Catalog refreshed',
        detail: `${next.length} markets · live feed resumed`,
        progress: 100,
        remainingMs: 0,
      });
    }, total);
  }

  function createRequest(market: SyncedMarket) {
    const opening = requested.has(market.id);
    setToast(
      opening
        ? `Opening request for “${market.title}”`
        : `Creating request for “${market.title}”`,
    );
    pushStatus?.({
      tone: 'info',
      title: opening ? 'Opening request' : 'Creating request',
      detail: market.title,
    });
    onCreateRequest?.(market, isPublished(market.id));
  }

  function togglePublish(market: SyncedMarket) {
    const next = !isPublished(market.id);
    setLocalPublished((current) => ({ ...current, [market.id]: next }));
    onTogglePublish?.(market, next);
    setToast(next ? `Published “${market.title}”` : `Unpublished “${market.title}”`);
    pushStatus?.({
      tone: next ? 'success' : 'warn',
      title: next ? 'Market published' : 'Market unpublished',
      detail: market.title,
    });
  }

  if (routers.length === 0) {
    return (
      <div className="lm-board lm-board--nested">
        <EmptyGuide
          tone="accent"
          icon={Store}
          title="Configure a router to sync markets"
          description="Markets load from your exchange once the router is live."
          actions={[
            { label: 'Configure Router', onClick: onConfigureRouter, primary: true },
          ]}
        />
      </div>
    );
  }

  return (
    <div className="lm-board lm-board--nested lm-markets" data-lm-tour="mod-markets">
      <div className="lm-board__toolbar lm-markets__toolbar">
        <div className="lm-meta">
          <span className="lm-meta__item">
            <strong>{openCount}</strong>
            <span>open</span>
            <span aria-hidden="true">/</span>
            <strong>{markets.length}</strong>
          </span>
          {lastSyncedAt ? (
            <>
              <span className="lm-meta__sep" aria-hidden="true" />
              <StatusIndicator
                tone={liveFeed ? 'live' : 'warn'}
                pulse={liveFeed}
                label={liveFeed ? 'Live' : 'Paused'}
              />
              <span className="lm-meta__item" data-numeric>
                {formatClock(lastSyncedAt)}
              </span>
            </>
          ) : null}
        </div>
        <div className="lm-board__toolbar-actions">
          <div className="lm-inline-search-wrap">
            <label className="lm-inline-search">
              <Search size={13} strokeWidth={1.75} />
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => window.setTimeout(() => setSearchOpen(false), 120)}
                placeholder="Find market"
                aria-autocomplete="list"
                aria-expanded={searchOpen && searchSuggestions.length > 0}
              />
            </label>
            {searchOpen && searchSuggestions.length > 0 ? (
              <ul className="lm-inline-search__dropdown" role="listbox">
                {searchSuggestions.map((market) => (
                  <li key={market.id}>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setSelectedId(market.id);
                        setQuery(market.title);
                        setSearchOpen(false);
                        setDetailTab('trade');
                      }}
                    >
                      <strong>{market.title}</strong>
                      <small>
                        {market.category} · {market.status}
                      </small>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <button
            type="button"
            className={[
              'lm-btn lm-btn--compact lm-btn--ghost',
              liveFeed ? 'lm-markets__live-btn is-on' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => setLiveFeed((value) => !value)}
            disabled={syncing || initialSync}
            aria-label={liveFeed ? 'Pause live feed' : 'Resume live feed'}
            title={liveFeed ? 'Pause live' : 'Go live'}
          >
            <Radio size={13} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className="lm-btn lm-btn--compact lm-btn--ghost"
            onClick={resync}
            disabled={syncing || initialSync}
            aria-label="Refresh catalog"
            title="Refresh"
          >
            <RefreshCw
              size={13}
              strokeWidth={1.75}
              className={syncing ? 'lm-spin__icon' : undefined}
            />
          </button>
        </div>
      </div>

      <div className="lm-markets__filterbar" aria-label="Market filters">
        <div className="lm-text-nav lm-markets__filters" role="group" aria-label="Status">
          {(['all', 'open', 'suspended', 'closed'] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={statusFilter === value ? 'is-active' : undefined}
              onClick={() => setStatusFilter(value)}
            >
              {value === 'all' ? 'All' : value}
            </button>
          ))}
        </div>
        <div className="lm-ch__modes lm-markets__types" role="group" aria-label="Contract type">
          {(
            [
              'all',
              'binary',
              'categorical',
              'scalar',
              'range',
              'neg_risk',
            ] as const
          ).map((value) => (
            <button
              key={value}
              type="button"
              className={typeFilter === value ? 'is-active' : undefined}
              onClick={() => setTypeFilter(value)}
            >
              {value !== 'all' ? <TypeMark type={value} size={11} /> : null}
              {value === 'all' ? 'All types' : formatContractType(value)}
              <em>{typeCounts[value === 'all' ? 'all' : value] ?? 0}</em>
            </button>
          ))}
        </div>
      </div>

      {toast ? (
        <div className="lm-markets__toast" role="status">
          <Activity size={13} strokeWidth={1.75} />
          {toast}
        </div>
      ) : null}

      {initialSync || (syncing && markets.length === 0) ? (
        <div className="lm-markets__sync" role="status" aria-live="polite">
          <div className="lm-markets__sync-graphic" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="lm-markets__sync-orb">
            <Activity size={18} strokeWidth={1.75} className="lm-spin__icon" />
          </div>
          <strong>Syncing catalog…</strong>
          <p>{syncPhase || 'Pulling catalog'}</p>
          <WaitMeter
            className="lm-markets__sync-meter"
            progress={syncProgress}
            remainingMs={syncRemainingMs}
            label={`Expect ${formatEta(MARKET_SYNC_MS, 'about').toLowerCase()}`}
          />
        </div>
      ) : (
        <div className="lm-markets__layout">
          <section className="lm-markets__list" aria-label="Markets">
            {filtered.length === 0 ? (
              <EmptyGuide
                compact
                tone="neutral"
                icon={Layers3}
                title="No matches"
                description="Try another status or contract type."
                actions={[
                  {
                    label: 'Show all',
                    onClick: () => {
                      setQuery('');
                      setStatusFilter('all');
                      setTypeFilter('all');
                    },
                    primary: true,
                  },
                ]}
              >
                <AmbientBars className="lm-ambient-bars--inline" />
              </EmptyGuide>
            ) : (
              <ul className="lm-markets__rows">
                {filtered.map((market) => {
                  const active = selected?.id === market.id;
                  const mid = midPrice(market);
                  const change = market.quote?.change24h ?? 0;
                  const Icon = categoryIcon(market.category);
                  const ChangeIcon = change >= 0 ? ArrowUpRight : ArrowDownRight;
                  const ctype =
                    market.contractType ??
                    inferContractType({
                      outcomes: market.outcomes,
                      tags: market.tags,
                      title: market.title,
                    });
                  return (
                    <li key={market.id}>
                      <button
                        type="button"
                        className={['lm-markets__row', active ? 'is-active' : '']
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => {
                          setSelectedId(market.id);
                          setDetailTab('trade');
                          setShowDesc(false);
                        }}
                      >
                        <CategoryThumb
                          category={market.category}
                          seed={market.id}
                          size="md"
                          className="lm-markets__thumb"
                        />
                        <div className="lm-markets__row-main">
                          <strong>{market.title}</strong>
                          <span className="lm-markets__row-meta-line">
                            <span
                              className={`lm-markets__cat lm-markets__cat--inline lm-markets__cat--${market.category.toLowerCase()}`}
                              aria-hidden="true"
                            >
                              <Icon size={11} strokeWidth={1.75} />
                            </span>
                            <TypeMark type={ctype} size={11} />
                            {formatContractType(ctype)}
                            <span aria-hidden="true">·</span>
                            {market.category}
                            {market.status !== 'open' ? (
                              <>
                                <span aria-hidden="true">·</span>
                                {market.status}
                              </>
                            ) : null}
                            <span aria-hidden="true">·</span>
                            {formatUsdCompact(market.volume24h)}
                          </span>
                          <OutcomeBars market={market} />
                        </div>
                        <div className="lm-markets__row-quote">
                          {mid ? (
                            <>
                              <strong>{mid}</strong>
                              <small className={changeClass(change)}>
                                <ChangeIcon size={11} strokeWidth={2} />
                                {formatPct(change)}
                              </small>
                            </>
                          ) : (
                            <small className="is-muted">—</small>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {selected ? (
            <aside
              className="lm-markets__detail"
              aria-label={`${selected.title} details`}
            >
              <div className="lm-markets__detail-cover">
                <CategoryThumb
                  category={selected.category}
                  seed={selected.id}
                  size="hero"
                  label={selected.category}
                />
              </div>
              <div className="lm-markets__detail-head">
                <span
                  className={`lm-markets__cat lm-markets__cat--lg lm-markets__cat--${selected.category.toLowerCase()}`}
                  aria-hidden="true"
                >
                  <SelectedIcon size={18} strokeWidth={1.75} />
                </span>
                <div className="lm-markets__detail-copy">
                  <h2>{selected.title}</h2>
                  <p className="lm-markets__row-meta-line">
                    <TypeMark
                      type={
                        selected.contractType ??
                        inferContractType({
                          outcomes: selected.outcomes,
                          tags: selected.tags,
                          title: selected.title,
                        })
                      }
                      size={12}
                    />
                    {formatContractType(
                      selected.contractType ??
                        inferContractType({
                          outcomes: selected.outcomes,
                          tags: selected.tags,
                          title: selected.title,
                        }),
                    )}{' '}
                    · {selected.category} · {selected.status}
                    {selected.quote
                      ? ` · ${selected.quote.bid.toFixed(2)}/${selected.quote.ask.toFixed(2)}`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="lm-markets__actions">
                <button
                  type="button"
                  className="lm-btn lm-btn--compact lm-btn--primary"
                  onClick={() => createRequest(selected)}
                  disabled={selected.status === 'closed'}
                >
                  <FilePlus2 size={14} strokeWidth={1.75} />
                  {selectedRequested ? 'Open request' : 'Request'}
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--compact lm-btn--ghost"
                  onClick={() => togglePublish(selected)}
                  disabled={selected.status === 'closed'}
                >
                  <Megaphone size={14} strokeWidth={1.75} />
                  {selectedPublished ? 'Unpublish' : 'Publish'}
                </button>
              </div>

              <div className="lm-markets__stats">
                <div>
                  <span>Vol</span>
                  <strong>{formatUsdCompact(selected.volume24h)}</strong>
                </div>
                <div>
                  <span>OI</span>
                  <strong>{formatUsdCompact(selected.openInterest)}</strong>
                </div>
                <div>
                  <span>Liq</span>
                  <strong>{formatUsdCompact(selected.liquidityUsd)}</strong>
                </div>
              </div>

              <div className="lm-markets__seg" role="tablist" aria-label="Market detail">
                {(
                  [
                    ['trade', 'Trade'],
                    ['book', 'Book'],
                    ['info', 'Info'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={detailTab === id}
                    className={detailTab === id ? 'is-active' : undefined}
                    onClick={() => setDetailTab(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {detailTab === 'trade' ? (
                <div className="lm-markets__block">
                  <ul className="lm-markets__outcomes">
                    {selected.outcomes.map((outcome) => (
                      <li key={outcome.id}>
                        <div className="lm-markets__outcome-main">
                          <strong>{outcome.label}</strong>
                          <div className="lm-markets__outcome-nums">
                            <em>{(outcome.price * 100).toFixed(1)}¢</em>
                            {outcome.liquidityUsd != null ? (
                              <span>{formatUsdCompact(outcome.liquidityUsd)} liq</span>
                            ) : null}
                          </div>
                        </div>
                        <div className="lm-markets__prob" aria-hidden="true">
                          <i style={{ width: `${Math.max(4, outcome.price * 100)}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                  {selected.lastTrade ? (
                    <p className="lm-markets__last">
                      Last {selected.lastTrade.price.toFixed(2)} ×{' '}
                      {selected.lastTrade.size.toLocaleString()} {selected.lastTrade.side}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {detailTab === 'book' ? (
                selected.orderbook ? (
                  <div className="lm-markets__block">
                    <div className="lm-markets__book">
                      <div>
                        <strong>Bids</strong>
                        <ul>
                          {selected.orderbook.bids.slice(0, 5).map((level) => (
                            <li key={`b-${level.price}-${level.size}`}>
                              <i
                                className="lm-markets__depth is-bid"
                                style={{ width: `${(level.size / bookMax) * 100}%` }}
                                aria-hidden="true"
                              />
                              <span>{level.price.toFixed(2)}</span>
                              <em>{level.size.toLocaleString()}</em>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <strong>Asks</strong>
                        <ul>
                          {selected.orderbook.asks.slice(0, 5).map((level) => (
                            <li key={`a-${level.price}-${level.size}`}>
                              <i
                                className="lm-markets__depth is-ask"
                                style={{ width: `${(level.size / bookMax) * 100}%` }}
                                aria-hidden="true"
                              />
                              <span>{level.price.toFixed(2)}</span>
                              <em>{level.size.toLocaleString()}</em>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="lm-markets__empty">No book</p>
                )
              ) : null}

              {detailTab === 'info' ? (
                <div className="lm-markets__block">
                  <button
                    type="button"
                    className="lm-markets__disclose"
                    aria-expanded={showDesc}
                    onClick={() => setShowDesc((v) => !v)}
                  >
                    Resolution rules
                    <ChevronDown
                      size={14}
                      strokeWidth={1.75}
                      className={showDesc ? 'is-open' : undefined}
                    />
                  </button>
                  {showDesc ? <p className="lm-markets__desc">{selected.description}</p> : null}
                  <ul className="lm-markets__meta">
                    <li>
                      <span>Ends</span>
                      <strong>{formatTs(selected.endDate)}</strong>
                    </li>
                    <li>
                      <span>Oracle</span>
                      <strong>{selected.oracle}</strong>
                    </li>
                    <li>
                      <span>Source</span>
                      <strong>{selected.resolutionSource}</strong>
                    </li>
                    <li>
                      <span>Fees</span>
                      <strong>
                        {selected.feeBps}bps · tick {selected.tickSize.toFixed(2)}
                      </strong>
                    </li>
                    <li>
                      <span>Condition</span>
                      <strong className="lm-markets__mono">{selected.conditionId}</strong>
                    </li>
                  </ul>
                </div>
              ) : null}
            </aside>
          ) : null}
        </div>
      )}
    </div>
  );
}
