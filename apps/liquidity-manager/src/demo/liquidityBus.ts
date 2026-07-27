import {
  createDemoBus,
  envelope,
  projectRequestbook,
  type DemoBus,
  type DemoEvent,
  type ProtocolClearance,
  type ProtocolOffer,
} from '@opfico/liquidity-domain';
import type { RequestbookState } from '../requestbook/types';

let bus: DemoBus | null = null;

export function getManagerBus(): DemoBus {
  if (!bus) bus = createDemoBus('manager');
  return bus;
}

export function publishManager(event: DemoEvent) {
  getManagerBus().publish(event);
}

export function publishOfferBatch(state: RequestbookState) {
  const offers = projectRequestbook({
    campaigns: state.campaigns.map((c) => ({ ...c, kind: 'campaign' as const })),
    broadcasts: state.broadcasts.map((b) => ({ ...b, kind: 'broadcast' as const })),
  });
  publishManager(envelope('offer.batch', 'manager', { offers }));
  return offers;
}

export function publishOfferUpsert(offer: ProtocolOffer) {
  publishManager(envelope('offer.upsert', 'manager', { offer }));
}

export function publishClearance(clearance: ProtocolClearance) {
  publishManager(envelope('clearance.update', 'manager', { clearance }));
}

export function applyTradeFillToRequestbook(
  state: RequestbookState,
  requestId: string,
  fillPctDelta: number,
): RequestbookState {
  const now = new Date().toISOString();
  return {
    campaigns: state.campaigns.map((item) => {
      if (item.id !== requestId) return item;
      if (item.status !== 'open' && item.status !== 'filling') return item;
      const fillPct = Math.min(100, Number((item.fillPct + fillPctDelta).toFixed(1)));
      const status =
        fillPct >= item.kpi.successFillPct
          ? 'closed'
          : fillPct >= item.kpi.partialFillPct
            ? 'filling'
            : item.status;
      return { ...item, fillPct, status, updatedAt: now };
    }),
    broadcasts: state.broadcasts.map((item) => {
      if (item.id !== requestId) return item;
      if (!item.published || item.status === 'paused' || item.status === 'cancelled') return item;
      const fillPct = Math.min(100, Number((item.fillPct + fillPctDelta).toFixed(1)));
      const status =
        fillPct >= item.kpi.successFillPct
          ? 'filled'
          : fillPct >= item.kpi.partialFillPct
            ? 'partial'
            : 'broadcast';
      return { ...item, fillPct, status, updatedAt: now };
    }),
  };
}

export function bumpInterest(
  state: RequestbookState,
  requestId: string,
  delta: number,
): RequestbookState {
  if (requestId === '__sync__' || delta === 0) return state;
  const now = new Date().toISOString();
  return {
    campaigns: state.campaigns.map((item) =>
      item.id === requestId
        ? {
            ...item,
            providersInterested: Math.max(0, item.providersInterested + delta),
            updatedAt: now,
          }
        : item,
    ),
    broadcasts: state.broadcasts.map((item) =>
      item.id === requestId
        ? {
            ...item,
            providersInterested: Math.max(0, item.providersInterested + delta),
            updatedAt: now,
          }
        : item,
    ),
  };
}

/** Custom event so ClearingHouseView (own ledger state) can react to Protocol claims. */
export const LM_CLAIM_EVENT = 'opfico.lm.claim.request';
export const LM_WITHDRAW_EVENT = 'opfico.lm.withdraw.request';

export type ClaimRequestDetail = {
  claimId: string;
  providerId: string;
  offerId: string;
  amountUsd: number;
  kind: 'incentive' | 'escrow_share';
};
