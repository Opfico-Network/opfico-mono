import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BellRing,
  CheckCheck,
  CircleDollarSign,
  Clock3,
  Crosshair,
  Gauge,
  Megaphone,
  Radio,
  Router,
  Search,
  ShieldAlert,
  Sparkles,
  X,
  type LucideProps,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { EmptyGuide } from './EmptyGuide';
import { ScrollHint } from './ScrollHint';

export type NotificationCategory =
  | 'important'
  | 'alerts'
  | 'announcements'
  | 'operations'
  | 'procurement'
  | 'insights';

export type NotificationNavTarget =
  | 'workspace'
  | 'router'
  | 'requestbook'
  | 'markets'
  | 'lab'
  | 'clearing-house'
  | 'settings'
  | 'force';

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
  /** Where the action should take the operator. */
  navigateTo?: NotificationNavTarget;
};

const CATEGORIES: {
  id: NotificationCategory | 'all';
  label: string;
  hint: string;
}[] = [
  { id: 'all', label: 'All', hint: 'Full feed' },
  { id: 'important', label: 'Important', hint: 'Needs eyes now' },
  { id: 'alerts', label: 'Alerts', hint: 'Risk & breaches' },
  { id: 'announcements', label: 'Announcements', hint: 'Network news' },
  { id: 'operations', label: 'Operations', hint: 'Runtime pulse' },
  { id: 'procurement', label: 'Procurement', hint: 'Demand & fills' },
  { id: 'insights', label: 'Insights', hint: 'Focus signals' },
];

const SEED: NotificationItem[] = [
  {
    id: 'n1',
    category: 'important',
    title: 'Router capital buffer below SLA',
    body: 'Live router exposure is at 92% of daily capital. Pause non-critical requests or raise the daily cap before the next CPI cluster opens.',
    meta: 'Router · Capital',
    time: '2m ago',
    unread: true,
    severity: 'critical',
    source: 'Risk Engine',
    actionLabel: 'Review capital',
    navigateTo: 'router',
  },
  {
    id: 'n2',
    category: 'important',
    title: '3 high-gap markets awaiting procurement',
    body: 'US election cluster, Fed path, and BTC ETF flow show liquidity gaps above $1.2M with provider interest already queued.',
    meta: 'Requestbook · Demand',
    time: '8m ago',
    unread: true,
    severity: 'high',
    source: 'Procurement Desk',
    actionLabel: 'Open gaps',
    navigateTo: 'requestbook',
  },
  {
    id: 'n3',
    category: 'alerts',
    title: 'SignalForge flagged — cancel churn',
    body: '14× cancel/replace vs peer median on election books. Desk can pause fills or ban at Force gate from Workspace Provider risk.',
    meta: 'Providers · Malicious',
    time: '11m ago',
    unread: true,
    severity: 'critical',
    source: 'Provider Monitor',
    actionLabel: 'Review provider',
    navigateTo: 'workspace',
  },
  {
    id: 'n4',
    category: 'alerts',
    title: 'Spread breach on Fed rate path',
    body: 'Observed spread 48 bps vs 25 bps policy max. Dynamic spread guardrail engaged; quotes throttled for 90s.',
    meta: 'Routing · Guardrail',
    time: '19m ago',
    unread: true,
    severity: 'high',
    source: 'Router Policy',
    navigateTo: 'markets',
  },
  {
    id: 'n5',
    category: 'alerts',
    title: 'Settlement webhook retrying',
    body: 'Escrow release callback returned 503 from venue. 2 rewards pending · next retry in 45s.',
    meta: 'Settlement',
    time: '27m ago',
    severity: 'watch',
    source: 'Settlement Rail',
    actionLabel: 'Open Clearing',
    navigateTo: 'clearing-house',
  },
  {
    id: 'n6',
    category: 'announcements',
    title: 'Opfico Network maintenance window',
    body: 'Matching core upgrade Sunday 02:00–02:40 UTC. Live requests stay open; new publishes pause for ~12 minutes.',
    meta: 'Network',
    time: '1h ago',
    unread: true,
    severity: 'info',
    source: 'Opfico Status',
  },
  {
    id: 'n7',
    category: 'announcements',
    title: 'New verified provider region: APAC-South',
    body: '14 desks cleared KYC with median fill latency 96ms. Enable region in Network Settings to widen coverage.',
    meta: 'Network · Regions',
    time: '3h ago',
    severity: 'info',
    source: 'Provider Ops',
  },
  {
    id: 'n8',
    category: 'operations',
    title: 'Router sync completed',
    body: 'Markets catalog refreshed · 428 open · 12 suspended. Endpoint suite: 41/42 pass.',
    meta: 'Router · Sync',
    time: '41m ago',
    severity: 'info',
    source: 'Workspace Sync',
  },
  {
    id: 'n9',
    category: 'operations',
    title: 'Quote refresh cadence adjusted',
    body: 'Latency-optimized policy shortened quote TTL from 900ms → 650ms on Sports weekend book.',
    meta: 'Routing · Policy',
    time: '52m ago',
    severity: 'watch',
    source: 'Router Runtime',
  },
  {
    id: 'n10',
    category: 'procurement',
    title: 'Partial fill: Election Week basket',
    body: '$820K of $1.4M requested committed across 5 providers. Remaining gap concentrated on Yes-side depth.',
    meta: 'Request · REQ-1842',
    time: '14m ago',
    unread: true,
    severity: 'watch',
    source: 'Fill Engine',
    actionLabel: 'View request',
    navigateTo: 'requestbook',
  },
  {
    id: 'n11',
    category: 'procurement',
    title: 'Provider commitment pending approval',
    body: 'Orbit Capital offered $250K on CPI print week at 8 bps fee share. Manual approval required by network rules.',
    meta: 'Commitments',
    time: '33m ago',
    unread: true,
    severity: 'high',
    source: 'Matching',
    actionLabel: 'Approve / reject',
    navigateTo: 'lab',
  },
  {
    id: 'n12',
    category: 'procurement',
    title: 'Reward pool utilization 71%',
    body: 'Daily incentive budget tracking ahead of forecast on Macro cluster. Consider topping escrow before London open.',
    meta: 'Incentives',
    time: '1h ago',
    severity: 'watch',
    source: 'Rewards',
    actionLabel: 'Top escrow',
    navigateTo: 'clearing-house',
  },
  {
    id: 'n13',
    category: 'insights',
    title: 'Focus: CPI week liquidity forecast',
    body: 'Model expects +38% demand vs last print. Recommended pre-position: $2.1M with 60/40 Yes/No and tighter max spread.',
    meta: 'Forecast',
    time: '2h ago',
    unread: true,
    severity: 'info',
    source: 'Insight Engine',
    actionLabel: 'See forecast',
    navigateTo: 'lab',
  },
  {
    id: 'n14',
    category: 'insights',
    title: 'Best fill window opening',
    body: 'Provider uptime and venue depth align for a 22-minute high-quality fill window on Crypto Top collection.',
    meta: 'Opportunity',
    time: '4h ago',
    severity: 'info',
    source: 'Ops Intelligence',
  },
  {
    id: 'n15',
    category: 'insights',
    title: 'Capital efficiency tip',
    body: 'Idle inventory on Culture markets is 19% above target. Rebalancing to Politics could lift fill probability ~6pts.',
    meta: 'Efficiency',
    time: '5h ago',
    severity: 'info',
    source: 'Desk Coach',
  },
];

