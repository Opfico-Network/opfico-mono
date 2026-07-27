import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import {
  Activity,
  Bell,
  Blocks,
  BookOpen,
  Cable,
  ChevronDown,
  ExternalLink,
  Layers,
  LineChart,
  LogOut,
  MessagesSquare,
  Radar,
  Route,
  Scale,
  Settings2,
  Target,
  Trophy,
  UserRound,
  Wallet,
  type LucideProps,
} from 'lucide-react';
import { formatUsd, inferPathway, MAKER_RANKS, nextRank } from '@opfico/liquidity-domain';
import {
  countUnreadNotifications,
  NotificationsPanel,
  type NotificationNavTarget,
} from './NotificationsPanel';
import { GlobalSearch } from './GlobalSearch';
import { useDesk, type DeskNavId } from '../../domain/DeskContext';
import { buildSearchIndex, type SearchAction } from '../../search/model';
import { DOCS_APP_URL } from '../../urls';

export type ProtocolPageHeaderProps = {
  titleLines: [string, string?];
  descriptionLines: [string, string?];
  icon?: ComponentType<LucideProps>;
  accountName: string;
  walletAddress?: string;
  walletName?: string;
  onDisconnect: () => void;
  sandboxHref?: string | null;
  notificationCount?: number;
  onNotifyNavigate?: (target: NotificationNavTarget) => void;
};

type MenuLink = {
  id: DeskNavId;
  label: string;
  icon: typeof Wallet;
  meta?: string;
};

function renderDisplayLine(line: string) {
  if (!line.endsWith('.')) return line;
  return (
    <>
      {line.slice(0, -1)}
      <span className="opfico-accent-period">.</span>
    </>
  );
}

