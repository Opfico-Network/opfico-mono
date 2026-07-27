/** Event contract shapes — binary, categorical, scalar, range, neg-risk. */

import type {
  ContractType,
  MarketOutcomeSnapshot,
  MarketSnapshot,
  OutcomeDepthTarget,
  SideBias,
} from './types';

export const CONTRACT_TYPE_LABEL: Record<ContractType, string> = {
  binary: 'Binary',
  categorical: 'Categorical',
  scalar: 'Scalar',
  range: 'Range',
  neg_risk: 'Neg-risk',
};

export function formatContractType(type: ContractType | undefined): string {
  if (!type) return 'Binary';
  return CONTRACT_TYPE_LABEL[type] ?? type;
}

/** Infer contract type from outcome labels / tags / title heuristics. */
export function inferContractType(input: {
  outcomes?: Array<{ id: string; label: string }>;
  tags?: string[];
  title?: string;
  contractType?: ContractType;
}): ContractType {
  if (input.contractType) return input.contractType;
  const tags = (input.tags ?? []).map((t) => t.toLowerCase());
  if (tags.includes('neg_risk') || tags.includes('neg-risk')) return 'neg_risk';
  if (tags.includes('range')) return 'range';
  if (tags.includes('scalar')) return 'scalar';
  if (tags.includes('categorical') || tags.includes('multi')) return 'categorical';
  if (tags.includes('binary')) return 'binary';

  const outcomes = input.outcomes ?? [];
  const labels = outcomes.map((o) => o.label.toLowerCase());
  const title = (input.title ?? '').toLowerCase();

  if (outcomes.length >= 3) {
    const looksRange = labels.some((l) => /[-–]|to\s+\d|<\s*\d|>\s*\d|≤|≥/.test(l));
    if (looksRange || /band|bucket|bracket|range/.test(title)) return 'range';
    return 'categorical';
  }

  if (
    /≥|≤|above|below|prints|closes?\s+(week|above|below)|yield|ath|tvl|supply/.test(title) ||
    tags.includes('threshold')
  ) {
    return 'scalar';
  }

  if (
    outcomes.length === 2 &&
    labels.includes('yes') &&
    labels.includes('no')
  ) {
    return 'binary';
  }

  if (outcomes.length === 2) return 'binary';
  if (outcomes.length > 2) return 'categorical';
  return 'binary';
}

/** Default Yes/No answers for binary and threshold-scalar markets. */
export function binaryOutcomes(
  liquidityUsd = 0,
  yesPrice = 0.5,
): MarketOutcomeSnapshot[] {
  const yesLiq = Math.round(liquidityUsd * yesPrice);
  const noLiq = Math.max(0, liquidityUsd - yesLiq);
  return [
    {
      id: 'yes',
      tokenId: 'tok_yes',
      label: 'Yes',
      price: yesPrice,
      volume24h: 0,
      liquidityUsd: yesLiq,
      minDepthUsd: 0,
    },
    {
      id: 'no',
      tokenId: 'tok_no',
      label: 'No',
      price: Number((1 - yesPrice).toFixed(3)),
      volume24h: 0,
      liquidityUsd: noLiq,
      minDepthUsd: 0,
    },
  ];
}

/** Build outcome snapshots from answer labels (categorical / range). */
export function outcomesFromLabels(
  labels: string[],
  liquidityUsd = 0,
  prices?: number[],
): MarketOutcomeSnapshot[] {
  const n = Math.max(1, labels.length);
  const equal = 1 / n;
  const share = liquidityUsd / n;
  return labels.map((label, i) => {
    const id = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 24) || `out_${i}`;
    const price = prices?.[i] ?? equal;
    return {
      id,
      tokenId: `tok_${id}`,
      label,
      price: Number(price.toFixed(3)),
      volume24h: 0,
      liquidityUsd: Math.round(share),
      minDepthUsd: 0,
    };
  });
}

