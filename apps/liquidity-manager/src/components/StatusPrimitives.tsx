import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  type LucideProps,
} from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';
import type { StatusTone } from '../status/types';

export function StatusProgress({
  value,
  tone = 'info',
  label,
  compact = false,
  showValue = true,
  suffix = '%',
}: {
  value: number;
  tone?: StatusTone | 'good' | 'watch' | 'critical' | 'muted';
  label?: string;
  compact?: boolean;
  showValue?: boolean;
  /** Appended to the numeric value (default `%`). Pass `""` for bare scores. */
  suffix?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const display = `${Math.round(clamped)}${suffix}`;
  return (
    <div
      className={[
        'lm-status-progress',
        compact ? 'is-compact' : '',
        `is-${tone}`,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {(label || showValue) && !compact ? (
        <div className="lm-status-progress__meta">
          {label ? <span>{label}</span> : <span />}
          {showValue ? <strong data-numeric>{display}</strong> : null}
        </div>
      ) : null}
      <div
        className="lm-status-progress__track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped)}
        aria-label={label ?? 'Progress'}
      >
        <i style={{ width: `${clamped}%` }} />
      </div>
      {compact && showValue ? (
        <em data-numeric aria-hidden="true">
          {display}
        </em>
      ) : null}
    </div>
  );
}

export function StatusIndicator({
  tone = 'info',
  pulse = false,
  label,
  children,
}: {
  tone?: StatusTone | 'good' | 'watch' | 'critical' | 'muted' | 'live';
  pulse?: boolean;
  label?: string;
  children?: ReactNode;
}) {
  return (
    <span
      className={[
        'lm-status-indicator',
        `is-${tone}`,
        pulse || tone === 'live' ? 'is-pulse' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <i aria-hidden="true" />
      {label ? <span>{label}</span> : null}
      {children}
    </span>
  );
}

const CUE_ICONS: Record<StatusTone, ComponentType<LucideProps>> = {
  info: Info,
  success: CheckCircle2,
  warn: AlertTriangle,
  danger: AlertTriangle,
  progress: Info,
};

export function DirectionCue({
  tone = 'info',
  title,
  detail,
  actionLabel,
  onAction,
}: {
  tone?: StatusTone;
  title: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const Icon = CUE_ICONS[tone] ?? Info;
  return (
    <div className={`lm-direction-cue is-${tone}`} role="status">
      <div className="lm-direction-cue__rail" aria-hidden="true" />
      <span className="lm-direction-cue__glyph" aria-hidden="true">
        <Icon size={16} strokeWidth={1.85} />
      </span>
      <div className="lm-direction-cue__copy">
        <span className="lm-direction-cue__kicker">Next</span>
        <strong>{title}</strong>
        {detail ? <p>{detail}</p> : null}
      </div>
      {actionLabel && onAction ? (
        <button type="button" className="lm-direction-cue__action" onClick={onAction}>
          {actionLabel}
          <ArrowRight size={14} strokeWidth={2.1} />
        </button>
      ) : null}
    </div>
  );
}
