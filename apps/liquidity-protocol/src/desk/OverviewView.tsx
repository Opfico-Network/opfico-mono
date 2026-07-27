import { useMemo, useState } from 'react';
import {
  Crosshair,
  Flame,
  MessagesSquare,
  Radar,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { formatUsd, inferPathway, pathwayMeta } from '@opfico/liquidity-domain';
import { SparkArea } from '../components/desk/LiquidityCharts';
import { WorkspaceUtilityRail } from '../components/desk/WorkspaceUtilityRail';
import { useDesk } from '../domain/DeskContext';
import type { DeskNavId } from '../domain/DeskContext';
import { useNetworkPulse } from '../live/NetworkPulseContext';
import { useMakersForum } from '../live/MakersForumContext';
import {
  computeMakerAwareness,
  EDGE_TAG_LABEL,
  laneRows,
  type EdgeLane,
} from '../live/makerAwareness';
import { computeRiskMonitors } from '../live/riskMonitors';
import { liveJitter } from '../live/useLivePulse';
import { PathwayThumb } from '../visuals/thumbs';

const MAKER_SPACES: Array<{
  id: DeskNavId;
  label: string;
  accent: string;
  icon: typeof Target;
}> = [
  { id: 'makerbook', label: 'Makerbook', accent: 'teal', icon: Target },
  { id: 'risk', label: 'Risk Engine', accent: 'red', icon: Radar },
  { id: 'forum', label: 'Forum', accent: 'violet', icon: MessagesSquare },
];

const LANES: Array<{ id: EdgeLane; label: string }> = [
  { id: 'for-you', label: 'For you' },
  { id: 'hottest', label: 'Hot markets' },
  { id: 'earn', label: 'Highest earn' },
];

/** Calm spark — updates infrequently with tiny drift so charts feel live, not jittery. */
function liveSpark(seed: number, tick: number, base: number, amp: number, n = 14): number[] {
  const beat = Math.floor(tick / 5);
  const softAmp = Math.max(1.2, amp * 0.18);
  return Array.from({ length: n }, (_, i) => {
    const wave = Math.sin(seed * 0.21 + beat * 0.08 + i * 0.55) * softAmp;
    const jitter = liveJitter(beat, seed, i) * softAmp * 0.35;
    return Math.max(0, base + wave + jitter);
  });
}

export function OverviewView() {
  const {
    state,
    offers,
    setActiveNav,
    setSelectedOfferId,
    setMakerPathwayFilter,
    openCommitWizard,
  } = useDesk();
  const { tick } = useNetworkPulse();
  const forum = useMakersForum();
  const [lane, setLane] = useState<EdgeLane>('for-you');

  const openPositions = state.positions.filter((p) => p.status !== 'closed');
  const liveQuotes = state.quotes.filter((q) => q.status === 'live');
  const connectedPorts = state.ports.filter((p) => p.status === 'connected');
  const wallet = state.wallet;
  const threat = useMemo(() => computeRiskMonitors(Math.floor(tick / 4)), [tick]);
  const killSwitch = state.risk.controls.killSwitch;
  const sessionPnl = state.risk.sessionPnlUsd;
  const bookNotional = openPositions.reduce((s, p) => s + p.capacityUsd, 0);
  const providerName = state.provider.name?.split(' ')[0] ?? 'Maker';

  const avgFill =
    openPositions.length > 0
      ? openPositions.reduce((s, p) => s + p.fillPct, 0) / openPositions.length
      : 0;

  const connectedVenueIds = useMemo(
    () => new Set(connectedPorts.map((p) => p.id)),
    [connectedPorts],
  );
  const familiarVenueIds = useMemo(
    () =>
      new Set(
        openPositions
          .map((p) => p.venueId)
          .filter((id): id is string => Boolean(id)),
      ),
    [openPositions],
  );

  const awareness = useMemo(
    () =>
      computeMakerAwareness(offers, {
        availableUsd: wallet.availableUsd,
        connectedVenueIds,
        providerId: state.provider.id,
        familiarVenueIds,
        tick: Math.floor(tick / 6),
      }),
    [
      offers,
      wallet.availableUsd,
      connectedVenueIds,
      state.provider.id,
      familiarVenueIds,
      tick,
    ],
  );

  const laneFeed = useMemo(() => laneRows(awareness, lane).slice(0, 8), [awareness, lane]);

  const edgeSpark = useMemo(
    () => liveSpark(17, tick, Math.max(12, awareness.estEdgeUsd / 40), 8, 14),
    [tick, awareness.estEdgeUsd],
  );
  const capitalSpark = useMemo(
    () => liveSpark(11, tick, wallet.availableUsd / 1000, Math.max(8, wallet.availableUsd / 18000)),
    [tick, wallet.availableUsd],
  );
  const fillSpark = useMemo(
    () => liveSpark(23, tick, Math.max(8, avgFill), 9, 12),
    [tick, avgFill],
  );
  const pnlSpark = useMemo(
    () => liveSpark(41, tick, 40 + sessionPnl / 80, Math.max(4, Math.abs(sessionPnl) / 120 + 5), 12),
    [tick, sessionPnl],
  );

  function spaceMeta(id: DeskNavId): string | number {
    if (id === 'makerbook') return offers.length;
    if (id === 'risk') return killSwitch ? '!' : threat.threatIndex;
    if (id === 'forum') return forum.onlineCount || '';
    return '';
  }

  function openDemand(offerId: string) {
    const offer = offers.find((o) => o.requestId === offerId);
    if (offer) setMakerPathwayFilter(inferPathway(offer));
    setSelectedOfferId(offerId);
    setActiveNav('makerbook');
  }

  return (
    <div className="pp-view pp-overview" data-protocol-tour="dash-hero">
      <div className="pp-workspace-shell">
        <div className="pp-workspace-shell__stage">
          <nav className="pp-space-dock" aria-label="Apps">
            <div className="pp-space-dock__launch">
              <span className="pp-space-dock__title">Apps</span>
              <div className="pp-space-dock__row">
                {MAKER_SPACES.map((space) => {
                  const Icon = space.icon;
                  const meta = spaceMeta(space.id);
                  const badge = meta === '' ? null : meta;
                  return (
                    <button
                      key={space.id}
                      type="button"
                      className="pp-space-dock__item"
                      data-accent={space.accent}
                      onClick={() => setActiveNav(space.id)}
                    >
                      <span className="pp-space-dock__glyph" aria-hidden="true">
                        <Icon size={20} strokeWidth={1.75} />
                        {badge != null ? <em data-numeric>{badge}</em> : null}
                      </span>
                      <strong>{space.label}</strong>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pp-space-dock__utils" aria-label="Desk metrics">
              <div className="pp-space-dock__metrics">
                <button
                  type="button"
                  className="pp-space-dock__metric"
                  onClick={() => setActiveNav('wallet')}
                >
                  <span>Avail</span>
                  <strong data-numeric>{formatUsd(wallet.availableUsd)}</strong>
                  <span className="pp-space-dock__spark" aria-hidden="true">
                    <SparkArea values={capitalSpark} tone="bid" label="Available capital" />
                  </span>
                </button>

                <button
                  type="button"
                  className="pp-space-dock__metric"
                  onClick={() => setActiveNav('makerbook')}
                >
                  <span>Quotes</span>
                  <strong data-numeric>{liveQuotes.length}</strong>
                </button>

                <button
                  type="button"
                  className="pp-space-dock__metric"
                  onClick={() => setActiveNav('positions')}
                >
                  <span>Book</span>
                  <strong data-numeric>
                    {openPositions.length
                      ? `${openPositions.length} · ${Math.round(avgFill)}%`
                      : '—'}
                  </strong>
                  <span className="pp-space-dock__spark" aria-hidden="true">
                    <SparkArea values={fillSpark} tone="neutral" label="Fill rate" />
                  </span>
                </button>

                <button
                  type="button"
                  className={[
                    'pp-space-dock__metric',
                    sessionPnl < 0 ? 'is-alert' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setActiveNav('risk')}
                >
                  <span>PnL</span>
                  <strong data-numeric>{formatUsd(sessionPnl)}</strong>
                  <span className="pp-space-dock__spark" aria-hidden="true">
                    <SparkArea
                      values={pnlSpark}
                      tone={sessionPnl < 0 ? 'ask' : 'bid'}
                      label="Session PnL"
                    />
                  </span>
                </button>

                <button
                  type="button"
                  className="pp-space-dock__metric"
                  onClick={() => setActiveNav('ports')}
                >
                  <span>Ports</span>
                  <strong data-numeric>
                    {connectedPorts.length}/{state.ports.length}
                  </strong>
                </button>

                <button
                  type="button"
                  className={[
                    'pp-space-dock__metric',
                    wallet.claimableUsd > 0 ? 'is-alert' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setActiveNav('clearance')}
                >
                  <span>Claim</span>
                  <strong data-numeric>{formatUsd(wallet.claimableUsd)}</strong>
                </button>

                <div className="pp-space-dock__metric is-static" title="Open book notional">
                  <span>Depth</span>
                  <strong data-numeric>{formatUsd(bookNotional)}</strong>
                </div>
              </div>
            </div>
          </nav>

          <div className="pp-util-deck">
            <div className="pp-util-deck__main">
              <div className="pp-util-deck__work">
                <section className="pp-util pp-edge-radar" aria-label="Edge radar">
                  <header className="pp-edge-radar__head">
                    <div className="pp-edge-radar__identity">
                      <span className="pp-util__glyph" aria-hidden="true">
                        <Crosshair size={16} strokeWidth={2} />
                      </span>
                      <div>
                        <span>Edge radar</span>
                        <strong>
                          {providerName}&apos;s lane ·{' '}
                          <em data-numeric>{awareness.signalCount} signals</em>
                        </strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="pp-util__link"
                      onClick={() => setActiveNav('makerbook')}
                    >
                      Makerbook →
                    </button>
                  </header>

                  <div className="pp-edge-radar__brief" aria-label="Personalized earn brief">
                    <div className="pp-edge-radar__brief-main">
                      <span>Est. edge on your top fits</span>
                      <strong data-numeric>{formatUsd(awareness.estEdgeUsd)}</strong>
                      <div className="pp-edge-radar__spark" aria-hidden="true">
                        <SparkArea values={edgeSpark} tone="bid" label="Edge estimate" />
                      </div>
                    </div>
                    <ul className="pp-edge-radar__brief-stats">
                      <li>
                        <Zap size={12} strokeWidth={2} aria-hidden="true" />
                        <span>Deployable</span>
                        <em data-numeric>{formatUsd(awareness.deployableUsd)}</em>
                      </li>
                      <li>
                        <Flame size={12} strokeWidth={2} aria-hidden="true" />
                        <span>Hot markets</span>
                        <em data-numeric>{awareness.hotMarkets.length}</em>
                      </li>
                      <li>
                        <TrendingUp size={12} strokeWidth={2} aria-hidden="true" />
                        <span>Session PnL</span>
                        <em data-numeric>{formatUsd(sessionPnl)}</em>
                      </li>
                      <li>
                        <Sparkles size={12} strokeWidth={2} aria-hidden="true" />
                        <span>Claimable</span>
                        <em data-numeric>{formatUsd(wallet.claimableUsd)}</em>
                      </li>
                    </ul>
                  </div>

                  {awareness.hotMarkets.length ? (
                    <div className="pp-edge-radar__markets" aria-label="Hot markets">
                      <header>
                        <strong>Hot markets</strong>
                        <em>volume · imbalance · rebate</em>
                      </header>
                      <div className="pp-edge-radar__market-row">
                        {awareness.hotMarkets.slice(0, 6).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => openDemand(m.offerId)}
                            title={`${m.venueName} · ${m.category}`}
                          >
                            <strong>{m.title}</strong>
                            <em>
                              {m.venueName}
                              {m.imbalancePct >= 8 ? ` · ${m.imbalancePct.toFixed(0)}% skew` : ''}
                            </em>
                            <b data-numeric>
                              {m.edgeHintBps} bps
                              {m.volume24h > 0 ? ` · ${formatUsd(m.volume24h)}` : ''}
                            </b>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="pp-edge-radar__lanes" role="tablist" aria-label="Opportunity lanes">
                    {LANES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={lane === item.id}
                        className={lane === item.id ? 'is-active' : undefined}
                        onClick={() => setLane(item.id)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  {!laneFeed.length ? (
                    <div className="pp-util__empty">
                      <p>No eligible demand on your connected ports yet.</p>
                      <button
                        type="button"
                        className="lm-btn lm-btn--primary lm-btn--compact"
                        onClick={() => setActiveNav('ports')}
                      >
                        Authenticate ports
                      </button>
                    </div>
                  ) : (
                    <ul className="pp-edge-radar__feed">
                      {laneFeed.map((row) => {
                        const path = inferPathway(row.offer);
                        const meta = pathwayMeta(path);
                        const venueLive = connectedVenueIds.has(row.offer.venueId);
                        return (
                          <li key={row.offer.requestId} data-tag={row.tag}>
                            <button
                              type="button"
                              className="pp-edge-radar__main"
                              data-accent={meta.accent}
                              onClick={() => openDemand(row.offer.requestId)}
                            >
                              <PathwayThumb id={path} size="sm" />
                              <span className="pp-edge-radar__copy">
                                <span className="pp-edge-radar__tags">
                                  <i data-tag={row.tag}>{EDGE_TAG_LABEL[row.tag]}</i>
                                  <i data-heat={row.heat >= 70 ? 'hot' : 'warm'}>
                                    heat {row.heat}
                                  </i>
                                </span>
                                <strong>{row.offer.title}</strong>
                                <em>
                                  {row.offer.venueName} · {meta.shortLabel} ·{' '}
                                  {row.offer.maxSpreadBps} bps · {row.offer.providersInterested}{' '}
                                  makers
                                </em>
                                <p>{row.why}</p>
                              </span>
                              <span className="pp-edge-radar__earn">
                                <b data-numeric>{formatUsd(row.earnEstUsd)}</b>
                                <span>est. earn</span>
                                <em data-numeric>
                                  {row.edgeBps} bps · {formatUsd(row.offer.capitalUsd)}
                                </em>
                              </span>
                            </button>
                            <button
                              type="button"
                              className="pp-edge-radar__act"
                              disabled={!venueLive}
                              title={
                                venueLive
                                  ? 'Commit capacity'
                                  : `Connect ${row.offer.venueName} first`
                              }
                              onClick={() => openCommitWizard(row.offer.requestId)}
                            >
                              {venueLive ? 'Take edge' : 'Port'}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <footer className="pp-edge-radar__footer">
                    <div>
                      <span>Working book</span>
                      <strong data-numeric>
                        {openPositions.length
                          ? `${openPositions.length} slots · ${Math.round(avgFill)}% filled`
                          : 'No open slots — commit to start earning'}
                      </strong>
                    </div>
                    <div className="pp-edge-radar__footer-actions">
                      {wallet.claimableUsd > 0 ? (
                        <button
                          type="button"
                          className="is-hot"
                          onClick={() => setActiveNav('clearance')}
                        >
                          Claim {formatUsd(wallet.claimableUsd)}
                        </button>
                      ) : null}
                      <button type="button" onClick={() => setActiveNav('positions')}>
                        Positions →
                      </button>
                    </div>
                  </footer>
                </section>
              </div>
            </div>
          </div>
        </div>

        <WorkspaceUtilityRail />
      </div>
    </div>
  );
}
