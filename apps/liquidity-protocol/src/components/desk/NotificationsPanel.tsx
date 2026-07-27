import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BellRing,
  Bot,
  Cable,
  CheckCheck,
  CircleDollarSign,
  Clock3,
  Crosshair,
  Gauge,
  LineChart,
  Megaphone,
  Radio,
  Scale,
  Search,
  Sparkles,
  Workflow,
  X,
  type LucideProps,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { DeskNavId } from '../../domain/DeskContext';
import { EmptyGuide } from './EmptyGuide';
import { ScrollHint } from './ScrollHint';

export type NotificationCategory =
  | 'important'
  | 'ports'
  | 'makerbook'
  | 'execution'
  | 'clearance'
  | 'automata'
  | 'network';

export type NotificationNavTarget = DeskNavId;

export type NotificationItem = {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  meta: string;
  time: string;
  unread?: boolean;
  severity?: 'critical' | 'high' | 'watch' | 'info';
  source?: string;
  actionLabel?: string;
  navigateTo?: NotificationNavTarget;
};

const CATEGORIES: {
  id: NotificationCategory | 'all';
  label: string;
  hint: string;
}[] = [
  { id: 'all', label: 'All', hint: 'Full feed' },
  { id: 'important', label: 'Important', hint: 'Needs eyes now' },
  { id: 'ports', label: 'Ports', hint: 'Venue auth & links' },
  { id: 'makerbook', label: 'Makerbook', hint: 'Demand on book' },
  { id: 'execution', label: 'Execution', hint: 'Quotes & fills' },
  { id: 'clearance', label: 'Clearance', hint: 'Claims & escrow' },
  { id: 'automata', label: 'Adapters', hint: 'Bots & Automata' },
  { id: 'network', label: 'Network', hint: 'Bus & status' },
];

