type WaveGraphicProps = {
  className?: string;
};

export function WaveGraphic({ className }: WaveGraphicProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 800 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      preserveAspectRatio="xMinYMax meet"
    >
      <g
        stroke="url(#opficoWaveGrad)"
        strokeWidth="1.15"
        strokeLinecap="round"
        fill="none"
      >
        <path d="M-40 360C70 320 150 250 220 180C290 110 350 55 430 25" />
        <path d="M-30 375C85 330 170 260 245 195C320 130 385 70 475 35" />
        <path d="M-20 390C100 345 190 280 270 220C350 160 420 90 520 50" />
        <path d="M-5 405C115 360 210 300 295 245C380 190 460 115 565 70" />
        <path d="M15 418C130 372 230 318 320 268C410 218 500 140 610 90" />
        <path d="M35 430C145 385 250 335 345 290C440 245 540 165 655 110" />
        <path d="M55 442C160 398 270 352 370 312C470 272 580 190 700 130" />
        <path d="M75 454C175 410 290 370 395 335C500 300 620 215 745 150" />
        <path d="M95 466C190 422 310 388 420 358C530 328 660 240 790 170" />
        <path d="M115 478C205 434 330 405 445 380C560 355 700 265 820 190" />
        <path d="M135 490C220 446 350 422 470 402C590 382 740 290 850 210" />
        <path d="M155 502C235 458 370 438 495 424C620 410 780 315 880 230" />
        <path d="M175 514C250 470 390 455 520 446C650 437 820 340 910 250" />
      </g>
      <defs>
        <linearGradient id="opficoWaveGrad" x1="0" y1="210" x2="800" y2="210" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF3B30" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#FF3B30" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FF3B30" stopOpacity="0.08" />
        </linearGradient>
      </defs>
    </svg>
  );
}
