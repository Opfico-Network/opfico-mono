import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { StatusPushInput, StatusToast } from './types';

type StatusContextValue = {
  toasts: StatusToast[];
  push: (toast: StatusPushInput) => string;
  dismiss: (id: string) => void;
  clear: () => void;
};

const StatusContext = createContext<StatusContextValue | null>(null);

let toastSeq = 0;

function nextId() {
  toastSeq += 1;
  return `st-${Date.now()}-${toastSeq}`;
}

export function StatusProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<StatusToast[]>([]);
  const timers = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (input: StatusPushInput) => {
      const id = input.id ?? nextId();
      const toast: StatusToast = {
        id,
        tone: input.tone,
        title: input.title,
        detail: input.detail,
        items: input.items,
        progress: input.progress,
        remainingMs: input.remainingMs,
        durationMs: input.durationMs,
        actionLabel: input.actionLabel,
        onAction: input.onAction,
      };

      setToasts((current) => {
        const without = current.filter((item) => item.id !== id);
        return [...without, toast].slice(-4);
      });

      const existing = timers.current.get(id);
      if (existing) window.clearTimeout(existing);

      const duration =
        input.durationMs ??
        (input.tone === 'progress' ? 0 : input.tone === 'danger' ? 6500 : 4200);
      if (duration > 0) {
        const timer = window.setTimeout(() => dismiss(id), duration);
        timers.current.set(id, timer);
      }

      return id;
    },
    [dismiss],
  );

  const clear = useCallback(() => {
    for (const timer of timers.current.values()) {
      window.clearTimeout(timer);
    }
    timers.current.clear();
    setToasts([]);
  }, []);

  const value = useMemo(
    () => ({ toasts, push, dismiss, clear }),
    [toasts, push, dismiss, clear],
  );

  return <StatusContext.Provider value={value}>{children}</StatusContext.Provider>;
}

export function useStatus() {
  const ctx = useContext(StatusContext);
  if (!ctx) {
    throw new Error('useStatus must be used within StatusProvider');
  }
  return ctx;
}

/** Safe hook when provider may be absent (e.g. isolated views). */
export function useOptionalStatus() {
  return useContext(StatusContext);
}
