import {
  BarChart3,
  Droplets,
  Factory,
  Globe2,
  Layers3,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import './NetworkOrbit.css';

type OrbitNode = {
  icon: LucideIcon;
  label: string;
  tone?: 'filled' | 'outline';
};

const NODES: OrbitNode[] = [
  { icon: BarChart3, label: 'High Performance', tone: 'filled' },
  { icon: Layers3, label: 'Liquidity Manager', tone: 'outline' },
  { icon: Factory, label: 'Operators', tone: 'outline' },
  { icon: Users, label: 'Liquidity Providers', tone: 'outline' },
  { icon: Globe2, label: 'Global Markets', tone: 'outline' },
  { icon: ShieldCheck, label: 'Secure & Transparent', tone: 'outline' },
  { icon: Droplets, label: 'Borderless Access', tone: 'filled' },
];

export function NetworkOrbit() {
  return (
    <div className="network-orbit" aria-hidden="true">
      <div className="network-orbit__glow" />
      <div className="network-orbit__ring network-orbit__ring--outer" />
      <div className="network-orbit__ring network-orbit__ring--mid" />
      <div className="network-orbit__ring network-orbit__ring--inner" />

      <div className="network-orbit__core">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/opfico-circle.png"
          alt=""
          className="network-orbit__circle"
          draggable={false}
        />
      </div>

      <div className="network-orbit__satellites">
        {NODES.map(({ icon: Icon, label, tone }, index) => (
          <div
            key={label}
            className="network-orbit__item"
            style={{ ['--i' as string]: String(index) }}
          >
            <div className="network-orbit__item-inner">
              <span
                className={['network-orbit__icon', tone === 'filled' ? 'is-filled' : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                <Icon size={16} strokeWidth={1.75} />
              </span>
              <span className="network-orbit__label">{label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
