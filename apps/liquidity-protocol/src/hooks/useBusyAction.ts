import { useCallback, useEffect, useRef, useState } from 'react';

function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function formatEta(ms: number, style: 'short' | 'about' = 'short'): string {
  const seconds = Math.max(0, ms) / 1000;
  if (seconds < 0.15) return style === 'about' ? 'Almost done' : 'Done';
  if (seconds < 1) return style === 'about' ? 'Less than 1s' : '<1s left';
  const rounded = Math.ceil(seconds);
  if (style === 'about') return rounded === 1 ? 'About 1s' : `About ${rounded}s`;
  return rounded === 1 ? '~1s left' : `~${rounded}s left`;
}

export function formatWaitMeta(progress: number, remainingMs: number): string {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  return `${pct}% · ${formatEta(remainingMs)}`;
}

type WaitTick = (progress: number, remainingMs: number) => void;

export function waitBeat(ms = 320, onTick?: WaitTick): Promise<void> {
  const duration = prefersReducedMotion() ? 0 : ms;
  if (duration <= 0) {
    onTick?.(100, 0);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const start = performance.now();
    const tick = () => {
      const elapsed = performance.now() - start;
      const remaining = Math.max(0, duration - elapsed);
      const progress = Math.min(100, (elapsed / duration) * 100);
      onTick?.(progress, remaining);
      if (elapsed >= duration) {
        onTick?.(100, 0);
        resolve();
        return;
      }
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  });
}

export function useBusyAction(defaultMs = 360) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [remainingMs, setRemainingMs] = useState(0);
  const lock = useRef(false);

  const run = useCallback(
    async <T,>(action: () => T | Promise<T>, ms = defaultMs): Promise<T | undefined> => {
      if (lock.current) return undefined;
      lock.current = true;
      const duration = prefersReducedMotion() ? 0 : ms;
      setBusy(true);
      setProgress(duration === 0 ? 100 : 0);
      setRemainingMs(duration);
      try {
        await waitBeat(ms, (pct, remaining) => {
          setProgress(pct);
          setRemainingMs(remaining);
        });
        return await action();
      } finally {
        lock.current = false;
        setProgress(100);
        setRemainingMs(0);
        setBusy(false);
      }
    },
    [defaultMs],
  );

  return {
    busy,
    progress,
    remainingMs,
    etaLabel: formatEta(remainingMs),
    metaLabel: formatWaitMeta(progress, remainingMs),
    run,
  } as const;
}

export function useTimedProgress(active: boolean, durationMs: number) {
  const [progress, setProgress] = useState(0);
  const [remainingMs, setRemainingMs] = useState(durationMs);

  useEffect(() => {
    if (!active) {
      setProgress(0);
      setRemainingMs(durationMs);
      return;
    }
    const reduced = prefersReducedMotion();
    const duration = reduced ? 0 : durationMs;
    if (duration <= 0) {
      setProgress(100);
      setRemainingMs(0);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = () => {
      const elapsed = performance.now() - start;
      const remaining = Math.max(0, duration - elapsed);
      setProgress(Math.min(100, (elapsed / duration) * 100));
      setRemainingMs(remaining);
      if (elapsed < duration) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [active, durationMs]);

  return {
    progress,
    remainingMs,
    etaLabel: formatEta(remainingMs),
    metaLabel: formatWaitMeta(progress, remainingMs),
  } as const;
}
