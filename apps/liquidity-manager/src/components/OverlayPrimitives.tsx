import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { ScrollHint } from './ScrollHint';

type OverlayBaseProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Wider dialog for forms with more fields */
  size?: 'sm' | 'md' | 'lg';
};

function useOverlayLock(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);
}

function portalRoot() {
  return typeof document !== 'undefined' ? document.body : null;
}

/** Right sliding utility panel — inspect, invite, configure. */
export function Sheet({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
  width = 'md',
}: OverlayBaseProps & { width?: 'sm' | 'md' | 'lg' }) {
  const titleId = useId();
  useOverlayLock(open, onClose);

  if (!open) return null;
  const root = portalRoot();
  if (!root) return null;

  return createPortal(
    <div
      className={['lm-sheet', 'is-open', `lm-sheet--${width}`].filter(Boolean).join(' ')}
    >
      <button
        type="button"
        className="lm-sheet__backdrop"
        aria-label="Close panel"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
      />
      <aside
        className="lm-sheet__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="lm-sheet__head">
          <div>
            {eyebrow ? <p className="lm-sheet__eyebrow">{eyebrow}</p> : null}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button type="button" className="lm-sheet__close" onClick={onClose} aria-label="Close">
            <X size={16} strokeWidth={1.9} />
          </button>
        </header>
        <ScrollHint
          className="lm-sheet__body"
          viewportClassName="lm-sheet__body-viewport"
          fadeColor="#ffffff"
          cue="More below"
        >
          {children}
        </ScrollHint>
        {footer ? <footer className="lm-sheet__foot">{footer}</footer> : null}
      </aside>
    </div>,
    root,
  );
}

/** Centered dialog — confirm deposit, payment method, short forms. */
export function Dialog({
  open,
  onClose,
  title,
  eyebrow,
  children,
  footer,
  size = 'sm',
}: OverlayBaseProps) {
  const titleId = useId();
  useOverlayLock(open, onClose);

  if (!open) return null;
  const root = portalRoot();
  if (!root) return null;

  return createPortal(
    <div className={['lm-dialog', 'is-open', `lm-dialog--${size}`].filter(Boolean).join(' ')}>
      <button
        type="button"
        className="lm-dialog__backdrop"
        aria-label="Close dialog"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
      />
      <div
        className="lm-dialog__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="lm-dialog__head">
          <div>
            {eyebrow ? <p className="lm-dialog__eyebrow">{eyebrow}</p> : null}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button type="button" className="lm-dialog__close" onClick={onClose} aria-label="Close">
            <X size={16} strokeWidth={1.9} />
          </button>
        </header>
        <ScrollHint
          className="lm-dialog__body"
          viewportClassName="lm-dialog__body-viewport"
          fadeColor="#ffffff"
          cue="More below"
        >
          {children}
        </ScrollHint>
        {footer ? <footer className="lm-dialog__foot">{footer}</footer> : null}
      </div>
    </div>,
    root,
  );
}

/** In-board split: main + optional inspect rail (non-modal). */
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
      className={[
        'lm-inspect-split',
        open ? 'is-open' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="lm-inspect-split__main">{main}</div>
      <aside
        className="lm-inspect-split__rail"
        aria-label="Inspect"
        aria-hidden={!open}
        inert={!open ? true : undefined}
      >
        {inspect}
      </aside>
    </div>
  );
}
