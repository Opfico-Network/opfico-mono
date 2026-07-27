import type { Metadata } from 'next';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Globe2,
  Search,
  ShieldCheck,
  Trophy,
  Wallet,
  Zap,
} from 'lucide-react';
import { HeroOrbit } from '@/components/HeroOrbit';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteNav } from '@/components/SiteNav';
import { DOCS_APP_URL, INSIGHTS_APP_URL, PROTOCOL_APP_URL } from '@/lib/urls';
import '@/components/ProductPage.css';

export const metadata: Metadata = {
  title: 'Liquidity Protocol',
  description:
    'Opfico Liquidity Protocol connects liquidity providers with global prediction markets and unlocks borderless earning opportunities through market making.',
  openGraph: {
    title: 'Opfico Liquidity Protocol',
    description: 'Provide liquidity. Earn real rewards across global prediction markets.',
  },
};

const NAV = [
  { label: 'Overview', href: '/liquidity-protocol#home' },
  {
    label: 'Markets',
    children: [
      { label: 'Explore', href: '/liquidity-protocol#explore' },
      { label: 'Offers', href: '/liquidity-protocol#offers' },
      { label: 'Leaderboard', href: '/liquidity-protocol#leaderboard' },
    ],
  },
  {
    label: 'Earn',
    children: [
      { label: 'How it works', href: '/liquidity-protocol#how-it-works' },
      { label: 'Rewards', href: '/liquidity-protocol#earn' },
      { label: 'Stats', href: '/liquidity-protocol#stats' },
    ],
  },
  { label: 'Docs', href: `${DOCS_APP_URL}/protocol/getting-started`, external: true },
];

const TRUST = [
  {
    icon: ShieldCheck,
    title: 'Secure & Non-Custodial',
    text: 'Your keys stay in your wallet. Opfico never takes custody of funds.',
  },
  {
    icon: Globe2,
    title: 'Permissionless',
    text: 'Open access for every provider across supported markets and chains.',
  },
  {
    icon: BarChart3,
    title: 'Transparent',
    text: 'On-chain activity and rewards you can verify in real time.',
  },
  {
    icon: Zap,
    title: 'Instant Payouts',
    text: 'Rewards auto-claimable as soon as market cycles complete.',
  },
];

const OFFER_LINKS = [
  {
    icon: Search,
    title: 'Browse open offers',
    text: 'Filter by venue, tenure, and reward structure.',
    href: PROTOCOL_APP_URL,
  },
  {
    icon: Wallet,
    title: 'Connect & commit',
    text: 'Allocate capital where performance fits your risk.',
    href: PROTOCOL_APP_URL,
  },
];

const EARN_FACTS = [
  {
    title: 'Spreads captured',
    text: 'Earn as markets trade against your quotes.',
  },
  {
    title: 'Inventory turned',
    text: 'Turnover rewards for active market making.',
  },
  {
    title: 'Incentives',
    text: 'Operator programs that reward reliability.',
  },
  {
    title: 'SLA performance',
    text: 'Transparent accounting so you always know what you earned.',
  },
];

const STATS = [
  {
    title: 'Volume',
    text: 'Matched flow across connected prediction markets.',
  },
  {
    title: 'Fill quality',
    text: 'Depth, spreads, and reliability under live conditions.',
  },
  {
    title: 'Rewards',
    text: 'Transparent accounting for every cycle completed.',
  },
];

