import { ArrowRight, Info } from 'lucide-react';
import { SupportIllustration } from '../assets/SupportIllustration';

type SupportCardProps = {
  title?: string;
  description?: string;
  actionLabel?: string;
  href?: string;
  onAction?: () => void;
};

export function SupportCard({
  title = "Can't access your mail?",
  description = "if you've lost access to your email, our support team can help you recover your account.",
  actionLabel = 'Contact Support',
  href,
  onAction,
}: SupportCardProps) {
  const actionClass = 'opfico-support-card__action';
  const actionContent = (
    <>
      <span>{actionLabel}</span>
      <ArrowRight size={14} />
    </>
  );

  return (
    <aside className="opfico-support-card">
      <div className="opfico-support-card__art">
        <SupportIllustration />
      </div>
      <div className="opfico-support-card__content">
        <h3 className="opfico-support-card__title">
          <Info size={14} />
          <span>{title}</span>
        </h3>
        <p className="opfico-support-card__desc">{description}</p>
        {href ? (
          <a href={href} className={actionClass}>
            {actionContent}
          </a>
        ) : (
          <button type="button" className={actionClass} onClick={onAction}>
            {actionContent}
          </button>
        )}
      </div>
    </aside>
  );
}
