import type { Metadata } from 'next';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Gift,
  LineChart,
  Layers3,
  MonitorDot,
  RefreshCw,
  ShieldCheck,
  Timer,
  Users,
} from 'lucide-react';
import { HeroOrbit } from '@/components/HeroOrbit';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteNav } from '@/components/SiteNav';
import { DOCS_APP_URL, MANAGER_APP_URL } from '@/lib/urls';
import '@/components/ProductPage.css';

export const metadata: Metadata = {
  title: 'Liquidity Manager',
  description:
    'Opfico Liquidity Manager helps prediction market operators attract, manage, and monitor liquidity across markets in real-time.',
  openGraph: {
    title: 'Opfico Liquidity Manager',
    description:
      'Manage liquidity, maximize markets, and grow together with real-time control and SLA-driven performance.',
  },
};

const NAV = [
  { label: 'Overview', href: '/liquidity-manager#overview' },
  {
    label: 'Product',
    children: [
      { label: 'How it works', href: '/liquidity-manager#how-it-works' },
      { label: 'Features', href: '/liquidity-manager#features' },
      { label: 'Benefits', href: '/liquidity-manager#benefits' },
      { label: 'Pricing', href: '/liquidity-manager#pricing' },
    ],
  },
  { label: 'Docs', href: `${DOCS_APP_URL}/manager/getting-started`, external: true },
];

const HIGHLIGHTS = [
  {
    icon: RefreshCw,
    title: 'Real-time Control',
    text: 'Live monitoring & actions',
  },
  {
    icon: ShieldCheck,
    title: 'Quality Liquidity',
    text: 'SLA-driven performance',
  },
  {
    icon: Timer,
    title: 'Better Markets',
    text: 'Deeper, tighter, faster',
  },
];

const FEATURES = [
  {
    icon: Layers3,
    title: 'Unified Liquidity Control',
    text: 'Manage contracts, markets, and providers from one place.',
  },
  {
    icon: MonitorDot,
    title: 'Real-time Monitoring',
    text: 'Track depth, spreads, fill rates, and anomalies live.',
  },
  {
    icon: Users,
    title: 'Provider Management',
    text: 'Onboard, evaluate, and manage provider limits.',
  },
  {
    icon: ShieldCheck,
    title: 'SLA & Risk Management',
    text: 'Enforce policies, monitor breaches, and get alerts.',
  },
  {
    icon: Gift,
    title: 'Incentive Optimization',
    text: 'Design rewards, track ROI, and optimize spend.',
  },
  {
    icon: BarChart3,
    title: 'Performance Analytics',
    text: 'Get insights and reports that drive market growth.',
  },
];

const PARTNERS = [
  { name: 'Polymarket', className: '' },
  { name: 'Azuro', className: 'product-trust__logo--azuro' },
  { name: 'KALSHI', className: 'product-trust__logo--kalshi' },
  { name: 'Horizon', className: 'product-trust__logo--horizon' },
  { name: 'Myriad', className: '' },
];

const DOCS = [
  {
    icon: BookOpen,
    title: 'Onboarding guide',
    text: 'Connect markets and define liquidity requirements.',
    href: `${DOCS_APP_URL}/manager/onboarding`,
  },
  {
    icon: Layers3,
    title: 'Operator control plane',
    text: 'Liquidity control, SLAs, and monitoring playbooks.',
    href: `${DOCS_APP_URL}/manager/liquidity-control`,
  },
];

export default function LiquidityManagerPage() {
  return (
    <main className="product-page">
      <SiteNav
        brand="manager"
        items={NAV}
        ctaHref={`${MANAGER_APP_URL}/login`}
        ctaLabel="Launch App"
      />

      <section className="product-hero" id="overview">
        <div className="site-container product-hero__grid">
          <div className="product-hero__copy">
            <h1 className="product-hero__title">
              Manage Liquidity.
              <br />
              Maximize Markets.
              <br />
              <span className="accent">Grow Together.</span>
            </h1>
            <p className="product-hero__subtitle">
              Opfico Liquidity Manager helps prediction market operators attract, manage, and
              monitor liquidity across markets in real-time — with full control, transparency, and
              performance insights.
            </p>

            <div className="product-hero__actions">
              <a href={`${MANAGER_APP_URL}/login`} className="btn-primary">
                <LineChart size={18} />
                <span>Launch Liquidity Manager</span>
              </a>
              <a href="#how-it-works" className="link-accent">
                <span>See how it works</span>
                <ArrowRight size={16} />
              </a>
            </div>

            <div className="product-hero__highlights" id="benefits">
              {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
                <div key={title} className="product-hero__highlight">
                  <span className="product-hero__highlight-icon">
                    <Icon size={16} />
                  </span>
                  <div>
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="product-hero__visual">
            <HeroOrbit brand="manager" />
          </div>
        </div>
      </section>

      <section className="product-features" id="features">
        <div className="site-container product-features__grid">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article key={title} className="product-feature">
              <span className="product-feature__icon">
                <Icon size={18} />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="product-section" id="how-it-works">
        <div className="site-container">
          <div className="product-section__head">
            <p className="product-section__eyebrow">How it works</p>
            <h2>From request to reliable depth</h2>
            <p>
              Create liquidity requests, route them to qualified providers, monitor fill quality in
              real time, and optimize incentives — all from one control plane.
            </p>
          </div>
          <ol className="product-steps">
            <li>Connect your markets and define liquidity requirements.</li>
            <li>Route requests to providers with SLA-backed performance.</li>
            <li>Monitor depth, spreads, and anomalies as markets move.</li>
          </ol>
        </div>
      </section>

      <section className="product-section product-section--soft" id="pricing">
        <div className="site-container">
          <div className="product-section__head">
            <p className="product-section__eyebrow">Pricing</p>
            <h2>Start with a pilot. Scale with volume.</h2>
            <p>
              Begin with a single market cluster, then expand as depth and fill quality compound.
              Operator pricing is tailored to your exchange footprint.
            </p>
          </div>
          <a href={`${MANAGER_APP_URL}/signup`} className="btn-primary">
            Start with Liquidity Manager
            <ArrowRight size={16} />
          </a>
        </div>
      </section>

      <section className="product-section product-section--cta" id="docs">
        <div className="site-container">
          <div className="product-section__head">
            <p className="product-section__eyebrow">Docs</p>
            <h2>Integration guides and SLA playbooks</h2>
            <p>
              Read the Manager guides in docs, then launch the app to complete authentication and
              onboarding end to end.
            </p>
          </div>
          <div className="product-link-grid">
            {DOCS.map(({ icon: Icon, title, text, href }) => (
              <a key={title} href={href} className="product-link-item">
                <span className="product-link-item__icon" aria-hidden="true">
                  <Icon size={16} />
                </span>
                <span className="product-link-item__copy">
                  <strong>{title}</strong>
                  <p>{text}</p>
                </span>
                <ArrowRight size={16} />
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="product-trust">
        <div className="site-container">
          <p className="product-trust__label">
            Trusted by market operators building the future of prediction markets
          </p>
          <div className="product-trust__logos" aria-label="Trusted partners">
            {PARTNERS.map((partner) => (
              <span
                key={partner.name}
                className={['product-trust__logo', partner.className].filter(Boolean).join(' ')}
              >
                {partner.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter brand="manager" />
    </main>
  );
}
