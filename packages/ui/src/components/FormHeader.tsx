import type { ReactNode } from 'react';

type FormHeaderProps = {
  icon: ReactNode;
  title: string;
  subtitle: string;
  accentPeriod?: boolean;
};

export function FormHeader({
  icon,
  title,
  subtitle,
  accentPeriod = true,
}: FormHeaderProps) {
  const endsWithPeriod = title.trim().endsWith('.');
  const displayTitle = endsWithPeriod ? title.trim().slice(0, -1) : title.trim();
  const lines = displayTitle.split('\n').map((line) => line.trim()).filter(Boolean);

  return (
    <header className="opfico-form-header">
      <div className="opfico-form-header__title-row">
        <div className="opfico-form-header__icon">{icon}</div>
        <h1 className="opfico-form-header__title">
          {lines.map((line, index) => (
            <span key={line}>
              {index > 0 ? <br /> : null}
              {line}
            </span>
          ))}
          {accentPeriod ? <span className="opfico-accent-period">.</span> : null}
        </h1>
      </div>
      <p className="opfico-form-header__subtitle">{subtitle}</p>
    </header>
  );
}
