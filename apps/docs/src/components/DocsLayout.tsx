import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { DOC_NAV } from '../content/docs';
import { INSIGHTS_APP_URL, MANAGER_APP_URL, PROTOCOL_APP_URL, WEBSITE_URL } from '../urls';

export function DocsLayout() {
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  return (
    <div className={['docs-app', navOpen ? 'is-nav-open' : ''].filter(Boolean).join(' ')}>
      <header className="docs-topbar">
        <Link to="/" className="docs-topbar__brand" aria-label="Opfico Docs home">
          <img
            src="/brand/opfico-docs.png"
            alt="Opfico Docs"
            height={40}
            width={86}
            className="docs-topbar__logo"
            draggable={false}
          />
        </Link>

        <div className="docs-topbar__nav">
          <a className="docs-topbar__hide-sm" href={WEBSITE_URL}>
            Network
          </a>
          <a className="docs-topbar__hide-sm" href={INSIGHTS_APP_URL}>
            Insights
          </a>
          <a className="docs-topbar__hide-sm" href={MANAGER_APP_URL}>
            Manager
          </a>
          <a className="docs-topbar__hide-sm" href={PROTOCOL_APP_URL}>
            Protocol
          </a>
          <button
            type="button"
            className="docs-topbar__menu"
            aria-label={navOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={navOpen}
            onClick={() => setNavOpen((v) => !v)}
          >
            {navOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {navOpen ? (
        <nav className="docs-drawer" aria-label="Mobile">
          <a href={WEBSITE_URL}>Network</a>
          <a href={INSIGHTS_APP_URL}>Insights</a>
          <a href={MANAGER_APP_URL}>Manager</a>
          <a href={PROTOCOL_APP_URL}>Protocol</a>
          <Link to="/">Docs home</Link>
          {DOC_NAV.flatMap((group) =>
            group.items.map((item) => (
              <NavLink key={item.href} to={item.href}>
                {group.title}: {item.label}
              </NavLink>
            )),
          )}
        </nav>
      ) : null}

      <div className="docs-shell">
        <aside className="docs-sidebar" aria-label="Documentation">
          <Link to="/" className="docs-sidebar__home">
            Documentation home
          </Link>
          {DOC_NAV.map((group, groupIndex) => (
            <div key={group.title} className="docs-sidebar__group">
              <p className="docs-sidebar__title">
                <span aria-hidden="true">{String(groupIndex + 1).padStart(2, '0')}</span>
                {group.title}
              </p>
              <ul className="docs-sidebar__list">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <NavLink
                      to={item.href}
                      className={({ isActive }) =>
                        ['docs-sidebar__link', isActive ? 'is-active' : ''].filter(Boolean).join(' ')
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </aside>

        <main className="docs-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
