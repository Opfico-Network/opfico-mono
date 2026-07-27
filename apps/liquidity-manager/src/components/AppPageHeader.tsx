import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import {
  Bell,
  BookOpen,
  ChevronDown,
  ExternalLink,
  FlaskConical,
  Layers,
  LogOut,
  RefreshCw,
  UserRound,
  Waypoints,
  type LucideProps,
} from 'lucide-react';
import { DOCS_APP_URL } from '../urls';
import {
  countUnreadNotifications,
  NotificationsPanel,
  type NotificationNavTarget,
} from './NotificationsPanel';

export type HeaderProfile = {
  name: string;
  initials: string;
  role: string;
  desk: string;
  email: string;
  org: string;
};

export type HeaderProfileNavId =
  | 'profile'
  | 'settings'
  | 'members'
  | 'billings'
  | 'router';

export type AppPageHeaderProps = {
  titleLines: [string, string?];
  descriptionLines: [string, string?];
  icon?: ComponentType<LucideProps>;
  /** Only for Router Configuration — Opfico Standards + Sync Router. */
  showRouterActions?: boolean;
  /** Workspace only — Lab + Requestbook CTAs. */
  showRequestbookAction?: boolean;
  onOpenRequestbook?: () => void;
  showLabAction?: boolean;
  onOpenLab?: () => void;
  syncLabel?: string;
  syncedLabel?: string;
  onSync?: () => void;
  standardsHref?: string;
  notificationCount?: number;
  profile?: HeaderProfile;
  onProfileNavigate?: (id: HeaderProfileNavId) => void;
  onSignOut?: () => void;
  onNotifyNavigate?: (target: NotificationNavTarget) => void;
  /** Global search control (⌘K). */
  search?: ReactNode;
};

const DEFAULT_PROFILE: HeaderProfile = {
  name: 'Asha Menon',
  initials: 'AM',
  role: 'Workspace Owner',
  desk: 'Procurement Lead',
  email: 'asha@horizon-markets.com',
  org: 'Horizon Markets',
};

/** Accent the trailing period on display titles — brand punctuation, not chrome. */
function renderDisplayLine(line: string) {
  if (!line.endsWith('.')) return line;
  return (
    <>
      {line.slice(0, -1)}
      <span className="opfico-accent-period">.</span>
    </>
  );
}

