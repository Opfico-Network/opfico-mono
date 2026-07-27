import type { ImgHTMLAttributes } from 'react';

export type BrandProduct = 'manager' | 'protocol';
export type BrandLogoVariant = 'full' | 'full-light' | 'mark';

const SOURCES: Record<BrandProduct, Record<BrandLogoVariant, string>> = {
  manager: {
    full: '/brand/liquidity-manager.png',
    'full-light': '/brand/liquidity-manager-light.png',
    mark: '/brand/liquidity-manager-mark.png',
  },
  protocol: {
    full: '/brand/liquidity-protocol.png',
    'full-light': '/brand/liquidity-protocol.png',
    mark: '/brand/liquidity-protocol-mark.png',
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
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={SOURCES[brand][variant]}
      alt={alt ?? ALTS[brand]}
      height={height}
      className={['brand-logo', `brand-logo--${variant}`, className].filter(Boolean).join(' ')}
      draggable={false}
      {...props}
    />
  );
}
