import { useState, type ComponentType, type ReactNode } from 'react';
import { ArrowRight, ChevronDown, type LucideProps } from 'lucide-react';

export type EmptyGuideAction = {
  label: string;
  onClick: () => void;
  primary?: boolean;
  ghost?: boolean;
};

export type EmptyGuideStep = {
  title: string;
  body: string;
};

export type EmptyGuideProps = {
  eyebrow?: string;
  icon?: ComponentType<LucideProps>;
  title: string;
  /** Keep short — one line preferred. Omit if actions alone are enough. */
  description?: string;
  steps?: EmptyGuideStep[];
  actions?: EmptyGuideAction[];
  hints?: string[];
  compact?: boolean;
  tone?: 'neutral' | 'accent' | 'success' | 'warn';
  children?: ReactNode;
};

export function EmptyGuide({
  eyebrow,
  icon: Icon,
  title,
  description,
  steps,
  actions,
  hints,
  compact = false,
  tone = 'neutral',
  children,
}: EmptyGuideProps) {
  const [showSteps, setShowSteps] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const hasSteps = Boolean(steps && steps.length > 0);
  const hasHints = Boolean(hints && hints.length > 0);

  return (
    <div
      className={[
        'lm-empty',
        compact ? 'lm-empty--compact' : '',
        `lm-empty--${tone}`,
      ]
        .filter(Boolean)
        .join(' ')}
      role="status"
    >
      <div className="lm-empty__head">
        {Icon ? (
          <span className="lm-empty__icon" aria-hidden="true">
            <Icon size={compact ? 16 : 18} strokeWidth={1.75} />
          </span>
        ) : null}
        <div className="lm-empty__copy">
          {eyebrow ? <span className="lm-chip">{eyebrow}</span> : null}
          <strong className="lm-empty__title">{title}</strong>
          {description ? <p className="lm-empty__desc">{description}</p> : null}
        </div>
      </div>

      {children}

      {actions && actions.length > 0 ? (
        <div className="lm-empty__actions">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              className={[
                'lm-btn',
                'lm-btn--compact',
                action.primary ? 'lm-btn--primary' : 'lm-btn--ghost',
              ].join(' ')}
              onClick={action.onClick}
            >
              {action.label}
              {action.primary ? <ArrowRight size={14} strokeWidth={1.75} /> : null}
            </button>
          ))}
        </div>
      ) : null}

      {hasSteps || hasHints ? (
        <div className="lm-empty__more">
          {hasSteps ? (
            <button
              type="button"
              className="lm-empty__disclose"
              aria-expanded={showSteps}
              onClick={() => setShowSteps((v) => !v)}
            >
              How it works
              <ChevronDown
                size={14}
                strokeWidth={1.75}
                className={showSteps ? 'is-open' : undefined}
              />
            </button>
          ) : null}
          {hasHints ? (
            <button
              type="button"
              className="lm-empty__disclose"
              aria-expanded={showHints}
              onClick={() => setShowHints((v) => !v)}
            >
              Tips
              <ChevronDown
                size={14}
                strokeWidth={1.75}
                className={showHints ? 'is-open' : undefined}
              />
            </button>
          ) : null}
        </div>
      ) : null}

      {hasSteps && showSteps ? (
        <ol className="lm-empty__steps">
          {steps!.map((step, index) => (
            <li key={`${step.title}-${index}`}>
              <em>{index + 1}</em>
              <div>
                <strong>{step.title}</strong>
                <span>{step.body}</span>
              </div>
            </li>
          ))}
        </ol>
      ) : null}

      {hasHints && showHints ? (
        <ul className="lm-empty__hints">
          {hints!.map((hint) => (
            <li key={hint}>{hint}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
