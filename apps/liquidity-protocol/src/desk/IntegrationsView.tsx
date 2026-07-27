import { useEffect, useMemo, useState } from 'react';
import type { AutomataWorkflow, MakerBot } from '@opfico/liquidity-domain';
import {
  Bot,
  Download,
  Pause,
  Play,
  Power,
  Puzzle,
  Search,
  Settings2,
  Trash2,
  Workflow,
  Zap,
} from 'lucide-react';
import { BusyLabel } from '../components/desk/LoadingPrimitives';
import { useDesk } from '../domain/DeskContext';
import { useBusyAction } from '../hooks/useBusyAction';
import { IntegrationThumb } from '../visuals/thumbs';

type StoreTab = 'library' | 'installed' | 'custom' | 'upcoming';
type CatalogKind = 'all' | 'automata' | 'bots';

type StoreItem =
  | { kind: 'bot'; bot: MakerBot }
  | { kind: 'automata'; auto: AutomataWorkflow };

function botInstalled(bot: MakerBot) {
  return Boolean(bot.installed) || bot.status === 'online' || bot.status === 'paused';
}

function botEnabled(bot: MakerBot) {
  return bot.status === 'online';
}

function autoInstalled(auto: AutomataWorkflow) {
  return Boolean(auto.installed) || auto.status === 'armed' || auto.status === 'running' || auto.status === 'paused';
}

function autoEnabled(auto: AutomataWorkflow) {
  return auto.status === 'armed' || auto.status === 'running';
}

function itemId(item: StoreItem) {
  return item.kind === 'bot' ? item.bot.id : item.auto.id;
}

function itemName(item: StoreItem) {
  return item.kind === 'bot' ? item.bot.name : item.auto.name;
}

function itemAccent(item: StoreItem) {
  return item.kind === 'bot' ? item.bot.kind : item.auto.category;
}