/** Allocate target depth across answers (equal, or yes/no bias when binary). */
export function outcomeDepthTargets(
  outcomes: MarketOutcomeSnapshot[],
  targetDepth: number,
  bias: SideBias = 'balanced',
): OutcomeDepthTarget[] {
  if (!outcomes.length) {
    return [
      { marketId: '', outcomeId: 'yes', label: 'Yes', minDepthUsd: Math.round(targetDepth / 2) },
      { marketId: '', outcomeId: 'no', label: 'No', minDepthUsd: Math.round(targetDepth / 2) },
    ];
  }

  const isBinaryPair =
    outcomes.length === 2 &&
    outcomes.some((o) => o.id === 'yes' || o.label.toLowerCase() === 'yes') &&
    outcomes.some((o) => o.id === 'no' || o.label.toLowerCase() === 'no');

  if (isBinaryPair) {
    const yes =
      outcomes.find((o) => o.id === 'yes' || o.label.toLowerCase() === 'yes') ?? outcomes[0];
    const no =
      outcomes.find((o) => o.id === 'no' || o.label.toLowerCase() === 'no') ?? outcomes[1];
    let yesShare = 0.5;
    if (bias === 'yes-heavy') yesShare = 0.65;
    if (bias === 'no-heavy') yesShare = 0.35;
    return [
      {
        marketId: '',
        outcomeId: yes.id,
        label: yes.label,
        minDepthUsd: Math.round(targetDepth * yesShare),
      },
      {
        marketId: '',
        outcomeId: no.id,
        label: no.label,
        minDepthUsd: Math.round(targetDepth * (1 - yesShare)),
      },
    ];
  }

  const each = Math.round(targetDepth / outcomes.length);
  return outcomes.map((o) => ({
    marketId: '',
    outcomeId: o.id,
    label: o.label,
    minDepthUsd: each,
  }));
}

export function attachMarketIds(
  floors: OutcomeDepthTarget[],
  marketId: string,
): OutcomeDepthTarget[] {
  return floors.map((f) => ({ ...f, marketId }));
}

/** Yes/No legacy floors derived from outcome depths (binary only). */
export function legacyYesNoFromOutcomes(floors: OutcomeDepthTarget[]): {
  minYesDepthUsd: number;
  minNoDepthUsd: number;
} {
  const yes = floors.find(
    (f) => f.outcomeId === 'yes' || f.label.toLowerCase() === 'yes',
  );
  const no = floors.find(
    (f) => f.outcomeId === 'no' || f.label.toLowerCase() === 'no',
  );
  if (yes && no) {
    return { minYesDepthUsd: yes.minDepthUsd, minNoDepthUsd: no.minDepthUsd };
  }
  const half = Math.round(
    floors.reduce((s, f) => s + f.minDepthUsd, 0) / Math.max(1, floors.length),
  );
  return { minYesDepthUsd: half, minNoDepthUsd: half };
}

export function ensureMarketOutcomes(market: MarketSnapshot): MarketOutcomeSnapshot[] {
  if (market.outcomes?.length) return market.outcomes;
  return binaryOutcomes(market.liquidityUsd ?? 0, 0.5);
}

export function marketContractType(market: MarketSnapshot): ContractType {
  return (
    market.contractType ??
    inferContractType({
      outcomes: market.outcomes,
      title: market.title,
    })
  );
}

/** Quote side label for blotter — prefer answer label over yes/no. */
export function quoteAnswerLabel(input: {
  side?: 'yes' | 'no' | 'both';
  outcomeId?: string;
  outcomeLabel?: string;
}): string {
  if (input.outcomeLabel) return input.outcomeLabel;
  if (input.side === 'both') return 'Multi / both';
  if (input.side === 'yes') return 'Yes';
  if (input.side === 'no') return 'No';
  if (input.outcomeId) return input.outcomeId;
  return '—';
}