const SEED: NotificationItem[] = [
  {
    id: 'pn1',
    category: 'important',
    title: 'Utilization nearing risk band',
    body: 'Book utilization crossed 80%. Risk Guard Automata can pause aggressive quotes, or free capital from Wallet.',
    meta: 'Risk · Exposure',
    time: '3m ago',
    unread: true,
    severity: 'critical',
    source: 'Self Risk',
    actionLabel: 'Open Risk Engine',
    navigateTo: 'risk',
  },
  {
    id: 'pn2',
    category: 'important',
    title: 'Clearance hold on incentive claim',
    body: 'Manager Clearing flagged a hold on pending rewards. Review hold reason before requesting payout.',
    meta: 'Clearance · Hold',
    time: '9m ago',
    unread: true,
    severity: 'high',
    source: 'Clearing sync',
    actionLabel: 'Open Clearance',
    navigateTo: 'clearance',
  },
  {
    id: 'pn3',
    category: 'ports',
    title: 'Harbor Markets awaiting auth',
    body: 'RFQ desk code + API key required. Harbor open demand is hidden until the port handshake completes.',
    meta: 'Port · Harbor',
    time: '12m ago',
    unread: true,
    severity: 'high',
    source: 'Venue Ports',
    actionLabel: 'Connect Harbor',
    navigateTo: 'ports',
  },
  {
    id: 'pn4',
    category: 'ports',
    title: 'Apex HMAC session verified',
    body: 'IP allowlist matched · hybrid CLOB channel open · quote write scope granted.',
    meta: 'Port · Apex',
    time: '28m ago',
    severity: 'info',
    source: 'Port handshake',
    actionLabel: 'View session',
    navigateTo: 'ports',
  },
  {
    id: 'pn5',
    category: 'makerbook',
    title: '12 new Makerbook listings after Orbit connect',
    body: 'APAC Crypto/Tech/Sports demand is now eligible on your Standard Router path.',
    meta: 'Marketplace · Orbit',
    time: '16m ago',
    unread: true,
    severity: 'watch',
    source: 'Makerbook',
    actionLabel: 'Open Makerbook',
    navigateTo: 'makerbook',
  },
  {
    id: 'pn6',
    category: 'makerbook',
    title: 'RFQ deadline in 4h',
    body: 'SignalForge directed package expires soon. Submit a competitive quote within max spread.',
    meta: 'RFQ · SignalForge',
    time: '22m ago',
    unread: true,
    severity: 'high',
    source: 'Procurement',
    actionLabel: 'Open Trading',
    navigateTo: 'trading',
  },
  {
    id: 'pn7',
    category: 'execution',
    title: 'Fill executed via Standard Router',
    body: '$2.4k notional · 41ms path · efficiency 88%. Requestbook fill advanced on Manager.',
    meta: 'Trade · Router',
    time: '6m ago',
    unread: true,
    severity: 'watch',
    source: 'Execution desk',
    actionLabel: 'View tape',
    navigateTo: 'trading',
  },
  {
    id: 'pn8',
    category: 'execution',
    title: 'Quote breached max spread',
    body: 'Posted 52 bps vs 40 bps contract ceiling. Quote marked breached — amend before next tick.',
    meta: 'Quote · Rules',
    time: '18m ago',
    unread: true,
    severity: 'high',
    source: 'Blotter',
    actionLabel: 'Fix quote',
    navigateTo: 'trading',
  },
  {
    id: 'pn9',
    category: 'clearance',
    title: 'Incentive claimable',
    body: 'Depth rebate accrued from recent fills. Request Clearing payout when status is clear or pending.',
    meta: 'Rewards',
    time: '31m ago',
    unread: true,
    severity: 'watch',
    source: 'Incentives',
    actionLabel: 'Claim',
    navigateTo: 'clearance',
  },
  {
    id: 'pn10',
    category: 'clearance',
    title: 'Claim paid',
    body: 'Manager Clearing released $186 to available wallet balance.',
    meta: 'Wallet · Paid',
    time: '1h ago',
    severity: 'info',
    source: 'Clearing',
    actionLabel: 'Open Wallet',
    navigateTo: 'wallet',
  },
  {
    id: 'pn11',
    category: 'automata',
    title: 'Quote Keeper armed',
    body: 'Rules engine will keep two-sided quotes live when live quotes fall below 2 and fill < 90%.',
    meta: 'Automata · Trade',
    time: '25m ago',
    unread: true,
    severity: 'info',
    source: 'Rules engine',
    actionLabel: 'Open Adapters',
    navigateTo: 'integrations',
  },
  {
    id: 'pn12',
    category: 'automata',
    title: 'Commit Scout tick blocked',
    body: 'Utilization ≥ 85% rule failed. Free capital or raise risk band before the next auto-commit.',
    meta: 'Automata · Commit',
    time: '37m ago',
    severity: 'watch',
    source: 'Rules engine',
    actionLabel: 'Review rules',
    navigateTo: 'integrations',
  },
  {
    id: 'pn13',
    category: 'automata',
    title: 'Webhook bot online',
    body: 'My MM Bot linked with makerbook.read · commit · quote scopes on the Standard Router path.',
    meta: 'Bot · Webhook',
    time: '48m ago',
    severity: 'info',
    source: 'Adapters',
    navigateTo: 'integrations',
  },
  {
    id: 'pn14',
    category: 'network',
    title: 'Demo bus live with Manager',
    body: 'Requestbook and Clearing events are syncing across tabs. Sync desk to pull the latest Makerbook batch.',
    meta: 'Bus',
    time: '11m ago',
    unread: true,
    severity: 'info',
    source: 'Network',
    actionLabel: 'Overview',
    navigateTo: 'overview',
  },
  {
    id: 'pn15',
    category: 'network',
    title: 'Prime Router unlocks at Prime rank',
    body: 'Continue filling and multi-venue commits to earn XP. Private HFT/Quant routers stay upcoming with account upgrade.',
    meta: 'Progress · Routers',
    time: '2h ago',
    severity: 'info',
    source: 'Maker Profile',
    actionLabel: 'View standing',
    navigateTo: 'profile',
  },
  {
    id: 'pn16',
    category: 'makerbook',
    title: 'Multi-venue campaign live',
    body: 'Horizon multi-asset coverage pack is open with $180k capital and milestone incentives.',
    meta: 'Campaign · Horizon',
    time: '55m ago',
    severity: 'info',
    source: 'Marketplace',
    actionLabel: 'Inspect',
    navigateTo: 'makerbook',
  },
];

