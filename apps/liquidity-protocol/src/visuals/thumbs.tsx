/** Crisp cover thumbs — Lucide icons on solid gradients (no hand-drawn motifs). */

import type { ComponentType } from 'react';
import {
  ArrowLeftRight,
  Bot,
  Building2,
  CloudSun,
  Code2,
  Coins,
  Film,
  Globe2,
  Landmark,
  LineChart,
  Lock,
  type LucideProps,
  Palette,
  Radio,
  Shield,
  Target,
  TrendingUp,
  Users,
  Vault,
  Wand2,
  Webhook,
  Wheat,
} from 'lucide-react';
import { pathwayMeta, type MakerPathway } from '@opfico/liquidity-domain';

type IconType = ComponentType<LucideProps>;

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) h = (h * 31 + input.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const CATEGORY_PALETTE: Record<string, { a: string; b: string; icon: IconType }> = {
  politics: { a: '#1e3a5f', b: '#3b82f6', icon: Landmark },
  macro: { a: '#134e4a', b: '#0f766e', icon: TrendingUp },
  crypto: { a: '#7c2d12', b: '#d97706', icon: Coins },
  sports: { a: '#14532d', b: '#16a34a', icon: Target },
  tech: { a: '#1e1b4b', b: '#4f46e5', icon: Code2 },
  commodities: { a: '#78350f', b: '#b45309', icon: Wheat },
  culture: { a: '#831843', b: '#db2777', icon: Palette },
  entertainment: { a: '#4c1d95', b: '#7c3aed', icon: Film },
  weather: { a: '#0c4a6e', b: '#0284c7', icon: CloudSun },
  geopolitics: { a: '#1f2937', b: '#475569', icon: Globe2 },
  default: { a: '#111827', b: '#334155', icon: Building2 },
};

function categoryCover(category: string) {
  return CATEGORY_PALETTE[category.toLowerCase()] ?? CATEGORY_PALETTE.default!;
}

function glyphSize(size: 'sm' | 'md' | 'lg' | 'hero') {
  if (size === 'sm') return 14;
  if (size === 'md') return 20;
  if (size === 'lg') return 28;
  return 36;
}

function ThumbShell({
  size,
  className,
  gradient,
  icon: Icon,
  label,
  dataAttrs,
}: {
  size: 'sm' | 'md' | 'lg' | 'hero';
  className: string;
  gradient: string;
  icon: IconType;
  label?: string;
  dataAttrs?: Record<string, string | undefined>;
}) {
  return (
    <div
      className={['lm-thumb', `lm-thumb--${size}`, className].filter(Boolean).join(' ')}
      style={{ background: gradient }}
      aria-hidden="true"
      {...dataAttrs}
    >
      <span className="lm-thumb__art lm-thumb__art--icon">
        <Icon
          className="lm-thumb__glyph"
          size={glyphSize(size)}
          strokeWidth={1.75}
          absoluteStrokeWidth={size === 'sm' || size === 'md'}
        />
      </span>
      {label ? <span className="lm-thumb__label">{label}</span> : null}
    </div>
  );
}

export function CategoryThumb({
  category,
  seed: _seed = 'market',
  label,
  size = 'md',
  className = '',
}: {
  category: string;
  seed?: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg' | 'hero';
  className?: string;
}) {
  const cover = categoryCover(category);
  return (
    <ThumbShell
      size={size}
      className={className}
      gradient={`linear-gradient(145deg, ${cover.a} 0%, ${cover.b} 100%)`}
      icon={cover.icon}
      label={label}
      dataAttrs={{ 'data-category': category.toLowerCase() }}
    />
  );
}

const PATHWAY_COVER: Record<
  MakerPathway,
  { a: string; b: string; c: string; icon: IconType }
> = {
  open_clob: { a: '#042f2e', b: '#0f766e', c: '#14b8a6', icon: Radio },
  directed_invite: { a: '#1e3a8a', b: '#2563eb', c: '#60a5fa', icon: Target },
  competitive_rfq: { a: '#7c2d12', b: '#d97706', c: '#fbbf24', icon: LineChart },
  private_rfq: { a: '#020617', b: '#334155', c: '#64748b', icon: Lock },
  campaign_basket: { a: '#7f1d1d', b: '#dc2626', c: '#f87171', icon: Target },
  co_mm_mandate: { a: '#0f172a', b: '#475569', c: '#94a3b8', icon: Users },
  managed_fund: { a: '#064e3b', b: '#059669', c: '#34d399', icon: Vault },
  inventory_swap: { a: '#1e1b4b', b: '#4f46e5', c: '#818cf8', icon: ArrowLeftRight },
};

export function PathwayThumb({
  id,
  size = 'md',
  className = '',
}: {
  id: MakerPathway | undefined;
  size?: 'sm' | 'md' | 'lg' | 'hero';
  className?: string;
}) {
  const meta = pathwayMeta(id);
  const cover = PATHWAY_COVER[meta.id];
  return (
    <ThumbShell
      size={size}
      className={['lm-thumb--pathway', className].filter(Boolean).join(' ')}
      gradient={`linear-gradient(135deg, ${cover.a} 0%, ${cover.b} 55%, ${cover.c} 100%)`}
      icon={cover.icon}
      dataAttrs={{ 'data-pathway': meta.id, 'data-accent': meta.accent }}
    />
  );
}

export function VenueThumb({
  name,
  size = 'sm',
  className = '',
}: {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  const n = hashSeed(name);
  const hues = [174, 210, 24, 0, 152, 222];
  const hue = hues[n % hues.length]!;
  return (
    <div
      className={['lm-thumb', 'lm-thumb--venue', `lm-thumb--${size}`, className]
        .filter(Boolean)
        .join(' ')}
      style={{
        background: `linear-gradient(145deg, hsl(${hue} 45% 28%), hsl(${hue} 55% 42%))`,
      }}
      aria-hidden="true"
    >
      <span className="lm-thumb__initials">{initials || 'VX'}</span>
    </div>
  );
}

const INTEGRATION_COVER: Record<string, { a: string; b: string; c: string; icon: IconType }> = {
  commit: { a: '#042f2e', b: '#0f766e', c: '#14b8a6', icon: Wand2 },
  trade: { a: '#1e3a8a', b: '#2563eb', c: '#60a5fa', icon: LineChart },
  risk: { a: '#7c2d12', b: '#c2410c', c: '#fb923c', icon: Shield },
  clearance: { a: '#064e3b', b: '#059669', c: '#34d399', icon: Coins },
  multi: { a: '#0f172a', b: '#475569', c: '#94a3b8', icon: Bot },
  webhook: { a: '#1e1b4b', b: '#4f46e5', c: '#818cf8', icon: Webhook },
  sdk: { a: '#164e63', b: '#0891b2', c: '#22d3ee', icon: Code2 },
  strategy: { a: '#4c1d95', b: '#7c3aed', c: '#a78bfa', icon: Bot },
  agent: { a: '#111827', b: '#374151', c: '#9ca3af', icon: Bot },
  default: { a: '#0f172a', b: '#334155', c: '#64748b', icon: Bot },
};

/** Marketplace cover art for bots & Automata catalog tiles. */
export function IntegrationThumb({
  accent,
  size = 'md',
  className = '',
}: {
  accent: string;
  size?: 'sm' | 'md' | 'lg' | 'hero';
  className?: string;
}) {
  const cover = INTEGRATION_COVER[accent.toLowerCase()] ?? INTEGRATION_COVER.default!;
  return (
    <ThumbShell
      size={size}
      className={['lm-thumb--integration', className].filter(Boolean).join(' ')}
      gradient={`linear-gradient(135deg, ${cover.a} 0%, ${cover.b} 55%, ${cover.c} 100%)`}
      icon={cover.icon}
      dataAttrs={{ 'data-accent': accent }}
    />
  );
}
