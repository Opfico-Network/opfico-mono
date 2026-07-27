import { useCallback, useEffect, useRef, useState } from 'react';

function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Human ETA for wait UIs — e.g. "~1s left", "About 2s". */
export function formatEta(ms: number, style: 'short' | 'about' = 'short'): string {
  const seconds = Math.max(0, ms) / 1000;
  if (seconds < 0.15) {
    return style === 'about' ? 'Almost done' : 'Done';
  }
  if (seconds < 1) {
    return style === 'about' ? 'Less than 1s' : '<1s left';
  }
  const rounded = Math.ceil(seconds);
  if (style === 'about') {
    return rounded === 1 ? 'About 1s' : `About ${rounded}s`;
  }
  return rounded === 1 ? '~1s left' : `~${rounded}s left`;
}

export function formatWaitMeta(progress: number, remainingMs: number): string {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  return `${pct}% · ${formatEta(remainingMs)}`;
}

type WaitTick = (progress: number, remainingMs: number) => void;

/** Wait for a short intentional beat with optional progress ticks. */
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

export type BusyWaitState = {
  busy: boolean;
  progress: number;
  remainingMs: number;
  etaLabel: string;
  metaLabel: string;
  totalMs: number;
};

/**
 * Run an action with busy UI feedback + live progress / ETA.
 * Prevents double-submit. Use for auth, publish, sync — not local toggles.
 */
export function useBusyAction(defaultMs = 360) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [remainingMs, setRemainingMs] = useState(0);
  const [totalMs, setTotalMs] = useState(defaultMs);
  const lock = useRef(false);

  const run = useCallback(
    async <T,>(action: () => T | Promise<T>, ms = defaultMs): Promise<T | undefined> => {
      if (lock.current) return undefined;
      lock.current = true;
      const duration = prefersReducedMotion() ? 0 : ms;
      setBusy(true);
      setTotalMs(duration || ms);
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

  const etaLabel = formatEta(remainingMs);
  const metaLabel = formatWaitMeta(progress, remainingMs);

  return {
    busy,
    progress,
    remainingMs,
    etaLabel,
    metaLabel,
    totalMs,
    run,
  } as const;
}

/** Drive progress + ETA for a known-duration wait (boot preloader, overlays). */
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

/** Multi-step staged loader for sync / hydrate sequences with ETA. */
export function useStagedLoader(
  stages: { label: string; detail?: string; atMs: number }[],
) {
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [remainingMs, setRemainingMs] = useState(0);
  const timers = useRef<number[]>([]);
  const raf = useRef(0);
  const startedAt = useRef(0);
  const totalMs = useRef(0);

  const clear = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    if (raf.current) window.cancelAnimationFrame(raf.current);
  }, []);

  const start = useCallback(() => {
    clear();
    setActive(true);
    setIndex(0);
    setProgress(0);
    const reduced = prefersReducedMotion();
    const total = stages[stages.length - 1]?.atMs ?? 800;
    totalMs.current = reduced ? 90 : total + 120;
    setRemainingMs(totalMs.current);
    startedAt.current = performance.now();

    const pulse = () => {
      const elapsed = performance.now() - startedAt.current;
      const remaining = Math.max(0, totalMs.current - elapsed);
      setRemainingMs(remaining);
      setProgress(Math.min(99, (elapsed / totalMs.current) * 100));
      if (elapsed < totalMs.current) {
        raf.current = window.requestAnimationFrame(pulse);
      }
    };
    raf.current = window.requestAnimationFrame(pulse);

    stages.forEach((stage, i) => {
      const at = reduced ? Math.min(40 * i, 80) : stage.atMs;
      const id = window.setTimeout(() => {
        setIndex(i);
      }, at);
      timers.current.push(id);
    });

    const doneAt = totalMs.current;
    const doneId = window.setTimeout(() => {
      setProgress(100);
      setRemainingMs(0);
      setActive(false);
    }, doneAt);
    timers.current.push(doneId);

    return doneAt;
  }, [clear, stages]);

  const stop = useCallback(() => {
    clear();
    setActive(false);
    setProgress(100);
    setRemainingMs(0);
  }, [clear]);

  const current = stages[Math.min(index, stages.length - 1)];

  return {
    active,
    index,
    progress,
    remainingMs,
    etaLabel: formatEta(remainingMs),
    metaLabel: formatWaitMeta(progress, remainingMs),
    label: current?.label ?? 'Loading',
    detail: current?.detail,
    start,
    stop,
  } as const;
}
