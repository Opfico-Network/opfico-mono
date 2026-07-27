import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  Activity,
  Blocks,
  Cable,
  Coins,
  Layers,
  LineChart,
  MessagesSquare,
  Radar,
  Route,
  Scale,
  Search,
  Settings2,
  Target,
  UserRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import {
  filterSearchResults,
  groupResults,
  type SearchAction,
  type SearchItem,
} from '../../search/model';
import type { DeskNavId } from '../../domain/DeskContext';

function resultIcon(item: SearchItem): LucideIcon {
  if (item.group === 'Makerbook') return Target;
  if (item.group === 'Book') return Coins;
  if (item.group === 'Ports') return Cable;
  const nav = item.action.kind === 'nav' ? item.action.nav : null;
  return NAV_ICONS[nav ?? 'overview'] ?? Layers;
}

const NAV_ICONS: Partial<Record<DeskNavId, LucideIcon>> = {
  overview: Layers,
  makerbook: Target,
  positions: Activity,
  trading: LineChart,
  ports: Cable,
  routers: Route,
  integrations: Blocks,
  risk: Radar,
  clearance: Scale,
  wallet: Wallet,
  forum: MessagesSquare,
  profile: UserRound,
  settings: Settings2,
};

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export function GlobalSearch({
  items,
  onSelect,
}: {
  items: SearchItem[];
  onSelect: (action: SearchAction) => void;
}) {
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const paletteInputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const results = useMemo(
    () => filterSearchResults(items, query, palette ? 16 : 10),
    [items, query, palette],
  );
  const sections = useMemo(() => groupResults(results), [results]);
  const flat = results;

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open, palette]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isCmdK =
        (event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey);
      if (isCmdK) {
        event.preventDefault();
        setPalette(true);
        setOpen(true);
        setQuery('');
        window.setTimeout(() => paletteInputRef.current?.focus(), 0);
        return;
      }
      if (event.key === 'Escape' && (palette || open)) {
        event.preventDefault();
        closeAll();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [palette, open]);

  useEffect(() => {
    if (!open && !palette) return;
    function onPointer(event: MouseEvent) {
      if (!wrapRef.current) return;
      if (palette) return;
      if (!wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onPointer);
    return () => document.removeEventListener('mousedown', onPointer);
  }, [open, palette]);

  function closeAll() {
    setOpen(false);
    setPalette(false);
    setQuery('');
    setActiveIndex(0);
    inputRef.current?.blur();
    paletteInputRef.current?.blur();
  }

  function choose(item: SearchItem) {
    onSelect(item.action);
    closeAll();
  }

  function onInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => Math.min(flat.length - 1, i + 1));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const item = flat[activeIndex];
      if (item) choose(item);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      closeAll();
    }
  }

  const shortcutLabel =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
      ? '⌘K'
      : 'Ctrl K';

  function renderList(compact: boolean) {
    if (flat.length === 0) {
      return (
        <div className="lm-search__empty">
          No matches{query.trim() ? ` for “${query.trim()}”` : ''}
        </div>
      );
    }

    let running = 0;
    return (
      <div className={['lm-search__list', compact ? 'is-compact' : ''].join(' ')} id={listId}>
        {sections.map((section) => (
          <div key={section.group} className="lm-search__section">
            <p className="lm-search__group">{section.group}</p>
            <ul role="listbox" aria-label={section.group}>
              {section.items.map((item) => {
                const index = running;
                running += 1;
                const Icon = resultIcon(item);
                const active = index === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      className={['lm-search__option', active ? 'is-active' : '']
                        .filter(Boolean)
                        .join(' ')}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => choose(item)}
                    >
                      <span className="lm-search__option-icon" aria-hidden="true">
                        <Icon size={14} strokeWidth={1.75} />
                      </span>
                      <span className="lm-search__option-copy">
                        <strong>{item.title}</strong>
                        <small>{item.subtitle}</small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="lm-search lm-search--header" ref={wrapRef}>
        <label className="lm-page-header__search">
          <Search size={18} strokeWidth={2} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            placeholder="Search desk"
            aria-label="Search desk"
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={open}
            onFocus={() => {
              setPalette(false);
              setOpen(true);
            }}
            onClick={() => {
              setPalette(false);
              setOpen(true);
            }}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
              setPalette(false);
            }}
            onKeyDown={onInputKeyDown}
          />
          <kbd
            onClick={(event) => {
              event.preventDefault();
              setPalette(true);
              setOpen(true);
              window.setTimeout(() => paletteInputRef.current?.focus(), 0);
            }}
          >
            {shortcutLabel}
          </kbd>
        </label>
        {open && !palette ? (
          <div className="lm-search__dropdown" role="presentation">
            {renderList(true)}
          </div>
        ) : null}
      </div>

      {palette ? (
        <div
          className="lm-search__palette"
          role="dialog"
          aria-modal="true"
          aria-label="Command search"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAll();
          }}
        >
          <div className="lm-search__palette-panel">
            <label className="lm-search__palette-field">
              <Search size={16} strokeWidth={1.75} />
              <input
                ref={paletteInputRef}
                type="search"
                value={query}
                placeholder="Search pages, Makerbook, positions, ports…"
                aria-label="Command search"
                aria-autocomplete="list"
                aria-controls={listId}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (isEditableTarget(event.target)) {
                    onInputKeyDown(event);
                  }
                }}
                autoFocus
              />
              <kbd>esc</kbd>
            </label>
            {renderList(false)}
          </div>
        </div>
      ) : null}
    </>
  );
}
