import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

type BackLinkProps = {
  to: string;
  children: ReactNode;
};

export function BackLink({ to, children }: BackLinkProps) {
  return (
    <Link to={to} className="opfico-back">
      <ArrowLeft size={16} />
      <span>{children}</span>
    </Link>
  );
}
