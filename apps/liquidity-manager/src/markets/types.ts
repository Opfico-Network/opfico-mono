export type MarketStatus = 'open' | 'closed' | 'suspended';

export type ContractType =
  | 'binary'
  | 'categorical'
  | 'scalar'
  | 'range'
  | 'neg_risk';

export type MarketOutcome = {
  id: string;
  tokenId: string;
  label: string;
  /** Implied probability / last mid for this outcome (0–1). */
  price: number;
  volume24h: number;
  /** Liquidity currently on this answer (USD). */
  liquidityUsd?: number;
};

export type MarketResolution = {
  outcome: string;
  resolvedAt: string;
  status: 'final' | 'disputed' | 'pending';
  payout?: number;
} | null;

export type BookLevel = {
  price: number;
  size: number;
  orders: number;
};

export type MarketQuote = {
  bid: number;
  ask: number;
  mid: number;
  last: number;
  change24h: number;
  ts: string;
};

export type MarketOrderbook = {
  bids: BookLevel[];
  asks: BookLevel[];
  ts: string;
};

export type LastTrade = {
  price: number;
  size: number;
  side: 'buy' | 'sell';
  ts: string;
};

/** Full venue market synced through the workspace router. */
export type SyncedMarket = {
  id: string;
  slug: string;
  title: string;
  eventTitle: string;
  description: string;
  status: MarketStatus;
  conditionId: string;
  outcomes: MarketOutcome[];
  /** Event contract product — liquidity is answer-specific. Defaults inferred from outcomes/tags. */
  contractType?: ContractType;
  resolution: MarketResolution;
  quote: MarketQuote | null;
  orderbook: MarketOrderbook | null;
  lastTrade: LastTrade | null;
  routerId: string;
  routerName: string;
  category: string;
  subcategory: string;
  venue: string;
  tags: string[];
  endDate: string;
  createdAt: string;
  updatedAt: string;
  syncedAt: string;
  volume24h: number;
  volumeTotal: number;
  openInterest: number;
  liquidityUsd: number;
  tradeCount24h: number;
  feeBps: number;
  tickSize: number;
  minSize: number;
  oracle: string;
  resolutionSource: string;
};
