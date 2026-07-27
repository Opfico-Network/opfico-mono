import type { ReactNode } from 'react';
import type { BrandProduct } from '../assets/BrandLogo';
import { BrandPanel, type BrandFeature } from '../components/BrandPanel';

type AuthSplitLayoutProps = {
  brand?: BrandProduct;
  productName?: string;
  productNameAccent?: 'first' | 'none';
  headline?: string;
  subheadline?: string;
  features?: BrandFeature[];
  /** Where the brand-panel logo navigates (e.g. main website) */
  homeHref?: string;
  toolbar?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  formClassName?: string;
};

export function AuthSplitLayout({
  brand = 'manager',
  headline,
  subheadline,
  features,
  homeHref,
  toolbar,
  children,
  footer,
  formClassName = '',
}: AuthSplitLayoutProps) {
  return (
    <div className="opfico-auth-layout">
      <BrandPanel
        brand={brand}
        headline={headline}
        subheadline={subheadline}
        features={features}
        homeHref={homeHref}
      />
      <section className="opfico-auth-layout__form-panel">
        {toolbar}
        <div className={['opfico-auth-layout__form', formClassName].filter(Boolean).join(' ')}>
          {children}
        </div>
        {footer ? <div className="opfico-auth-layout__footer">{footer}</div> : null}
      </section>
    </div>
  );
}
