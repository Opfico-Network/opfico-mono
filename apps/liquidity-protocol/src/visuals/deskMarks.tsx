import type { ComponentType } from 'react';
import {
  ArrowLeftRight,
  Binary,
  ChartColumn,
  Crosshair,
  Grid2x2,
  Layers3,
  Lock,
  Megaphone,
  Radio,
  Scale,
  Target,
  Users,
  Vault,
  type LucideProps,
} from 'lucide-react';
import {
  pathwayMeta,
  type ContractType,
  type MakerPathway,
} from '@opfico/liquidity-domain';

type Icon = ComponentType<LucideProps>;

export function pathwayIcon(id: MakerPathway | undefined): Icon {
  switch (id) {
    case 'directed_invite':
      return Crosshair;
    case 'competitive_rfq':
      return Radio;
    case 'private_rfq':
      return Lock;
    case 'campaign_basket':
      return Target;
    case 'co_mm_mandate':
      return Users;
    case 'managed_fund':
      return Vault;
    case 'inventory_swap':
      return ArrowLeftRight;
    case 'open_clob':
    default:
      return Megaphone;
  }
}

export function contractTypeIcon(type: ContractType | undefined): Icon {
  switch (type) {
    case 'categorical':
      return Layers3;
    case 'scalar':
      return ChartColumn;
    case 'range':
      return Grid2x2;
    case 'neg_risk':
      return Scale;
    case 'binary':
    default:
      return Binary;
  }
}

export function PathwayMark({
  id,
  size = 16,
  className = '',
}: {
  id: MakerPathway | undefined;
  size?: number;
  className?: string;
}) {
  const meta = pathwayMeta(id);
  const Icon = pathwayIcon(meta.id);
  return (
    <span
      className={['lm-mark', `lm-mark--${meta.accent}`, className].filter(Boolean).join(' ')}
      data-pathway={meta.id}
      aria-hidden="true"
    >
      <Icon size={size} strokeWidth={1.75} />
    </span>
  );
}

export function TypeMark({
  type,
  size = 14,
  className = '',
}: {
  type: ContractType | undefined;
  size?: number;
  className?: string;
}) {
  const Icon = contractTypeIcon(type);
  const tone =
    type === 'categorical'
      ? 'blue'
      : type === 'scalar'
        ? 'amber'
        : type === 'range'
          ? 'teal'
          : type === 'neg_risk'
            ? 'slate'
            : 'ink';
  return (
    <span
      className={['lm-mark', 'lm-mark--sm', `lm-mark--${tone}`, className]
        .filter(Boolean)
        .join(' ')}
      data-type={type ?? 'binary'}
      aria-hidden="true"
    >
      <Icon size={size} strokeWidth={1.75} />
    </span>
  );
}

/** Soft depth bars — empty states / chooser heads */
export function AmbientBars({ className = '' }: { className?: string }) {
  return (
    <div className={['lm-ambient-bars', className].filter(Boolean).join(' ')} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}
