import { useEffect, useRef, useState } from 'react';

/** Shared heartbeat for subtle live surfaces — slow enough to feel real, not theatrical. */
export function useLivePulse(intervalMs = 2800, enabled = true) {
  const [tick, setTick] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => {
      if (!enabledRef.current) return;
      const t = Date.now();
      setNow(t);
      setTick((n) => n + 1);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs, enabled]);

  return { tick, now };
}

export function liveJitter(tick: number, seed: number, salt = 0) {
  const x = Math.sin((tick + 1) * 12.9898 + seed * 78.233 + salt * 4.1) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export function formatLiveClock(ts: number | string | Date = Date.now()) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(ts));
  } catch {
    return String(ts);
  }
}
