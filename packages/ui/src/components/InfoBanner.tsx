import type { ReactNode } from 'react';

type InfoBannerProps = {
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
};

export function InfoBanner({ icon, children, action }: InfoBannerProps) {
  return (
    <div className="opfico-info-banner">
      {icon ? <div className="opfico-info-banner__icon">{icon}</div> : null}
      <div className="opfico-info-banner__body">{children}</div>
      {action ? <div className="opfico-info-banner__action">{action}</div> : null}
    </div>
  );
}