export default function LiquidityProtocolPage() {
  return (
    <main className="product-page">
      <SiteNav
        brand="protocol"
        items={NAV}
        ctaHref={PROTOCOL_APP_URL}
        ctaLabel="Launch App"
      />

      <section className="product-hero" id="home">
        <div className="site-container product-hero__grid">
          <div className="product-hero__copy">
            <p className="product-hero__badge">Open. Permissionless. Community Powered.</p>
            <h1 className="product-hero__title">
              Provide Liquidity.
              <br />
              <span className="accent">Earn</span> Real Rewards.
            </h1>
            <p className="product-hero__subtitle">
              Opfico Liquidity Protocol connects liquidity providers with global prediction markets
              and unlocks borderless earning opportunities through market making.
            </p>

            <div className="product-hero__actions">
              <a href={PROTOCOL_APP_URL} className="btn-primary">
                <Wallet size={18} />
                <span>Launch Protocol App</span>
              </a>
              <a href="#how-it-works" className="link-accent">
                <span>Learn how it works</span>
                <ArrowRight size={16} />
              </a>
            </div>

            <div className="product-hero__chains">
              <span>Built for all markets. All chains. All wallets.</span>
              <div className="product-hero__chain-icons" aria-hidden="true">
                <span>ETH</span>
                <span>ARB</span>
                <span>POL</span>
                <span>OP</span>
                <span>+5</span>
              </div>
            </div>
          </div>

          <div className="product-hero__visual">
            <HeroOrbit brand="protocol" />
          </div>
        </div>
      </section>

      <section className="product-features" id="explore">
        <div className="site-container">
          <div className="product-features__grid product-features__grid--4">
            {TRUST.map(({ icon: Icon, title, text }) => (
              <article key={title} className="product-feature">
                <span className="product-feature__icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="product-section" id="offers">
        <div className="site-container">
          <div className="product-section__head">
            <p className="product-section__eyebrow">Offers</p>
            <h2>Discover liquidity opportunities worldwide</h2>
            <p>
              Browse open market-making offers across prediction markets. Filter by venue, tenure,
              and reward structure — then launch the app to connect and commit capital.
            </p>
          </div>
          <div className="product-link-grid">
            {OFFER_LINKS.map(({ icon: Icon, title, text, href }) => (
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

      <section className="product-section product-section--soft" id="how-it-works">
        <div className="site-container">
          <div className="product-section__head">
            <p className="product-section__eyebrow">How it works</p>
            <h2>Connect. Allocate. Earn.</h2>
            <p>
              Permissionless market making for providers who want transparent performance and
              borderless access to prediction markets.
            </p>
          </div>
          <ol className="product-steps">
            <li>Launch the app, connect your wallet, and verify a supported network.</li>
            <li>Browse open offers from operators and set your risk parameters.</li>
            <li>Earn rewards as markets trade against your quotes.</li>
          </ol>
        </div>
      </section>

      <section className="product-section" id="earn">
        <div className="site-container">
          <div className="product-section__head">
            <p className="product-section__eyebrow">Earn</p>
            <h2>Rewards tied to real market activity</h2>
            <p>
              Capture spreads, inventory turnover, incentive programs, and SLA performance — with
              accounting you can trust.
            </p>
          </div>
          <div className="product-facts product-facts--4">
            {EARN_FACTS.map(({ title, text }) => (
              <div key={title} className="product-fact">
                <strong>{title}</strong>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="product-section product-section--soft" id="stats">
        <div className="site-container">
          <div className="product-section__head">
            <p className="product-section__eyebrow">Stats</p>
            <h2>Track volume, fill rates, and rewards</h2>
            <p>Network performance updates as liquidity and market activity grow.</p>
          </div>
          <div className="product-facts">
            {STATS.map(({ title, text }) => (
              <div key={title} className="product-fact">
                <strong>{title}</strong>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="product-section" id="leaderboard">
        <div className="site-container">
          <div className="product-section__head">
            <p className="product-section__eyebrow">Leaderboard</p>
            <h2>Compete on reliability, volume, and rewards</h2>
            <p>
              Track top providers so operators can find high-quality liquidity partners — and makers
              can benchmark performance.
            </p>
          </div>
          <a href={PROTOCOL_APP_URL} className="btn-primary">
            <Trophy size={16} />
            <span>Open app for live rankings</span>
            <ArrowRight size={16} />
          </a>
        </div>
      </section>

      <section className="product-section product-section--cta" id="docs">
        <div className="site-container">
          <div className="product-section__head">
            <p className="product-section__eyebrow">Docs & insights</p>
            <h2>Guides for market makers — then launch the app</h2>
            <p>
              Read Protocol docs and provider insights, then open the Liquidity Protocol app to
              connect a wallet and walk through live onboarding.
            </p>
          </div>
          <div className="product-cta-actions">
            <a href={PROTOCOL_APP_URL} className="btn-primary">
              <Wallet size={16} />
              <span>Launch Protocol App</span>
              <ArrowRight size={16} />
            </a>
            <a href={`${DOCS_APP_URL}/protocol/getting-started`} className="product-cta-actions__ghost">
              <BookOpen size={16} />
              <span>Protocol docs</span>
              <ArrowRight size={16} />
            </a>
            <a
              href={`${INSIGHTS_APP_URL}/category/providers`}
              className="product-cta-actions__ghost"
            >
              <span>Provider insights</span>
              <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </section>

      <SiteFooter brand="protocol" />
    </main>
  );
}
