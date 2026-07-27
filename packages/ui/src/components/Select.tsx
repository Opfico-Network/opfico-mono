import { useId, type ReactNode, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

export type SelectOption = {
  value: string;
  label: string;
};

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> & {
  label: string;
  leftIcon?: ReactNode;
  options: SelectOption[];
  placeholder?: string;
};

export function Select({
  label,
  leftIcon,
  options,
  placeholder = 'Select an option',
  className = '',
  id,
  ...props
}: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;

  return (
    <label className={['opfico-field', className].filter(Boolean).join(' ')} htmlFor={selectId}>
      <span className="opfico-field__label">{label}</span>
      <span className="opfico-select">
        {leftIcon ? <span className="opfico-field__left-icon">{leftIcon}</span> : null}
        <select id={selectId} className="opfico-select__input" defaultValue="" {...props}>
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <span className="opfico-select__chevron" aria-hidden="true">
          <ChevronDown size={16} />
        </span>
      </span>
    </label>
  );
}