export function AppPageHeader({
  titleLines,
  descriptionLines,
  icon: Icon = Layers,
  showRouterActions = false,
  showRequestbookAction = false,
  onOpenRequestbook,
  showLabAction = false,
  onOpenLab,
  syncLabel = 'Sync Router.',
  syncedLabel = 'Synced.',
  onSync,
  standardsHref = `${DOCS_APP_URL}/manager/standards`,
  notificationCount,
  profile = DEFAULT_PROFILE,
  onProfileNavigate,
  onSignOut,
  onNotifyNavigate,
  search,
}: AppPageHeaderProps) {
  const [syncFlash, setSyncFlash] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [line1, line2] = titleLines;
  const [desc1, desc2] = descriptionLines;
  const unread = useMemo(
    () => notificationCount ?? countUnreadNotifications(),
    [notificationCount],
  );

  useEffect(() => {
    if (!menuOpen) return;
    function onPointer(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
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

  function handleSync() {
    onSync?.();
    setSyncFlash(true);
    window.setTimeout(() => setSyncFlash(false), 1600);
  }

  function go(id: HeaderProfileNavId) {
    setMenuOpen(false);
    onProfileNavigate?.(id);
  }

  return (
    <>
      <header className="lm-page-header">
        <div className="lm-page-header__main">
          <span className="lm-page-header__icon" aria-hidden="true">
            <Icon size={20} strokeWidth={1.75} />
          </span>
          <h1>
            <span className="lm-page-header__kicker">{line1}</span>
            {line2 ? (
              <span className="lm-page-header__display">
                {renderDisplayLine(line2)}
              </span>
            ) : null}
          </h1>
          <span className="lm-page-header__sep" aria-hidden="true" />
          <p className="lm-page-header__lede">
            <span>{desc1}</span>
            {desc2 ? <span>{desc2}</span> : null}
          </p>
        </div>
        <div className="lm-page-header__actions">
          {showLabAction ? (
            <button
              type="button"
              className="lm-page-header__lab"
              data-lm-tour="header-lab"
              onClick={onOpenLab}
            >
              <FlaskConical size={15} strokeWidth={1.75} />
              Lab
            </button>
          ) : null}
          {showRequestbookAction ? (
            <button
              type="button"
              className="lm-page-header__standards"
              data-lm-tour="header-requestbook"
              onClick={onOpenRequestbook}
            >
              <BookOpen size={15} strokeWidth={1.75} />
              Requestbook
            </button>
          ) : null}
          {showRouterActions ? (
            <>
              <a
                href={standardsHref}
                className="lm-page-header__standards"
                target="_blank"
                rel="noreferrer"
              >
                <BookOpen size={15} strokeWidth={1.75} />
                Opfico Standards
                <ExternalLink size={13} strokeWidth={1.9} aria-hidden="true" />
              </a>
              {onSync ? (
                <button type="button" className="lm-page-header__sync" onClick={handleSync}>
                  <RefreshCw size={16} strokeWidth={2.25} />
                  {syncFlash ? syncedLabel : syncLabel}
                </button>
              ) : null}
            </>
          ) : null}
          <button
            type="button"
            className={[
              'lm-page-header__icon-btn',
              notifyOpen ? 'is-active' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-label="Open notifications control room"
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
          {search}
          <div className="lm-page-header__profile" ref={menuRef}>
            <button
              type="button"
              className={['lm-page-header__person', menuOpen ? 'is-open' : '']
                .filter(Boolean)
                .join(' ')}
              aria-label={`Account menu for ${profile.name}`}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              title={`${profile.role} · ${profile.desk}`}
              onClick={() => {
                setNotifyOpen(false);
                setMenuOpen((value) => !value);
              }}
            >
              <span className="lm-page-header__avatar" aria-hidden="true">
                <em>{profile.initials}</em>
              </span>
              <span className="lm-page-header__person-copy">
                <strong>{profile.name}</strong>
                <small>{profile.role}</small>
              </span>
              <ChevronDown
                size={13}
                strokeWidth={2}
                className={menuOpen ? 'is-open' : undefined}
                aria-hidden="true"
              />
            </button>

            {menuOpen ? (
              <div className="lm-page-header__menu" role="menu" aria-label="Account">
                <div className="lm-page-header__menu-head">
                  <span className="lm-page-header__avatar lm-page-header__avatar--lg" aria-hidden="true">
                    <em>{profile.initials}</em>
                  </span>
                  <div className="lm-page-header__menu-id">
                    <strong className="lm-page-header__menu-name">{profile.name}</strong>
                    <a
                      className="lm-page-header__menu-email"
                      href={`mailto:${profile.email}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {profile.email}
                    </a>
                    <p className="lm-page-header__menu-role">
                      <span>{profile.role}</span>
                      <span aria-hidden="true">·</span>
                      <span>{profile.desk}</span>
                    </p>
                    <p className="lm-page-header__menu-org">{profile.org}</p>
                  </div>
                </div>

                <ul className="lm-page-header__menu-list">
                  <li>
                    <button type="button" role="menuitem" onClick={() => go('profile')}>
                      <UserRound size={14} strokeWidth={1.75} />
                      Profile
                    </button>
                  </li>
                  <li>
                    <button type="button" role="menuitem" onClick={() => go('router')}>
                      <Waypoints size={14} strokeWidth={1.75} />
                      Router
                    </button>
                  </li>
                </ul>

                <div className="lm-page-header__menu-foot">
                  <a
                    href={`${DOCS_APP_URL}/manager`}
                    target="_blank"
                    rel="noreferrer"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                  >
                    <BookOpen size={14} strokeWidth={1.75} />
                    Docs
                    <ExternalLink size={12} strokeWidth={1.9} aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    role="menuitem"
                    className="is-muted"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut?.();
                    }}
                  >
                    <LogOut size={14} strokeWidth={1.75} />
                    Sign out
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
