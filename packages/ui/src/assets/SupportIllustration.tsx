type SupportIllustrationProps = {
  className?: string;
};

export function SupportIllustration({ className }: SupportIllustrationProps) {
  return (
    <svg
      className={className}
      width="88"
      height="72"
      viewBox="0 0 88 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <ellipse cx="44" cy="66" rx="28" ry="4" fill="#E2E8F0" />
      <rect x="18" y="38" width="36" height="22" rx="4" fill="#CBD5E1" />
      <rect x="22" y="42" width="28" height="14" rx="2" fill="#F8FAFC" stroke="#94A3B8" />
      <path d="M30 56h20" stroke="#94A3B8" strokeWidth="1.5" />
      <circle cx="52" cy="28" r="10" fill="#F1F5F9" stroke="#64748B" strokeWidth="1.5" />
      <path
        d="M42 30c0-4 3-8 10-8s10 4 10 8"
        stroke="#64748B"
        strokeWidth="1.5"
        fill="none"
      />
      <path
        d="M40 32c-2 0-4 2-4 5v4h4"
        stroke="#64748B"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M64 32c2 0 4 2 4 5v4h-4"
        stroke="#64748B"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M46 38v10h12v-6" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="48" y="42" width="18" height="12" rx="2" fill="#E2E8F0" stroke="#64748B" />
      <rect x="51" y="45" width="12" height="6" rx="1" fill="#F8FAFC" />
      <circle cx="57" cy="26" r="1.2" fill="#64748B" />
      <circle cx="61" cy="26" r="1.2" fill="#64748B" />
      <path d="M55 30h8" stroke="#64748B" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
