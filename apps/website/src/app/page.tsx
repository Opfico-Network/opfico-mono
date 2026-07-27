import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  BarChart3,
  Building2,
  Factory,
  FileText,
  Gift,
  Globe2,
  Layers3,
  Play,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { HomeNav } from '@/components/HomeNav';
import { NetworkOrbit } from '@/components/NetworkOrbit';
import { SiteFooter } from '@/components/SiteFooter';
import { DOCS_APP_URL, INSIGHTS_APP_URL } from '@/lib/urls';
import './home.css';

export const metadata: Metadata = {
  title: 'Opfico Liquidity Network — The Liquidity Layer for Prediction Markets',
  description:
    'Opfico is the liquidity infrastructure powering prediction markets — connecting operators, liquidity providers, and market makers worldwide.',
};

const STATS = [
  { icon: Layers3, value: '$2.48B+', label: 'Liquidity Facilitated' },
  { icon: BarChart3, value: '18.6M+', label: 'Orders Matched' },
  { icon: Users, value: '1,200+', label: 'Liquidity Providers' },
  { icon: Globe2, value: '25+', label: 'Integrated Markets' },
  { icon: ShieldCheck, value: '99.98%', label: 'Network Uptime' },
  { icon: Gift, value: '$12.4M+', label: 'Rewards Distributed' },
];

const PRODUCTS = [
  {
    key: 'manager',
    title: 'Liquidity Manager',
    tone: 'manager',
    href: '/liquidity-manager',
    cta: 'Learn more',
    text: 'For operators to procure, route, and monitor liquidity with real-time control and SLA-driven performance.',
  },
  {
    key: 'protocol',
    title: 'Liquidity Protocol',
    tone: 'protocol',
    href: '/liquidity-protocol',
    cta: 'Learn more',
    text: 'Permissionless market making for providers to discover offers and earn across global prediction markets.',
  },
  {
    key: 'factory',
    title: 'Liquidity Factory',
    tone: 'factory',
    href: '#products',
    cta: 'Coming Soon',
    text: 'Programmable liquidity tooling to design, deploy, and scale custom market-making strategies.',
  },
];

const PARTNERS = ['Polymarket', 'Kalshi', 'Azuro', 'MYRIAD', 'HORIZON', 'CUBE', 'Others'];

const STEPS = [
  {
    num: '01',
    title: 'Operators define demand',
    text: 'Set depth, spread, and SLA targets for each market cluster you need to keep liquid.',
  },
  {
    num: '02',
    title: 'Providers supply liquidity',
    text: 'Qualified makers discover offers, allocate capital, and quote into live prediction markets.',
  },
  {
    num: '03',
    title: 'Opfico routes & settles',
    text: 'The network monitors fill quality, enforces performance, and settles rewards transparently.',
  },
];

const RESOURCES = [
  {
    icon: BookOpen,
    title: 'Operator education',
    text: 'Essays and playbooks on demand, SLAs, and venue liquidity.',
    href: `${INSIGHTS_APP_URL}/category/operators`,
  },
  {
    icon: FileText,
    title: 'Provider tips',
    text: 'Guides, hacks, and checklists for makers on Protocol.',
    href: `${INSIGHTS_APP_URL}/category/providers`,
  },
  {
    icon: BarChart3,
    title: 'Case studies',
    text: 'How venues deepen books and tighten spreads with Opfico.',
    href: `${INSIGHTS_APP_URL}/category/case-studies`,
  },
  {
    icon: Building2,
    title: 'Product docs',
    text: 'Manager and Protocol guides, thesis, and help center.',
    href: DOCS_APP_URL,
  },
];

