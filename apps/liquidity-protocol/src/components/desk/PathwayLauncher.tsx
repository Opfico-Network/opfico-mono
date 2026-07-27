import { LayoutGrid, Lock } from 'lucide-react';
import { MAKER_PATHWAYS, type MakerPathway } from '@opfico/liquidity-domain';
import { PathwayThumb } from '../../visuals/thumbs';

export type PathwayLauncherValue = 'all' | MakerPathway;

type Props = {
  value: PathwayLauncherValue;
  onChange: (next: PathwayLauncherValue) => void;
  counts: Record<string, number>;
  /** Compact strip for Overview; full launcher for Makerbook */
  density?: 'full' | 'compact';
  className?: string;
};

export function PathwayLauncher({
  value,
  onChange,
  counts,
  density = 'full',
  className = '',
}: Props) {
  return (
    <nav
      className={[
        'pp-launcher',
        density === 'compact' ? 'pp-launcher--compact' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label="Maker pathways"
    >
      <button
        type="button"
        className={['pp-launcher__tile', 'pp-launcher__tile--all', value === 'all' ? 'is-active' : '']
          .filter(Boolean)
          .join(' ')}
        data-accent="all"
        aria-pressed={value === 'all'}
        onClick={() => onChange('all')}
      >
        <span className="pp-launcher__art pp-launcher__art--all" aria-hidden="true">
          <LayoutGrid size={density === 'compact' ? 18 : 22} strokeWidth={1.6} />
        </span>
        <span className="pp-launcher__copy">
          <strong>All</strong>
          {density === 'full' ? <span>Full Makerbook</span> : null}
        </span>
        <em className="pp-launcher__count" data-numeric>
          {counts.all ?? 0}
        </em>
      </button>

      {MAKER_PATHWAYS.map((p) => {
        const active = value === p.id;
        const count = counts[p.id] ?? 0;
        return (
          <button
            key={p.id}
            type="button"
            className={[
              'pp-launcher__tile',
              active ? 'is-active' : '',
              p.upcoming ? 'is-upcoming' : '',
              count === 0 ? 'is-empty' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            data-pathway={p.id}
            data-accent={p.accent}
            aria-pressed={active}
            title={p.blurb}
            onClick={() => onChange(p.id)}
          >
            <span className="pp-launcher__art">
              <PathwayThumb id={p.id} size={density === 'compact' ? 'sm' : 'md'} />
              {p.upcoming ? (
                <i className="pp-launcher__lock" aria-hidden="true">
                  <Lock size={11} strokeWidth={2.25} />
                </i>
              ) : null}
            </span>
            <span className="pp-launcher__copy">
              <strong>{p.shortLabel}</strong>
              {density === 'full' ? <span>{p.bestFor}</span> : null}
            </span>
            <em className="pp-launcher__count" data-numeric>
              {count}
            </em>
          </button>
        );
      })}
    </nav>
  );
}
