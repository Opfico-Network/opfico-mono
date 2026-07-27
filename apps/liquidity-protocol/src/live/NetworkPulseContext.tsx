import { createContext, useContext, useMemo, type ReactNode } from 'react';
import {
  computeNetworkMetrics,
  networkTape,
  networkVolumeSeries,
  type NetworkMetrics,
  type NetworkTapeRow,
} from './networkPulse';
import { useLivePulse } from './useLivePulse';

type NetworkPulseValue = {
  tick: number;
  now: number;
  metrics: NetworkMetrics;
  tape: NetworkTapeRow[];
  volumeSpark: number[];
};

const NetworkPulseContext = createContext<NetworkPulseValue | null>(null);

/** Shared desk heartbeat — one clock so network figures stay in sync. */
export function NetworkPulseProvider({
  children,
  intervalMs = 3200,
}: {
  children: ReactNode;
  intervalMs?: number;
}) {
  const { tick, now } = useLivePulse(intervalMs);
  const value = useMemo<NetworkPulseValue>(() => {
    const metrics = computeNetworkMetrics(tick, now);
    return {
      tick,
      now,
      metrics,
      tape: networkTape(tick, 12),
      volumeSpark: networkVolumeSeries(tick),
    };
  }, [tick, now]);

  return (
    <NetworkPulseContext.Provider value={value}>{children}</NetworkPulseContext.Provider>
  );
}

export function useNetworkPulse(): NetworkPulseValue {
  const ctx = useContext(NetworkPulseContext);
  if (!ctx) {
    throw new Error('useNetworkPulse must be used within NetworkPulseProvider');
  }
  return ctx;
}

/** Soft fallback when a leaf mounts outside the provider (tests / isolated). */
export function useOptionalNetworkPulse(): NetworkPulseValue | null {
  return useContext(NetworkPulseContext);
}
