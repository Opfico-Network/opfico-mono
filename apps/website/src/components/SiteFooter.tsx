import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import { DOCS_APP_URL, INSIGHTS_APP_URL, MANAGER_APP_URL, PROTOCOL_APP_URL } from '@/lib/urls';
import './SiteFooter.css';

type SiteFooterProps = {
  brand?: 'manager' | 'protocol';
  /** Where the footer logo navigates. Defaults to the brand product home. */
  homeHref?: string;
};

const BRAND_HOME = {
  manager: '/liquidity-manager',
  protocol: '/liquidity-protocol',
} as const;

const BRAND_ALT = {
  manager: 'Opfico Liquidity Manager',
  protocol: 'Opfico Liquidity Protocol',
} as const;

export function SiteFooter({ brand = 'protocol', homeHref }: SiteFooterProps) {
  const year = new Date().getFullYear();
  const logoHref = homeHref ?? BRAND_HOME[brand];

  return (
    <footer className="site-footer">
      <div className="site-container site-footer__grid">
        <div className="site-footer__brand">
          <Link
            href={logoHref}
            className="site-footer__logo"
            aria-label={homeHref === '/' ? 'Opfico home' : BRAND_ALT[brand]}
          >
            {homeHref === '/' ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/brand/opfico-logo.png"
                alt="Opfico Network"
                height={40}
                width={117}
                className="site-footer__logo-img"
                draggable={false}
              />
            ) : (
              <BrandLogo brand={brand} variant="full" height={40} />
            )}
          </Link>
          <p>
            The liquidity infrastructure powering prediction markets — connecting operators,
            providers, and market makers worldwide.
          </p>
        </div>

        <nav className="site-footer__col" aria-label="Products">
          <h3>Products</h3>
          <Link href="/liquidity-manager">Liquidity Manager</Link>
          <Link href="/liquidity-protocol">Liquidity Protocol</Link>
          <span className="site-footer__soon">Liquidity Factory</span>
        </nav>

        <nav className="site-footer__col" aria-label="Network">
          <h3>Network</h3>
          <a href="/#how-it-works">How It Works</a>
          <a href="/#ecosystem">Ecosystem</a>
          <a href={INSIGHTS_APP_URL}>Insights</a>
          <a href="/#company">Company</a>
        </nav>

        <nav className="site-footer__col" aria-label="Launch">
          <h3>Launch</h3>
          <a href={`${MANAGER_APP_URL}/login`}>Manager App</a>
          <a href={PROTOCOL_APP_URL}>Protocol App</a>
          <a href={DOCS_APP_URL}>Documentation</a>
          <a href={`${INSIGHTS_APP_URL}/category/case-studies`}>Case studies</a>
        </nav>
      </div>

      <div className="site-footer__bar">
        <div className="site-container site-footer__bar-inner">
          <p>© {year} Opfico Liquidity Network</p>
          <div className="site-footer__legal">
            <a href={`${MANAGER_APP_URL}/terms`}>Terms</a>
            <a href={`${MANAGER_APP_URL}/privacy`}>Privacy</a>
            <a href={`${DOCS_APP_URL}/help/support`}>Support</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
