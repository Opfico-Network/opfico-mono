import {
  BarChart3,
  Droplets,
  Globe2,
  LineChart,
  ShieldCheck,
  Timer,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { BrandProduct } from './BrandLogo';
import './HeroOrbit.css';

type OrbitNode = {
  icon: LucideIcon;
  label: string;
  tone?: 'filled' | 'outline';
};

const NODES: Record<BrandProduct, OrbitNode[]> = {
  manager: [
    { icon: BarChart3, label: 'Real-time Control', tone: 'filled' },
    { icon: Users, label: 'Provider Network', tone: 'outline' },
    { icon: LineChart, label: 'Market Fill', tone: 'outline' },
    { icon: Globe2, label: 'Global Venues', tone: 'outline' },
    { icon: ShieldCheck, label: 'SLA Quality', tone: 'outline' },
    { icon: Timer, label: 'Live Monitoring', tone: 'outline' },
    { icon: Droplets, label: 'Liquidity Depth', tone: 'filled' },
  ],
  protocol: [
    { icon: Droplets, label: 'Provide Liquidity', tone: 'filled' },
    { icon: Users, label: 'Community Makers', tone: 'outline' },
    { icon: LineChart, label: 'Earn Rewards', tone: 'outline' },
    { icon: Globe2, label: 'Prediction Markets', tone: 'outline' },
    { icon: ShieldCheck, label: 'Non-Custodial', tone: 'outline' },
    { icon: Timer, label: 'Instant Payouts', tone: 'outline' },
    { icon: BarChart3, label: 'Transparent Stats', tone: 'filled' },
  ],
};

type HeroOrbitProps = {
  brand?: BrandProduct;
};

export function HeroOrbit({ brand = 'manager' }: HeroOrbitProps) {
  const nodes = NODES[brand];

  return (
    <div className="hero-orbit" aria-hidden="true">
      <div className="hero-orbit__glow" />
      <div className="hero-orbit__ring hero-orbit__ring--outer" />
      <div className="hero-orbit__ring hero-orbit__ring--mid" />
      <div className="hero-orbit__ring hero-orbit__ring--inner" />

      <div className="hero-orbit__core">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/opfico-circle.png"
          alt=""
          className="hero-orbit__circle"
          draggable={false}
        />
      </div>

      <div className="hero-orbit__satellites">
        {nodes.map(({ icon: Icon, label, tone }, index) => (
          <div
            key={label}
            className="hero-orbit__item"
            style={{ ['--i' as string]: String(index) }}
          >
            <div className="hero-orbit__item-inner">
              <span
                className={['hero-orbit__icon', tone === 'filled' ? 'is-filled' : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                <Icon size={16} strokeWidth={1.75} />
              </span>
              <span className="hero-orbit__label">{label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