const CATEGORY_ICON: Record<NotificationCategory, ComponentType<LucideProps>> = {
  important: Crosshair,
  ports: Cable,
  makerbook: CircleDollarSign,
  execution: LineChart,
  clearance: Scale,
  automata: Workflow,
  network: Radio,
};

function severityLabel(severity: NotificationItem['severity']) {
  if (severity === 'critical') return 'Critical';
  if (severity === 'high') return 'High';
  if (severity === 'watch') return 'Watch';
  return 'Info';
}

export type NotificationsPanelProps = {
  open: boolean;
  onClose: () => void;
  onNavigate?: (target: NotificationNavTarget) => void;
};

export function NotificationsPanel({ open, onClose, onNavigate }: NotificationsPanelProps) {
  const [category, setCategory] = useState<NotificationCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState(SEED);
  const [focusMode, setFocusMode] = useState(true);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: items.length };
    for (const item of items) {
      map[item.category] = (map[item.category] ?? 0) + 1;
    }
    return map;
  }, [items]);

  const unreadCount = items.filter((item) => item.unread).length;
  const criticalCount = items.filter(
    (item) => item.severity === 'critical' || item.severity === 'high',
  ).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (focusMode && !(item.unread || item.severity === 'critical' || item.severity === 'high')) {
        return false;
      }
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q) ||
        (item.source ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, category, query, focusMode]);

  const grouped = useMemo(() => {
    const order: NotificationCategory[] = [
      'important',
      'ports',
      'makerbook',
      'execution',
      'clearance',
      'automata',
      'network',
    ];
    return order
      .map((id) => ({
        id,
        label: CATEGORIES.find((item) => item.id === id)?.label ?? id,
        items: filtered.filter((item) => item.category === id),
      }))
      .filter((group) => group.items.length > 0);
  }, [filtered]);

  function markAllRead() {
    setItems((current) => current.map((item) => ({ ...item, unread: false })));
  }

  function markRead(id: string) {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, unread: false } : item)),
    );
  }

  function runAction(item: NotificationItem) {
    markRead(item.id);
    if (item.navigateTo) {
      onNavigate?.(item.navigateTo);
      onClose();
    }
  }

  return createPortal(
    <div
      className={['lm-notify', open ? 'is-open' : ''].filter(Boolean).join(' ')}
      aria-hidden={!open}
    >
      <button
        type="button"
        className="lm-notify__backdrop"
        aria-label="Close notifications"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
      />
      <aside
        className="lm-notify__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pp-notify-title"
      >
        <header className="lm-notify__head">
          <div className="lm-notify__brand">
            <span className="lm-notify__brand-icon" aria-hidden="true">
              <BellRing size={18} strokeWidth={1.9} />
            </span>
            <div>
              <p className="lm-notify__eyebrow">Provisioner desk</p>
              <h2 id="pp-notify-title">Notifications</h2>
            </div>
          </div>
          <div className="lm-notify__head-meta" aria-label="Notification summary">
            <span>
              <em>{unreadCount}</em> unread
            </span>
            <span>
              <em>{criticalCount}</em> priority
            </span>
          </div>
          <button type="button" className="lm-notify__close" onClick={onClose} aria-label="Close">
            <X size={18} strokeWidth={1.9} />
          </button>
        </header>

        <div className="lm-notify__toolbar">
          <label className="lm-notify__search">
            <Search size={14} strokeWidth={1.75} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search feed…"
            />
          </label>
          <button
            type="button"
            className={['lm-notify__focus', focusMode ? 'is-active' : ''].filter(Boolean).join(' ')}
            onClick={() => setFocusMode((value) => !value)}
          >
            <Gauge size={14} strokeWidth={1.9} />
            Focus
          </button>
          <button type="button" className="lm-notify__mark" onClick={markAllRead}>
            <CheckCheck size={14} strokeWidth={1.9} />
            Read all
          </button>
        </div>

        <ScrollHint
          className="lm-notify__cats-scroll"
          viewportClassName="lm-notify__cats"
          fadeColor="#f8f9fb"
          axis="x"
          cueX="More"
          role="tablist"
          aria-label="Categories"
        >
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={category === item.id}
              className={category === item.id ? 'is-active' : undefined}
              onClick={() => setCategory(item.id)}
              title={item.hint}
            >
              <strong>{item.label}</strong>
              <em>{counts[item.id] ?? 0}</em>
            </button>
          ))}
        </ScrollHint>

        <ScrollHint
          className="lm-notify__feed"
          viewportClassName="lm-notify__feed-viewport"
          fadeColor="#f8f9fb"
          cue="More alerts"
          aria-label="Notification feed"
        >
          {grouped.length === 0 ? (
            <EmptyGuide
              compact
              tone="neutral"
              eyebrow={focusMode ? 'Focus mode' : 'No matches'}
              icon={Clock3}
              title={focusMode ? 'No priority items right now' : 'Nothing in this filter'}
              description={
                focusMode
                  ? 'Focus mode only shows unread or high-severity alerts. Turn it off to see the full provisioner stream.'
                  : query.trim()
                    ? `No notifications match “${query.trim()}”. Clear search or pick another category.`
                    : 'This category is clear. Try All, or keep Focus off to watch ports, Makerbook, and execution.'
              }
              actions={[
                ...(focusMode
                  ? [
                      {
                        label: 'Turn focus off',
                        onClick: () => setFocusMode(false),
                        primary: true,
                      },
                    ]
                  : [
                      {
                        label: 'Show all categories',
                        onClick: () => {
                          setCategory('all');
                          setQuery('');
                        },
                        primary: true,
                      },
                    ]),
                ...(query.trim()
                  ? [{ label: 'Clear search', onClick: () => setQuery('') }]
                  : [{ label: 'Open Important', onClick: () => setCategory('important') }]),
              ]}
            />
          ) : (
            grouped.map((group) => {
              const Icon = CATEGORY_ICON[group.id];
              return (
                <section key={group.id} className="lm-notify__group">
                  <header>
                    <span aria-hidden="true">
                      <Icon size={15} strokeWidth={1.85} />
                    </span>
                    <strong>{group.label}</strong>
                    <em>{group.items.length}</em>
                  </header>
                  <ul>
                    {group.items.map((item) => (
                      <li
                        key={item.id}
                        className={[
                          'lm-notify__card',
                          item.unread ? 'is-unread' : '',
                          item.severity ? `is-${item.severity}` : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <div className="lm-notify__card-top">
                          <span className="lm-notify__severity">
                            {severityLabel(item.severity)}
                          </span>
                          <time>{item.time}</time>
                        </div>
                        <h3>{item.title}</h3>
                        <p>{item.body}</p>
                        <div className="lm-notify__card-meta">
                          <span>{item.meta}</span>
                          {item.source ? <span>{item.source}</span> : null}
                          {item.actionLabel ? (
                            <button type="button" onClick={() => runAction(item)}>
                              {item.actionLabel}
                            </button>
                          ) : item.navigateTo ? (
                            <button type="button" onClick={() => runAction(item)}>
                              Open
                            </button>
                          ) : null}
                          {item.unread ? (
                            <button type="button" onClick={() => markRead(item.id)}>
                              Mark read
                            </button>
                          ) : (
                            <span className="lm-notify__read">
                              <Bot size={12} strokeWidth={1.75} />
                              Logged
                            </span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })
          )}
        </ScrollHint>

        <footer className="lm-notify__foot">
          <div>
            <AlertTriangle size={14} strokeWidth={1.8} />
            <span>
              Provisioner stream is advisory. Critical risk, clearance holds, and auth failures should
              be actioned within your desk SLA.
            </span>
          </div>
          <Megaphone size={14} strokeWidth={1.75} aria-hidden="true" />
          <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />
        </footer>
      </aside>
    </div>,
    document.body,
  );
}

export function countUnreadNotifications(items: NotificationItem[] = SEED) {
  return items.filter((item) => item.unread).length;
}
