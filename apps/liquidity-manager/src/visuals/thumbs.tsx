/** Editorial market / pathway thumbs — SVG covers, no remote images. */

import { pathwayMeta, type MakerPathway } from '@opfico/liquidity-domain';

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) h = (h * 31 + input.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const CATEGORY_PALETTE: Record<
  string,
  { a: string; b: string; c: string; ink: string }
> = {
  politics: { a: '#1e3a5f', b: '#3b82f6', c: '#93c5fd', ink: '#dbeafe' },
  macro: { a: '#134e4a', b: '#0f766e', c: '#5eead4', ink: '#ccfbf1' },
  crypto: { a: '#7c2d12', b: '#d97706', c: '#fcd34d', ink: '#fef3c7' },
  sports: { a: '#14532d', b: '#16a34a', c: '#86efac', ink: '#dcfce7' },
  tech: { a: '#1e1b4b', b: '#4f46e5', c: '#a5b4fc', ink: '#e0e7ff' },
  commodities: { a: '#78350f', b: '#b45309', c: '#fdba74', ink: '#ffedd5' },
  culture: { a: '#831843', b: '#db2777', c: '#f9a8d4', ink: '#fce7f3' },
  entertainment: { a: '#4c1d95', b: '#7c3aed', c: '#c4b5fd', ink: '#ede9fe' },
  weather: { a: '#0c4a6e', b: '#0284c7', c: '#7dd3fc', ink: '#e0f2fe' },
  geopolitics: { a: '#1f2937', b: '#475569', c: '#94a3b8', ink: '#e2e8f0' },
  default: { a: '#111827', b: '#334155', c: '#94a3b8', ink: '#f1f5f9' },
};

function paletteFor(category: string) {
  return CATEGORY_PALETTE[category.toLowerCase()] ?? CATEGORY_PALETTE.default;
}

function Scene({
  category,
  seed,
}: {
  category: string;
  seed: number;
}) {
  const p = paletteFor(category);
  const cat = category.toLowerCase();
  const drift = (seed % 17) / 100;

  if (cat === 'politics') {
    return (
      <>
        <rect x="18" y="38" width="44" height="28" rx="2" fill={p.c} opacity="0.35" />
        <path d="M22 38 V22 H58 V38" stroke={p.ink} strokeWidth="2.2" fill="none" />
        <path d="M28 22 V14 H52 V22" stroke={p.ink} strokeWidth="2" fill="none" />
        <circle cx="40" cy="10" r="3" fill={p.c} />
        <path d="M30 48h4M36 48h4M42 48h4M48 48h4" stroke={p.ink} strokeWidth="2.5" />
      </>
    );
  }
  if (cat === 'macro') {
    return (
      <path
        d={`M12 ${52 - drift * 20} L24 40 L36 46 L48 28 L68 34`}
        stroke={p.ink}
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  if (cat === 'crypto') {
    return (
      <>
        <circle cx="40" cy="36" r="14" stroke={p.ink} strokeWidth="2" fill="none" />
        <circle cx="40" cy="36" r="6" fill={p.c} opacity="0.7" />
        <circle cx="22" cy="24" r="4" fill={p.ink} opacity="0.55" />
        <circle cx="58" cy="22" r="3.5" fill={p.ink} opacity="0.45" />
        <circle cx="60" cy="50" r="4" fill={p.ink} opacity="0.5" />
        <path d="M26 26 L34 32 M54 24 L46 32 M56 48 L46 40" stroke={p.ink} strokeWidth="1.4" opacity="0.7" />
      </>
    );
  }
  if (cat === 'sports') {
    return (
      <>
        <ellipse cx="40" cy="40" rx="26" ry="16" stroke={p.ink} strokeWidth="2" fill="none" />
        <path d="M14 40 H66 M40 24 V56" stroke={p.ink} strokeWidth="1.5" opacity="0.7" />
        <circle cx="40" cy="40" r="5" fill={p.c} />
      </>
    );
  }
  if (cat === 'tech') {
    return (
      <>
        <rect x="22" y="24" width="16" height="12" rx="1.5" stroke={p.ink} strokeWidth="1.6" fill="none" />
        <rect x="44" y="36" width="16" height="12" rx="1.5" stroke={p.ink} strokeWidth="1.6" fill="none" />
        <path d="M38 30 H44 M30 36 V42 M52 36 V30" stroke={p.c} strokeWidth="1.6" />
        <circle cx="30" cy="30" r="2" fill={p.c} />
        <circle cx="52" cy="42" r="2" fill={p.c} />
      </>
    );
  }
  if (cat === 'commodities') {
    return (
      <>
        <path d="M16 52 L28 28 L40 44 L52 22 L64 48" stroke={p.ink} strokeWidth="2" fill="none" />
        <path d="M14 56 H66" stroke={p.c} strokeWidth="3" opacity="0.5" strokeLinecap="round" />
      </>
    );
  }
  if (cat === 'culture' || cat === 'entertainment') {
    return (
      <>
        <rect x="18" y="20" width="44" height="32" rx="3" stroke={p.ink} strokeWidth="2" fill="none" />
        <path d="M18 28 H62 M18 44 H62" stroke={p.c} strokeWidth="1.4" opacity="0.7" />
        <circle cx="26" cy="36" r="3" fill={p.c} />
        <circle cx="54" cy="36" r="3" fill={p.c} />
      </>
    );
  }
  if (cat === 'weather') {
    return (
      <>
        <circle cx="50" cy="26" r="10" fill={p.c} opacity="0.55" />
        <path
          d="M22 44c0-7 6-12 14-12 2-6 8-10 15-8 6 1 10 6 10 12"
          stroke={p.ink}
          strokeWidth="2"
          fill={p.ink}
          fillOpacity="0.2"
        />
      </>
    );
  }
  // geopolitics / default
  return (
    <>
      <circle cx="40" cy="36" r="16" stroke={p.ink} strokeWidth="2" fill="none" />
      <ellipse cx="40" cy="36" rx="8" ry="16" stroke={p.ink} strokeWidth="1.4" fill="none" />
      <path d="M24 36 H56 M40 20 V52" stroke={p.c} strokeWidth="1.3" opacity="0.8" />
    </>
  );
}

export function CategoryThumb({
  category,
  seed = 'market',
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
  const p = paletteFor(category);
  const n = hashSeed(seed + category);
  const uid = `ct-${n.toString(36)}`;
  return (
    <div
      className={['lm-thumb', `lm-thumb--${size}`, className].filter(Boolean).join(' ')}
      data-category={category.toLowerCase()}
      aria-hidden="true"
    >
      <svg viewBox="0 0 80 72" className="lm-thumb__art" role="presentation">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p.a} />
            <stop offset="55%" stopColor={p.b} />
            <stop offset="100%" stopColor={p.c} stopOpacity="0.85" />
          </linearGradient>
          <pattern id={`${uid}-grid`} width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M8 0 H0 V8" fill="none" stroke={p.ink} strokeOpacity="0.12" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="80" height="72" fill={`url(#${uid}-bg)`} />
        <rect width="80" height="72" fill={`url(#${uid}-grid)`} />
        <circle cx={62 + (n % 5)} cy={14} r="18" fill={p.ink} opacity="0.08" />
        <Scene category={category} seed={n} />
      </svg>
      {label ? <span className="lm-thumb__label">{label}</span> : null}
    </div>
  );
}

const PATHWAY_SCENE: Record<
  MakerPathway,
  { a: string; b: string; motif: 'broadcast' | 'aim' | 'radio' | 'lock' | 'target' | 'users' | 'vault' | 'swap' }
> = {
  open_clob: { a: '#0f766e', b: '#99f6e4', motif: 'broadcast' },
  directed_invite: { a: '#1d4ed8', b: '#bfdbfe', motif: 'aim' },
  competitive_rfq: { a: '#b45309', b: '#fde68a', motif: 'radio' },
  private_rfq: { a: '#0f172a', b: '#94a3b8', motif: 'lock' },
  campaign_basket: { a: '#dc2626', b: '#fecaca', motif: 'target' },
  co_mm_mandate: { a: '#334155', b: '#cbd5e1', motif: 'users' },
  managed_fund: { a: '#047857', b: '#a7f3d0', motif: 'vault' },
  inventory_swap: { a: '#475569', b: '#e2e8f0', motif: 'swap' },
};

function PathwayScene({ motif, ink }: { motif: string; ink: string }) {
  switch (motif) {
    case 'aim':
      return (
        <>
          <circle cx="40" cy="36" r="14" stroke={ink} strokeWidth="2" fill="none" />
          <circle cx="40" cy="36" r="4" fill={ink} />
          <path d="M40 16 V24 M40 48 V56 M20 36 H28 M52 36 H60" stroke={ink} strokeWidth="2" />
        </>
      );
    case 'radio':
      return (
        <>
          <path d="M24 44c8-14 24-14 32 0" stroke={ink} strokeWidth="2.2" fill="none" />
          <path d="M28 50c6-10 18-10 24 0" stroke={ink} strokeWidth="2" fill="none" opacity="0.7" />
          <circle cx="40" cy="54" r="3" fill={ink} />
        </>
      );
    case 'lock':
      return (
        <>
          <rect x="28" y="34" width="24" height="18" rx="3" stroke={ink} strokeWidth="2" fill="none" />
          <path d="M32 34 V28 a8 8 0 0 1 16 0 V34" stroke={ink} strokeWidth="2" fill="none" />
        </>
      );
    case 'target':
      return (
        <>
          <circle cx="40" cy="36" r="16" stroke={ink} strokeWidth="2" fill="none" />
          <circle cx="40" cy="36" r="9" stroke={ink} strokeWidth="1.6" fill="none" />
          <circle cx="40" cy="36" r="3.5" fill={ink} />
        </>
      );
    case 'users':
      return (
        <>
          <circle cx="32" cy="28" r="6" stroke={ink} strokeWidth="1.8" fill="none" />
          <circle cx="50" cy="28" r="6" stroke={ink} strokeWidth="1.8" fill="none" />
          <path d="M20 52c2-10 10-14 20-14s18 4 20 14" stroke={ink} strokeWidth="1.8" fill="none" />
        </>
      );
    case 'vault':
      return (
        <>
          <rect x="22" y="22" width="36" height="30" rx="4" stroke={ink} strokeWidth="2" fill="none" />
          <circle cx="40" cy="38" r="5" stroke={ink} strokeWidth="1.8" fill="none" />
          <path d="M40 43 V48" stroke={ink} strokeWidth="2" />
        </>
      );
    case 'swap':
      return (
        <path
          d="M24 30 H52 l-6-6 M56 42 H28 l6 6"
          stroke={ink}
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'broadcast':
    default:
      return (
        <>
          <path d="M26 48 L40 22 L54 48 Z" stroke={ink} strokeWidth="2" fill="none" />
          <circle cx="40" cy="40" r="3" fill={ink} />
        </>
      );
  }
}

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
  const scene = PATHWAY_SCENE[meta.id];
  const uid = `pt-${meta.id}`;
  return (
    <div
      className={['lm-thumb', 'lm-thumb--pathway', `lm-thumb--${size}`, className]
        .filter(Boolean)
        .join(' ')}
      data-pathway={meta.id}
      data-accent={meta.accent}
      aria-hidden="true"
    >
      <svg viewBox="0 0 80 72" className="lm-thumb__art" role="presentation">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor={scene.a} />
            <stop offset="100%" stopColor={scene.b} />
          </linearGradient>
        </defs>
        <rect width="80" height="72" fill={`url(#${uid}-bg)`} />
        <circle cx="66" cy="10" r="20" fill="#fff" opacity="0.12" />
        <PathwayScene motif={scene.motif} ink="#fff" />
      </svg>
    </div>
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
  const hue = hues[n % hues.length];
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
