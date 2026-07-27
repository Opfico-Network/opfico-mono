import { ChevronDown, Globe } from 'lucide-react';

type LanguageSelectProps = {
  value?: string;
  onChange?: (value: string) => void;
};

export function LanguageSelect({ value = 'English', onChange }: LanguageSelectProps) {
  return (
    <button
      type="button"
      className="opfico-lang"
      onClick={() => onChange?.(value)}
      aria-haspopup="listbox"
      aria-label="Language"
    >
      <Globe size={15} />
      <span>{value}</span>
      <ChevronDown size={14} />
    </button>
  );
}
