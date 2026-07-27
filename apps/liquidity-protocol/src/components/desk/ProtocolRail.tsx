import { Blocks, Cable, Route, Settings2 } from 'lucide-react';
import type { DeskNavId } from '../../domain/DeskContext';

export const PROTOCOL_RAIL_NAV = new Set<DeskNavId>([
  'ports',
  'routers',
  'integrations',
  'settings',
]);

const RAIL: Array<{
  id: DeskNavId;
  label: string;
  icon: typeof Cable;
  tone: string;
}> = [
  { id: 'ports', label: 'Ports', icon: Cable, tone: 'ports' },
  { id: 'routers', label: 'Routers', icon: Route, tone: 'routers' },
  { id: 'integrations', label: 'Adapters', icon: Blocks, tone: 'integrations' },
];

type Props = {
  activeNav: DeskNavId;
  onNavigate: (id: DeskNavId) => void;
};

/** Right workspace tools rail — infra + settings only. */
export function ProtocolRail({ activeNav, onNavigate }: Props) {
  return (
    <aside className="lm-rail" aria-label="Workspace tools">
      {RAIL.map((item) => {
        const Icon = item.icon;
        const active = activeNav === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={['lm-rail__item', active ? 'is-active' : ''].filter(Boolean).join(' ')}
            onClick={() => onNavigate(item.id)}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            data-protocol-tour={`rail-${item.id}`}
          >
            <span
              className={`lm-rail__icon lm-rail__icon--${item.tone}`}
              aria-hidden="true"
            >
              <Icon size={18} strokeWidth={1.9} />
            </span>
            <span className="lm-rail__label">{item.label}</span>
          </button>
        );
      })}

      <span className="lm-rail__divider" aria-hidden="true" />

      <button
        type="button"
        className={['lm-rail__item', activeNav === 'settings' ? 'is-active' : '']
          .filter(Boolean)
          .join(' ')}
        onClick={() => onNavigate('settings')}
        aria-label="Settings"
        aria-current={activeNav === 'settings' ? 'page' : undefined}
      >
        <span className="lm-rail__icon lm-rail__icon--settings" aria-hidden="true">
          <Settings2 size={18} strokeWidth={1.9} />
        </span>
        <span className="lm-rail__label">Settings</span>
      </button>
    </aside>
  );
}
