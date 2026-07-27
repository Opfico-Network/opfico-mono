import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: ReactNode;
  fullWidth?: boolean;
  /** Shows spinner, disables control, announces busy state. */
  loading?: boolean;
  loadingLabel?: string;
  /** 0–100 while loading — renders a meter under the button. */
  progress?: number;
  /** Remaining wait in ms — shown as ETA next to progress. */
  remainingMs?: number;
  etaLabel?: string;
};

function formatButtonEta(ms: number): string {
  const seconds = Math.max(0, ms) / 1000;
  if (seconds < 0.15) return 'Done';
  if (seconds < 1) return '<1s left';
  const rounded = Math.ceil(seconds);
  return rounded === 1 ? '~1s left' : `~${rounded}s left`;
}

export function Button({
  variant = 'primary',
  icon,
  fullWidth = false,
  loading = false,
  loadingLabel,
  progress,
  remainingMs,
  etaLabel,
  className = '',
  children,
  type = 'button',
  disabled,
  ...props
}: ButtonProps) {
  const isBusy = loading;
  const pct =
    typeof progress === 'number' ? Math.max(0, Math.min(100, Math.round(progress))) : null;
  const eta =
    etaLabel ??
    (typeof remainingMs === 'number' ? formatButtonEta(remainingMs) : null);

  return (
    <span
      className={[
        'opfico-btn-wrap',
        fullWidth ? 'opfico-btn-wrap--full' : '',
        isBusy ? 'is-loading' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type={type}
        disabled={disabled || isBusy}
        aria-busy={isBusy || undefined}
        className={[
          'opfico-btn',
          `opfico-btn--${variant}`,
          fullWidth ? 'opfico-btn--full' : '',
          isBusy ? 'opfico-btn--loading' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {(isBusy || icon) ? (
          <span className="opfico-btn__icon" aria-hidden={isBusy ? true : undefined}>
            {isBusy ? (
              <LoaderCircle size={18} strokeWidth={2} className="opfico-btn__spinner" />
            ) : (
              icon
            )}
          </span>
        ) : null}
        <span className="opfico-btn__label">
          {isBusy && loadingLabel ? loadingLabel : children}
        </span>
      </button>
      {isBusy && (pct != null || eta) ? (
        <span className="opfico-btn__wait" aria-live="polite">
          <span
            className="opfico-btn__wait-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct ?? 0}
          >
            <i style={{ width: `${pct ?? 8}%` }} />
          </span>
          <span className="opfico-btn__wait-meta">
            {pct != null ? <strong>{pct}%</strong> : null}
            {eta ? <em>{eta}</em> : null}
          </span>
        </span>
      ) : null}
    </span>
  );
}
