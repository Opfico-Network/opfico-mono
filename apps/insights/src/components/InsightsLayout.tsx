import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { DOCS_APP_URL, MANAGER_APP_URL, PROTOCOL_APP_URL, WEBSITE_URL } from '../urls';

export function InsightsLayout() {
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  return (
    <div className={['insights-app', navOpen ? 'is-nav-open' : ''].filter(Boolean).join(' ')}>
      <header className="insights-topbar">
        <Link to="/" className="insights-topbar__brand" aria-label="Opfico Insights home">
          <img
            src="/brand/opfico-insights.png"
            alt="Opfico Insights"
            height={40}
            width={96}
            className="insights-topbar__logo"
            draggable={false}
          />
        </Link>

        <div className="insights-topbar__nav">
          <a className="insights-topbar__hide-sm" href={WEBSITE_URL}>
            Network
          </a>
          <a className="insights-topbar__hide-sm" href={DOCS_APP_URL}>
            Docs
          </a>
          <a className="insights-topbar__hide-sm" href={MANAGER_APP_URL}>
            Manager
          </a>
          <a className="insights-topbar__hide-sm" href={PROTOCOL_APP_URL}>
            Protocol
          </a>
          <button
            type="button"
            className="insights-topbar__menu"
            aria-label={navOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={navOpen}
            onClick={() => setNavOpen((v) => !v)}
          >
            {navOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {navOpen ? (
        <nav className="insights-drawer" aria-label="Mobile">
          <a href={WEBSITE_URL}>Network</a>
          <a href={DOCS_APP_URL}>Docs</a>
          <a href={MANAGER_APP_URL}>Manager</a>
          <a href={PROTOCOL_APP_URL}>Protocol</a>
          <Link to="/">All insights</Link>
          <Link to="/category/operators">For operators</Link>
          <Link to="/category/providers">For providers</Link>
        </nav>
      ) : null}

      <div className="insights-shell">
        <Outlet />
      </div>
    </div>
  );
}
