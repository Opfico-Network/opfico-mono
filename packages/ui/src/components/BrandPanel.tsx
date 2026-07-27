import {
  BarChart3,
  GitBranch,
  Globe2,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { BrandLogo, type BrandProduct } from '../assets/BrandLogo';
import { WaveGraphic } from '../assets/WaveGraphic';

export type BrandFeature = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const DEFAULT_FEATURES: BrandFeature[] = [
  {
    icon: ShieldCheck,
    title: 'Secure & Compliant',
    description: 'Enterprise grade security and data protection',
  },
  {
    icon: Globe2,
    title: 'Global Network',
    description: 'Access 1000+ Liquidity providers worldwide',
  },
  {
    icon: BarChart3,
    title: 'Real-time Insights',
    description: 'Trade performance and liquidity in real-time',
  },
  {
    icon: GitBranch,
    title: 'Smart Routing',
    description: 'AI-Powered routing for best execution',
  },
];

type BrandPanelProps = {
  brand?: BrandProduct;
  /** @deprecated Prefer `brand` + official logo assets */
  productName?: string;
  productNameAccent?: 'first' | 'none';
  headline?: string;
  subheadline?: string;
  features?: BrandFeature[];
  /** Makes the brand logo navigate home when set */
  homeHref?: string;
};

export function BrandPanel({
  brand = 'manager',
  headline = 'Orchestrate Liquidity. Unlock Markets.',
  subheadline = 'Create liquidity requests, route to global providers, & power prediction markets at scale.',
  features = DEFAULT_FEATURES,
  homeHref = '/',
}: BrandPanelProps) {
  const endsWithPeriod = headline.trim().endsWith('.');
  const headlineBody = endsWithPeriod ? headline.trim().slice(0, -1) : headline;

  return (
    <aside className="opfico-brand-panel">
      <div className="opfico-brand-panel__inner">
        <a href={homeHref} className="opfico-brand-panel__brand" aria-label="Go to home">
          <BrandLogo brand={brand} variant="full" className="opfico-brand-panel__logo" />
        </a>

        <div className="opfico-brand-panel__copy">
          <h2 className="opfico-brand-panel__headline">
            {headlineBody}
            <span className="opfico-accent-period">.</span>
          </h2>
          <p className="opfico-brand-panel__subheadline">{subheadline}</p>
        </div>

        <ul className="opfico-brand-panel__features">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <li key={feature.title} className="opfico-brand-panel__feature">
                <span className="opfico-brand-panel__feature-icon">
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                <div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="opfico-brand-panel__wave" aria-hidden="true">
        <WaveGraphic />
      </div>
    </aside>
  );
}
