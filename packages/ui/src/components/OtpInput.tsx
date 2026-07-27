import { useId, useRef, type ClipboardEvent, type KeyboardEvent } from 'react';

type OtpInputProps = {
  label?: string;
  length?: number;
  value: string;
  onChange: (value: string) => void;
};

export function OtpInput({ label = 'Enter Verification Code', length = 6, value, onChange }: OtpInputProps) {
  const id = useId();
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');

  const setDigit = (index: number, digit: string) => {
    const next = digits.slice();
    next[index] = digit;
    onChange(next.join('').slice(0, length));
  };

  const handleChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    setDigit(index, digit);
    if (digit && index < length - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      refs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowRight' && index < length - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    const focusIndex = Math.min(pasted.length, length) - 1;
    refs.current[focusIndex]?.focus();
  };

  return (
    <div className="opfico-otp">
      <span className="opfico-field__label" id={`${id}-label`}>
        {label}
      </span>
      <div className="opfico-otp__row" role="group" aria-labelledby={`${id}-label`}>
        {digits.map((digit, index) => (
          <input
            key={`${id}-${index}`}
            ref={(el) => {
              refs.current[index] = el;
            }}
            className="opfico-otp__cell"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            aria-label={`Digit ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
