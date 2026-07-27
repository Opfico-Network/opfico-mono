import type { ProtocolRouter, RouterCapability } from './types';

const stdCaps = (extra: RouterCapability[] = []): RouterCapability[] => [
  {
    id: 'quote-relay',
    label: 'Quote relay',
    description: 'Post and amend quotes through connected venue ports.',
  },
  {
    id: 'fill-match',
    label: 'Fill matching',
    description: 'In-protocol execution when capital is committed on a live book.',
  },
  {
    id: 'telemetry',
    label: 'Live telemetry',
    description: 'Liquidity, efficiency, latency, and performance scored in realtime.',
  },
  {
    id: 'multi-port',
    label: 'Multi-port fan-out',
    description: 'Route the same commitment across connected exchange venues.',
  },
  ...extra,
];

/** Canonical Opfico router catalog — standard free, private locked until upgrade. */
export const SEED_ROUTERS: ProtocolRouter[] = [
  {
    id: 'router-standard',
    name: 'Opfico Standard Router',
    shortName: 'Standard',
    tier: 'standard',
    priceLabel: 'Free',
    latencyMs: 48,
    throughputTps: 120,
    regions: ['US', 'EU', 'APAC', 'Global'],
    status: 'active',
    notes: 'Default maker path. Port connects → Standard Router → venue books.',
    audience: 'Individual makers · desks getting started',
    capabilities: stdCaps([
      {
        id: 'sla-basic',
        label: 'Basic SLA',
        description: 'Shared capacity with fair-queue quote priority.',
      },
    ]),
  },
  {
    id: 'router-prime',
    name: 'Opfico Prime Router',
    shortName: 'Prime',
    tier: 'standard',
    priceLabel: 'Free · Rank Prime',
    latencyMs: 36,
    throughputTps: 240,
    regions: ['US', 'EU', 'Global'],
    status: 'available',
    notes: 'Unlocks at Prime rank — tighter queues, priority telemetry windows.',
    audience: 'Proven market makers',
    capabilities: stdCaps([
      {
        id: 'priority-queue',
        label: 'Priority queue',
        description: 'Elevated quote scheduling vs shared standard lane.',
      },
      {
        id: 'session-replay',
        label: 'Session replay',
        description: 'Rewind fill paths for efficiency coaching.',
      },
    ]),
  },
  {
    id: 'router-private-desk',
    name: 'Private Desk Router',
    shortName: 'Private Desk',
    tier: 'private',
    priceLabel: 'Account upgrade',
    latencyMs: 18,
    throughputTps: 800,
    regions: ['US', 'EU'],
    status: 'locked',
    upcoming: true,
    notes: 'Dedicated capacity for agency-grade desks. Upcoming with Liquidity Factory.',
    audience: 'HFT · prop · multi-trader agencies',
    capabilities: stdCaps([
      {
        id: 'colo-lane',
        label: 'Colocation lane',
        description: 'Sub-20ms pathing into linked venue ports.',
        locked: true,
      },
      {
        id: 'agent-seats',
        label: 'Agent seats',
        description: 'Multiple trader identities under one Factory account.',
        locked: true,
      },
    ]),
  },
  {
    id: 'router-private-quant',
    name: 'Private Quant Router',
    shortName: 'Quant',
    tier: 'private',
    priceLabel: 'Account upgrade',
    latencyMs: 14,
    throughputTps: 1_200,
    regions: ['US', 'Global'],
    status: 'locked',
    upcoming: true,
    notes: 'Signal packs, inventory skew automation, and batch RFQ. Upcoming.',
    audience: 'Quant · systematic liquidity',
    capabilities: [
      {
        id: 'signal-pack',
        label: 'Signal packs',
        description: 'Streaming fair-value and imbalance feeds into the blotter.',
        locked: true,
      },
      {
        id: 'auto-skew',
        label: 'Auto inventory skew',
        description: 'Rule-driven skew without manual quote rebuilds.',
        locked: true,
      },
      {
        id: 'batch-rfq',
        label: 'Batch RFQ',
        description: 'Respond to multi-market RFQs in one commit.',
        locked: true,
      },
      {
        id: 'telemetry',
        label: 'Live telemetry',
        description: 'Full performance surface with research exports.',
        locked: true,
      },
    ],
  },
  {
    id: 'router-private-fi',
    name: 'Institutional Rail Router',
    shortName: 'Institutional',
    tier: 'private',
    priceLabel: 'Account upgrade',
    latencyMs: 55,
    throughputTps: 400,
    regions: ['US', 'EU', 'APAC'],
    status: 'locked',
    upcoming: true,
    notes: 'FI settlement rails, credit limits, and supervised clearance. Upcoming.',
    audience: 'Banks · funds · regulated desks',
    capabilities: [
      {
        id: 'credit-limits',
        label: 'Credit limits',
        description: 'Per-counterparty notional caps with Clearing hold rules.',
        locked: true,
      },
      {
        id: 'fi-settlement',
        label: 'FI settlement',
        description: 'Institutional payout calendars and dual-control withdraw.',
        locked: true,
      },
      {
        id: 'audit-export',
        label: 'Audit export',
        description: 'Immutable execution logs for compliance packs.',
        locked: true,
      },
      {
        id: 'supervised-clear',
        label: 'Supervised clearance',
        description: 'Human-in-loop release for large claim batches.',
        locked: true,
      },
    ],
  },
];

export function seedRouters(activeId = 'router-standard'): ProtocolRouter[] {
  return SEED_ROUTERS.map((r) => ({
    ...r,
    status:
      r.tier === 'private' || r.upcoming
        ? 'locked'
        : r.id === activeId
          ? 'active'
          : r.id === 'router-prime'
            ? 'available'
            : r.status,
  }));
}

export function routerById(id: string) {
  return SEED_ROUTERS.find((r) => r.id === id);
}
