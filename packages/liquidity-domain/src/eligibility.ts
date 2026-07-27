import type { ProcurementPlan, ProtocolOffer, ProviderIdentity } from './types';

export function isOfferLive(offer: ProtocolOffer): boolean {
  if (!offer.live) return false;
  if (offer.kind === 'campaign' || offer.kind === 'mandate' || offer.kind === 'fund') {
    return offer.status === 'open' || offer.status === 'filling';
  }
  if (offer.kind === 'swap') {
    return offer.status === 'open' || offer.status === 'broadcast' || offer.status === 'partial';
  }
  return offer.status === 'broadcast' || offer.status === 'partial';
}

/** Whether a provisioner may see / commit to an offer. */
export function canProviderSeeOffer(
  offer: ProtocolOffer,
  provider: ProviderIdentity,
  connectedVenueIds?: Set<string> | string[],
): boolean {
  if (!isOfferLive(offer)) return false;
  const plan = offer.procurementPlan;
  if (plan.excludedProviderIds.includes(provider.id)) return false;
  if (provider.status === 'paused' || provider.status === 'banned') return false;
  if (provider.riskScore > plan.maxRiskScore) return false;

  if (connectedVenueIds) {
    const set =
      connectedVenueIds instanceof Set ? connectedVenueIds : new Set(connectedVenueIds);
    if (set.size > 0 && !set.has(offer.venueId)) return false;
  }

  switch (plan.mode) {
    case 'open-broadcast':
      return true;
    case 'directed':
      return plan.inviteProviderIds.length === 0 || plan.inviteProviderIds.includes(provider.id);
    case 'rfq':
      return (
        plan.inviteProviderIds.length === 0 || plan.inviteProviderIds.includes(provider.id)
      );
    case 'hybrid':
      return true;
    default:
      return true;
  }
}

export function isInvited(plan: ProcurementPlan, providerId: string): boolean {
  return plan.inviteProviderIds.includes(providerId);
}

export function formatUsd(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `$${(n / 1_000).toFixed(1)}k`;
  return `$${Math.round(n)}`;
}
