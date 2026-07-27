import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Crosshair,
  Eye,
  Layers3,
  LineChart,
  Percent,
  Radio,
  Shield,
  ShieldAlert,
} from 'lucide-react';
import { Eyebrow, KpiStrip, TextLink } from '../components/BoardPrimitives';
import {
  DepthBars,
  ImbalanceMeter,
  RingMeter,
  SparkArea,
  SpreadHisto,
} from '../components/LiquidityCharts';
import { ProviderRiskSheet } from '../components/ProviderRiskSheet';
import { Sheet } from '../components/OverlayPrimitives';
import { ScrollHint } from '../components/ScrollHint';
import {
  DirectionCue,
  StatusIndicator,
  StatusProgress,
} from '../components/StatusPrimitives';
import {
  bookImbalance,
  depthByCategory,
  depthConcentration,
  depthSeries,
  demandCoveragePct,
  fillVelocityUsdPerHour,
  liquidityEfficiency,
  median,
  midSeries,
  networkFillPct,
  spreadCents as calcSpreadCents,
  spreadHistogram,
} from '../liquidity/analytics';
import { formatLiveClock, liveJitter, useLivePulse } from '../live/useLivePulse';
import {
  formatPct,
  formatUsdCompact,
  syncMarketsFromRouters,
  tickMarkets,
} from '../markets/catalog';
import type { SyncedMarket } from '../markets/types';
import type { LabState } from '../lab/types';
import {
  actionDetail,
  applyProviderAction,
  criticalProviderCount,
  formatProviderUsd,
  riskTone,
  signalLabel,
  watchedProviders,
} from '../providers/model';
import type { ProviderAction, ProviderMonitorState } from '../providers/types';
import type { RequestbookState } from '../requestbook/types';
import { useOptionalStatus } from '../status/StatusContext';
import type { ConfiguredRouter } from './RouterHomeView';

type WorkspaceDeskProps = {
  routers: ConfiguredRouter[];
  lab: LabState;
  requestbook: RequestbookState;
  providerMonitor: ProviderMonitorState;
  onProviderMonitorChange: (next: ProviderMonitorState) => void;
  onProviderAction?: (providerId: string, action: ProviderAction) => void;
  onOpenMarkets: () => void;
  onOpenLab: () => void;
  onOpenRequestbook: () => void;
  onOpenMarket?: (marketId: string) => void;
  onOpenLabTab?: (
    tab: 'overview' | 'surveillance' | 'reports' | 'tasks' | 'consensus' | 'multisig',
  ) => void;
  onOpenRequest?: (requestId: string) => void;
  onOpenClearing?: () => void;
  onOpenForce?: () => void;
};

type HealthTone = 'good' | 'watch' | 'critical' | 'muted';

function spreadCents(market: SyncedMarket) {
  return calcSpreadCents(market);
}

function marketHealth(market: SyncedMarket): { score: number; tone: HealthTone } {
  const spread = spreadCents(market) ?? 4;
  const liq = market.liquidityUsd;
  let score = 74;
  if (liq > 1_500_000) score += 12;
  else if (liq > 500_000) score += 6;
  else if (liq < 150_000) score -= 14;
  if (spread <= 1.5) score += 10;
  else if (spread <= 3) score += 4;
  else if (spread >= 5) score -= 16;
  if (market.status !== 'open') score -= 30;
  score = Math.max(8, Math.min(99, score));
  if (score >= 75) return { score, tone: 'good' };
  if (score >= 55) return { score, tone: 'watch' };
  return { score, tone: 'critical' };
}

function shortTitle(title: string, max = 52) {
  if (title.length <= max) return title;
  return `${title.slice(0, max - 1)}…`;
}

/**
 * Liquidity control desk for the venue:
 * - Analytics band: efficiency, coverage, fill velocity, category depth, spread histo
 * - Focus: depth/mid sparks, imbalance, ladder, liquidity gap → publish demand
 * - Depth scan / spend gate / thin books / network demand / flow on book
 */
