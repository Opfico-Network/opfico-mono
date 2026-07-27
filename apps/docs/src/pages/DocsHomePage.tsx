import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Building2, Globe2, LifeBuoy, Newspaper } from 'lucide-react';
import { DOC_HOME_CARDS, DOC_NAV } from '../content/docs';
import { INSIGHTS_APP_URL, MANAGER_APP_URL, PROTOCOL_APP_URL } from '../urls';

const ICONS = {
  network: BookOpen,
  manager: Building2,
  protocol: Globe2,
  help: LifeBuoy,
} as const;

const STARTS = [
  {
    label: 'Operators',
    text: 'Manager getting started',
    href: '/manager/getting-started',
    icon: Building2,
  },
  {
    label: 'Providers',
    text: 'Protocol getting started',
    href: '/protocol/getting-started',
    icon: Globe2,
  },
  {
    label: 'Network',
    text: 'Read the thesis',
    href: '/network/thesis',
    icon: BookOpen,
  },
] as const;

export function DocsHomePage() {
  return (
    <div className="docs-home">
      <header className="docs-home__hero">
        <div className="docs-home__copy">
          <p className="docs-article__eyebrow">Documentation</p>
          <h1 className="docs-article__title">
            Guides for the Opfico
            <br />
            liquidity network<span className="docs-accent">.</span>
          </h1>
          <p className="docs-article__lead">
            Operator playbooks, provider flows, network thesis, and help — one place for Manager,
            Protocol, and the broader network.
          </p>

          <div className="docs-home__starts">
            {STARTS.map(({ label, text, href, icon: Icon }) => (
              <Link key={href} to={href} className="docs-home__start">
                <span className="docs-home__start-icon" aria-hidden="true">
                  <Icon size={15} strokeWidth={1.75} />
                </span>
                <span>
                  <strong>{label}</strong>
                  <span>{text}</span>
                </span>
                <ArrowRight size={14} />
              </Link>
            ))}
          </div>
        </div>

        <div className="docs-home__visual" aria-hidden="true">
          <div className="docs-home__panel">
            <div className="docs-home__grid-bg" />
            <div className="docs-home__orb" />
            <p className="docs-home__panel-mark">
              docs<span>.</span>
            </p>
            <ul className="docs-home__panel-list">
              {DOC_NAV.slice(0, 4).map((group) => (
                <li key={group.title}>
                  <span>{group.title}</span>
                  <em>{group.items.length}</em>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      <section className="docs-home__browse" aria-labelledby="browse-heading">
        <div className="docs-home__section-head">
          <p className="docs-home__section-title" id="browse-heading">
            Browse by surface
          </p>
        </div>

        <div className="docs-home__grid">
          {DOC_HOME_CARDS.map((card) => {
            const Icon = ICONS[card.tone];
            return (
              <Link
                key={card.href}
                to={card.href}
                className={['docs-home__card', `docs-home__card--${card.tone}`].join(' ')}
              >
                <span className="docs-home__card-icon" aria-hidden="true">
                  <Icon size={16} strokeWidth={1.75} />
                </span>
                <strong>{card.title}</strong>
                <span>{card.text}</span>
                <span className="docs-home__card-cta">
                  Open <ArrowRight size={14} />
                </span>
              </Link>
            );
          })}
          <a href={INSIGHTS_APP_URL} className="docs-home__card docs-home__card--insights">
            <span className="docs-home__card-icon" aria-hidden="true">
              <Newspaper size={16} strokeWidth={1.75} />
            </span>
            <strong>Opfico Insights</strong>
            <span>
              Blogs, case studies, partnership notes, and education for operators and providers.
            </span>
            <span className="docs-home__card-cta">
              Visit <ArrowRight size={14} />
            </span>
          </a>
        </div>
      </section>

      <section className="docs-home__apps" aria-label="Launch apps">
        <a href={MANAGER_APP_URL} className="docs-home__app-link">
          Launch Manager
          <ArrowRight size={14} />
        </a>
        <a href={PROTOCOL_APP_URL} className="docs-home__app-link">
          Launch Protocol
          <ArrowRight size={14} />
        </a>
      </section>
    </div>
  );
}
