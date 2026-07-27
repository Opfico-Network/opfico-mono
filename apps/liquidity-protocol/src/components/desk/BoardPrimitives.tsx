import type { CSSProperties, ComponentType, ReactNode } from 'react';
import type { LucideProps } from 'lucide-react';

type IconType = ComponentType<LucideProps>;

/** Section header — mirrors LM BoardPrimitives ColHead. */
export function ColHead({
  index,
  kicker,
  title,
  icon: Icon,
  meta,
  action,
  className,
}: {
  index?: string;
  kicker?: string;
  title: string;
  icon?: IconType;
  meta?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const prefix = index ?? kicker;
  return (
    <header className={['lm-col-head', className].filter(Boolean).join(' ')}>
      <h2>
        {Icon ? (
          <span className="lm-col-head__icon" aria-hidden="true">
            <Icon size={14} strokeWidth={1.85} />
          </span>
        ) : null}
        {prefix ? <em data-kind={index ? 'index' : 'kicker'}>{prefix}</em> : null}
        {title}
      </h2>
      {meta ? <span className="lm-col-head__meta">{meta}</span> : null}
      {action}
    </header>
  );
}

export type KpiItem = {
  id: string;
  label: string;
  value: ReactNode;
  warn?: boolean;
  icon?: IconType;
  onClick?: () => void;
};

/** Horizontal metric strip — same markup as LM KpiStrip. */
export function KpiStrip({
  items,
  label,
  className,
  columns,
}: {
  items: KpiItem[];
  label?: string;
  className?: string;
  columns?: number;
}) {
  return (
    <ul
      className={['lm-kpi-strip', className].filter(Boolean).join(' ')}
      aria-label={label}
      style={
        columns
          ? ({ '--lm-kpi-cols': String(columns) } as CSSProperties)
          : undefined
      }
    >
      {items.map((item) => {
        const Icon = item.icon;
        const body = (
          <>
            <span className="lm-kpi-strip__label">
              {Icon ? (
                <span className="lm-kpi-strip__icon" aria-hidden="true">
                  <Icon size={11} strokeWidth={2} />
                </span>
              ) : null}
              {item.label}
            </span>
            <strong data-numeric className={item.warn ? 'is-warn' : undefined}>
              {item.value}
            </strong>
          </>
        );
        return (
          <li key={item.id} className={item.onClick ? 'is-action' : undefined}>
            {item.onClick ? (
              <button type="button" className="lm-kpi-strip__hit" onClick={item.onClick}>
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function TextLink({
  children,
  onClick,
  className,
}: {
  children: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={['lm-text-link', className].filter(Boolean).join(' ')}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="lm-eyebrow">{children}</p>;
}
