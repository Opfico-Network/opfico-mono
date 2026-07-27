import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Briefcase,
  HelpCircle,
  Lightbulb,
  MessagesSquare,
  Pause,
  Play,
  Radar,
  Scale,
  Wallet,
} from 'lucide-react';
import { formatUsd } from '@opfico/liquidity-domain';
import { RingMeter, SparkArea } from './LiquidityCharts';
import { RiskEngineRail } from './RiskEngineRail';
import { StatusProgress } from './StatusPrimitives';
import { useDesk } from '../../domain/DeskContext';
import { useMakersForum } from '../../live/MakersForumContext';
import { formatForumTime, makerById } from '../../live/makersForum';
import { useNetworkPulse } from '../../live/NetworkPulseContext';
import { liveJitter } from '../../live/useLivePulse';

type UtilityTabId = 'risk' | 'forum' | 'capital' | 'portfolio' | 'trades' | 'activity';

const UTILITY_TABS: Array<{
  id: UtilityTabId;
  label: string;
  title: string;
  icon: typeof Radar;
}> = [
  { id: 'risk', label: 'Risk', title: 'Risk Engine', icon: Radar },
  { id: 'forum', label: 'Forum', title: 'Forum', icon: MessagesSquare },
  { id: 'capital', label: 'Capital', title: 'Capital', icon: Wallet },
  { id: 'portfolio', label: 'Book', title: 'Portfolio', icon: Briefcase },
  { id: 'trades', label: 'Trades', title: 'Trades', icon: ArrowLeftRight },
  { id: 'activity', label: 'Activity', title: 'Activity', icon: Activity },
];

const ROTATE_MS = 12000;
const PIN_MS = 45000;

function liveSpark(seed: number, tick: number, base: number, amp: number, n = 14): number[] {
  const beat = Math.floor(tick / 5);
  const softAmp = Math.max(1.2, amp * 0.18);
  return Array.from({ length: n }, (_, i) => {
    const wave = Math.sin(seed * 0.21 + beat * 0.08 + i * 0.55) * softAmp;
    const jitter = liveJitter(beat, seed, i) * softAmp * 0.35;
    return Math.max(0, base + wave + jitter);
  });
}

function formatDeskAge(iso: string, nowMs: number): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '—';
  const sec = Math.max(0, Math.round((nowMs - t) / 1000));
  if (sec < 60) return `${sec}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h`;
  return `${Math.floor(sec / 86400)}d`;
}

