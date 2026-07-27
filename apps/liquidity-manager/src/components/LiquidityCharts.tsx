type SparkProps = {
  values: number[];
  className?: string;
  tone?: 'accent' | 'bid' | 'ask' | 'neutral';
  /** Accessible label for screen readers */
  label?: string;
};

/** Compact area sparkline for live depth / mid series. */
export function SparkArea({
  values,
  className,
  tone = 'accent',
  label = 'Trend',
}: SparkProps) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = Math.max(max - min, max * 0.001, 0.0001);
  const w = 160;
  const h = 42;
  const pad = 2;
  const coords = values.map((value, index) => {
    const x = pad + (index / (values.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (value - min) / range) * (h - pad * 2);
    return { x, y };
  });
  const line = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${pad},${h - pad} ${line} ${w - pad},${h - pad}`;
  const tip = coords[coords.length - 1];
  const gid = `spark-${tone}-${values.length}`;

  return (
    <svg
      className={['lm-liq-spark', `is-${tone}`, className].filter(Boolean).join(' ')}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon fill={`url(#${gid})`} points={area} />
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={line}
      />
      {tip ? <circle cx={tip.x} cy={tip.y} r="2.2" fill="currentColor" /> : null}
    </svg>
  );
}

type BarRow = { label: string; value: number };

/** Horizontal depth mix by category. */
export function DepthBars({
  rows,
  className,
  formatValue,
}: {
  rows: BarRow[];
  className?: string;
  formatValue: (n: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className={['lm-liq-bars', className].filter(Boolean).join(' ')}>
      {rows.slice(0, 5).map((row) => (
        <li key={row.label}>
          <span>{row.label}</span>
          <div className="lm-liq-bars__track" aria-hidden="true">
            <i style={{ width: `${(row.value / max) * 100}%` }} />
          </div>
          <em data-numeric>{formatValue(row.value)}</em>
        </li>
      ))}
    </ul>
  );
}

/** Vertical histogram for spread distribution. */
export function SpreadHisto({
  buckets,
  className,
}: {
  buckets: Array<{ label: string; count: number }>;
  className?: string;
}) {
  const max = Math.max(1, ...buckets.map((b) => b.count));
  return (
    <ul className={['lm-liq-histo', className].filter(Boolean).join(' ')}>
      {buckets.map((bucket) => (
        <li key={bucket.label}>
          <div className="lm-liq-histo__col" aria-hidden="true">
            <i style={{ height: `${(bucket.count / max) * 100}%` }} />
          </div>
          <em data-numeric>{bucket.count}</em>
          <span>{bucket.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** Ring meter 0–100 for coverage / fill. */
export function RingMeter({
  value,
  label,
  detail,
  tone = 'accent',
}: {
  value: number;
  label: string;
  detail?: string;
  tone?: 'accent' | 'warn' | 'ok';
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);
  return (
    <div className={['lm-liq-ring', `is-${tone}`].join(' ')}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle className="lm-liq-ring__track" cx="24" cy="24" r={r} />
        <circle
          className="lm-liq-ring__value"
          cx="24"
          cy="24"
          r={r}
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform="rotate(-90 24 24)"
        />
      </svg>
      <div>
        <strong data-numeric>{Math.round(clamped)}%</strong>
        <span>{label}</span>
        {detail ? <small>{detail}</small> : null}
      </div>
    </div>
  );
}

/** Bid/ask imbalance continuum. */
export function ImbalanceMeter({
  value,
  className,
}: {
  /** −1 … +1 */
  value: number;
  className?: string;
}) {
  const pct = ((value + 1) / 2) * 100;
  const label =
    Math.abs(value) < 0.08
      ? 'Balanced'
      : value > 0
        ? 'Bid-heavy'
        : 'Ask-heavy';
  return (
    <div className={['lm-liq-imb', className].filter(Boolean).join(' ')}>
      <div className="lm-liq-imb__meta">
        <span>Book imbalance</span>
        <em data-numeric>
          {label} · {(value * 100).toFixed(0)}%
        </em>
      </div>
      <div className="lm-liq-imb__track" aria-hidden="true">
        <i style={{ left: `${pct}%` }} />
        <span className="lm-liq-imb__mid" />
      </div>
      <div className="lm-liq-imb__ends">
        <span>Ask</span>
        <span>Bid</span>
      </div>
    </div>
  );
}
