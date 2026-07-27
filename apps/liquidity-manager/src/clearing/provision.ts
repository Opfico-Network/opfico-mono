import type { ClearingLedger, ClearanceStatus } from './model';
import type { NetworkProvider } from '../providers/types';
import type { RequestbookState } from '../requestbook/types';

export type EscrowCase = {
  id: string;
  requestId: string;
  market: string;
  stage: string;
  amount: number;
  tone: 'live' | 'watch' | 'ok' | 'info';
  ready: number;
  providerIds: string[];
  released: boolean;
};

export type SettlementCase = {
  id: string;
  label: string;
  requestId: string;
  counterparty: string;
  amount: number;
  status: 'Settled' | 'Clearing' | 'Held';
  providerIds: string[];
};

export type IncentiveCase = {
  id: string;
  program: string;
  campaign: string;
  amount: number;
  state: string;
  released: boolean;
  providerIds: string[];
};

export type ProviderClearanceProfile = {
  provider: NetworkProvider;
  owedUsd: number;
  heldUsd: number;
  paidUsd: number;
  fillQuality: number;
  clearance: ClearanceStatus;
  escrowIds: string[];
  settlementIds: string[];
  contributionPct: number;
  markets: string[];
};

function hashShare(id: string, n: number) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h + id.charCodeAt(i) * (i + 3)) % 997;
  return (h % Math.max(1, n)) / Math.max(1, n);
}

/** Stable subset of providers “on” a request for clearance attribution. */
export function providersOnRequest(
  providers: NetworkProvider[],
  requestId: string,
  countHint: number,
): NetworkProvider[] {
  if (providers.length === 0) return [];
  const eligible = providers.filter((p) => p.status !== 'banned');
  const pool = eligible.length ? eligible : providers;
  const want = Math.max(1, Math.min(pool.length, Math.max(2, Math.min(6, countHint || 3))));
  const scored = pool
    .map((p) => ({ p, score: hashShare(p.id + requestId, 100) + p.fillSharePct / 200 }))
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, want).map((s) => s.p);
}

export function buildEscrowCases(
  requestbook: RequestbookState,
  providers: NetworkProvider[],
  ledger: ClearingLedger,
): EscrowCase[] {
  const live = [
    ...requestbook.campaigns
      .filter((c) => c.status === 'open' || c.status === 'filling' || c.status === 'closed')
      .map((c) => {
        const on = providersOnRequest(providers, c.id, c.providersInterested);
        return {
          id: `ESC-${c.id.slice(-4).toUpperCase()}`,
          requestId: c.id,
          market: c.title,
          stage:
            c.fillPct >= 95
              ? 'Liquidity delivered'
              : c.fillPct >= 40
                ? 'Contract fulfillment'
                : 'Awaiting network fill',
          amount: Math.round(c.rewardPool + c.targetNotional * 0.08),
          tone: (c.fillPct >= 95
            ? 'ok'
            : c.fillPct < 25
              ? 'watch'
              : 'live') as EscrowCase['tone'],
          ready: Math.min(100, Math.max(12, Math.round(c.fillPct * 0.92 + 8))),
          providerIds: on.map((p) => p.id),
          released: false,
        };
      }),
    ...requestbook.broadcasts
      .filter(
        (b) =>
          b.published ||
          b.status === 'broadcast' ||
          b.status === 'partial' ||
          b.status === 'filled',
      )
      .map((b) => {
        const on = providersOnRequest(providers, b.id, b.providersInterested);
        return {
          id: `ESC-${b.id.slice(-4).toUpperCase()}`,
          requestId: b.id,
          market: b.market.title,
          stage:
            b.fillPct >= 95
              ? 'Liquidity delivered'
              : b.fillPct >= 35
                ? 'Contract fulfillment'
                : 'Awaiting deposit',
          amount: Math.round(b.budget + b.targetDepth * 0.05),
          tone: (b.fillPct >= 95
            ? 'ok'
            : b.fillPct < 20
              ? 'watch'
              : 'live') as EscrowCase['tone'],
          ready: Math.min(100, Math.max(10, Math.round(b.fillPct * 0.9 + 6))),
          providerIds: on.map((p) => p.id),
          released: false,
        };
      }),
  ].map((row) => ({
    ...row,
    released: ledger.releasedIds.includes(row.id),
  }));

  return live.slice(0, 8);
}

export function buildSettlementCases(
  requestbook: RequestbookState,
  providers: NetworkProvider[],
): SettlementCase[] {
  const rows = [
    ...requestbook.campaigns
      .filter((c) => c.fillPct >= 30)
      .map((c) => {
        const on = providersOnRequest(providers, c.id, c.providersInterested);
        return {
          id: `STL-${c.id.slice(-4).toUpperCase()}`,
          label: c.fillPct >= 95 ? 'Campaign close' : 'Provider payout batch',
          requestId: c.id,
          counterparty: on.length ? `${on.length} providers` : 'Network desk',
          amount: Math.round(c.rewardPool * (c.fillPct / 100)),
          status: (c.fillPct >= 95
            ? 'Settled'
            : c.fillPct >= 55
              ? 'Clearing'
              : 'Held') as SettlementCase['status'],
          providerIds: on.map((p) => p.id),
        };
      }),
    ...requestbook.broadcasts
      .filter((b) => b.fillPct >= 25)
      .map((b) => {
        const on = providersOnRequest(providers, b.id, b.providersInterested);
        return {
          id: `STL-${b.id.slice(-4).toUpperCase()}`,
          label: b.fillPct >= 95 ? 'Broadcast settled' : 'Incentive release batch',
          requestId: b.id,
          counterparty: b.market.category,
          amount: Math.round(b.budget * (b.fillPct / 100)),
          status: (b.fillPct >= 95
            ? 'Settled'
            : b.fillPct >= 50
              ? 'Clearing'
              : 'Held') as SettlementCase['status'],
          providerIds: on.map((p) => p.id),
        };
      }),
  ];
  return rows.slice(0, 8);
}