export function WorkspaceDesk({
  routers,
  lab,
  requestbook,
  providerMonitor,
  onProviderMonitorChange,
  onProviderAction,
  onOpenMarkets,
  onOpenLab,
  onOpenRequestbook,
  onOpenMarket,
  onOpenLabTab,
  onOpenRequest,
  onOpenClearing,
  onOpenForce,
}: WorkspaceDeskProps) {
  const status = useOptionalStatus();
  const router = routers[0] ?? null;
  const live = Boolean(router);
  const { tick, now } = useLivePulse(1500, live);

  const [markets, setMarkets] = useState<SyncedMarket[]>(() =>
    syncMarketsFromRouters(routers),
  );
  const [focusId, setFocusId] = useState<string | null>(null);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [inspectProviderId, setInspectProviderId] = useState<string | null>(null);
  const prevMids = useRef<Record<string, number>>({});
  const [flashes, setFlashes] = useState<Record<string, 'up' | 'down'>>({});

  useEffect(() => {
    setMarkets(syncMarketsFromRouters(routers));
  }, [routers]);

  useEffect(() => {
    if (!live || tick === 0) return;
    setMarkets((current) => {
      const base = current.length ? current : syncMarketsFromRouters(routers);
      return tickMarkets(base);
    });
  }, [tick, live, routers]);

  useEffect(() => {
    const nextFlashes: Record<string, 'up' | 'down'> = {};
    for (const market of markets) {
      const mid = market.quote?.mid;
      if (mid == null) continue;
      const prev = prevMids.current[market.id];
      if (prev != null && mid !== prev) {
        nextFlashes[market.id] = mid > prev ? 'up' : 'down';
      }
      prevMids.current[market.id] = mid;
    }
    if (Object.keys(nextFlashes).length === 0) return;
    setFlashes(nextFlashes);
    const clear = window.setTimeout(() => setFlashes({}), 720);
    return () => window.clearTimeout(clear);
  }, [markets]);

  const openMarkets = markets.filter((m) => m.status === 'open');
  const topMarkets = useMemo(
    () => [...openMarkets].sort((a, b) => b.volume24h - a.volume24h).slice(0, 10),
    [openMarkets],
  );

  const focus =
    topMarkets.find((m) => m.id === focusId) ?? topMarkets[0] ?? null;

  useEffect(() => {
    if (!focusId && topMarkets[0]) setFocusId(topMarkets[0].id);
  }, [focusId, topMarkets]);

  const totalLiq = openMarkets.reduce((sum, m) => sum + m.liquidityUsd, 0);
  const totalVol = openMarkets.reduce((sum, m) => sum + m.volume24h, 0);
  const avgSpreadCents =
    openMarkets.reduce((sum, m) => sum + (spreadCents(m) ?? 0), 0) /
    Math.max(1, openMarkets.length);
  const maxDepth = Math.max(1, ...topMarkets.map((m) => m.liquidityUsd));

  const watchItems = useMemo(() => {
    if (lab.surveillance.length) {
      return lab.surveillance
        .filter((s) => s.grade === 'watch' || s.grade === 'critical')
        .slice(0, 4)
        .map((s) => ({
          id: s.id,
          marketId: s.marketId,
          title: s.marketTitle,
          grade: s.grade as 'watch' | 'critical',
          meta: `L${s.liquidityScore} · Q${s.qualityScore} · ${s.spreadBps}bps`,
          score: s.healthScore,
        }));
    }
    return topMarkets
      .map((market) => {
        const health = marketHealth(market);
        const cents = spreadCents(market);
        return {
          id: market.id,
          marketId: market.id,
          title: market.title,
          grade: (health.tone === 'critical' ? 'critical' : 'watch') as 'watch' | 'critical',
          meta: `${formatUsdCompact(market.liquidityUsd)} · ${cents ?? '—'}¢`,
          score: health.score,
          tone: health.tone,
        };
      })
      .filter((item) => item.tone !== 'good')
      .slice(0, 4);
  }, [lab.surveillance, topMarkets]);

  const liveCampaigns = requestbook.campaigns.filter(
    (c) => c.status === 'open' || c.status === 'filling',
  ).length;
  const liveBroadcasts = requestbook.broadcasts.filter(
    (b) => b.status === 'broadcast' || b.status === 'partial',
  ).length;
  const liveRequests = liveCampaigns + liveBroadcasts;
  const fillSamples = [
    ...requestbook.campaigns.map((c) => c.fillPct),
    ...requestbook.broadcasts.map((b) => b.fillPct),
  ];
  const avgFill =
    fillSamples.length > 0
      ? fillSamples.reduce((a, b) => a + b, 0) / fillSamples.length
      : 0;

  const liveLines = useMemo(
    () =>
      [
        ...requestbook.campaigns
          .filter((c) => c.status === 'open' || c.status === 'filling')
          .map((c, index) => ({
            id: c.id,
            title: c.title,
            kind: 'Camp' as const,
            fill: Math.min(
              99,
              Math.max(4, c.fillPct + liveJitter(tick, index + 3, 1) * 1.8),
            ),
          })),
        ...requestbook.broadcasts
          .filter((b) => b.status === 'broadcast' || b.status === 'partial')
          .map((b, index) => ({
            id: b.id,
            title: b.title,
            kind: 'Bcast' as const,
            fill: Math.min(
              99,
              Math.max(4, b.fillPct + liveJitter(tick, index + 11, 2) * 1.8),
            ),
          })),
      ].slice(0, 3),
    [requestbook, tick],
  );

  const tradeFeed = useMemo(() => {
    const events: {
      id: string;
      label: string;
      meta: string;
      side: 'buy' | 'sell';
      fresh: boolean;
      marketId: string;
    }[] = [];
    for (const [index, trade] of topMarkets.slice(0, 8).entries()) {
      if (!trade.lastTrade) continue;
      const ageMs = now - new Date(trade.lastTrade.ts).getTime();
      events.push({
        id: `t-${trade.id}-${trade.lastTrade.ts}`,
        label: `${trade.lastTrade.side.toUpperCase()} ${trade.lastTrade.price.toFixed(2)}×${trade.lastTrade.size.toLocaleString()}`,
        meta: shortTitle(trade.title, 28),
        side: trade.lastTrade.side,
        marketId: trade.id,
        fresh: ageMs < 2200 || index === tick % Math.max(1, topMarkets.length),
      });
    }
    return events.sort((a, b) => (a.fresh === b.fresh ? 0 : a.fresh ? -1 : 1));
  }, [topMarkets, now, tick]);

  const voting = lab.decisions.filter((d) => d.status === 'voting').length;
  const signing = lab.multisigs.filter(
    (m) => m.status === 'collecting' || m.status === 'ready',
  ).length;
  const tasksOpen = lab.tasks.filter((t) => t.status !== 'done').length;

  const riskProviders = useMemo(
    () => watchedProviders(providerMonitor).slice(0, 5),
    [providerMonitor],
  );
  const providerCritical = criticalProviderCount(providerMonitor);
  const inspectProvider =
    providerMonitor.providers.find((p) => p.id === inspectProviderId) ?? null;

  function handleProviderAction(providerId: string, action: ProviderAction) {
    if (onProviderAction) {
      onProviderAction(providerId, action);
      return;
    }
    const target = providerMonitor.providers.find((p) => p.id === providerId);
    const next = applyProviderAction(providerMonitor, providerId, action);
    onProviderMonitorChange(next);
    status?.push({
      tone:
        action === 'ban' || action === 'pause'
          ? 'warn'
          : action === 'reinstate'
            ? 'success'
            : 'info',
      title: target ? `${target.name}: ${action}` : 'Provider updated',
      detail: target ? actionDetail(action, target.name) : undefined,
      actionLabel: onOpenLabTab ? 'Lab surveillance' : undefined,
      onAction: onOpenLabTab ? () => onOpenLabTab('surveillance') : undefined,
    });
    if (action === 'ban' || action === 'pause') {
      setInspectProviderId(providerId);
    }
  }

  const direction = providerCritical > 0
    ? {
        tone: 'danger' as const,
        title: `${providerCritical} malicious / high-risk provider${providerCritical === 1 ? '' : 's'} need desk action`,
        detail:
          'Spoofing, wash, cancel churn, or fill poison detected — flag, pause fills, or ban at the Force gate.',
        actionLabel: 'Review providers',
        onAction: () => {
          const top = riskProviders[0];
          if (top) setInspectProviderId(top.id);
        },
        purpose: 'lab' as const,
      }
    : watchItems.some((item) => item.grade === 'critical')
    ? {
        tone: 'danger' as const,
        title: 'Thin books blocking quality fills — review before more spend',
        detail: 'Wide spreads or shallow depth on watched markets raise adverse selection risk.',
        actionLabel: 'Review thin books',
        onAction: () => {
          if (onOpenLabTab) onOpenLabTab('surveillance');
          else onOpenLab();
        },
        purpose: 'lab' as const,
      }
    : liveRequests === 0
      ? {
          tone: 'info' as const,
          title: 'No network demand live — publish to pull liquidity in',
          detail: 'Requestbook campaigns and broadcasts are how Opfico fills your venue books.',
          actionLabel: 'Publish demand',
          onAction: onOpenRequestbook,
          purpose: 'requestbook' as const,
        }
      : avgFill >= 70
        ? {
            tone: 'success' as const,
            title: 'Network liquidity delivered — settle and release escrow',
            detail: `${liveRequests} demand line${liveRequests === 1 ? '' : 's'} · ${Math.round(avgFill)}% filled into the book.`,
            actionLabel: 'Open Clearing',
            onAction: () => {
              if (onOpenClearing) onOpenClearing();
              else onOpenRequestbook();
            },
            purpose: 'clearing' as const,
          }
        : voting + signing > 0
          ? {
              tone: 'warn' as const,
              title: `${voting + signing} spend authorizations still open`,
              detail: 'Lab consensus / multisig gates capital before you buy more network liquidity.',
              actionLabel: 'Authorize spend',
              onAction: () => {
                if (onOpenLabTab) onOpenLabTab('multisig');
                else onOpenLab();
              },
              purpose: 'lab' as const,
            }
          : {
              tone: 'success' as const,
              title: 'Liquidity posture holding — keep demand filling',
              detail: `${liveRequests} live demand line${liveRequests === 1 ? '' : 's'} · avg spread ${avgSpreadCents.toFixed(1)}¢.`,
              actionLabel: 'Scan books',
              onAction: onOpenMarkets,
              purpose: 'markets' as const,
            };

  const focusHealth = focus ? marketHealth(focus) : null;
  const focusSpread = focus ? spreadCents(focus) : null;
  const focusChange = focus?.quote?.change24h ?? 0;
  const FocusChangeIcon = focusChange >= 0 ? ArrowUpRight : ArrowDownRight;
  const focusFlash = focus ? flashes[focus.id] : undefined;
  const bookBids = focus?.orderbook?.bids.slice(0, 4) ?? [];
  const bookAsks = focus?.orderbook?.asks.slice(0, 4) ?? [];
  const bookMax = Math.max(
    1,
    ...bookBids.map((l) => l.size),
    ...bookAsks.map((l) => l.size),
  );
  const scanMarkets = topMarkets.filter((m) => m.id !== focus?.id).slice(0, 6);

  const focusDemand = focus
    ? requestbook.broadcasts.find(
        (b) =>
          b.marketId === focus.id &&
          (b.published || b.status === 'broadcast' || b.status === 'partial'),
      ) ??
      requestbook.campaigns.find(
        (c) =>
          c.marketIds.includes(focus.id) &&
          (c.status === 'open' || c.status === 'filling'),
      )
    : undefined;

  /** Target extra depth to solicit from the network for this book. */
  const focusTargetDepth = focus
    ? Math.max(50_000, Math.round(focus.liquidityUsd * 0.18))
    : 0;
  const focusGapUsd = focus
    ? Math.max(0, focusTargetDepth - Math.round(focus.liquidityUsd * 0.12))
    : 0;
  const focusNeedsLiquidity =
    Boolean(focus) &&
    (focusHealth?.tone !== 'good' ||
      (focusSpread != null && focusSpread >= 3.5) ||
      !focusDemand);

  const analytics = useMemo(() => {
    const spreads = openMarkets
      .map((m) => spreadCents(m))
      .filter((v): v is number => v != null);
    const coverage = demandCoveragePct(openMarkets, requestbook);
    const fill = networkFillPct(requestbook);
    const velocity = fillVelocityUsdPerHour(requestbook);
    const concentration = depthConcentration(openMarkets, 3);
    const efficiency = liquidityEfficiency(totalVol, totalLiq);
    const medSpread = median(spreads);
    const categories = depthByCategory(openMarkets);
    const histo = spreadHistogram(openMarkets);
    return {
      coverage,
      fill,
      velocity,
      concentration,
      efficiency,
      medSpread,
      categories,
      histo,
    };
  }, [openMarkets, requestbook, totalVol, totalLiq]);

  const focusDepthSpark = focus ? depthSeries(focus, tick) : [];
  const focusMidSpark = focus ? midSeries(focus, tick) : [];
  const focusImbalance = bookImbalance(focus);
  const focusEfficiency = focus
    ? liquidityEfficiency(focus.volume24h, focus.liquidityUsd)
    : 0;

  return (
    <div className="lm-desk" data-live={live ? '' : undefined}>
      <header className="lm-command lm-desk__strip">
        <div className="lm-desk__router">
          <StatusIndicator tone={live ? 'live' : 'warn'} pulse={live} />
          <div>
            <strong className="lm-desk__live-title">
              <em className={live ? undefined : 'is-idle'}>{live ? 'Live' : 'Idle'}</em>
              {router?.name ?? 'Platform books'}
            </strong>
            <small className="lm-desk__live-meta">
              <span>Platform books</span>
              <span aria-hidden="true">·</span>
              <span data-numeric>{openMarkets.length} open</span>
              <span aria-hidden="true">·</span>
              <span data-numeric className="lm-desk__clock">
                {formatLiveClock(now)}
              </span>
            </small>
          </div>
        </div>

        <KpiStrip
          label="Platform liquidity"
          columns={6}
          className="lm-desk__kpis"
          items={[
            {
              id: 'depth',
              label: 'Book depth',
              value: formatUsdCompact(totalLiq),
              icon: Layers3,
            },
            {
              id: 'vol',
              label: 'Turnover',
              value: formatUsdCompact(totalVol),
              icon: LineChart,
            },
            {
              id: 'spread',
              label: 'Avg spread',
              value: `${avgSpreadCents.toFixed(1)}¢`,
              icon: Percent,
            },
            {
              id: 'lines',
              label: 'Demand',
              value: liveRequests,
              icon: Radio,
            },
            {
              id: 'fill',
              label: 'Net fill',
              value: avgFill ? `${Math.round(avgFill)}%` : '0%',
              icon: Activity,
            },
            {
              id: 'watch',
              label: 'Thin books',
              value: watchItems.length,
              warn: watchItems.length > 0,
              icon: Eye,
            },
          ]}
        />
      </header>

      <DirectionCue
        tone={direction.tone}
        title={direction.title}
        detail={direction.detail}
        actionLabel={direction.actionLabel}
        onAction={direction.onAction}
      />

      <section className="lm-desk__analytics" aria-label="Liquidity analytics">
        <div className="lm-desk__analytics-calc">
          <Eyebrow>Calculated posture</Eyebrow>
          <ul>
            <li>
              <span>Efficiency</span>
              <strong data-numeric>{analytics.efficiency.toFixed(2)}×</strong>
              <small>turnover / depth</small>
            </li>
            <li>
              <span>Median spread</span>
              <strong data-numeric>{analytics.medSpread.toFixed(1)}¢</strong>
              <small>across open books</small>
            </li>
            <li>
              <span>Top-3 depth</span>
              <strong data-numeric>{analytics.concentration}%</strong>
              <small>concentration</small>
            </li>
            <li>
              <span>Fill velocity</span>
              <strong data-numeric>{formatUsdCompact(analytics.velocity)}/h</strong>
              <small>network → book</small>
            </li>
          </ul>
        </div>

        <div className="lm-desk__analytics-rings">
          <RingMeter
            value={analytics.coverage}
            label="Demand cover"
            detail={`${openMarkets.length} open books`}
            tone={analytics.coverage >= 40 ? 'ok' : analytics.coverage >= 15 ? 'accent' : 'warn'}
          />
          <RingMeter
            value={analytics.fill}
            label="Net fill"
            detail={`${liveRequests} live lines`}
            tone={analytics.fill >= 55 ? 'ok' : 'accent'}
          />
        </div>

        <div className="lm-desk__analytics-chart">
          <header>
            <Eyebrow>Depth by category</Eyebrow>
            <TextLink onClick={onOpenMarkets}>
              Catalog
              <ArrowRight size={11} strokeWidth={2} />
            </TextLink>
          </header>
          <DepthBars rows={analytics.categories} formatValue={formatUsdCompact} />
        </div>

        <div className="lm-desk__analytics-chart">
          <header>
            <Eyebrow>Spread distribution</Eyebrow>
            <span className="lm-desk__analytics-hint" data-numeric>
              med {analytics.medSpread.toFixed(1)}¢
            </span>
          </header>
          <SpreadHisto buckets={analytics.histo} />
        </div>
      </section>

      <div className="lm-desk__stage">
        <section className="lm-desk__focus" aria-label="Liquidity focus">
          {focus ? (
            <>
              <header className="lm-desk__focus-head">
                <div>
                  <Eyebrow>
                    Liquidity focus · {focus.category}
                    <span aria-hidden="true"> · </span>
                    <span data-numeric>{formatLiveClock(now)}</span>
                  </Eyebrow>
                  <h2>{focus.title}</h2>
                  <p>
                    Venue depth {formatUsdCompact(focus.liquidityUsd)}
                    <span aria-hidden="true"> · </span>
                    solicit ~{formatUsdCompact(focusTargetDepth)} from network
                    <span aria-hidden="true"> · </span>
                    {focusDemand
                      ? `Demand ${focusDemand.kind === 'campaign' ? 'campaign' : 'broadcast'} live`
                      : 'No demand published yet'}
                  </p>
                </div>
                <div
                  className={[
                    'lm-desk__focus-mid',
                    focusFlash ? `is-tick-${focusFlash}` : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  data-numeric
                >
                  <strong>{focus.quote?.mid?.toFixed(2) ?? '—'}</strong>
                  <small className={focusChange >= 0 ? 'is-up' : 'is-down'}>
                    <FocusChangeIcon size={12} strokeWidth={2.2} />
                    {formatPct(focusChange)}
                  </small>
                  <SparkArea
                    values={focusMidSpark}
                    tone={focusChange >= 0 ? 'bid' : 'ask'}
                    label="Mid path"
                    className="lm-desk__focus-spark"
                  />
                </div>
              </header>

              <div className="lm-desk__focus-quant">
                <div className="lm-desk__focus-spark-block">
                  <Eyebrow>Depth path</Eyebrow>
                  <SparkArea
                    values={focusDepthSpark}
                    tone="accent"
                    label="Standing depth trend"
                  />
                  <div className="lm-desk__focus-spark-meta" data-numeric>
                    <span>{formatUsdCompact(focus.liquidityUsd)} now</span>
                    <span>{focusEfficiency.toFixed(2)}× efficiency</span>
                  </div>
                </div>
                <ImbalanceMeter value={focusImbalance} />
              </div>

              <div className="lm-desk__quote-board">
                <div className="lm-desk__quote-metrics">
                  <div>
                    <span>Bid depth</span>
                    <strong data-numeric className="is-bid">
                      {focus.quote?.bid?.toFixed(2) ?? '—'}
                    </strong>
                  </div>
                  <div>
                    <span>Spread cost</span>
                    <strong data-numeric>
                      {focusSpread != null ? `${focusSpread}¢` : '—'}
                    </strong>
                  </div>
                  <div>
                    <span>Ask depth</span>
                    <strong data-numeric className="is-ask">
                      {focus.quote?.ask?.toFixed(2) ?? '—'}
                    </strong>
                  </div>
                  <div>
                    <span>Book quality</span>
                    <strong data-numeric className={`is-${focusHealth?.tone ?? 'muted'}`}>
                      H{focusHealth?.score ?? '—'}
                    </strong>
                  </div>
                </div>

                <div className="lm-desk__book" aria-label="Liquidity ladder">
                  <div className="lm-desk__book-side is-ask">
                    {bookAsks.length === 0 ? (
                      <p className="lm-desk__empty">No ask liquidity</p>
                    ) : (
                      [...bookAsks].reverse().map((level) => (
                        <div key={`a-${level.price}`} className="lm-desk__book-row">
                          <i
                            style={{ width: `${(level.size / bookMax) * 100}%` }}
                            aria-hidden="true"
                          />
                          <em data-numeric>{level.price.toFixed(2)}</em>
                          <span data-numeric>{level.size.toLocaleString()}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="lm-desk__book-side is-bid">
                    {bookBids.length === 0 ? (
                      <p className="lm-desk__empty">No bid liquidity</p>
                    ) : (
                      bookBids.map((level) => (
                        <div key={`b-${level.price}`} className="lm-desk__book-row">
                          <i
                            style={{ width: `${(level.size / bookMax) * 100}%` }}
                            aria-hidden="true"
                          />
                          <em data-numeric>{level.price.toFixed(2)}</em>
                          <span data-numeric>{level.size.toLocaleString()}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="lm-desk__gap" aria-label="Liquidity gap">
                <div>
                  <Eyebrow>Liquidity gap</Eyebrow>
                  <strong data-numeric>
                    {focusGapUsd > 0 ? formatUsdCompact(focusGapUsd) : 'Covered'}
                  </strong>
                  <small>
                    {focusDemand
                      ? `Network filling · ${Math.round(
                          'fillPct' in focusDemand ? focusDemand.fillPct : 0,
                        )}% of demand`
                      : 'Publish demand to solicit Opfico market makers into this book'}
                  </small>
                </div>
                <StatusProgress
                  value={
                    focusDemand && 'fillPct' in focusDemand
                      ? Math.max(4, focusDemand.fillPct)
                      : focusHealth?.score ?? 0
                  }
                  tone={
                    focusDemand
                      ? 'info'
                      : focusNeedsLiquidity
                        ? 'warn'
                        : 'success'
                  }
                  compact
                  showValue
                  suffix={focusDemand ? '%' : ''}
                />
              </div>

              <div className="lm-desk__focus-actions">
                <button
                  type="button"
                  className="lm-btn lm-btn--primary lm-btn--compact"
                  onClick={() => {
                    if (focusDemand && onOpenRequest) {
                      onOpenRequest(focusDemand.id);
                      return;
                    }
                    onOpenRequestbook();
                  }}
                >
                  {focusDemand ? 'Track network fill' : 'Publish liquidity demand'}
                  <ArrowRight size={13} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  onClick={() => setInspectOpen(true)}
                >
                  <Eye size={13} strokeWidth={1.9} />
                  Inspect book
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  onClick={() =>
                    onOpenMarket ? onOpenMarket(focus.id) : onOpenMarkets()
                  }
                >
                  Market detail
                </button>
                <TextLink
                  onClick={() =>
                    onOpenLabTab ? onOpenLabTab('surveillance') : onOpenLab()
                  }
                >
                  Lab health
                  <ArrowRight size={11} strokeWidth={2} />
                </TextLink>
              </div>

              <div className="lm-desk__scan" aria-label="Depth scan">
                <header>
                  <Eyebrow>Depth scan</Eyebrow>
                  <TextLink onClick={onOpenMarkets}>
                    Full catalog
                    <ArrowRight size={11} strokeWidth={2} />
                  </TextLink>
                </header>
                <ul>
                  {scanMarkets.map((market) => {
                    const cents = spreadCents(market);
                    const health = marketHealth(market);
                    const flash = flashes[market.id];
                    return (
                      <li key={market.id}>
                        <button
                          type="button"
                          className={flash ? `is-flash-${flash}` : undefined}
                          onClick={() => setFocusId(market.id)}
                          onDoubleClick={() => {
                            setFocusId(market.id);
                            setInspectOpen(true);
                          }}
                        >
                          <span
                            className="lm-desk__scan-depth"
                            aria-hidden="true"
                            style={
                              {
                                '--d': `${(market.liquidityUsd / maxDepth) * 100}%`,
                              } as CSSProperties
                            }
                          />
                          <strong>{shortTitle(market.title, 34)}</strong>
                          <em data-numeric>{formatUsdCompact(market.liquidityUsd)}</em>
                          <small
                            className={
                              health.tone === 'good'
                                ? 'is-up'
                                : health.tone === 'critical'
                                  ? 'is-down'
                                  : undefined
                            }
                            data-numeric
                          >
                            {cents != null ? `${cents}¢` : '—'}
                          </small>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </>
          ) : (
            <p className="lm-desk__empty">
              No open books — sync markets to measure platform liquidity.
            </p>
          )}
        </section>

        <ScrollHint
          className="lm-desk__rail-scroll"
          fadeColor="#f5f6f8"
          cue="More controls"
        >
        <aside className="lm-desk__rail" aria-label="Liquidity controls">
          <section className="lm-desk__queue" aria-label="Spend gate">
            <header className="lm-desk__rail-head">
              <Eyebrow>Spend gate</Eyebrow>
              <TextLink
                onClick={() =>
                  onOpenLabTab ? onOpenLabTab('consensus') : onOpenLab()
                }
              >
                Lab
                <ArrowRight size={11} strokeWidth={2} />
              </TextLink>
            </header>
            <p className="lm-desk__rail-purpose">
              Authorize capital before buying network liquidity into venue books.
            </p>
            <div className="lm-desk__queue-grid">
              <button
                type="button"
                onClick={() =>
                  onOpenLabTab ? onOpenLabTab('consensus') : onOpenLab()
                }
              >
                <Shield size={14} strokeWidth={1.8} />
                <strong data-numeric>{voting}</strong>
                <span>Votes</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenLabTab ? onOpenLabTab('multisig') : onOpenLab()
                }
              >
                <Crosshair size={14} strokeWidth={1.8} />
                <strong data-numeric>{signing}</strong>
                <span>Sign</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenLabTab ? onOpenLabTab('tasks') : onOpenLab()
                }
              >
                <Activity size={14} strokeWidth={1.8} />
                <strong data-numeric>{tasksOpen}</strong>
                <span>Tasks</span>
              </button>
            </div>
          </section>

          <section className="lm-desk__watch" aria-label="Thin books">
            <header className="lm-desk__rail-head">
              <Eyebrow>Thin books</Eyebrow>
              <StatusIndicator
                tone={watchItems.length ? 'watch' : 'muted'}
                pulse={watchItems.some((w) => w.grade === 'critical')}
                label={watchItems.length ? `${watchItems.length}` : 'Healthy'}
              />
            </header>
            <p className="lm-desk__rail-purpose">
              Markets where depth or spread fails SLA — candidates for demand.
            </p>
            {watchItems.length === 0 ? (
              <p className="lm-desk__empty">Books within liquidity SLA</p>
            ) : (
              <ul>
                {watchItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.marketId) setFocusId(item.marketId);
                      }}
                      onDoubleClick={() => {
                        if (item.marketId) {
                          setFocusId(item.marketId);
                          setInspectOpen(true);
                        }
                      }}
                    >
                      <StatusIndicator
                        tone={item.grade === 'critical' ? 'critical' : 'watch'}
                        pulse={item.grade === 'critical'}
                        label={item.grade === 'critical' ? 'Thin' : 'Wide'}
                      />
                      <span className="lm-desk__watch-copy">
                        <strong>{shortTitle(item.title, 42)}</strong>
                        <small data-numeric>{item.meta}</small>
                      </span>
                      {'score' in item && item.score != null ? (
                        <StatusProgress
                          value={item.score}
                          tone={item.grade === 'critical' ? 'danger' : 'warn'}
                          compact
                          showValue
                          suffix=""
                        />
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {watchItems.length > 0 ? (
              <button
                type="button"
                className="lm-desk__empty-cta"
                onClick={onOpenRequestbook}
              >
                Cover with demand
                <ArrowRight size={12} strokeWidth={1.9} />
              </button>
            ) : null}
          </section>

          <section className="lm-desk__prov" aria-label="Provider risk" data-lm-tour="ws-provider-risk">
            <header className="lm-desk__rail-head">
              <Eyebrow>Provider risk</Eyebrow>
              <StatusIndicator
                tone={providerCritical ? 'critical' : riskProviders.length ? 'watch' : 'muted'}
                pulse={providerCritical > 0}
                label={
                  providerCritical
                    ? `${providerCritical} hot`
                    : riskProviders.length
                      ? `${riskProviders.length}`
                      : 'Clear'
                }
              />
            </header>
            <p className="lm-desk__rail-purpose">
              Track malicious Protocol providers — spoof, wash, churn — then pause or ban.
            </p>
            {riskProviders.length === 0 ? (
              <p className="lm-desk__empty">No elevated provider risk</p>
            ) : (
              <ul>
                {riskProviders.map((provider) => {
                  const topSignal = provider.signals[0];
                  const tone = riskTone(provider.riskScore);
                  return (
                    <li key={provider.id}>
                      <button
                        type="button"
                        onClick={() => setInspectProviderId(provider.id)}
                      >
                        <StatusIndicator
                          tone={
                            tone === 'critical'
                              ? 'critical'
                              : tone === 'watch'
                                ? 'watch'
                                : 'muted'
                          }
                          pulse={
                            provider.status === 'flagged' || provider.status === 'banned'
                          }
                          label={provider.status}
                        />
                        <span className="lm-desk__watch-copy">
                          <strong>{provider.name}</strong>
                          <small data-numeric>
                            R{provider.riskScore}
                            {topSignal
                              ? ` · ${signalLabel(topSignal.kind)}`
                              : ` · ${formatProviderUsd(provider.volume24hUsd)}`}
                          </small>
                        </span>
                        <ShieldAlert size={14} strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {riskProviders.length > 0 ? (
              <button
                type="button"
                className="lm-desk__empty-cta"
                data-lm-tour="ws-open-lab-surv"
                onClick={() => {
                  if (onOpenLabTab) onOpenLabTab('surveillance');
                  else onOpenLab();
                }}
              >
                Open Lab surveillance
                <ArrowRight size={12} strokeWidth={1.9} />
              </button>
            ) : null}
          </section>

          <section className="lm-desk__pipeline" aria-label="Network demand">
            <header className="lm-desk__rail-head">
              <Eyebrow>Network demand</Eyebrow>
              <StatusIndicator
                tone={liveLines.length ? 'live' : 'muted'}
                pulse={liveLines.length > 0}
                label={liveLines.length ? 'Filling' : 'Idle'}
              />
            </header>
            <p className="lm-desk__rail-purpose">
              Live Requestbook lines pulling Opfico liquidity into your books.
            </p>
            {liveLines.length === 0 ? (
              <button
                type="button"
                className="lm-desk__empty-cta"
                data-lm-tour="workspace-requestbook"
                onClick={onOpenRequestbook}
              >
                Launch demand
                <ArrowRight size={12} strokeWidth={1.9} />
              </button>
            ) : (
              <ul>
                {liveLines.map((line, index) => (
                  <li key={line.id}>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRequest ? onOpenRequest(line.id) : onOpenRequestbook()
                      }
                    >
                      <span className="lm-desk__pipe-step" data-numeric>
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="lm-desk__pipe-copy">
                        <strong>{shortTitle(line.title, 34)}</strong>
                        <small>
                          {line.kind === 'Camp' ? 'Campaign' : 'Broadcast'} · into book
                        </small>
                      </span>
                      <StatusProgress
                        value={line.fill}
                        tone={
                          line.fill >= 70
                            ? 'success'
                            : line.fill >= 35
                              ? 'info'
                              : 'warn'
                        }
                        compact
                        showValue
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
        </ScrollHint>
      </div>

      {tradeFeed.length > 0 ? (
        <section className="lm-desk__prints" aria-label="Flow hitting books">
          <Eyebrow>
            Flow on book
            <span aria-hidden="true"> · </span>
            <span data-numeric>{formatLiveClock(now)}</span>
          </Eyebrow>
          <ul>
            {tradeFeed.map((event) => (
              <li key={event.id} className={event.fresh ? 'is-fresh' : undefined}>
                <button type="button" onClick={() => setFocusId(event.marketId)}>
                  <StatusIndicator
                    tone={event.side === 'buy' ? 'live' : 'critical'}
                    pulse={event.fresh}
                  />
                  <strong data-numeric>{event.label}</strong>
                  <span>{event.meta}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {focus ? (
        <Sheet
          open={inspectOpen}
          onClose={() => setInspectOpen(false)}
          eyebrow="Book inspect"
          title={shortTitle(focus.title, 48)}
          width="md"
          footer={
            <>
              <button
                type="button"
                className="lm-btn lm-btn--ghost lm-btn--compact"
                onClick={() =>
                  onOpenMarket ? onOpenMarket(focus.id) : onOpenMarkets()
                }
              >
                Open market
              </button>
              <button
                type="button"
                className="lm-btn lm-btn--primary lm-btn--compact"
                onClick={() => {
                  setInspectOpen(false);
                  if (focusDemand && onOpenRequest) {
                    onOpenRequest(focusDemand.id);
                    return;
                  }
                  onOpenRequestbook();
                }}
              >
                {focusDemand ? 'Track demand' : 'Publish demand'}
                <ArrowRight size={13} strokeWidth={2} />
              </button>
            </>
          }
        >
          <ul className="lm-sheet__facts">
            <li>
              <span>Standing depth</span>
              <strong data-numeric>{formatUsdCompact(focus.liquidityUsd)}</strong>
            </li>
            <li>
              <span>24h volume</span>
              <strong data-numeric>{formatUsdCompact(focus.volume24h)}</strong>
            </li>
            <li>
              <span>Mid</span>
              <strong data-numeric>{focus.quote?.mid?.toFixed(2) ?? '—'}</strong>
            </li>
            <li>
              <span>Spread</span>
              <strong data-numeric>
                {focusSpread != null ? `${focusSpread}¢` : '—'}
              </strong>
            </li>
            <li>
              <span>Book quality</span>
              <strong data-numeric>H{focusHealth?.score ?? '—'}</strong>
            </li>
            <li>
              <span>Efficiency</span>
              <strong data-numeric>{focusEfficiency.toFixed(2)}×</strong>
            </li>
            <li>
              <span>Imbalance</span>
              <strong data-numeric>
                {focusImbalance >= 0 ? '+' : ''}
                {(focusImbalance * 100).toFixed(0)}%
              </strong>
            </li>
            <li>
              <span>Network cover</span>
              <strong data-numeric>
                {focusDemand ? `${Math.round(focusDemand.fillPct)}%` : 'None'}
              </strong>
            </li>
          </ul>
          <ImbalanceMeter value={focusImbalance} />
          <p className="lm-settings__hint" style={{ marginTop: '0.85rem' }}>
            {focusNeedsLiquidity
              ? 'Depth or spread is outside SLA — publish demand or raise Lab spend authorization.'
              : focusDemand
                ? 'Network demand is already covering this book — track fill velocity in Requestbook.'
                : 'Book is within liquidity SLA. Use Market detail for full catalog ops.'}
          </p>
          {onOpenClearing ? (
            <button
              type="button"
              className="lm-btn lm-btn--ghost lm-btn--compact"
              style={{ marginTop: '0.75rem' }}
              onClick={() => {
                setInspectOpen(false);
                onOpenClearing();
              }}
            >
              Clearing House
              <ArrowRight size={12} strokeWidth={2} />
            </button>
          ) : null}
        </Sheet>
      ) : null}

      <ProviderRiskSheet
        provider={inspectProvider}
        open={inspectProviderId != null}
        onClose={() => setInspectProviderId(null)}
        onAction={handleProviderAction}
        onOpenLab={() => {
          setInspectProviderId(null);
          if (onOpenLabTab) onOpenLabTab('surveillance');
          else onOpenLab();
        }}
        onOpenForce={
          onOpenForce
            ? () => {
                setInspectProviderId(null);
                onOpenForce();
              }
            : undefined
        }
      />
    </div>
  );
}
