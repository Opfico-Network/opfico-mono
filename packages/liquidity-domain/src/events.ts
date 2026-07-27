import type {
  ClearanceStatus,
  ProtocolAllocation,
  ProtocolClearance,
  ProtocolOffer,
  ProtocolTrade,
} from './types';

export const DEMO_BUS_CHANNEL = 'opfico.liquidity.demo';

export type DemoEnvelope<T extends string, P> = {
  v: 1;
  type: T;
  at: string;
  source: 'manager' | 'protocol';
  payload: P;
};

export type OfferUpsertEvent = DemoEnvelope<'offer.upsert', { offer: ProtocolOffer }>;
export type OfferPauseEvent = DemoEnvelope<
  'offer.pause',
  { requestId: string; paused: boolean }
>;
export type OfferBatchEvent = DemoEnvelope<'offer.batch', { offers: ProtocolOffer[] }>;

export type AllocationAcceptEvent = DemoEnvelope<
  'allocation.accept',
  { allocation: ProtocolAllocation }
>;
export type AllocationReleaseEvent = DemoEnvelope<
  'allocation.release',
  { allocationId: string; offerId: string; providerId: string }
>;

export type TradeFillEvent = DemoEnvelope<'trade.fill', { trade: ProtocolTrade }>;

export type ClearanceUpdateEvent = DemoEnvelope<
  'clearance.update',
  { clearance: ProtocolClearance }
>;

export type ClaimRequestEvent = DemoEnvelope<
  'claim.request',
  {
    claimId: string;
    providerId: string;
    offerId: string;
    amountUsd: number;
    kind: 'incentive' | 'escrow_share';
  }
>;

export type ClaimPaidEvent = DemoEnvelope<
  'claim.paid',
  { claimId: string; providerId: string; amountUsd: number; clearance: ClearanceStatus }
>;

export type WithdrawRequestEvent = DemoEnvelope<
  'withdraw.request',
  { providerId: string; amountUsd: string; at: string }
>;

export type InterestBumpEvent = DemoEnvelope<
  'interest.bump',
  { requestId: string; providerId: string; delta: number }
>;

export type DemoEvent =
  | OfferUpsertEvent
  | OfferPauseEvent
  | OfferBatchEvent
  | AllocationAcceptEvent
  | AllocationReleaseEvent
  | TradeFillEvent
  | ClearanceUpdateEvent
  | ClaimRequestEvent
  | ClaimPaidEvent
  | WithdrawRequestEvent
  | InterestBumpEvent;

export function envelope<T extends DemoEvent['type'], P>(
  type: T,
  source: 'manager' | 'protocol',
  payload: P,
): DemoEnvelope<T, P> {
  return {
    v: 1,
    type,
    at: new Date().toISOString(),
    source,
    payload,
  };
}
