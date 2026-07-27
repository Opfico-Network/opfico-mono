import type { ReactNode } from 'react';

/** In-board split: main + inspect rail — same lm-inspect-split contract as Manager. */
export function InspectSplit({
  main,
  inspect,
  open,
  className,
}: {
  main: ReactNode;
  inspect: ReactNode;
  open: boolean;
  className?: string;
}) {
  return (
    <div
      className={['lm-inspect-split', open ? 'is-open' : '', className].filter(Boolean).join(' ')}
    >
      <div className="lm-inspect-split__main">{main}</div>
      <aside
        className="lm-inspect-split__rail"
        aria-label="Inspect"
        aria-hidden={!open}
        {...(!open ? { inert: true } : {})}
      >
        {inspect}
      </aside>
    </div>
  );
}