export default function HomePage() {
  return (
    <main className="network-page">
      <HomeNav />

      <section className="network-hero">
        <div className="site-container network-hero__grid">
          <div className="network-hero__copy">
            <p className="network-hero__badge">The Liquidity Layer for Prediction Markets</p>
            <h1 className="network-hero__title">
              Powering Markets. Connecting <span className="accent">Liquidity.</span> Unlocking{' '}
              <span className="accent">Opportunity.</span>
            </h1>
            <p className="network-hero__subtitle">
              Opfico is the liquidity infrastructure powering prediction markets — connecting
              operators, liquidity providers, and market makers worldwide.
            </p>
            <div className="network-hero__actions">
              <a href="#products" className="btn-primary">
                <span>Explore Our Products</span>
                <ArrowRight size={16} />
              </a>
              <a href="#how-it-works" className="network-hero__ghost">
                <Play size={14} fill="currentColor" />
                <span>How It Works</span>
              </a>
            </div>
          </div>

          <div className="network-hero__visual">
            <NetworkOrbit />
          </div>
        </div>
      </section>

      <section className="network-stats" aria-label="Network metrics">
        <div className="site-container network-stats__grid">
          {STATS.map(({ icon: Icon, value, label }) => (
            <article key={label} className="network-stats__item">
              <span className="network-stats__icon">
                <Icon size={16} strokeWidth={1.75} />
              </span>
              <div>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="network-products" id="products">
        <div className="site-container">
          <div className="network-products__intro">
            <h2>
              Three Powerful Products. <span className="accent">One Unified Mission.</span>
            </h2>
            <p>
              Infrastructure for operators, liquidity providers, and market makers — built as one
              connected network.
            </p>
          </div>

          <div className="network-products__grid">
            {PRODUCTS.map((product) => (
              <article
                key={product.key}
                className={['network-card', `network-card--${product.tone}`].join(' ')}
              >
                <div className="network-card__content">
                  <span className="network-card__icon" aria-hidden="true">
                    {product.key === 'manager' ? (
                      <Layers3 size={18} />
                    ) : product.key === 'protocol' ? (
                      <Globe2 size={18} />
                    ) : (
                      <Factory size={18} />
                    )}
                  </span>
                  <h3>{product.title}</h3>
                  <p>{product.text}</p>
                  <Link href={product.href} className="network-card__link">
                    <span>{product.cta}</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
                <div className="network-card__art" aria-hidden="true" />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="network-trust" id="ecosystem">
        <div className="site-container">
          <p className="network-trust__label">
            Trusted by leading prediction markets and infrastructure partners
          </p>
          <div className="network-trust__logos">
            {PARTNERS.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="network-band" id="how-it-works">
        <div className="site-container">
          <div className="network-band__head">
            <p className="network-band__eyebrow">How it works</p>
            <h2>Demand in. Liquidity out. Performance settled.</h2>
            <p>
              Operators define demand. Providers supply liquidity. Opfico routes, monitors, and
              settles performance — so prediction markets stay deep, tight, and available.
            </p>
          </div>
          <div className="network-steps">
            {STEPS.map((step) => (
              <article key={step.num} className="network-step">
                <span className="network-step__num">{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="network-band network-band--soft" id="resources">
        <div className="site-container">
          <div className="network-band__head">
            <p className="network-band__eyebrow">Resources</p>
            <h2>Insights, case studies, and product docs</h2>
            <p>
              Education for operators and providers — plus product documentation when you are ready
              to implement.
            </p>
          </div>
          <div className="network-resource-grid">
            {RESOURCES.map(({ icon: Icon, title, text, href }) => (
              <a key={title} href={href} className="network-resource">
                <span className="network-resource__icon" aria-hidden="true">
                  <Icon size={16} />
                </span>
                <span className="network-resource__copy">
                  <strong>{title}</strong>
                  <p>{text}</p>
                </span>
                <ArrowRight size={16} />
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="network-band" id="company">
        <div className="site-container network-company">
          <div className="network-band__head network-band__head--flush">
            <p className="network-band__eyebrow">Company</p>
            <h2>Building the liquidity layer for prediction markets</h2>
            <p>
              We&apos;re building open, measurable infrastructure for the next generation of
              prediction markets — designed for operators and makers alike.
            </p>
          </div>
          <div className="network-company__facts">
            <div className="network-company__fact">
              <strong>Mission</strong>
              <span>Make every prediction market deep, tight, and reliably available.</span>
            </div>
            <div className="network-company__fact">
              <strong>Focus</strong>
              <span>Operator control planes, permissionless providers, and programmable liquidity.</span>
            </div>
            <div className="network-company__fact">
              <strong>Network</strong>
              <span>One stack connecting venues, capital, and market-making performance.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="network-band network-band--cta" id="docs">
        <div className="site-container">
          <div className="network-band__head">
            <p className="network-band__eyebrow">Documentation</p>
            <h2>Guides for operators, providers, and the network</h2>
            <p>
              Open the docs app for thesis, product playbooks, and help — then launch Manager or
              Protocol when you are ready to go live.
            </p>
          </div>
          <div className="network-cta-actions">
            <a href={DOCS_APP_URL} className="btn-primary">
              <span>Open docs</span>
              <ArrowRight size={16} />
            </a>
            <a href={`${DOCS_APP_URL}/network/thesis`} className="network-cta-actions__ghost">
              <span>Read thesis</span>
              <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </section>

      <SiteFooter homeHref="/" />
    </main>
  );
}
