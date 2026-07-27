import { createPortal } from 'react-dom';
import { Compass, MessageCircle, ArrowLeftRight } from 'lucide-react';

export type DeskSwitchProps = {
  /** Which app is currently open */
  here: 'manager' | 'protocol';
  /** Switch to the other desk (sandbox deep-link when in sandbox) */
  otherHref: string;
  otherLabel: string;
  /** Website sandbox hub */
  sandboxHref: string;
  /** Resume / open live guide */
  onGuide?: () => void;
  guideLabel?: string;
  guideActive?: boolean;
};

/** Compact floating Guide · Sandbox · cross-desk switch. */
export function DeskSwitch({
  here,
  otherHref,
  otherLabel,
  sandboxHref,
  onGuide,
  guideLabel = 'Guide',
  guideActive = false,
}: DeskSwitchProps) {
  if (typeof document === 'undefined') return null;

  const body = (
    <nav className="desk-switch desk-switch--float" aria-label="Guide and desk switch">
      {onGuide ? (
        <button
          type="button"
          className={['desk-switch__btn', guideActive ? 'is-active' : ''].filter(Boolean).join(' ')}
          onClick={onGuide}
          aria-pressed={guideActive}
          title="Open live instructor"
        >
          <MessageCircle size={13} strokeWidth={2} aria-hidden="true" />
          {guideLabel}
        </button>
      ) : null}
      <a href={sandboxHref} className="desk-switch__btn" title="Open website sandbox hub">
        <Compass size={13} strokeWidth={2} aria-hidden="true" />
        Sandbox
      </a>
      <a
        href={otherHref}
        className="desk-switch__btn desk-switch__btn--swap"
        title={`Open ${otherLabel}`}
      >
        <ArrowLeftRight size={13} strokeWidth={2} aria-hidden="true" />
        <span className="desk-switch__here" data-here={here}>
          {here === 'manager' ? 'Manager' : 'Protocol'}
        </span>
        <span aria-hidden="true">→</span>
        <strong>{otherLabel}</strong>
      </a>
    </nav>
  );

  return createPortal(body, document.body);
}