function ForumUtilityPanel() {
  const { setActiveNav } = useDesk();
  const forum = useMakersForum();
  const { now: forumNow } = forum;

  const forumRadar = useMemo(() => {
    const alerts = forum.posts.filter((p) => p.kind === 'alert');
    const rest = forum.posts.filter((p) => p.kind !== 'alert');
    return [...alerts, ...rest].slice(0, 10);
  }, [forum.posts]);

  const onlineMakers = useMemo(
    () => forum.makers.filter((m) => m.online).slice(0, 6),
    [forum.makers],
  );

  return (
    <div className="pp-utility-panel pp-utility-panel--forum" aria-label="Forum floor">
      <header className="pp-utility-panel__head">
        <div>
          <span>Floor radar</span>
          <strong data-numeric>{forum.onlineCount} online</strong>
        </div>
        <button type="button" className="pp-utility-panel__link" onClick={() => setActiveNav('forum')}>
          Open →
        </button>
      </header>

      {onlineMakers.length ? (
        <div className="pp-utility-panel__chips" aria-label="Makers online">
          {onlineMakers.map((m) => (
            <span key={m.id}>
              <i aria-hidden="true" />
              {m.handle}
            </span>
          ))}
        </div>
      ) : null}

      <ul className="pp-utility-panel__feed">
        {forumRadar.map((post) => {
          const author = makerById(post.authorId);
          const KindIcon =
            post.kind === 'alert'
              ? AlertTriangle
              : post.kind === 'insight'
                ? Lightbulb
                : post.kind === 'question'
                  ? HelpCircle
                  : MessagesSquare;
          return (
            <li key={post.id} data-kind={post.kind}>
              <button type="button" onClick={() => setActiveNav('forum')}>
                <span className="pp-utility-panel__kind" aria-hidden="true">
                  <KindIcon size={14} strokeWidth={2} />
                </span>
                <span>
                  <strong>{author?.handle ?? 'maker'}</strong>
                  <em>
                    {post.kind === 'alert' ? 'alert · ' : ''}
                    {formatForumTime(post.createdAt, forumNow)}
                  </em>
                  <p>{post.body}</p>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CapitalUtilityPanel() {
  const { state, setActiveNav } = useDesk();
  const { tick } = useNetworkPulse();
  const wallet = state.wallet;
  const openPositions = state.positions.filter((p) => p.status !== 'closed');

  const capitalTotal =
    wallet.availableUsd + wallet.allocatedUsd + wallet.claimableUsd + wallet.pendingUsd;
  const capitalUtil =
    capitalTotal > 0 ? Math.round((wallet.allocatedUsd / capitalTotal) * 100) : 0;
  const avgFill =
    openPositions.length > 0
      ? openPositions.reduce((s, p) => s + p.fillPct, 0) / openPositions.length
      : 0;

  const capitalSpark = useMemo(
    () => liveSpark(11, tick, wallet.availableUsd / 1000, Math.max(8, wallet.availableUsd / 18000)),
    [tick, wallet.availableUsd],
  );

  return (
    <div className="pp-utility-panel pp-utility-panel--capital" aria-label="Capital rails">
      <header className="pp-utility-panel__head">
        <div>
          <span>Capital</span>
          <strong data-numeric>{formatUsd(wallet.availableUsd)}</strong>
        </div>
        <button type="button" className="pp-utility-panel__link" onClick={() => setActiveNav('wallet')}>
          Wallet →
        </button>
      </header>

      <div className="pp-utility-panel__viz">
        <RingMeter
          value={capitalUtil}
          label="In book"
          detail={formatUsd(wallet.allocatedUsd)}
          tone={capitalUtil >= 70 ? 'warn' : 'ok'}
        />
        <div className="pp-utility-panel__spark">
          <span>Available</span>
          <SparkArea values={capitalSpark} tone="bid" label="Available capital" />
          <em data-numeric>{formatUsd(wallet.availableUsd)}</em>
        </div>
      </div>

      <div
        className="pp-utility-panel__alloc"
        aria-label="Capital mix"
        style={
          {
            '--pp-alloc-avail': `${capitalTotal ? (wallet.availableUsd / capitalTotal) * 100 : 0}%`,
            '--pp-alloc-book': `${capitalTotal ? (wallet.allocatedUsd / capitalTotal) * 100 : 0}%`,
            '--pp-alloc-claim': `${capitalTotal ? (wallet.claimableUsd / capitalTotal) * 100 : 0}%`,
            '--pp-alloc-pend': `${capitalTotal ? (wallet.pendingUsd / capitalTotal) * 100 : 0}%`,
          } as CSSProperties
        }
      >
        <i data-seg="avail" />
        <i data-seg="book" />
        <i data-seg="claim" />
        <i data-seg="pend" />
      </div>
      <ul className="pp-utility-panel__legend">
        <li data-seg="avail">Avail</li>
        <li data-seg="book">Book</li>
        <li data-seg="claim">Claim</li>
        <li data-seg="pend">Pend</li>
      </ul>

      <section className="pp-utility-panel__block">
        <header className="pp-utility-panel__block-head">
          <strong>Open book</strong>
          <em data-numeric>
            {openPositions.length
              ? `${openPositions.length} · ${Math.round(avgFill)}% avg`
              : 'idle'}
          </em>
        </header>
        {openPositions.length ? (
          <ul className="pp-utility-panel__books">
            {openPositions.slice(0, 4).map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => setActiveNav('positions')}>
                  <strong>{p.title}</strong>
                  <span data-numeric>{formatUsd(p.capacityUsd)}</span>
                  <StatusProgress
                    value={p.fillPct}
                    tone={p.fillPct >= 70 ? 'success' : 'info'}
                    compact
                  />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="pp-utility-panel__hint">Commit from Hot demand to open slots.</p>
        )}
      </section>

      <div className="pp-utility-panel__actions">
        <button type="button" onClick={() => setActiveNav('wallet')}>
          <Wallet size={14} strokeWidth={1.85} aria-hidden="true" />
          Funds
        </button>
        <button
          type="button"
          className={wallet.claimableUsd > 0 ? 'is-hot' : undefined}
          onClick={() => setActiveNav('clearance')}
          disabled={wallet.claimableUsd <= 0 && wallet.pendingUsd <= 0}
        >
          <Scale size={14} strokeWidth={1.85} aria-hidden="true" />
          Clearance
          {wallet.claimableUsd > 0 ? <em data-numeric>{formatUsd(wallet.claimableUsd)}</em> : null}
        </button>
      </div>
    </div>
  );
}

function PortfolioUtilityPanel() {
  const { state, setActiveNav } = useDesk();
  const openPositions = state.positions.filter((p) => p.status !== 'closed');
  const liveQuotes = state.quotes.filter((q) => q.status === 'live' || q.status === 'breached');
  const bookNotional = openPositions.reduce((s, p) => s + p.capacityUsd, 0);
  const filledNotional = openPositions.reduce((s, p) => s + p.filledUsd, 0);
  const avgFill =
    openPositions.length > 0
      ? openPositions.reduce((s, p) => s + p.fillPct, 0) / openPositions.length
      : 0;

  return (
    <div className="pp-utility-panel pp-utility-panel--portfolio" aria-label="Portfolio book">
      <header className="pp-utility-panel__head">
        <div>
          <span>Open book</span>
          <strong data-numeric>
            {openPositions.length
              ? `${openPositions.length} · ${formatUsd(bookNotional)}`
              : 'Idle'}
          </strong>
        </div>
        <button
          type="button"
          className="pp-utility-panel__link"
          onClick={() => setActiveNav('positions')}
        >
          Positions →
        </button>
      </header>

      <div className="pp-utility-panel__viz">
        <RingMeter
          value={Math.round(avgFill)}
          label="Fill"
          detail={formatUsd(filledNotional)}
          tone={avgFill >= 70 ? 'warn' : 'ok'}
        />
        <div className="pp-utility-panel__spark">
          <span>Working quotes</span>
          <em data-numeric>{liveQuotes.length}</em>
          <p>
            {liveQuotes.length
              ? `${liveQuotes.filter((q) => q.status === 'breached').length} breached · desk book live`
              : 'No live quotes on router path'}
          </p>
        </div>
      </div>

      {openPositions.length ? (
        <ul className="pp-utility-panel__books">
          {openPositions.slice(0, 6).map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => setActiveNav('positions')}>
                <strong>{p.title}</strong>
                <span data-numeric>{formatUsd(p.capacityUsd)}</span>
                <StatusProgress
                  value={p.fillPct}
                  tone={p.fillPct >= 70 ? 'success' : 'info'}
                  compact
                />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="pp-utility-panel__hint">Commit from Hot demand to open portfolio slots.</p>
      )}

      {liveQuotes.length ? (
        <section className="pp-utility-panel__block">
          <header className="pp-utility-panel__block-head">
            <strong>Live quotes</strong>
            <em data-numeric>{liveQuotes.length}</em>
          </header>
          <ul className="pp-utility-panel__quotes">
            {liveQuotes.slice(0, 4).map((q) => (
              <li key={q.id} data-status={q.status}>
                <button type="button" onClick={() => setActiveNav('trading')}>
                  <strong>{q.outcomeLabel ?? q.side}</strong>
                  <em data-numeric>
                    {formatUsd(q.sizeUsd)} · {q.spreadBps} bps
                  </em>
                  <span>{q.status}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function TradesUtilityPanel() {
  const { state, openProfile } = useDesk();
  const { now } = useNetworkPulse();
  const trades = state.trades;
  const volume = trades.reduce((s, t) => s + t.notionalUsd, 0);
  const avgLatency =
    trades.length > 0
      ? Math.round(trades.reduce((s, t) => s + (t.latencyMs ?? 0), 0) / trades.length)
      : 0;

  return (
    <div className="pp-utility-panel pp-utility-panel--trades" aria-label="Recent trades">
      <header className="pp-utility-panel__head">
        <div>
          <span>Session trades</span>
          <strong data-numeric>
            {trades.length ? `${trades.length} · ${formatUsd(volume)}` : 'No fills'}
          </strong>
        </div>
        <button
          type="button"
          className="pp-utility-panel__link"
          onClick={() => openProfile('standing')}
        >
          Standing →
        </button>
      </header>

      <ul className="pp-utility-panel__statrow" aria-label="Trade stats">
        <li>
          <span>Fills</span>
          <em data-numeric>{trades.length}</em>
        </li>
        <li>
          <span>Volume</span>
          <em data-numeric>{formatUsd(volume)}</em>
        </li>
        <li>
          <span>Latency</span>
          <em data-numeric>{avgLatency ? `${avgLatency}ms` : '—'}</em>
        </li>
        <li>
          <span>PnL</span>
          <em data-numeric>{formatUsd(state.risk.sessionPnlUsd)}</em>
        </li>
      </ul>

      {trades.length ? (
        <ul className="pp-utility-panel__tape">
          {trades.slice(0, 8).map((t) => (
            <li key={t.id} data-side={t.side}>
              <button type="button" onClick={() => openProfile('standing')}>
                <b>{t.side === 'buy' ? 'B' : 'S'}</b>
                <span>
                  <strong>{t.outcomeLabel ?? t.marketId}</strong>
                  <em>
                    {formatDeskAge(t.at, now)}
                    {t.latencyMs != null ? ` · ${t.latencyMs}ms` : ''}
                    {t.efficiencyPct != null ? ` · ${t.efficiencyPct.toFixed(0)}%` : ''}
                  </em>
                </span>
                <i data-numeric>{formatUsd(t.notionalUsd)}</i>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="pp-utility-panel__hint">Fills land here once quotes match on connected venues.</p>
      )}
    </div>
  );
}

function ActivityUtilityPanel() {
  const { state, setActiveNav } = useDesk();
  const { now } = useNetworkPulse();
  const feed = state.activity.slice(0, 10);

  return (
    <div className="pp-utility-panel pp-utility-panel--activity" aria-label="Desk activity">
      <header className="pp-utility-panel__head">
        <div>
          <span>Desk feed</span>
          <strong data-numeric>{state.activity.length} events</strong>
        </div>
        <button
          type="button"
          className="pp-utility-panel__link"
          onClick={() => setActiveNav('overview')}
        >
          Workspace →
        </button>
      </header>

      {feed.length ? (
        <ul className="pp-utility-panel__feed pp-utility-panel__feed--activity">
          {feed.map((entry) => (
            <li key={entry.id} data-kind={entry.kind}>
              <button type="button" onClick={() => setActiveNav('overview')}>
                <span className="pp-utility-panel__kind" aria-hidden="true">
                  <Activity size={14} strokeWidth={2} />
                </span>
                <span>
                  <strong>{entry.title}</strong>
                  <em>{formatDeskAge(entry.at, now)}</em>
                  <p>{entry.detail}</p>
                  {entry.amountUsd != null ? (
                    <b data-numeric>{formatUsd(entry.amountUsd)}</b>
                  ) : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="pp-utility-panel__hint">Desk actions will stream here as you commit and quote.</p>
      )}
    </div>
  );
}

export function WorkspaceUtilityRail() {
  const forum = useMakersForum();
  const { state } = useDesk();
  const claimable = state.wallet.claimableUsd;
  const killSwitch = state.risk.controls.killSwitch;
  const openPositions = state.positions.filter((p) => p.status !== 'closed').length;

  const [activeId, setActiveId] = useState<UtilityTabId>('risk');
  const [autoplay, setAutoplay] = useState(true);
  const [interactionPause, setInteractionPause] = useState(false);
  const [progress, setProgress] = useState(0);
  const pinUntilRef = useRef(0);

  const activeIndex = Math.max(
    0,
    UTILITY_TABS.findIndex((t) => t.id === activeId),
  );
  const active = UTILITY_TABS[activeIndex] ?? UTILITY_TABS[0];
  const rotating = autoplay && !interactionPause;

  const selectTab = useCallback((id: UtilityTabId) => {
    setActiveId(id);
    pinUntilRef.current = performance.now() + PIN_MS;
    setProgress(0);
  }, []);

  useEffect(() => {
    if (!autoplay || interactionPause) {
      setProgress(0);
      return;
    }

    let cancelled = false;
    let raf = 0;
    let cycleStart = performance.now();

    const step = (now: number) => {
      if (cancelled) return;

      if (now < pinUntilRef.current) {
        setProgress(0);
        cycleStart = now;
        raf = window.requestAnimationFrame(step);
        return;
      }

      const elapsed = now - cycleStart;
      setProgress(Math.min(100, (elapsed / ROTATE_MS) * 100));
      if (elapsed >= ROTATE_MS) {
        setActiveId((prev) => {
          const idx = UTILITY_TABS.findIndex((t) => t.id === prev);
          return UTILITY_TABS[(idx + 1) % UTILITY_TABS.length].id;
        });
        cycleStart = now;
        setProgress(0);
      }
      raf = window.requestAnimationFrame(step);
    };

    raf = window.requestAnimationFrame(step);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [autoplay, interactionPause]);

  const tabMeta = (id: UtilityTabId): string | number | null => {
    if (id === 'forum') return forum.onlineCount || null;
    if (id === 'capital') return claimable > 0 ? formatUsd(claimable) : null;
    if (id === 'risk') return killSwitch ? '!' : null;
    if (id === 'portfolio') return openPositions || null;
    if (id === 'trades') return state.trades.length || null;
    if (id === 'activity') return state.activity.length || null;
    return null;
  };

  const statusLabel = !autoplay
    ? 'Manual'
    : interactionPause
      ? 'Paused · hover'
      : `Auto · ${activeIndex + 1}/${UTILITY_TABS.length}`;

  return (
    <aside
      className={[
        'pp-util-deck__rail',
        'pp-utility-rail',
        killSwitch ? 'is-halted' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label="Workspace utilities"
      onMouseEnter={() => setInteractionPause(true)}
      onMouseLeave={() => setInteractionPause(false)}
      onFocusCapture={() => setInteractionPause(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setInteractionPause(false);
        }
      }}
    >
      <header className="pp-utility-rail__head">
        <div className="pp-utility-rail__title">
          <strong>{active.title}</strong>
          <span>{statusLabel}</span>
        </div>
        <button
          type="button"
          className="pp-utility-rail__auto"
          aria-pressed={autoplay}
          title={autoplay ? 'Pause auto tabs' : 'Resume auto tabs'}
          onClick={() => {
            setAutoplay((v) => !v);
            pinUntilRef.current = 0;
            setProgress(0);
          }}
        >
          {autoplay ? <Pause size={13} strokeWidth={2.2} /> : <Play size={13} strokeWidth={2.2} />}
        </button>
      </header>

      <nav className="pp-utility-rail__tabs" aria-label="Utility tabs">
        {UTILITY_TABS.map((tab) => {
          const Icon = tab.icon;
          const meta = tabMeta(tab.id);
          const selected = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              className={selected ? 'is-active' : undefined}
              aria-pressed={selected}
              onClick={() => selectTab(tab.id)}
            >
              <Icon size={13} strokeWidth={2} aria-hidden="true" />
              <span>{tab.label}</span>
              {meta != null ? <em data-numeric>{meta}</em> : null}
            </button>
          );
        })}
      </nav>

      <div
        className="pp-utility-rail__progress"
        aria-hidden="true"
        data-active={rotating ? '1' : '0'}
      >
        <i style={{ width: `${rotating ? progress : 0}%` }} />
      </div>

      <div className="pp-utility-rail__stage" key={activeId}>
        {activeId === 'risk' ? <RiskEngineRail /> : null}
        {activeId === 'forum' ? <ForumUtilityPanel /> : null}
        {activeId === 'capital' ? <CapitalUtilityPanel /> : null}
        {activeId === 'portfolio' ? <PortfolioUtilityPanel /> : null}
        {activeId === 'trades' ? <TradesUtilityPanel /> : null}
        {activeId === 'activity' ? <ActivityUtilityPanel /> : null}
      </div>
    </aside>
  );
}