export function IntegrationsView() {
  const {
    state,
    registerBot,
    toggleBot,
    installBot,
    uninstallBot,
    configureBot,
    armWorkflow,
    disarmWorkflow,
    runWorkflow,
    installWorkflow,
    uninstallWorkflow,
    configureWorkflow,
  } = useDesk();

  const [tab, setTab] = useState<StoreTab>('library');
  const [kindFilter, setKindFilter] = useState<CatalogKind>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [configDraft, setConfigDraft] = useState<Record<string, string | number | boolean>>({});
  const [name, setName] = useState('My MM Bot');
  const [kind, setKind] = useState<MakerBot['kind']>('webhook');
  const [endpoint, setEndpoint] = useState('https://hooks.example.maker/opfico');
  const action = useBusyAction(480);

  const openBots = state.bots.filter((b) => !b.locked && !b.upcoming);
  const lockedBots = state.bots.filter((b) => b.locked || b.upcoming);
  const openAutomata = state.automata.filter((a) => !a.locked && !a.upcoming);
  const lockedAutomata = state.automata.filter((a) => a.locked || a.upcoming);

  const library: StoreItem[] = useMemo(
    () => [
      ...openAutomata.map((auto) => ({ kind: 'automata' as const, auto })),
      ...openBots.map((bot) => ({ kind: 'bot' as const, bot })),
    ],
    [openAutomata, openBots],
  );

  const installedItems = library.filter((item) =>
    item.kind === 'bot' ? botInstalled(item.bot) : autoInstalled(item.auto),
  );
  const enabledCount = library.filter((item) =>
    item.kind === 'bot' ? botEnabled(item.bot) : autoEnabled(item.auto),
  ).length;

  const filtered = useMemo(() => {
    const source =
      tab === 'installed'
        ? installedItems
        : tab === 'upcoming'
          ? [
              ...lockedAutomata.map((auto) => ({ kind: 'automata' as const, auto })),
              ...lockedBots.map((bot) => ({ kind: 'bot' as const, bot })),
            ]
          : library;

    return source.filter((item) => {
      if (kindFilter === 'bots' && item.kind !== 'bot') return false;
      if (kindFilter === 'automata' && item.kind !== 'automata') return false;
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      const hay =
        item.kind === 'bot'
          ? `${item.bot.name} ${item.bot.kind} ${item.bot.notes ?? ''} ${item.bot.scopes.join(' ')}`
          : `${item.auto.name} ${item.auto.category} ${item.auto.blurb} ${item.auto.shortName}`;
      return hay.toLowerCase().includes(q);
    });
  }, [tab, installedItems, library, lockedAutomata, lockedBots, kindFilter, query]);

  const selected =
    filtered.find((i) => itemId(i) === selectedId) ??
    library.find((i) => itemId(i) === selectedId) ??
    filtered[0] ??
    null;

  useEffect(() => {
    if (!selected) {
      setConfigDraft({});
      return;
    }
    if (selected.kind === 'bot') {
      const c = selected.bot.config ?? {};
      setConfigDraft({
        endpoint: String(c.endpoint ?? selected.bot.endpoint ?? ''),
        heartbeatSec: Number(c.heartbeatSec ?? 30),
        maxOpenQuotes: Number(c.maxOpenQuotes ?? 6),
        autoReconnect: Boolean(c.autoReconnect ?? true),
        dryRun: Boolean(c.dryRun ?? false),
      });
    } else {
      const c = selected.auto.config ?? {};
      const draft: Record<string, string | number | boolean> = {
        clipUsd: Number(c.clipUsd ?? 5_000),
        cooldownSec: Number(c.cooldownSec ?? 45),
        dryRun: Boolean(c.dryRun ?? false),
      };
      for (const rule of selected.auto.rules) {
        if (typeof rule.value === 'number') {
          draft[`rule_${rule.id}`] = Number(c[`rule_${rule.id}`] ?? rule.value);
        }
      }
      setConfigDraft(draft);
    }
  }, [selected]);

  const installed = selected
    ? selected.kind === 'bot'
      ? botInstalled(selected.bot)
      : autoInstalled(selected.auto)
    : false;
  const enabled = selected
    ? selected.kind === 'bot'
      ? botEnabled(selected.bot)
      : autoEnabled(selected.auto)
    : false;

  function saveConfig() {
    if (!selected || !installed) return;
    if (selected.kind === 'bot') {
      configureBot(selected.bot.id, configDraft);
    } else {
      configureWorkflow(selected.auto.id, configDraft);
    }
  }

  return (
    <div className="pp-view pp-adapter-store" data-protocol-tour="dash-integrations">
      <header className="pp-adapter-store__command">
        <div className="pp-adapter-store__who">
          <strong>Adapter Store</strong>
          <span>
            Install · enable · configure bots & automata for market-making capacity
          </span>
        </div>
        <ul className="pp-adapter-store__kpis" aria-label="Adapter metrics">
          <li>
            <span>Catalog</span>
            <strong data-numeric>{library.length}</strong>
          </li>
          <li>
            <span>Installed</span>
            <strong data-numeric>{installedItems.length}</strong>
          </li>
          <li>
            <span>Enabled</span>
            <strong data-numeric>{enabledCount}</strong>
          </li>
          <li>
            <span>Engine</span>
            <strong data-numeric>{state.automataLog.length}</strong>
          </li>
        </ul>
      </header>

      <div className="pp-adapter-store__toolbar">
        <nav className="pp-adapter-store__tabs" aria-label="Store sections">
          {(
            [
              ['library', 'Library', library.length],
              ['installed', 'My adapters', installedItems.length],
              ['custom', 'Ship custom', null],
              ['upcoming', 'Upcoming', lockedBots.length + lockedAutomata.length],
            ] as const
          ).map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'is-active' : undefined}
              onClick={() => setTab(id)}
            >
              {label}
              {count != null ? <em data-numeric>{count}</em> : null}
            </button>
          ))}
        </nav>

        {tab !== 'custom' ? (
          <div className="pp-adapter-store__filters">
            <label className="pp-adapter-store__search">
              <Search size={14} strokeWidth={2} aria-hidden="true" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search adapters, scopes, rules…"
              />
            </label>
            <div className="pp-adapter-store__kinds" role="group" aria-label="Kind filter">
              {(
                [
                  ['all', 'All'],
                  ['automata', 'Automata'],
                  ['bots', 'Bots'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={kindFilter === id ? 'is-active' : undefined}
                  onClick={() => setKindFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {tab === 'custom' ? (
        <section className="pp-adapter-store__custom" aria-label="Register custom adapter">
          <header>
            <Puzzle size={18} strokeWidth={2} aria-hidden="true" />
            <div>
              <strong>Ship a custom adapter</strong>
              <span>Register webhook, SDK, or strategy loop on your router path.</span>
            </div>
          </header>
          <div className="pp-adapter-store__form">
            <label>
              <span>Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              <span>Kind</span>
              <select value={kind} onChange={(e) => setKind(e.target.value as MakerBot['kind'])}>
                <option value="webhook">Webhook</option>
                <option value="sdk">SDK</option>
                <option value="strategy">Strategy</option>
              </select>
            </label>
            <label>
              <span>Endpoint</span>
              <input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} />
            </label>
            <button
              type="button"
              className="lm-btn lm-btn--primary"
              disabled={action.busy || !name.trim()}
              onClick={() => {
                void action.run(async () => {
                  registerBot({ name, kind, endpoint });
                  setTab('installed');
                });
              }}
            >
              <BusyLabel
                busy={action.busy}
                idle="Install & enable"
                busyText="Registering"
                progress={action.progress}
                remainingMs={action.remainingMs}
              />
            </button>
          </div>
          <ul className="pp-adapter-store__blueprint">
            <li>
              <strong>1. Install</strong>
              <span>Adapter lands in My adapters with default config.</span>
            </li>
            <li>
              <strong>2. Configure</strong>
              <span>Tune endpoint, quote caps, dry-run, and heartbeats.</span>
            </li>
            <li>
              <strong>3. Enable</strong>
              <span>Go live on Standard Router · scopes enforced by desk risk.</span>
            </li>
          </ul>
        </section>
      ) : (
        <div className="pp-adapter-store__shell">
          <section className="pp-adapter-store__shelf" aria-label="Adapter shelf">
            {!filtered.length ? (
              <p className="pp-adapter-store__empty">
                {tab === 'installed'
                  ? 'No adapters installed yet — browse the Library and install.'
                  : 'No adapters match this filter.'}
              </p>
            ) : (
              <ul className="pp-adapter-store__grid">
                {filtered.map((item) => {
                  const id = itemId(item);
                  const active = selected && itemId(selected) === id;
                  const isInst =
                    item.kind === 'bot' ? botInstalled(item.bot) : autoInstalled(item.auto);
                  const isOn =
                    item.kind === 'bot' ? botEnabled(item.bot) : autoEnabled(item.auto);
                  const locked =
                    item.kind === 'bot'
                      ? Boolean(item.bot.locked || item.bot.upcoming)
                      : Boolean(item.auto.locked || item.auto.upcoming);
                  return (
                    <li key={`${item.kind}-${id}`}>
                      <button
                        type="button"
                        className={[
                          'pp-adapter-card',
                          active ? 'is-active' : '',
                          isOn ? 'is-live' : '',
                          locked ? 'is-locked' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        data-accent={itemAccent(item)}
                        onClick={() => setSelectedId(id)}
                      >
                        <span className="pp-adapter-card__art">
                          <IntegrationThumb accent={itemAccent(item)} size="md" />
                          <em>
                            {item.kind === 'automata' ? 'Automata' : 'Bot'}
                            {isOn ? ' · on' : isInst ? ' · installed' : ''}
                          </em>
                        </span>
                        <span className="pp-adapter-card__copy">
                          <strong>{itemName(item)}</strong>
                          <span>
                            {item.kind === 'bot'
                              ? item.bot.notes
                              : item.auto.blurb}
                          </span>
                          <b>
                            {item.kind === 'bot'
                              ? `${item.bot.kind} · ${item.bot.scopes.length} scopes · ${item.bot.runs} runs`
                              : `${item.auto.steps.length} steps · ${item.auto.rules.length} rules · ${item.auto.runs} runs`}
                          </b>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <aside className="pp-adapter-store__detail" aria-label="Adapter detail">
            {!selected ? (
              <p className="pp-adapter-store__empty">Select an adapter to install and configure.</p>
            ) : (
              <>
                <div className="pp-adapter-store__detail-hero" data-accent={itemAccent(selected)}>
                  <IntegrationThumb accent={itemAccent(selected)} size="lg" />
                  <div>
                    <em>
                      {selected.kind === 'automata' ? 'Automata' : 'Bot'} ·{' '}
                      {selected.kind === 'bot' ? selected.bot.kind : selected.auto.category}
                    </em>
                    <strong>{itemName(selected)}</strong>
                    <p>
                      {selected.kind === 'bot' ? selected.bot.notes : selected.auto.blurb}
                    </p>
                  </div>
                </div>

                <ul className="pp-adapter-store__statgrid">
                  <li>
                    <span>Status</span>
                    <strong>
                      {selected.kind === 'bot'
                        ? selected.bot.status
                        : selected.auto.status}
                    </strong>
                  </li>
                  <li>
                    <span>Installed</span>
                    <strong>{installed ? 'Yes' : 'No'}</strong>
                  </li>
                  <li>
                    <span>Enabled</span>
                    <strong>{enabled ? 'On' : 'Off'}</strong>
                  </li>
                  <li>
                    <span>Runs</span>
                    <strong data-numeric>
                      {selected.kind === 'bot' ? selected.bot.runs : selected.auto.runs}
                    </strong>
                  </li>
                </ul>

                <div className="pp-adapter-store__actions">
                  {!installed ? (
                    <button
                      type="button"
                      className="lm-btn lm-btn--primary lm-btn--compact"
                      disabled={
                        action.busy ||
                        (selected.kind === 'bot'
                          ? Boolean(selected.bot.locked || selected.bot.upcoming)
                          : Boolean(selected.auto.locked || selected.auto.upcoming))
                      }
                      onClick={() => {
                        void action.run(async () => {
                          if (selected.kind === 'bot') installBot(selected.bot.id);
                          else installWorkflow(selected.auto.id);
                        });
                      }}
                    >
                      <Download size={14} strokeWidth={2} aria-hidden="true" />
                      <BusyLabel
                        busy={action.busy}
                        idle="Install"
                        busyText="Installing"
                        progress={action.progress}
                        remainingMs={action.remainingMs}
                      />
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={[
                          'lm-btn lm-btn--compact',
                          enabled ? 'lm-btn--ghost' : 'lm-btn--primary',
                        ].join(' ')}
                        disabled={action.busy}
                        onClick={() => {
                          void action.run(async () => {
                            if (selected.kind === 'bot') toggleBot(selected.bot.id);
                            else if (enabled) disarmWorkflow(selected.auto.id);
                            else armWorkflow(selected.auto.id);
                          });
                        }}
                      >
                        {enabled ? (
                          <Pause size={14} strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <Power size={14} strokeWidth={2} aria-hidden="true" />
                        )}
                        <BusyLabel
                          busy={action.busy}
                          idle={enabled ? 'Disable' : 'Enable'}
                          busyText={enabled ? 'Disabling' : 'Enabling'}
                          progress={action.progress}
                          remainingMs={action.remainingMs}
                        />
                      </button>
                      {selected.kind === 'automata' && enabled ? (
                        <button
                          type="button"
                          className="lm-btn lm-btn--ghost lm-btn--compact"
                          disabled={action.busy}
                          onClick={() => {
                            void action.run(async () => {
                              runWorkflow(selected.auto.id);
                            });
                          }}
                        >
                          <Play size={14} strokeWidth={2} aria-hidden="true" />
                          Run tick
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="lm-btn lm-btn--ghost lm-btn--compact"
                        disabled={action.busy}
                        onClick={() => {
                          void action.run(async () => {
                            if (selected.kind === 'bot') uninstallBot(selected.bot.id);
                            else uninstallWorkflow(selected.auto.id);
                          });
                        }}
                      >
                        <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                        Uninstall
                      </button>
                    </>
                  )}
                </div>

                {installed ? (
                  <section className="pp-adapter-store__config" aria-label="Adapter settings">
                    <header>
                      <Settings2 size={15} strokeWidth={2} aria-hidden="true" />
                      <strong>Configure</strong>
                    </header>
                    <div className="pp-adapter-store__fields">
                      {Object.entries(configDraft).map(([key, value]) => (
                        <label key={key}>
                          <span>{key.replace(/^rule_/, 'Rule · ').replace(/([A-Z])/g, ' $1')}</span>
                          {typeof value === 'boolean' ? (
                            <input
                              type="checkbox"
                              checked={value}
                              onChange={(e) =>
                                setConfigDraft((d) => ({ ...d, [key]: e.target.checked }))
                              }
                            />
                          ) : typeof value === 'number' ? (
                            <input
                              type="number"
                              value={value}
                              onChange={(e) =>
                                setConfigDraft((d) => ({
                                  ...d,
                                  [key]: Number(e.target.value) || 0,
                                }))
                              }
                            />
                          ) : (
                            <input
                              type="text"
                              value={String(value)}
                              onChange={(e) =>
                                setConfigDraft((d) => ({ ...d, [key]: e.target.value }))
                              }
                            />
                          )}
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="lm-btn lm-btn--primary lm-btn--compact"
                      disabled={action.busy}
                      onClick={() => {
                        void action.run(async () => {
                          saveConfig();
                        });
                      }}
                    >
                      <BusyLabel
                        busy={action.busy}
                        idle="Save settings"
                        busyText="Saving"
                        progress={action.progress}
                        remainingMs={action.remainingMs}
                      />
                    </button>
                  </section>
                ) : null}

                {selected.kind === 'automata' ? (
                  <section className="pp-adapter-store__meta">
                    <strong>Workflow</strong>
                    <ol>
                      {selected.auto.steps.map((s) => (
                        <li key={s.id}>
                          <b>{s.label}</b>
                          <span>{s.description}</span>
                        </li>
                      ))}
                    </ol>
                    <strong>Gate rules</strong>
                    <ul>
                      {selected.auto.rules.map((r) => (
                        <li key={r.id}>{r.label}</li>
                      ))}
                    </ul>
                  </section>
                ) : (
                  <section className="pp-adapter-store__meta">
                    <strong>Scopes</strong>
                    <ul className="pp-adapter-store__scopes">
                      {selected.bot.scopes.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {state.automataLog.length && selected.kind === 'automata' ? (
                  <section className="pp-adapter-store__meta">
                    <strong>Engine events</strong>
                    <ul className="pp-adapter-store__log">
                      {state.automataLog
                        .filter((l) => l.automataId === selected.auto.id)
                        .slice(0, 5)
                        .map((l) => (
                          <li key={l.id} data-ok={l.ok ? '1' : '0'}>
                            <b>{l.title}</b>
                            <span>{l.detail}</span>
                          </li>
                        ))}
                    </ul>
                  </section>
                ) : null}
              </>
            )}
          </aside>
        </div>
      )}

      {installedItems.length ? (
        <footer className="pp-adapter-store__dock" aria-label="Enabled tooling">
          <div className="pp-adapter-store__dock-head">
            <Zap size={14} strokeWidth={2} aria-hidden="true" />
            <strong>Live tooling</strong>
            <em data-numeric>{enabledCount} enabled</em>
          </div>
          <ul>
            {installedItems.slice(0, 8).map((item) => {
              const on = item.kind === 'bot' ? botEnabled(item.bot) : autoEnabled(item.auto);
              return (
                <li key={itemId(item)} data-on={on ? '1' : '0'}>
                  <button type="button" onClick={() => setSelectedId(itemId(item))}>
                    {item.kind === 'bot' ? (
                      <Bot size={13} strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Workflow size={13} strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>{itemName(item)}</span>
                    <em>{on ? 'on' : 'off'}</em>
                  </button>
                </li>
              );
            })}
          </ul>
        </footer>
      ) : null}
    </div>
  );
}

/** Legacy alias — Automate route reuses Adapter Store. */
export const AutomateView = IntegrationsView;
