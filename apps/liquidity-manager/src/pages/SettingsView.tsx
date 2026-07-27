import { useEffect, useMemo, useState, type ComponentType } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Bell,
  Building2,
  ChevronRight,
  Database,
  KeyRound,
  LayoutGrid,
  Radio,
  Scale,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  type LucideProps,
} from 'lucide-react';
import { useOptionalStatus } from '../status/StatusContext';
import { Sheet } from '../components/OverlayPrimitives';
import { DOCS_APP_URL } from '../urls';

export type SettingsModuleId =
  | 'router'
  | 'workspace'
  | 'notifications'
  | 'security'
  | 'members-access'
  | 'settlement'
  | 'api'
  | 'data';

type SettingsModule = {
  id: SettingsModuleId;
  title: string;
  description: string;
  group: string;
  icon: ComponentType<LucideProps>;
  badge?: string;
  actionLabel?: string;
};

const MODULES: SettingsModule[] = [
  {
    id: 'router',
    title: 'Router Configuration',
    description:
      'Exchange integration, auth, endpoints, routing policies, and deploy.',
    group: 'Liquidity infrastructure',
    icon: ArrowLeftRight,
    badge: 'Core',
    actionLabel: 'Open router',
  },
  {
    id: 'settlement',
    title: 'Settlement Defaults',
    description: 'Rails, cadence, escrow currency, and reward distribution.',
    group: 'Liquidity infrastructure',
    icon: Scale,
    actionLabel: 'Open Clearing House',
  },
  {
    id: 'workspace',
    title: 'Workspace Preferences',
    description: 'Timezone, desk labels, sync cadence, and workspace presentation.',
    group: 'Workspace',
    icon: SlidersHorizontal,
  },
  {
    id: 'notifications',
    title: 'Notifications & Alerts',
    description: 'Control-room thresholds, focus defaults, and desk paging.',
    group: 'Workspace',
    icon: Bell,
  },
  {
    id: 'members-access',
    title: 'Roles & Access',
    description: 'Publish, approve routers, and manage billing rights.',
    group: 'People & security',
    icon: Users,
    actionLabel: 'Open members',
  },
  {
    id: 'security',
    title: 'Security',
    description: 'Session policy, MFA, audit retention, and confirmations.',
    group: 'People & security',
    icon: ShieldCheck,
    actionLabel: 'Open profile security',
  },
  {
    id: 'api',
    title: 'API & Developer',
    description: 'Workspace keys, webhooks, and developer console links.',
    group: 'Integrations',
    icon: KeyRound,
  },
  {
    id: 'data',
    title: 'Data & Privacy',
    description: 'Export history, retention windows, and market data handling.',
    group: 'Integrations',
    icon: Database,
  },
];

const GROUPS = [...new Set(MODULES.map((item) => item.group))];
const PREFS_KEY = 'opfico.lm.settings.prefs.v1';

type WorkspacePrefs = {
  timezone: string;
  deskLabel: string;
  syncMinutes: number;
  focusDefault: boolean;
  capitalAlertPct: number;
  mfaRequired: boolean;
  retentionDays: number;
};

const DEFAULT_PREFS: WorkspacePrefs = {
  timezone: 'America/New_York',
  deskLabel: 'Procurement Lead',
  syncMinutes: 5,
  focusDefault: true,
  capitalAlertPct: 85,
  mfaRequired: true,
  retentionDays: 90,
};

