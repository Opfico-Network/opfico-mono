import { DEMO_BUS_CHANNEL, type DemoEvent } from './events';

type Handler = (event: DemoEvent) => void;

/**
 * Cross-origin demo bus (Manager :5173 ↔ Protocol :5174) via BroadcastChannel.
 * Safe no-op when BroadcastChannel is unavailable (SSR / old browsers).
 */
export function createDemoBus(source: 'manager' | 'protocol') {
  let channel: BroadcastChannel | null = null;
  const handlers = new Set<Handler>();

  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(DEMO_BUS_CHANNEL);
    channel.onmessage = (msg: MessageEvent<DemoEvent>) => {
      const data = msg.data;
      if (!data || data.v !== 1 || !data.type) return;
      handlers.forEach((h) => {
        try {
          h(data);
        } catch {
          /* ignore handler errors */
        }
      });
    };
  }

  return {
    source,
    publish(event: DemoEvent) {
      if (!channel) return;
      try {
        channel.postMessage(event);
      } catch {
        /* ignore */
      }
    },
    subscribe(handler: Handler) {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
    close() {
      handlers.clear();
      channel?.close();
      channel = null;
    },
  };
}

export type DemoBus = ReturnType<typeof createDemoBus>;