export function buildIncentiveCases(
  requestbook: RequestbookState,
  providers: NetworkProvider[],
  ledger: ClearingLedger,
): IncentiveCase[] {
  const rows = [
    ...requestbook.campaigns.map((c) => {
      const on = providersOnRequest(providers, c.id, c.providersInterested);
      const id = `INC-${c.id.slice(-3).toUpperCase()}`;
      return {
        id,
        program: 'Fill quality rebate',
        campaign: c.title.slice(0, 36),
        amount: Math.round(c.rewardPool * 0.12 * Math.max(0.2, c.fillPct / 100)),
        state: ledger.releasedIds.includes(id)
          ? 'Released'
          : c.fillPct >= 80
            ? 'Ready'
            : c.fillPct > 0
              ? 'Accruing'
              : 'Queued',
        released: ledger.releasedIds.includes(id),
        providerIds: on.map((p) => p.id),
      };
    }),
    ...requestbook.broadcasts.map((b) => {
      const on = providersOnRequest(providers, b.id, b.providersInterested);
      const id = `INC-${b.id.slice(-3).toUpperCase()}`;
      return {
        id,
        program: 'Depth commitment',
        campaign: b.title.slice(0, 36),
        amount: Math.round(b.budget * 0.18 * Math.max(0.15, b.fillPct / 100)),
        state: ledger.releasedIds.includes(id)
          ? 'Released'
          : b.fillPct >= 90
            ? 'Ready'
            : b.fillPct > 0
              ? 'Accruing'
              : 'Queued',
        released: ledger.releasedIds.includes(id),
        providerIds: on.map((p) => p.id),
      };
    }),
  ];
  return rows.slice(0, 8);
}

export function buildProviderClearance(
  providers: NetworkProvider[],
  escrows: EscrowCase[],
  settlements: SettlementCase[],
  ledger: ClearingLedger,
): ProviderClearanceProfile[] {
  const totalVol = providers.reduce((s, p) => s + p.volume24hUsd, 0) || 1;

  return providers
    .map((provider) => {
      const escrowIds = escrows
        .filter((e) => e.providerIds.includes(provider.id))
        .map((e) => e.id);
      const settlementIds = settlements
        .filter((s) => s.providerIds.includes(provider.id))
        .map((s) => s.id);
      const linkedEscrows = escrows.filter((e) => e.providerIds.includes(provider.id));
      const linkedSettlements = settlements.filter((s) =>
        s.providerIds.includes(provider.id),
      );

      const share =
        linkedEscrows.length > 0
          ? 1 / Math.max(1, linkedEscrows[0]?.providerIds.length ?? 3)
          : provider.fillSharePct / 100;

      const owedUsd = Math.round(
        linkedSettlements
          .filter((s) => s.status !== 'Settled')
          .reduce((sum, s) => sum + s.amount * share, 0) +
          linkedEscrows
            .filter((e) => !e.released && e.ready >= 70)
            .reduce((sum, e) => sum + e.amount * share * 0.35, 0),
      );

      const heldUsd = Math.round(
        linkedEscrows
          .filter((e) => !e.released)
          .reduce((sum, e) => sum + e.amount * share * 0.25, 0),
      );

      const paidUsd = ledger.providerPaid[provider.id] ?? 0;

      let clearance: ClearanceStatus = 'clear';
      if (provider.status === 'banned' || provider.status === 'paused') clearance = 'blocked';
      else if (provider.status === 'flagged' || provider.riskScore >= 75) clearance = 'held';
      else if (owedUsd > 0 && paidUsd < owedUsd * 0.9) clearance = 'pending';
      else if (paidUsd > 0 && owedUsd <= paidUsd) clearance = 'paid';

      const fillQuality = Math.max(
        8,
        Math.min(99, Math.round(100 - provider.riskScore * 0.55 + provider.fillSharePct * 0.2)),
      );

      const markets = [
        ...new Set(linkedEscrows.map((e) => e.market).slice(0, 4)),
      ];

      return {
        provider,
        owedUsd,
        heldUsd,
        paidUsd,
        fillQuality,
        clearance,
        escrowIds,
        settlementIds,
        contributionPct: Math.round((provider.volume24hUsd / totalVol) * 1000) / 10,
        markets,
      };
    })
    .sort((a, b) => {
      const rank = (c: ClearanceStatus) =>
        c === 'blocked' ? 0 : c === 'held' ? 1 : c === 'pending' ? 2 : c === 'paid' ? 4 : 3;
      return rank(a.clearance) - rank(b.clearance) || b.owedUsd - a.owedUsd;
    });
}

export function clearancePill(status: ClearanceStatus) {
  if (status === 'paid' || status === 'clear') return 'lm-pill--live';
  if (status === 'pending') return 'lm-pill--watch';
  if (status === 'held' || status === 'blocked') return 'lm-pill--danger';
  return 'lm-pill--draft';
}
