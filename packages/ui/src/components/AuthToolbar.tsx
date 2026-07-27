import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { LanguageSelect } from './LanguageSelect';
import { ThemeToggle } from './ThemeToggle';

type AuthToolbarProps = {
  /** Contextual in-app back link (e.g. Back to Authentication). */
  left?: ReactNode;
  /** Main website URL. Shown as primary back only when `left` is absent. */
  networkHref?: string;
  networkLabel?: string;
};

export function AuthToolbar({
  left,
  networkHref,
  networkLabel = 'Network home',
}: AuthToolbarProps) {
  // Prefer a single back affordance: contextual back wins over Network home.
  const primaryLeft = left ?? (
    networkHref ? (
      <a href={networkHref} className="opfico-auth-toolbar__network">
        <ArrowLeft size={15} strokeWidth={1.75} />
        <span>{networkLabel}</span>
      </a>
    ) : null
  );

  return (
    <div
      className={['opfico-auth-toolbar', primaryLeft ? 'opfico-auth-toolbar--split' : '']
        .filter(Boolean)
        .join(' ')}
    >
      {primaryLeft ? <div className="opfico-auth-toolbar__left">{primaryLeft}</div> : <span />}
      <div className="opfico-auth-toolbar__right">
        {left && networkHref ? (
          <a href={networkHref} className="opfico-auth-toolbar__network-text">
            Network
          </a>
        ) : null}
        <ThemeToggle />
        <LanguageSelect />
      </div>
    </div>
  );
}
