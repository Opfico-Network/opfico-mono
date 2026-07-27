import {
  useId,
  type ComponentType,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronRight,
  Undo2,
  X,
  type LucideProps,
} from 'lucide-react';

export type FlowStepDef = {
  id: string;
  label: string;
  hint: string;
  icon: ComponentType<LucideProps>;
};

type FlowOverlayProps = {
  open: boolean;
  onClose: () => void;
  /** Two-line back affordance */
  backEyebrow?: string;
  backLabel: string;
  onBack?: () => void;
  steps: FlowStepDef[];
  stepIndex: number;
  onStepSelect?: (index: number) => void;
  /** Work completion 0–100 (optional thin bar under stepper) */
  workProgress?: number;
  children: ReactNode;
  /** Left rail (optional) */
  rail?: ReactNode;
  /** Right profile / context rail (optional) */
  profile?: ReactNode;
  footerStatus: ReactNode;
  footerActions: ReactNode;
  size?: 'md' | 'lg' | 'xl';
};

/** Router-studio-grade multi-step overlay — mirrors LM RouterConfig chrome. */
export function FlowOverlay({
  open,
  onClose,
  backEyebrow = 'Go back to',
  backLabel,
  onBack,
  steps,
  stepIndex,
  onStepSelect,
  workProgress,
  children,
  rail,
  profile,
  footerStatus,
  footerActions,
  size = 'xl',
}: FlowOverlayProps) {
  const titleId = useId();
  if (!open || typeof document === 'undefined') return null;

  const hasRail = Boolean(rail);
  const hasProfile = Boolean(profile);

  return createPortal(
    <div className={['lm-flow', 'is-open', `lm-flow--${size}`].filter(Boolean).join(' ')}>
      <button
        type="button"
        className="lm-flow__backdrop"
        aria-label="Close flow"
        onClick={onClose}
      />
      <aside
        className="lm-flow__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <nav className="lm-flow__stepper" aria-label="Flow steps">
          <button
            type="button"
            className="lm-flow__stepper-back"
            onClick={onBack ?? onClose}
          >
            <Undo2 size={16} strokeWidth={1.9} aria-hidden="true" />
            <span className="lm-flow__stepper-back-copy">
              <small>{backEyebrow}</small>
              <strong id={titleId}>{backLabel}</strong>
            </span>
          </button>
          <ol className="lm-flow__stepper-list">
            {steps.map((item, index) => {
              const Icon = item.icon;
              const done = index < stepIndex;
              const active = index === stepIndex;
              return (
                <li
                  key={item.id}
                  className={[active ? 'is-active' : '', done ? 'is-done' : '']
                    .filter(Boolean)
                    .join(' ')}
                >
                  <button
                    type="button"
                    aria-current={active ? 'step' : undefined}
                    disabled={!onStepSelect || index > stepIndex}
                    onClick={() => {
                      if (onStepSelect && index <= stepIndex) onStepSelect(index);
                    }}
                  >
                    <span className="lm-flow__stepper-icon" aria-hidden="true">
                      {done ? <Check size={14} strokeWidth={2.4} /> : <Icon size={14} strokeWidth={1.9} />}
                    </span>
                    <span className="lm-flow__stepper-copy">
                      <strong>{item.label}</strong>
                      <small>{item.hint}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <button type="button" className="lm-flow__close" onClick={onClose} aria-label="Close">
            <X size={16} strokeWidth={1.9} />
          </button>
        </nav>

        {workProgress != null ? (
          <div
            className="lm-flow__progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(workProgress)}
          >
            <i style={{ width: `${Math.max(0, Math.min(100, workProgress))}%` }} />
          </div>
        ) : null}

        <div
          className={[
            'lm-flow__workspace',
            hasRail && hasProfile ? 'has-rails' : '',
            hasRail && !hasProfile ? 'has-rail' : '',
            !hasRail && hasProfile ? 'has-profile' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {rail ? <aside className="lm-flow__rail">{rail}</aside> : null}
          <div className="lm-flow__main">
            <div className="lm-flow__scroll lm-scroll lm-scroll--y">{children}</div>
          </div>
          {profile ? <aside className="lm-flow__profile">{profile}</aside> : null}
        </div>

        <footer className="lm-flow__footer">
          <div className="lm-flow__footer-status">{footerStatus}</div>
          <div className="lm-flow__footer-actions">{footerActions}</div>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}

export function FlowSectionHead({
  icon: Icon,
  title,
  lede,
  meta,
}: {
  icon: ComponentType<LucideProps>;
  title: string;
  lede?: string;
  meta?: ReactNode;
}) {
  return (
    <header className="lm-flow__section-head">
      <span className="lm-flow__section-icon" aria-hidden="true">
        <Icon size={18} strokeWidth={1.75} />
      </span>
      <div className="lm-flow__section-copy">
        <h2>{title}</h2>
        {lede ? <p>{lede}</p> : null}
      </div>
      {meta ? <div className="lm-flow__section-meta">{meta}</div> : null}
    </header>
  );
}

export function FlowLegend({ children, count }: { children: ReactNode; count?: number | string }) {
  return (
    <p className="lm-flow__legend">
      <span>{children}</span>
      {count != null ? <em>{count}</em> : null}
    </p>
  );
}

export function FlowVerifyStrip({
  tone = 'info',
  label,
  detail,
  action,
}: {
  tone?: 'info' | 'progress' | 'success' | 'warn' | 'danger';
  label: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <div className={['lm-flow__verify', `is-${tone}`].join(' ')}>
      <div className="lm-flow__verify-chip">
        <span className="lm-flow__verify-dot" aria-hidden="true" />
        <div>
          <strong>{label}</strong>
          {detail ? <small>{detail}</small> : null}
        </div>
      </div>
      {action ? <div className="lm-flow__verify-action">{action}</div> : null}
    </div>
  );
}

export function FlowFooterStatus({
  ready,
  readyText = 'Step ready — continue',
  blockedText,
}: {
  ready: boolean;
  readyText?: string;
  blockedText: string;
}) {
  return (
    <p className={['lm-flow__status-line', ready ? 'is-ready' : 'is-blocked'].join(' ')}>
      {ready ? <Check size={14} strokeWidth={2.25} aria-hidden="true" /> : null}
      <span>{ready ? readyText : blockedText}</span>
    </p>
  );
}

export function FlowChoiceCard({
  selected,
  onSelect,
  title,
  detail,
  meta,
  disabled,
}: {
  selected?: boolean;
  onSelect: () => void;
  title: string;
  detail?: string;
  meta?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={['lm-flow__choice', selected ? 'is-selected' : ''].filter(Boolean).join(' ')}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
    >
      <span className="lm-flow__choice-check" aria-hidden="true">
        {selected ? <Check size={12} strokeWidth={2.5} /> : <ChevronRight size={12} strokeWidth={2} />}
      </span>
      <span className="lm-flow__choice-copy">
        <strong>{title}</strong>
        {detail ? <span>{detail}</span> : null}
        {meta ? <em>{meta}</em> : null}
      </span>
    </button>
  );
}

export function FlowProfileCard({
  cover,
  mark,
  title,
  subtitle,
  badge,
  facts,
  children,
}: {
  cover?: ReactNode;
  mark?: ReactNode;
  title: string;
  subtitle?: string;
  badge?: string;
  facts?: Array<{ label: string; value: string }>;
  children?: ReactNode;
}) {
  return (
    <div className="lm-flow__profile-card">
      {cover ? <div className="lm-flow__profile-cover">{cover}</div> : null}
      <div className="lm-flow__profile-top">
        {mark ? <span className="lm-flow__profile-mark">{mark}</span> : null}
        <div>
          <strong>{title}</strong>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
      </div>
      {badge ? <span className="lm-flow__profile-badge">{badge}</span> : null}
      {facts?.length ? (
        <ul className="lm-flow__profile-facts">
          {facts.map((f) => (
            <li key={f.label}>
              <span>{f.label}</span>
              <strong>{f.value}</strong>
            </li>
          ))}
        </ul>
      ) : null}
      {children}
    </div>
  );
}
