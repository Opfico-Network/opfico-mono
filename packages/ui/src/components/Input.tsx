import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
  leftIcon?: ReactNode;
  type?: 'text' | 'email' | 'password' | 'search';
  error?: string;
};

export function Input({
  label,
  leftIcon,
  type = 'text',
  error,
  className = '',
  id,
  ...props
}: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword ? (visible ? 'text' : 'password') : type;

  return (
    <label className={['opfico-field', className].filter(Boolean).join(' ')} htmlFor={inputId}>
      <span className="opfico-field__label">{label}</span>
      <span className={['opfico-field__control', error ? 'opfico-field__control--error' : ''].join(' ')}>
        {leftIcon ? <span className="opfico-field__left-icon">{leftIcon}</span> : null}
        <input id={inputId} className="opfico-field__input" type={resolvedType} {...props} />
        {isPassword ? (
          <button
            type="button"
            className="opfico-field__right-btn"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            {visible ? <Eye size={18} strokeWidth={1.5} /> : <EyeOff size={18} strokeWidth={1.5} />}
          </button>
        ) : null}
      </span>
      {error ? <span className="opfico-field__error">{error}</span> : null}
    </label>
  );
}
