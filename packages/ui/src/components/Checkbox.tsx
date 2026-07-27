import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { Check } from 'lucide-react';

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: ReactNode;
};

export function Checkbox({ label, className = '', id, ...props }: CheckboxProps) {
  const autoId = useId();
  const checkboxId = id ?? autoId;

  return (
    <label className={['opfico-checkbox', className].filter(Boolean).join(' ')} htmlFor={checkboxId}>
      <input id={checkboxId} type="checkbox" className="opfico-checkbox__input" {...props} />
      <span className="opfico-checkbox__box" aria-hidden="true">
        <Check size={12} strokeWidth={3} />
      </span>
      <span className="opfico-checkbox__label">{label}</span>
    </label>
  );
}