/** Stacked Cabrisa page header — mirrors LM AppPageHeader. */
export function ProtocolPageHeader({
  titleLines,
  descriptionLines,
  icon: Icon,
  accountName,
  walletAddress,
  walletName,
  onDisconnect,
  sandboxHref,
  notificationCount,
  onNotifyNavigate,
}: ProtocolPageHeaderProps) {
  const {
    state,
    setActiveNav,
    openProfile,
    activeNav,
    offers,
    setSelectedOfferId,
    setMakerPathwayFilter,
  } = useDesk();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [menuTab, setMenuTab] = useState<'desk' | 'capital' | 'tools'>('desk');
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [line1, line2] = titleLines;
  const [desc1, desc2] = descriptionLines;
  const unread = useMemo(
    () => notificationCount ?? countUnreadNotifications(),
    [notificationCount],
  );
  const initials =
    accountName
      .split(/[\s.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'LP';

  const openPositions = state.positions.filter((p) => p.status !== 'closed');
  const liveQuotes = state.quotes.filter((q) => q.status === 'live').length;
  const fundBookUsd = useMemo(() => {
    let sum = 0;
    for (const p of openPositions) {
      const offer = state.offers.find((o) => o.requestId === p.offerId);
      if (!offer) continue;
      if (offer.kind === 'fund' || inferPathway(offer) === 'managed_fund') sum += p.capacityUsd;
    }
    return sum;
  }, [openPositions, state.offers]);

  const { availableUsd, allocatedUsd, claimableUsd, pendingUsd, withdrawnUsd } = state.wallet;
  const router = state.routers.find((r) => r.id === state.activeRouterId);
  const { progress } = state;
  const rankMeta = MAKER_RANKS.find((r) => r.id === progress.rankId);
  const nextProgress = nextRank(progress);
  const xpFloor = rankMeta?.xpRequired ?? 0;
  const xpCeil = nextProgress?.xpRequired ?? progress.xp + 100;
  const xpPct = Math.min(
    100,
    ((progress.xp - xpFloor) / Math.max(1, xpCeil - xpFloor)) * 100,
  );
  const earnedBadges = progress.badges.filter((b) => b.earnedAt).length;

  const searchItems = useMemo(
    () => buildSearchIndex({ offers, state }),
    [offers, state],
  );

  function handleSearchSelect(action: SearchAction) {
    setMenuOpen(false);
    setNotifyOpen(false);
    if (action.kind === 'nav') {
      setActiveNav(action.nav);
      return;
    }
    if (action.kind === 'offer') {
      const offer = offers.find((o) => o.requestId === action.offerId);
      if (offer) setMakerPathwayFilter(inferPathway(offer));
      setSelectedOfferId(action.offerId);
      setActiveNav('makerbook');
      return;
    }
    if (action.kind === 'position') {
      setActiveNav('positions');
      return;
    }
    if (action.kind === 'port') {
      setActiveNav('ports');
    }
  }

  useEffect(() => {
    if (!menuOpen) {
      setMenuTab('desk');
      return;
    }
    function onPointer(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  function go(nav: DeskNavId) {
    setMenuOpen(false);
    setNotifyOpen(false);
    setActiveNav(nav);
  }

  const deskLinks: MenuLink[] = [
    { id: 'overview', label: 'Workspace', icon: Layers },
    { id: 'makerbook', label: 'Makerbook', icon: Target, meta: String(state.offers.length) },
    {
      id: 'positions',
      label: 'Positions',
      icon: Activity,
      meta: String(openPositions.length),
    },
    {
      id: 'trading',
      label: 'Trading',
      icon: LineChart,
      meta: liveQuotes ? `${liveQuotes} q` : undefined,
    },
  ];

  const capitalLinks: MenuLink[] = [
    { id: 'wallet', label: 'Wallet', icon: Wallet, meta: formatUsd(availableUsd) },
    {
      id: 'clearance',
      label: 'Clearance',
      icon: Scale,
      meta: claimableUsd > 0 || pendingUsd > 0 ? formatUsd(claimableUsd + pendingUsd) : undefined,
    },
    { id: 'profile', label: 'Profile', icon: UserRound, meta: `${progress.xp} XP` },
  ];

  const toolLinks: MenuLink[] = [
    { id: 'ports', label: 'Ports', icon: Cable },
    { id: 'routers', label: 'Routers', icon: Route, meta: router?.shortName },
    { id: 'integrations', label: 'Adapters', icon: Blocks },
    { id: 'forum', label: 'Forum', icon: MessagesSquare },
    { id: 'risk', label: 'Risk', icon: Radar },
    { id: 'settings', label: 'Settings', icon: Settings2 },
  ];

  const shortAddr =
    walletAddress && walletAddress.length > 12
      ? `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}`
      : walletAddress;

  const tabLinks = menuTab === 'desk' ? deskLinks : menuTab === 'capital' ? capitalLinks : toolLinks;
  const clearanceMeta =
    pendingUsd > 0
      ? `Pending ${formatUsd(pendingUsd)}`
      : withdrawnUsd > 0
        ? `Withdrawn ${formatUsd(withdrawnUsd)}`
        : null;

  return (
    <>
      <header className="lm-page-header pp-page-header">
        <div className="lm-page-header__main pp-page-header__brand">
          {Icon ? (
            <span className="lm-page-header__icon" aria-hidden="true">
              <Icon size={20} strokeWidth={1.75} />
            </span>
          ) : null}
          <h1>
            <span className="lm-page-header__kicker">{line1}</span>
            {line2 ? (
              <span className="lm-page-header__display">{renderDisplayLine(line2)}</span>
            ) : null}
          </h1>
          {desc1 ? (
            <>
              <span className="lm-page-header__sep" aria-hidden="true" />
              <p className="lm-page-header__lede">
                <span title={desc1}>{desc1}</span>
                {desc2 ? <span title={desc2}>{desc2}</span> : null}
              </p>
            </>
          ) : null}
        </div>

        <div className="lm-page-header__actions pp-page-header__actions">
          {sandboxHref ? (
            <a href={sandboxHref} className="lm-btn lm-btn--ghost lm-btn--compact">
              Sandbox
            </a>
          ) : null}
          <button
            type="button"
            className={['lm-page-header__icon-btn', notifyOpen ? 'is-active' : '']
              .filter(Boolean)
              .join(' ')}
            aria-label="Open provisioner notifications"
            aria-expanded={notifyOpen}
            aria-haspopup="dialog"
            onClick={() => {
              setMenuOpen(false);
              setNotifyOpen(true);
            }}
          >
            <Bell size={17} strokeWidth={1.75} />
            {unread > 0 ? (
              <span className="lm-page-header__bell-badge">{unread > 99 ? '99+' : unread}</span>
            ) : null}
          </button>
          <GlobalSearch items={searchItems} onSelect={handleSearchSelect} />
          <div className="lm-page-header__profile" ref={menuRef}>
            <button
              type="button"
              className={[
                'lm-page-header__person',
                'pp-account-trigger',
                menuOpen ? 'is-open' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-label={`Account menu for ${accountName}`}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              data-protocol-tour="dash-wallet"
              onClick={() => {
                setNotifyOpen(false);
                setMenuOpen((v) => !v);
              }}
            >
              <span className="lm-page-header__avatar pp-account-trigger__avatar" aria-hidden="true">
                <em>{initials}</em>
              </span>
              <span className="pp-account-trigger__body">
                <strong className="pp-account-trigger__name" title={accountName}>
                  {accountName}
                </strong>
                <span className="pp-account-trigger__meta" aria-label="Desk snapshot">
                  <em data-numeric className="is-funds" title="Available capital">
                    {formatUsd(availableUsd)}
                  </em>
                  <em data-numeric title="Open positions">
                    {openPositions.length} pos
                  </em>
                  <em data-numeric title="Maker XP">
                    {progress.xp} XP
                  </em>
                </span>
              </span>
              <ChevronDown
                size={16}
                strokeWidth={2.25}
                className={menuOpen ? 'is-open' : undefined}
                aria-hidden="true"
              />
            </button>
            {menuOpen ? (
              <div className="lm-page-header__menu pp-account-menu" role="menu" aria-label="Account">
                <div className="pp-account-menu__head">
                  <span className="pp-account-menu__avatar" aria-hidden="true">
                    <em>{initials}</em>
                  </span>
                  <div className="pp-account-menu__id">
                    <div className="pp-account-menu__id-row">
                      <strong className="pp-account-menu__name" title={accountName}>
                        {accountName}
                      </strong>
                      {walletName ? (
                        <span className="pp-account-menu__wallet-chip">{walletName}</span>
                      ) : null}
                    </div>
                    <p className="pp-account-menu__sub">
                      {shortAddr ? <span title={walletAddress}>{shortAddr}</span> : null}
                      {shortAddr ? <span aria-hidden="true">·</span> : null}
                      <span>Provisioner · {router?.shortName ?? 'Standard'} desk</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    className="pp-account-menu__profile-btn"
                    title="Open profile"
                    onClick={() => {
                      setMenuOpen(false);
                      openProfile('personal');
                    }}
                  >
                    <UserRound size={14} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>

                <div className="pp-account-menu__nest" aria-label="Capital snapshot">
                  <div className="pp-account-menu__desk">
                    <button type="button" onClick={() => go('positions')} title="Open positions">
                      <strong data-numeric>{openPositions.length}</strong>
                      <span>Pos</span>
                    </button>
                    <button type="button" onClick={() => go('trading')} title="Live quotes">
                      <strong data-numeric>{liveQuotes}</strong>
                      <span>Quotes</span>
                    </button>
                    <button type="button" onClick={() => go('makerbook')} title="Makerbook demand">
                      <strong data-numeric>{offers.length}</strong>
                      <span>Demand</span>
                    </button>
                    <button type="button" onClick={() => go('wallet')} title="Available capital">
                      <strong data-numeric>{formatUsd(availableUsd)}</strong>
                      <span>Avail</span>
                    </button>
                  </div>
                  <div className="pp-account-menu__funds">
                    <button type="button" onClick={() => go('wallet')} title="Available capital">
                      <span>Avail</span>
                      <strong data-numeric>{formatUsd(availableUsd)}</strong>
                    </button>
                    <button type="button" onClick={() => go('positions')} title="Capital in book">
                      <span>Book</span>
                      <strong data-numeric>{formatUsd(allocatedUsd)}</strong>
                    </button>
                    <button type="button" onClick={() => go('clearance')} title="Claimable clearance">
                      <span>Claim</span>
                      <strong data-numeric>{formatUsd(claimableUsd)}</strong>
                    </button>
                    <button
                      type="button"
                      title="Fund book"
                      onClick={() => go(fundBookUsd > 0 ? 'positions' : 'makerbook')}
                    >
                      <span>Funds</span>
                      <strong data-numeric>{formatUsd(fundBookUsd)}</strong>
                    </button>
                  </div>
                  {clearanceMeta ? (
                    <button
                      type="button"
                      className="pp-account-menu__clearance-tip"
                      onClick={() => go('clearance')}
                    >
                      {clearanceMeta}
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  className="pp-account-menu__progress"
                  aria-label="Maker standing"
                  onClick={() => {
                    setMenuOpen(false);
                    openProfile('standing');
                  }}
                >
                  <span className="pp-account-menu__progress-head">
                    <Trophy size={12} strokeWidth={2} aria-hidden="true" />
                    <strong>{rankMeta?.label ?? 'Maker'}</strong>
                    <em data-numeric>{progress.xp} XP</em>
                  </span>
                  <span
                    className="pp-account-menu__xp"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(xpPct)}
                    aria-label="XP to next rank"
                  >
                    <i style={{ width: `${xpPct}%` }} />
                  </span>
                  <span className="pp-account-menu__progress-meta">
                    <em data-numeric>
                      {progress.commitsCount} commits · {progress.fillsCount} fills · {earnedBadges}/
                      {progress.badges.length} badges
                    </em>
                    {nextProgress ? (
                      <em>
                        Next {nextProgress.label}
                        {nextProgress.xpRequired
                          ? ` · ${Math.max(0, nextProgress.xpRequired - progress.xp)} XP`
                          : ''}
                      </em>
                    ) : null}
                  </span>
                </button>

                <div className="pp-account-menu__nav-nest" aria-label="Desk navigation">
                  <div className="pp-account-menu__tabs" role="tablist" aria-label="Menu sections">
                    {(
                      [
                        ['desk', 'Desk'],
                        ['capital', 'Capital'],
                        ['tools', 'Tools'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={menuTab === id}
                        className={menuTab === id ? 'is-active' : undefined}
                        onClick={() => setMenuTab(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <ul className="pp-account-menu__links" role="tabpanel">
                    {tabLinks.map((item) => {
                      const ItemIcon = item.icon;
                      const active = activeNav === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            role="menuitem"
                            className={active ? 'is-active' : undefined}
                            onClick={() => go(item.id)}
                          >
                            <ItemIcon size={13} strokeWidth={1.75} />
                            <span>{item.label}</span>
                            {item.meta ? (
                              <em data-numeric className="pp-header-menu-em">
                                {item.meta}
                              </em>
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="pp-account-menu__foot">
                  <a
                    href={`${DOCS_APP_URL}/guides/providers`}
                    target="_blank"
                    rel="noreferrer"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                  >
                    <BookOpen size={13} strokeWidth={1.75} />
                    Guide
                    <ExternalLink size={11} strokeWidth={1.9} aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    role="menuitem"
                    className="is-muted"
                    onClick={() => {
                      setMenuOpen(false);
                      onDisconnect();
                    }}
                  >
                    <LogOut size={13} strokeWidth={1.75} />
                    Disconnect
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <NotificationsPanel
        open={notifyOpen}
        onClose={() => setNotifyOpen(false)}
        onNavigate={onNotifyNavigate}
      />
    </>
  );
}
