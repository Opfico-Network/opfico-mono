import { Link } from 'react-router-dom';
import { ArrowUpRight, ExternalLink, Landmark, Layers } from 'lucide-react';
import { DOCS_APP_URL } from '../urls';

export type AppSidebarNavId = 'workspace' | 'clearing-house';

export type AppSidebarProps = {
  activeNav: string;
  onNavigate: (id: AppSidebarNavId) => void;
  brandHref?: string;
  developerConsoleHref?: string;
};

export function AppSidebar({
  activeNav,
  onNavigate,
  brandHref = '/dashboard',
  developerConsoleHref = `${DOCS_APP_URL}/manager/getting-started`,
}: AppSidebarProps) {
  const clearingActive = activeNav === 'clearing-house';

  return (
    <aside className="lm-sidebar">
      <div className="lm-sidebar__top">
        <Link to={brandHref} className="lm-sidebar__brand" aria-label="Liquidity Manager home">
          <img
            src="/brand/liquidity-manager-sidebar.png"
            alt="Liquidity Manager"
            width={336}
            height={138}
            className="lm-sidebar__logo"
            draggable={false}
          />
        </Link>

        <nav className="lm-sidebar__nav" aria-label="Primary">
          <button
            type="button"
            className={[
              'lm-sidebar__link',
              activeNav === 'workspace' ? 'is-active' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => onNavigate('workspace')}
            aria-current={activeNav === 'workspace' ? 'page' : undefined}
          >
            <span className="lm-sidebar__link-icon" aria-hidden="true">
              <Layers size={16} strokeWidth={1.75} />
            </span>
            <span className="lm-sidebar__link-label">Workspace</span>
          </button>
        </nav>

        <button
          type="button"
          className={[
            'lm-sidebar__feature',
            clearingActive ? 'is-active' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          data-lm-tour="sidebar-clearing"
          onClick={() => onNavigate('clearing-house')}
          aria-current={clearingActive ? 'page' : undefined}
        >
          <span className="lm-sidebar__feature-glow" aria-hidden="true" />
          <span className="lm-sidebar__feature-top">
            <span className="lm-sidebar__feature-eyebrow">Exclusive · Finance</span>
            <span className="lm-sidebar__feature-cta" aria-hidden="true">
              <ArrowUpRight size={14} strokeWidth={2} />
            </span>
          </span>
          <span className="lm-sidebar__feature-mark" aria-hidden="true">
            <Landmark size={20} strokeWidth={1.7} />
          </span>
          <span className="lm-sidebar__feature-title">Clearing House</span>
          <span className="lm-sidebar__feature-lede">
            Escrow locks, settlement release, incentive payouts, and wallet rails — the settlement
            desk for every live contract.
          </span>
          <span className="lm-sidebar__feature-meta">
            <em>Escrow</em>
            <em>Settlement</em>
            <em>Wallets</em>
          </span>
        </button>
      </div>

      <div className="lm-sidebar__footer">
        <p className="lm-sidebar__promo-title">
          Integrate. Automate.
          <br />
          <span>Unlock Liquidity.</span>
        </p>
        <p className="lm-sidebar__promo-text">Connect to Opfico Liquidity Network in minutes.</p>
        <a
          href={developerConsoleHref}
          className="lm-sidebar__promo-btn"
          target="_blank"
          rel="noreferrer"
        >
          Developer Console
          <ExternalLink size={13} strokeWidth={1.75} />
        </a>
      </div>
    </aside>
  );
}
