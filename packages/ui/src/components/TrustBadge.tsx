import { ShieldCheck } from 'lucide-react';

type TrustBadgeProps = {
  text?: string;
};

export function TrustBadge({
  text = 'Protected with safe encryption & industry standards',
}: TrustBadgeProps) {
  return (
    <div className="opfico-trust">
      <span className="opfico-trust__icon">
        <ShieldCheck size={14} />
      </span>
      <span>{text}</span>
    </div>
  );
}
