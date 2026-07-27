import type { ImgHTMLAttributes } from 'react';
import managerLogo from './brand/liquidity-manager.png';
import managerLogoLight from './brand/liquidity-manager-light.png';
import managerMark from './brand/liquidity-manager-mark.png';
import protocolLogo from './brand/liquidity-protocol.png';
import protocolMark from './brand/liquidity-protocol-mark.png';

export type BrandProduct = 'manager' | 'protocol';
export type BrandLogoVariant = 'full' | 'full-light' | 'mark';

const SOURCES: Record<BrandProduct, Record<BrandLogoVariant, string>> = {
  manager: {
    full: managerLogo,
    'full-light': managerLogoLight,
    mark: managerMark,
  },
  protocol: {
    full: protocolLogo,
    'full-light': protocolLogo,
    mark: protocolMark,
  },
};

const ALTS: Record<BrandProduct, string> = {
  manager: 'Opfico Liquidity Manager',
  protocol: 'Opfico Liquidity Protocol',
};

type BrandLogoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> & {
  brand?: BrandProduct;
  variant?: BrandLogoVariant;
  height?: number;
  alt?: string;
};

export function BrandLogo({
  brand = 'manager',
  variant = 'full',
  height = 44,
  className = '',
  alt,
  ...props
}: BrandLogoProps) {
  return (
    <img
      src={SOURCES[brand][variant]}
      alt={alt ?? ALTS[brand]}
      height={height}
      className={['opfico-brand-logo', `opfico-brand-logo--${variant}`, className]
        .filter(Boolean)
        .join(' ')}
      draggable={false}
      {...props}
    />
  );
}
