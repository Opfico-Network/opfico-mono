import { Link } from 'react-router-dom';
import { ExternalLink, Layers, Scale } from 'lucide-react';
import type { DeskNavId } from '../../domain/DeskContext';
import { DOCS_APP_URL } from '../../urls';

export type ProtocolSidebarNavId = 'overview' | 'clearance';

type Props = {
  /** Masked like LM — only `overview` | `clearance` | '' so sub-views leave sidebar quiet. */
  activeNav: DeskNavId | '';
  onNavigate: (id: ProtocolSidebarNavId) => void;
};

/** Dark desk sidebar — single Workspace + Clearance exclusive (LM AppSidebar pattern). */
export function ProtocolSidebar({ activeNav, onNavigate }: Props) {
  const workspaceActive = activeNav === 'overview';
  const clearingActive = activeNav === 'clearance';

  return (
    <aside className="lm-sidebar">
      <div className="lm-sidebar__top">
        <Link to="/dashboard" className="lm-sidebar__brand" aria-label="Liquidity Protocol home">
          <img
            src="/brand/liquidity-protocol-sidebar.png"
            alt="Liquidity Protocol"
            width={1024}
            height={421}
            className="lm-sidebar__logo lm-sidebar__logo--protocol"
            draggable={false}
          />
        </Link>

        <nav className="lm-sidebar__nav" aria-label="Primary">
          <button
            type="button"
            className={['lm-sidebar__link', workspaceActive ? 'is-active' : '']
              .filter(Boolean)
              .join(' ')}
            onClick={() => onNavigate('overview')}
            aria-current={workspaceActive ? 'page' : undefined}
            data-protocol-tour="dash-hero"
          >
            <span className="lm-sidebar__link-icon" aria-hidden="true">
              <Layers size={16} strokeWidth={1.75} />
            </span>
            <span className="lm-sidebar__link-label">Workspace</span>
          </button>
        </nav>

        <button
          type="button"
          className={['lm-sidebar__feature', clearingActive ? 'is-active' : '']
            .filter(Boolean)
            .join(' ')}
          data-protocol-tour="dash-rewards"
          onClick={() => onNavigate('clearance')}
          aria-current={clearingActive ? 'page' : undefined}
        >
          <span className="lm-sidebar__feature-glow" aria-hidden="true" />
          <span className="lm-sidebar__feature-mark" aria-hidden="true">
            <Scale size={20} strokeWidth={1.7} />
          </span>
          <span className="lm-sidebar__feature-title">Clearance</span>
          <span className="lm-sidebar__feature-lede">
            Escrow readiness, claim release, and Clearing sync — settle maker rewards when Manager
            clears.
          </span>
        </button>
      </div>

      <div className="lm-sidebar__footer">
        <p className="lm-sidebar__promo-title">
          Build. Automate.
          <br />
          <span>Ship your bots.</span>
        </p>
        <p className="lm-sidebar__promo-text">
          Makers can wire their own automations, webhooks, and SDK agents on the desk.
        </p>
        <a
          href={`${DOCS_APP_URL}/guides/providers`}
          className="lm-sidebar__promo-btn"
          target="_blank"
          rel="noreferrer"
        >
          Read guide
          <ExternalLink size={13} strokeWidth={1.75} />
        </a>
      </div>
    </aside>
  );
}
