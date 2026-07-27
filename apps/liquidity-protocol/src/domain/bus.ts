import { createDemoBus, envelope, type DemoBus, type DemoEvent } from '@opfico/liquidity-domain';

let bus: DemoBus | null = null;

export function getProtocolBus(): DemoBus {
  if (!bus) bus = createDemoBus('protocol');
  return bus;
}

export function publishProtocol(event: DemoEvent) {
  getProtocolBus().publish(event);
}

export function makeEvent<T extends DemoEvent['type']>(
  type: T,
  payload: Extract<DemoEvent, { type: T }>['payload'],
): Extract<DemoEvent, { type: T }> {
  return envelope(type, 'protocol', payload) as unknown as Extract<DemoEvent, { type: T }>;
}