const CATEGORY_ICON: Record<NotificationCategory, ComponentType<LucideProps>> = {
  important: Crosshair,
  alerts: ShieldAlert,
  announcements: Megaphone,
  operations: Radio,
  procurement: CircleDollarSign,
  insights: Sparkles,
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

export function NotificationsPanel({
  open,
  onClose,
  onNavigate,
}: NotificationsPanelProps) {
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
      'alerts',
      'procurement',
      'operations',
      'announcements',
      'insights',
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
        aria-labelledby="lm-notify-title"
      >
        <header className="lm-notify__head">
          <div className="lm-notify__brand">
            <span className="lm-notify__brand-icon" aria-hidden="true">
              <BellRing size={18} strokeWidth={1.9} />
            </span>
            <div>
              <p className="lm-notify__eyebrow">Control Room</p>
              <h2 id="lm-notify-title">Notifications</h2>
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
                  ? 'Focus mode only shows unread or high-severity alerts. Turn it off to see the full operational stream, or switch categories.'
                  : query.trim()
                    ? `No notifications match “${query.trim()}”. Clear search or pick another category.`
                    : 'This category is clear. Try All, or keep Focus off to watch the wider desk stream.'
              }
              hints={[
                'Important and Alerts are the best place to start when focus is on.',
                'Operational noise lives under Operations and Insights.',
              ]}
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
                              <Router size={12} strokeWidth={1.75} />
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
              Control room stream is advisory. Critical capital and provider offline events should be
              actioned within your desk SLA.
            </span>
          </div>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}

export function countUnreadNotifications(items: NotificationItem[] = SEED) {
  return items.filter((item) => item.unread).length;
}
