type LogoMarkProps = {
  size?: number;
  label?: string;
};

export function LogoMark({ size = 40, label = 'OP' }: LogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="8" fill="#FF3B30" />
      <text
        x="20"
        y="17"
        textAnchor="middle"
        fill="#fff"
        fontFamily="'Questrial', Arial, sans-serif"
        fontSize="10"
        fontWeight="800"
        letterSpacing="0.6"
      >
        {label}
      </text>
      <text
        x="20"
        y="29"
        textAnchor="middle"
        fill="#fff"
        fontFamily="'Questrial', Arial, sans-serif"
        fontSize="8.5"
        fontWeight="800"
        letterSpacing="0.4"
      >
        FICO.
      </text>
    </svg>
  );
}