function loadPrefs(): WorkspacePrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<WorkspacePrefs>) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function persistPrefs(prefs: WorkspacePrefs) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function SettingsView({
  routerReady,
  onOpenModule,
}: {
  routerReady: boolean;
  onOpenModule: (id: SettingsModuleId) => void;
}) {
  const status = useOptionalStatus();
  const [activeGroup, setActiveGroup] = useState(GROUPS[0]);
  const [activeModule, setActiveModule] = useState<SettingsModuleId | null>(null);
  const [prefs, setPrefs] = useState<WorkspacePrefs>(() => loadPrefs());

  useEffect(() => {
    persistPrefs(prefs);
  }, [prefs]);

  const modules = useMemo(
    () => MODULES.filter((item) => item.group === activeGroup),
    [activeGroup],
  );

  const focused = MODULES.find((m) => m.id === activeModule) ?? null;

  function openModule(id: SettingsModuleId) {
    if (id === 'router' || id === 'members-access' || id === 'settlement' || id === 'security') {
      onOpenModule(id);
      return;
    }
    setActiveModule(id);
  }

  function savePrefs(patch: Partial<WorkspacePrefs>, title: string) {
    setPrefs((current) => ({ ...current, ...patch }));
    status?.push({
      tone: 'success',
      title,
      detail: 'Workspace preferences saved for this desk.',
    });
  }

  return (
    <div className="lm-board lm-board--nested lm-settings">
      <div className="lm-board__toolbar">
        <div className="lm-board__meta">
          <span className={['lm-chip', routerReady ? 'lm-chip--live' : ''].filter(Boolean).join(' ')}>
            <Radio size={12} strokeWidth={2} />
            Router{' '}
            <strong>
              {routerReady ? 'Live' : 'Not configured'}
            </strong>
          </span>
          <span className="lm-chip">
            <Building2 size={12} strokeWidth={2} />
            Workspace <strong>Active</strong>
          </span>
          <span className="lm-chip">
            <LayoutGrid size={12} strokeWidth={2} />
            Modules <strong>{MODULES.length}</strong>
          </span>
        </div>
        <button
          type="button"
          className="lm-btn lm-btn--primary lm-btn--compact"
          onClick={() => onOpenModule('router')}
        >
          <Settings2 size={15} strokeWidth={1.75} />
          {routerReady ? 'Router settings' : 'Configure router'}
          <ArrowRight size={14} strokeWidth={1.75} />
        </button>
      </div>

      <Sheet
        open={focused != null}
        onClose={() => setActiveModule(null)}
        eyebrow={focused?.group}
        title={focused?.title ?? 'Module'}
        width="md"
        footer={
          <button
            type="button"
            className="lm-btn lm-btn--ghost lm-btn--compact"
            onClick={() => setActiveModule(null)}
          >
            Close
          </button>
        }
      >
        {focused ? (
          <>
            <p className="lm-settings__hint">{focused.description}</p>
            {focused.id === 'workspace' ? (
              <div className="lm-overlay-form">
                <label>
                  <span>Timezone</span>
                  <select
                    value={prefs.timezone}
                    onChange={(e) => savePrefs({ timezone: e.target.value }, 'Timezone updated')}
                  >
                    <option value="America/New_York">America/New_York</option>
                    <option value="America/Chicago">America/Chicago</option>
                    <option value="Europe/London">Europe/London</option>
                    <option value="Asia/Singapore">Asia/Singapore</option>
                  </select>
                </label>
                <label>
                  <span>Desk label</span>
                  <input
                    value={prefs.deskLabel}
                    onChange={(e) => setPrefs((p) => ({ ...p, deskLabel: e.target.value }))}
                    onBlur={() => savePrefs({}, 'Desk label saved')}
                  />
                </label>
                <label>
                  <span>Catalog sync cadence (minutes)</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={prefs.syncMinutes}
                    onChange={(e) =>
                      savePrefs(
                        { syncMinutes: Number(e.target.value) || 5 },
                        'Sync cadence updated',
                      )
                    }
                  />
                </label>
              </div>
            ) : null}

            {focused.id === 'notifications' ? (
              <div className="lm-overlay-form">
                <label className="lm-settings__check">
                  <input
                    type="checkbox"
                    checked={prefs.focusDefault}
                    onChange={(e) =>
                      savePrefs(
                        { focusDefault: e.target.checked },
                        e.target.checked ? 'Focus mode on by default' : 'Focus mode off by default',
                      )
                    }
                  />
                  <span>Open control room in Focus mode</span>
                </label>
                <label>
                  <span>Capital buffer alert threshold (%)</span>
                  <input
                    type="number"
                    min={50}
                    max={99}
                    value={prefs.capitalAlertPct}
                    onChange={(e) =>
                      savePrefs(
                        { capitalAlertPct: Number(e.target.value) || 85 },
                        'Capital alert threshold saved',
                      )
                    }
                  />
                </label>
                <p className="lm-settings__hint">
                  Alerts page into the header control room. Critical capital and provider offline
                  events stay prioritized for prediction-market open windows.
                </p>
              </div>
            ) : null}

            {focused.id === 'api' ? (
              <div className="lm-overlay-form">
                <label>
                  <span>Workspace API key (masked)</span>
                  <input readOnly value="opf_live_••••••••••••7a2c" />
                </label>
                <div className="lm-settings__row-actions">
                  <button
                    type="button"
                    className="lm-btn lm-btn--primary lm-btn--compact"
                    onClick={() =>
                      status?.push({
                        tone: 'success',
                        title: 'Webhook secret rotated',
                        detail: 'Update your exchange callbacks within 15 minutes.',
                      })
                    }
                  >
                    Rotate webhook secret
                  </button>
                  <a
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    href={`${DOCS_APP_URL}/manager/getting-started`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Developer console
                    <ArrowRight size={14} strokeWidth={1.75} />
                  </a>
                </div>
              </div>
            ) : null}

            {focused.id === 'data' ? (
              <div className="lm-overlay-form">
                <label>
                  <span>Retention window (days)</span>
                  <input
                    type="number"
                    min={30}
                    max={365}
                    value={prefs.retentionDays}
                    onChange={(e) =>
                      savePrefs(
                        { retentionDays: Number(e.target.value) || 90 },
                        'Retention window updated',
                      )
                    }
                  />
                </label>
                <button
                  type="button"
                  className="lm-btn lm-btn--primary lm-btn--compact"
                  onClick={() =>
                    status?.push({
                      tone: 'info',
                      title: 'Export queued',
                      detail:
                        'Requestbook, Lab, and clearing ledger export will be ready in Docs → Exports.',
                    })
                  }
                >
                  Export workspace history
                  <ArrowRight size={14} strokeWidth={1.75} />
                </button>
              </div>
            ) : null}
          </>
        ) : null}
      </Sheet>

      <div className="lm-settings__layout">
          <nav className="lm-settings__nav" aria-label="Settings groups">
            {GROUPS.map((group) => {
              const count = MODULES.filter((item) => item.group === group).length;
              return (
                <button
                  key={group}
                  type="button"
                  className={activeGroup === group ? 'is-active' : undefined}
                  onClick={() => setActiveGroup(group)}
                >
                  <strong>{group}</strong>
                  <em>{count}</em>
                </button>
              );
            })}
          </nav>

          <div className="lm-settings__stage" aria-label={activeGroup}>
            <header className="lm-settings__stage-head">
              <h2>{activeGroup}</h2>
              <p>
                Every module maps to a real liquidity-ops control — router, clearing, access, or
                desk preferences.
              </p>
            </header>
            <ul className="lm-settings__grid">
              {modules.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <button type="button" onClick={() => openModule(item.id)}>
                      <span className="lm-settings__icon" aria-hidden="true">
                        <Icon size={18} strokeWidth={1.75} />
                      </span>
                      <span className="lm-settings__copy">
                        <strong>
                          {item.title}
                          {item.badge ? <em>{item.badge}</em> : null}
                        </strong>
                        <small>{item.description}</small>
                        <span className="lm-settings__go">
                          {item.actionLabel ?? 'Configure'}
                          <ChevronRight size={15} strokeWidth={1.9} />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
    </div>
  );
}
