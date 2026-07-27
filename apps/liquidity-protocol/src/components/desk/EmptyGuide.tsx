import { useState, type ComponentType, type ReactNode } from 'react';
import { ArrowRight, ChevronDown, type LucideProps } from 'lucide-react';

export type EmptyGuideAction = {
  label: string;
  onClick: () => void;
  primary?: boolean;
};

export type EmptyGuideProps = {
  eyebrow?: string;
  icon?: ComponentType<LucideProps>;
  title: string;
  description?: string;
  actions?: EmptyGuideAction[];
  compact?: boolean;
  tone?: 'neutral' | 'accent' | 'success' | 'warn';
  children?: ReactNode;
};

/** LM EmptyGuide markup — uses shared desk CSS. */
export function EmptyGuide({
  eyebrow,
  icon: Icon,
  title,
  description,
  actions,
  compact = false,
  tone = 'neutral',
  children,
}: EmptyGuideProps) {
  const [showMore, setShowMore] = useState(false);

  return (
    <div
      className={['lm-empty', compact ? 'lm-empty--compact' : '', `lm-empty--${tone}`]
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

      {description && description.length > 120 ? (
        <button
          type="button"
          className="lm-empty__disclose"
          aria-expanded={showMore}
          onClick={() => setShowMore((v) => !v)}
        >
          More
          <ChevronDown size={14} className={showMore ? 'is-open' : undefined} />
        </button>
      ) : null}
    </div>
  );
}
