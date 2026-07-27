import { LoaderCircle, type LucideProps } from 'lucide-react';
import {
  useEffect,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { formatEta, formatWaitMeta, useTimedProgress } from '../hooks/useBusyAction';

type SpinnerSize = 'sm' | 'md' | 'lg';

const SPINNER_PX: Record<SpinnerSize, number> = {
  sm: 14,
  md: 18,
  lg: 28,
};

/** Canonical spinner — use everywhere instead of one-off LoaderCircle + spin classes. */
export function Spinner({
  size = 'md',
  label = 'Loading',
  className,
}: {
  size?: SpinnerSize;
  label?: string;
  className?: string;
}) {
  const px = SPINNER_PX[size];
  return (
    <span
      className={['lm-spin', `lm-spin--${size}`, className].filter(Boolean).join(' ')}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <LoaderCircle size={px} strokeWidth={2} aria-hidden="true" className="lm-spin__icon" />
    </span>
  );
}

/** Shimmer placeholder for cold layouts / pending boards. */
export function Skeleton({
  width,
  height = '0.85rem',
  radius = 4,
  className,
  style,
}: {
  width?: string | number;
  height?: string | number;
  radius?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={['lm-skeleton', className].filter(Boolean).join(' ')}
      aria-hidden="true"
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
        borderRadius: radius,
        ...style,
      }}
    />
  );
}

/** Progress + remaining time — use under buttons, in loaders, and toasts. */
export function WaitMeter({
  progress,
  remainingMs,
  label,
  compact = false,
  className,
}: {
  progress: number;
  remainingMs?: number;
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, progress));
  const pct = Math.round(clamped);
  const eta =
    remainingMs != null ? formatEta(remainingMs) : undefined;
  const meta =
    remainingMs != null ? formatWaitMeta(clamped, remainingMs) : `${pct}%`;

  return (
    <div
      className={[
        'lm-wait-meter',
        compact ? 'is-compact' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="status"
      aria-live="polite"
      aria-busy={clamped < 100}
    >
      <div className="lm-wait-meter__meta">
        <span>{label ?? 'In progress'}</span>
        <strong data-numeric>{meta}</strong>
      </div>
      <div
        className="lm-wait-meter__track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={eta ? `${label ?? 'Progress'}, ${eta}` : `${label ?? 'Progress'}, ${pct}%`}
      >
        <i style={{ width: `${clamped}%` }} />
      </div>
      {eta && !compact ? (
        <p className="lm-wait-meter__eta">Usually finishes in {formatEta(remainingMs ?? 0, 'about').toLowerCase()}.</p>
      ) : null}
    </div>
  );
}

/** Full-panel data load / sync state with progress + ETA. */
export function DataLoader({
  title,
  detail,
  progress,
  remainingMs,
  icon: Icon,
  compact = false,
  children,
}: {
  title: string;
  detail?: string;
  progress?: number;
  remainingMs?: number;
  icon?: ComponentType<LucideProps>;
  compact?: boolean;
  children?: ReactNode;
}) {
  const clamped =
    typeof progress === 'number' ? Math.max(0, Math.min(100, progress)) : undefined;
  return (
    <div
      className={['lm-data-loader', compact ? 'is-compact' : ''].filter(Boolean).join(' ')}
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="lm-data-loader__mark" aria-hidden="true">
        {Icon ? <Icon size={compact ? 18 : 22} strokeWidth={1.75} /> : <Spinner size={compact ? 'md' : 'lg'} />}
      </div>
      <div className="lm-data-loader__copy">
        <strong>{title}</strong>
        {detail ? <p>{detail}</p> : null}
        {clamped != null && remainingMs != null ? (
          <em className="lm-data-loader__eta">{formatWaitMeta(clamped, remainingMs)}</em>
        ) : clamped != null ? (
          <em className="lm-data-loader__eta">{Math.round(clamped)}%</em>
        ) : null}
      </div>
      {clamped != null ? (
        <div
          className="lm-data-loader__bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(clamped)}
        >
          <i style={{ width: `${clamped}%` }} />
        </div>
      ) : null}
      {children}
    </div>
  );
}

/** Shell boot / route preloader overlay with live progress + ETA. */
export function Preloader({
  open,
  label = 'Loading workspace',
  detail,
  durationMs = 280,
}: {
  open: boolean;
  label?: string;
  detail?: string;
  /** Expected wait — drives progress & ETA copy. */
  durationMs?: number;
}) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(open);
  const timed = useTimedProgress(open && visible, durationMs);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const id = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(id);
    }
    setVisible(false);
    const t = window.setTimeout(() => setMounted(false), 220);
    return () => window.clearTimeout(t);
  }, [open]);

  if (!mounted) return null;

  return (
    <div
      className={['lm-preloader', visible ? 'is-visible' : ''].filter(Boolean).join(' ')}
      role="status"
      aria-live="polite"
      aria-busy={visible}
    >
      <div className="lm-preloader__card">
        <Spinner size="lg" label={label} />
        <div className="lm-preloader__body">
          <strong>{label}</strong>
          {detail ? <p>{detail}</p> : null}
          <WaitMeter
            progress={timed.progress}
            remainingMs={timed.remainingMs}
            label="Hydrating desk"
            compact
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Soft enter animation when `stageKey` changes (nav, wizard step, mode).
 * Remounts an inner shell so CSS enter runs once per stage.
 */
export function ViewStage({
  stageKey,
  children,
  className,
  variant = 'fade',
}: {
  stageKey: string;
  children: ReactNode;
  className?: string;
  variant?: 'fade' | 'rise' | 'slide';
}) {
  return (
    <div
      className={['lm-view-stage-host', className].filter(Boolean).join(' ')}
    >
      <div
        key={stageKey}
        className={['lm-view-stage', `lm-view-stage--${variant}`].join(' ')}
      >
        {children}
      </div>
    </div>
  );
}

/** Inline busy affordance for native `.lm-btn` actions. */
export function BusyLabel({
  busy,
  idle,
  busyText,
  progress,
  remainingMs,
}: {
  busy: boolean;
  idle: ReactNode;
  busyText?: string;
  progress?: number;
  remainingMs?: number;
}) {
  if (!busy) return <>{idle}</>;
  const meta =
    progress != null && remainingMs != null
      ? formatWaitMeta(progress, remainingMs)
      : remainingMs != null
        ? formatEta(remainingMs)
        : null;
  return (
    <>
      <Spinner size="sm" label={busyText ?? 'Working'} />
      <span>
        {busyText ?? 'Working…'}
        {meta ? <em className="lm-busy-eta"> · {meta}</em> : null}
      </span>
    </>
  );
}
