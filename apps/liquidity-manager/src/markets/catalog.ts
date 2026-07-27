import type { ConfiguredRouter } from '../pages/RouterHomeView';
import {
  inferContractType,
  type ContractType,
} from '@opfico/liquidity-domain';
import type {
  BookLevel,
  MarketOrderbook,
  MarketQuote,
  SyncedMarket,
} from './types';

type SeedMarket = Omit<SyncedMarket, 'routerId' | 'routerName' | 'syncedAt'>;

function annotateSeed(market: SeedMarket): SeedMarket {
  const contractType: ContractType =
    market.contractType ??
    inferContractType({
      outcomes: market.outcomes,
      tags: market.tags,
      title: market.title,
    });
  const priceSum = market.outcomes.reduce((s, o) => s + Math.max(0.01, o.price), 0);
  const outcomes = market.outcomes.map((o) => ({
    ...o,
    liquidityUsd:
      o.liquidityUsd ??
      Math.round(market.liquidityUsd * (Math.max(0.01, o.price) / priceSum)),
  }));
  return { ...market, contractType, outcomes };
}

function levels(
  mid: number,
  side: 'bid' | 'ask',
  depth = 6,
): BookLevel[] {
  const out: BookLevel[] = [];
  for (let i = 0; i < depth; i += 1) {
    const step = 0.01 * (i + (side === 'ask' ? 1 : 0));
    const price =
      side === 'bid'
        ? Number(Math.max(0.01, mid - 0.005 - step).toFixed(2))
        : Number(Math.min(0.99, mid + 0.005 + step).toFixed(2));
    const size = Math.round(800 + Math.random() * 4200 + i * 180);
    const orders = 1 + Math.floor(Math.random() * 7);
    out.push({ price, size, orders });
  }
  return out;
}

function book(mid: number, ts: string): MarketOrderbook {
  return { bids: levels(mid, 'bid'), asks: levels(mid, 'ask'), ts };
}

function quote(mid: number, change24h: number, ts: string): MarketQuote {
  const bid = Number(Math.max(0.01, mid - 0.01).toFixed(2));
  const ask = Number(Math.min(0.99, mid + 0.01).toFixed(2));
  return {
    bid,
    ask,
    mid: Number(((bid + ask) / 2).toFixed(3)),
    last: Number(mid.toFixed(2)),
    change24h,
    ts,
  };
}

const NOW = '2026-07-26T14:32:18Z';

export const SEED_MARKETS_RAW: SeedMarket[] = [
  {
    id: 'mkt_elec',
    slug: 'us-presidential-winner-2028',
    title: 'Will the Democratic nominee win the 2028 US presidential election?',
    eventTitle: 'US Presidential Election 2028',
    description:
      'Resolves YES if the Democratic Party nominee is certified as the winner of the November 2028 US presidential election. Uses AP / state certification consensus.',
    status: 'open',
    conditionId: '0x7a3c91e2f04b8d6c0a91e4b2c8f0d3a1',
    category: 'Politics',
    subcategory: 'US Elections',
    venue: 'Horizon CLOB',
    tags: ['election', 'us', 'binary', 'high-volume'],
    endDate: '2028-11-06T05:00:00Z',
    createdAt: '2025-11-12T16:00:00Z',
    updatedAt: NOW,
    contractType: 'binary',
    outcomes: [
      { id: 'yes', tokenId: 'tok_elec_yes_7a3c', label: 'Yes', price: 0.47, volume24h: 842_100, liquidityUsd: 1_024_600 },
      { id: 'no', tokenId: 'tok_elec_no_7a3c', label: 'No', price: 0.53, volume24h: 791_400, liquidityUsd: 1_155_400 },
    ],
    resolution: null,
    quote: quote(0.47, -0.018, NOW),
    orderbook: book(0.47, NOW),
    lastTrade: { price: 0.47, size: 2500, side: 'buy', ts: '2026-07-26T14:31:52Z' },
    volume24h: 1_633_500,
    volumeTotal: 48_210_000,
    openInterest: 12_450_000,
    liquidityUsd: 2_180_000,
    tradeCount24h: 4821,
    feeBps: 10,
    tickSize: 0.01,
    minSize: 10,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'Associated Press · state certifications',
  },
  {
    id: 'mkt_fed',
    slug: 'fed-holds-through-sep-2026',
    title: 'Will the Fed hold the federal funds rate through the September 2026 FOMC?',
    eventTitle: 'FOMC September 2026',
    description:
      'Resolves YES if the upper bound of the federal funds target range after the September 2026 FOMC meeting equals the upper bound in effect on July 1, 2026.',
    status: 'open',
    conditionId: '0x91bb2e0c44a0f8d17e3c6a90b1d2e5f4',
    category: 'Macro',
    subcategory: 'Central Banks',
    venue: 'Horizon CLOB',
    tags: ['fed', 'rates', 'fomc', 'macro', 'categorical'],
    endDate: '2026-09-17T18:00:00Z',
    createdAt: '2026-04-02T12:00:00Z',
    updatedAt: NOW,
    contractType: 'categorical',
    outcomes: [
      { id: 'hold', tokenId: 'tok_fed_hold', label: 'Hold', price: 0.62, volume24h: 512_200, liquidityUsd: 954_800 },
      { id: 'cut', tokenId: 'tok_fed_cut', label: 'Cut', price: 0.31, volume24h: 388_900, liquidityUsd: 477_400 },
      { id: 'hike', tokenId: 'tok_fed_hike', label: 'Hike', price: 0.07, volume24h: 64_100, liquidityUsd: 107_800 },
    ],
    resolution: null,
    quote: quote(0.62, 0.024, NOW),
    orderbook: book(0.62, NOW),
    lastTrade: { price: 0.63, size: 1800, side: 'sell', ts: '2026-07-26T14:30:11Z' },
    volume24h: 965_200,
    volumeTotal: 19_880_000,
    openInterest: 6_420_000,
    liquidityUsd: 1_540_000,
    tradeCount24h: 2910,
    feeBps: 8,
    tickSize: 0.01,
    minSize: 5,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'Federal Reserve FOMC statement',
  },
  {
    id: 'mkt_lok_range',
    slug: 'india-lok-sabha-bjp-seat-band',
    title: 'India Lok Sabha — BJP seat outcome band',
    eventTitle: 'India Lok Sabha — seat range',
    description:
      'Resolves to the bucket containing the BJP seat count certified after the next general election.',
    status: 'open',
    conditionId: '0x4f81c0a29d7e5b36a18c904e2f6d1b90',
    category: 'Politics',
    subcategory: 'Asia',
    venue: 'Horizon CLOB',
    tags: ['india', 'election', 'range', 'seats'],
    endDate: '2029-06-01T18:00:00Z',
    createdAt: '2026-02-14T10:00:00Z',
    updatedAt: NOW,
    contractType: 'range',
    outcomes: [
      { id: 'under_280', tokenId: 'tok_lok_u280', label: '<280', price: 0.22, volume24h: 84_200, liquidityUsd: 112_200 },
      { id: 'band_280_320', tokenId: 'tok_lok_280_320', label: '280–320', price: 0.51, volume24h: 196_400, liquidityUsd: 260_100 },
      { id: 'over_320', tokenId: 'tok_lok_o320', label: '>320', price: 0.27, volume24h: 102_800, liquidityUsd: 137_700 },
    ],
    resolution: null,
    quote: quote(0.51, 0.015, NOW),
    orderbook: book(0.51, NOW),
    lastTrade: { price: 0.52, size: 1400, side: 'buy', ts: '2026-07-26T14:18:22Z' },
    volume24h: 383_400,
    volumeTotal: 6_120_000,
    openInterest: 2_080_000,
    liquidityUsd: 510_000,
    tradeCount24h: 1180,
    feeBps: 10,
    tickSize: 0.01,
    minSize: 5,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'Election Commission of India',
  },
  {
    id: 'mkt_pres_neg',
    slug: 'us-2028-dem-nominee-field',
    title: 'US 2028 Democratic nominee — field (neg-risk)',
    eventTitle: 'US 2028 Democratic nomination',
    description:
      'Neg-risk multi: mutually exclusive nominee outcomes. Exactly one answer resolves YES; others resolve NO.',
    status: 'open',
    conditionId: '0x9a2e7c14b0d5f83e16a4c92b7e0f3d58',
    category: 'Politics',
    subcategory: 'US Elections',
    venue: 'Horizon CLOB',
    tags: ['election', 'us', 'neg_risk', 'multi'],
    endDate: '2028-08-01T05:00:00Z',
    createdAt: '2026-01-20T16:00:00Z',
    updatedAt: NOW,
    contractType: 'neg_risk',
    outcomes: [
      { id: 'whitmer', tokenId: 'tok_dem_whitmer', label: 'Whitmer', price: 0.28, volume24h: 412_000, liquidityUsd: 610_400 },
      { id: 'newsom', tokenId: 'tok_dem_newsom', label: 'Newsom', price: 0.24, volume24h: 356_200, liquidityUsd: 523_200 },
      { id: 'harris', tokenId: 'tok_dem_harris', label: 'Harris', price: 0.19, volume24h: 288_100, liquidityUsd: 414_200 },
      { id: 'other', tokenId: 'tok_dem_other', label: 'Other', price: 0.29, volume24h: 401_500, liquidityUsd: 632_200 },
    ],
    resolution: null,
    quote: quote(0.28, -0.012, NOW),
    orderbook: book(0.28, NOW),
    lastTrade: { price: 0.29, size: 3200, side: 'buy', ts: '2026-07-26T14:29:04Z' },
    volume24h: 1_457_800,
    volumeTotal: 22_400_000,
    openInterest: 8_960_000,
    liquidityUsd: 2_180_000,
    tradeCount24h: 4210,
    feeBps: 10,
    tickSize: 0.01,
    minSize: 5,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'AP / DNC certification',
  },
  {
    id: 'mkt_epl_title',
    slug: 'epl-2026-27-title-winner',
    title: 'EPL 2026/27 — title winner',
    eventTitle: 'Premier League 2026/27',
    description: 'Resolves to the club that finishes 1st in the 2026/27 Premier League table.',
    status: 'open',
    conditionId: '0x6c10e9a2b4d7f015c8a3e96f2b1d0475',
    category: 'Sports',
    subcategory: 'Soccer',
    venue: 'Horizon CLOB',
    tags: ['epl', 'soccer', 'categorical', 'multi'],
    endDate: '2027-05-24T18:00:00Z',
    createdAt: '2026-07-05T12:00:00Z',
    updatedAt: NOW,
    contractType: 'categorical',
    outcomes: [
      { id: 'city', tokenId: 'tok_epl_city', label: 'Man City', price: 0.34, volume24h: 210_400, liquidityUsd: 251_600 },
      { id: 'arsenal', tokenId: 'tok_epl_ars', label: 'Arsenal', price: 0.29, volume24h: 188_200, liquidityUsd: 214_600 },
      { id: 'liverpool', tokenId: 'tok_epl_liv', label: 'Liverpool', price: 0.22, volume24h: 142_800, liquidityUsd: 162_800 },
      { id: 'other', tokenId: 'tok_epl_other', label: 'Other', price: 0.15, volume24h: 96_400, liquidityUsd: 111_000 },
    ],
    resolution: null,
    quote: quote(0.34, 0.009, NOW),
    orderbook: book(0.34, NOW),
    lastTrade: { price: 0.34, size: 900, side: 'buy', ts: '2026-07-26T14:08:41Z' },
    volume24h: 637_800,
    volumeTotal: 9_420_000,
    openInterest: 3_180_000,
    liquidityUsd: 740_000,
    tradeCount24h: 1680,
    feeBps: 12,
    tickSize: 0.01,
    minSize: 5,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'Premier League official table',
  },
  {
    id: 'mkt_cpi',
    slug: 'us-cpi-above-3-aug-2026',
    title: 'Will US CPI YoY print above 3.0% for August 2026?',
    eventTitle: 'US CPI — August 2026 release',
    description:
      'Resolves YES if the BLS CPI-U all-items year-over-year percent change for August 2026 is strictly greater than 3.0%.',
    status: 'open',
    conditionId: '0xc2e91a77d0b5f3a18e4d6c09a2b7e1f0',
    category: 'Macro',
    subcategory: 'Inflation',
    venue: 'Horizon CLOB',
    tags: ['cpi', 'inflation', 'bls', 'scalar'],
    endDate: '2026-09-11T12:30:00Z',
    createdAt: '2026-06-15T09:00:00Z',
    updatedAt: NOW,
    contractType: 'scalar',
    outcomes: [
      { id: 'yes', tokenId: 'tok_cpi_yes', label: 'Yes', price: 0.38, volume24h: 274_500 },
      { id: 'no', tokenId: 'tok_cpi_no', label: 'No', price: 0.62, volume24h: 301_200 },
    ],
    resolution: null,
    quote: quote(0.38, 0.011, NOW),
    orderbook: book(0.38, NOW),
    lastTrade: { price: 0.39, size: 4200, side: 'buy', ts: '2026-07-26T14:28:44Z' },
    volume24h: 575_700,
    volumeTotal: 8_140_000,
    openInterest: 2_960_000,
    liquidityUsd: 890_000,
    tradeCount24h: 1644,
    feeBps: 10,
    tickSize: 0.01,
    minSize: 10,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'US Bureau of Labor Statistics',
  },
  {
    id: 'mkt_btc',
    slug: 'btc-above-120k-ye-2026',
    title: 'Will Bitcoin trade at or above $120,000 before Jan 1, 2027 UTC?',
    eventTitle: 'BTC year-end threshold',
    description:
      'Resolves YES if any Binance BTCUSDT 1-minute candle high is ≥ 120000 before 2027-01-01T00:00:00Z.',
    status: 'open',
    conditionId: '0xd81f0a33c4e29b71a06c5d82e9f4a1b3',
    category: 'Crypto',
    subcategory: 'BTC',
    venue: 'Horizon CLOB',
    tags: ['bitcoin', 'crypto', 'price', 'scalar'],
    endDate: '2027-01-01T00:00:00Z',
    createdAt: '2026-01-08T18:00:00Z',
    updatedAt: NOW,
    contractType: 'scalar',
    outcomes: [
      { id: 'yes', tokenId: 'tok_btc_yes', label: 'Yes', price: 0.41, volume24h: 1_120_400 },
      { id: 'no', tokenId: 'tok_btc_no', label: 'No', price: 0.59, volume24h: 980_600 },
    ],
    resolution: null,
    quote: quote(0.41, 0.032, NOW),
    orderbook: book(0.41, NOW),
    lastTrade: { price: 0.42, size: 9000, side: 'buy', ts: '2026-07-26T14:32:01Z' },
    volume24h: 2_101_000,
    volumeTotal: 61_500_000,
    openInterest: 14_200_000,
    liquidityUsd: 3_420_000,
    tradeCount24h: 8120,
    feeBps: 12,
    tickSize: 0.01,
    minSize: 1,
    oracle: 'Chainlink BTC/USD + Binance reference',
    resolutionSource: 'Binance BTCUSDT 1m OHLC',
  },
  {
    id: 'mkt_eth_etf',
    slug: 'eth-spot-etf-flows-positive-aug',
    title: 'Will US spot ETH ETF net flows be positive for the week ending Aug 1, 2026?',
    eventTitle: 'US Spot ETH ETF flows',
    description:
      'Resolves YES if aggregate reported net inflows across primary US spot ETH ETFs are > $0 for the week ending 2026-08-01.',
    status: 'open',
    conditionId: '0xa0c4e19b72d5f8e13c6a904b2d7e5f10',
    category: 'Crypto',
    subcategory: 'ETFs',
    venue: 'Horizon CLOB',
    tags: ['ethereum', 'etf', 'flows'],
    endDate: '2026-08-04T21:00:00Z',
    createdAt: '2026-07-10T14:00:00Z',
    updatedAt: NOW,
    outcomes: [
      { id: 'yes', tokenId: 'tok_eth_etf_yes', label: 'Yes', price: 0.56, volume24h: 188_400 },
      { id: 'no', tokenId: 'tok_eth_etf_no', label: 'No', price: 0.44, volume24h: 162_900 },
    ],
    resolution: null,
    quote: quote(0.56, -0.009, NOW),
    orderbook: book(0.56, NOW),
    lastTrade: { price: 0.55, size: 1200, side: 'sell', ts: '2026-07-26T14:25:33Z' },
    volume24h: 351_300,
    volumeTotal: 4_220_000,
    openInterest: 1_480_000,
    liquidityUsd: 610_000,
    tradeCount24h: 980,
    feeBps: 10,
    tickSize: 0.01,
    minSize: 10,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'Farside / issuer daily flow reports',
  },
  {
    id: 'mkt_nba',
    slug: 'nba-finals-2027-winner-west',
    title: 'Will a Western Conference team win the 2027 NBA Finals?',
    eventTitle: 'NBA Finals 2027',
    description:
      'Resolves YES if the NBA Finals champion for the 2026–27 season is a Western Conference franchise.',
    status: 'open',
    conditionId: '0xb19d3e80a5c2f741d06e9a83c4f2b1d0',
    category: 'Sports',
    subcategory: 'NBA',
    venue: 'Horizon CLOB',
    tags: ['nba', 'sports', 'finals', 'categorical'],
    endDate: '2027-06-30T06:00:00Z',
    createdAt: '2026-07-01T20:00:00Z',
    updatedAt: NOW,
    contractType: 'categorical',
    outcomes: [
      { id: 'west', tokenId: 'tok_nba_west', label: 'West', price: 0.58, volume24h: 96_400, liquidityUsd: 185_600 },
      { id: 'east', tokenId: 'tok_nba_east', label: 'East', price: 0.42, volume24h: 88_200, liquidityUsd: 134_400 },
    ],
    resolution: null,
    quote: quote(0.58, 0.006, NOW),
    orderbook: book(0.58, NOW),
    lastTrade: { price: 0.58, size: 600, side: 'buy', ts: '2026-07-26T14:12:09Z' },
    volume24h: 184_600,
    volumeTotal: 2_110_000,
    openInterest: 740_000,
    liquidityUsd: 320_000,
    tradeCount24h: 412,
    feeBps: 15,
    tickSize: 0.01,
    minSize: 5,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'NBA.com official finals result',
  },
  {
    id: 'mkt_ai_model',
    slug: 'frontier-model-mmlu-90-2026',
    title: 'Will a publicly available model score ≥ 90% on MMLU before Dec 31, 2026?',
    eventTitle: 'Frontier AI benchmarks 2026',
    description:
      'Resolves YES if a publicly documented, generally available model reports MMLU ≥ 90.0 on a standard 5-shot evaluation before year-end 2026.',
    status: 'open',
    conditionId: '0xe5a10c29b8d4f703a16c2e95d0f3b8a7',
    category: 'Tech',
    subcategory: 'AI',
    venue: 'Horizon CLOB',
    tags: ['ai', 'benchmarks', 'mmlu'],
    endDate: '2026-12-31T23:59:59Z',
    createdAt: '2026-03-20T11:00:00Z',
    updatedAt: NOW,
    outcomes: [
      { id: 'yes', tokenId: 'tok_mmlu_yes', label: 'Yes', price: 0.29, volume24h: 142_800 },
      { id: 'no', tokenId: 'tok_mmlu_no', label: 'No', price: 0.71, volume24h: 168_500 },
    ],
    resolution: null,
    quote: quote(0.29, -0.014, NOW),
    orderbook: book(0.29, NOW),
    lastTrade: { price: 0.28, size: 3500, side: 'sell', ts: '2026-07-26T13:58:22Z' },
    volume24h: 311_300,
    volumeTotal: 5_670_000,
    openInterest: 1_920_000,
    liquidityUsd: 540_000,
    tradeCount24h: 760,
    feeBps: 10,
    tickSize: 0.01,
    minSize: 10,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'Papers with Code / vendor technical reports',
  },
  {
    id: 'mkt_oil',
    slug: 'wti-above-90-q4-2026',
    title: 'Will WTI crude settle at or above $90 before Oct 1, 2026?',
    eventTitle: 'WTI crude — Q3/Q4 2026',
    description:
      'Resolves YES if CME WTI front-month futures daily settlement is ≥ 90.00 USD any trading day before 2026-10-01.',
    status: 'open',
    conditionId: '0xf02c8a41d7e6b915c3a0e28f4d1b9c76',
    category: 'Commodities',
    subcategory: 'Energy',
    venue: 'Horizon CLOB',
    tags: ['oil', 'wti', 'commodities', 'scalar'],
    endDate: '2026-10-01T20:00:00Z',
    createdAt: '2026-05-05T15:30:00Z',
    updatedAt: NOW,
    contractType: 'scalar',
    outcomes: [
      { id: 'yes', tokenId: 'tok_wti_yes', label: 'Yes', price: 0.34, volume24h: 210_400 },
      { id: 'no', tokenId: 'tok_wti_no', label: 'No', price: 0.66, volume24h: 246_800 },
    ],
    resolution: null,
    quote: quote(0.34, 0.008, NOW),
    orderbook: book(0.34, NOW),
    lastTrade: { price: 0.34, size: 2100, side: 'buy', ts: '2026-07-26T14:05:17Z' },
    volume24h: 457_200,
    volumeTotal: 7_330_000,
    openInterest: 2_410_000,
    liquidityUsd: 710_000,
    tradeCount24h: 1102,
    feeBps: 10,
    tickSize: 0.01,
    minSize: 10,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'CME WTI daily settlement',
  },
  {
    id: 'mkt_solana_halt',
    slug: 'solana-liveness-incident-aug',
    title: 'Will Solana experience a > 4h finality halt in August 2026?',
    eventTitle: 'Solana network reliability — Aug 2026',
    description:
      'Resolves YES if a documented Solana mainnet incident causes transaction finality halt lasting more than 4 consecutive hours in August 2026.',
    status: 'suspended',
    conditionId: '0x11ae9c50d2b8f647e03d1c92a5f6b4e8',
    category: 'Crypto',
    subcategory: 'Infrastructure',
    venue: 'Horizon CLOB',
    tags: ['solana', 'outage', 'infra'],
    endDate: '2026-09-01T00:00:00Z',
    createdAt: '2026-07-20T10:00:00Z',
    updatedAt: '2026-07-26T09:12:00Z',
    outcomes: [
      { id: 'yes', tokenId: 'tok_sol_halt_yes', label: 'Yes', price: 0.12, volume24h: 42_100 },
      { id: 'no', tokenId: 'tok_sol_halt_no', label: 'No', price: 0.88, volume24h: 51_800 },
    ],
    resolution: null,
    quote: null,
    orderbook: null,
    lastTrade: { price: 0.13, size: 800, side: 'sell', ts: '2026-07-26T09:10:44Z' },
    volume24h: 93_900,
    volumeTotal: 1_020_000,
    openInterest: 380_000,
    liquidityUsd: 0,
    tradeCount24h: 210,
    feeBps: 12,
    tickSize: 0.01,
    minSize: 10,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'Solana status + block explorer attestation',
  },
  {
    id: 'mkt_oscars',
    slug: 'oscars-2026-best-picture',
    title: 'Best Picture winner — 98th Academy Awards',
    eventTitle: 'Academy Awards 2026',
    description:
      'Market resolved to the officially announced Best Picture winner at the 98th Academy Awards.',
    status: 'closed',
    conditionId: '0x55cd1a90e3f7b284c06d2a19e8f0b3d2',
    category: 'Culture',
    subcategory: 'Awards',
    venue: 'Horizon CLOB',
    tags: ['oscars', 'awards', 'resolved', 'categorical'],
    endDate: '2026-03-03T05:30:00Z',
    createdAt: '2025-12-01T12:00:00Z',
    updatedAt: '2026-03-03T05:42:00Z',
    contractType: 'categorical',
    outcomes: [
      { id: 'anora', tokenId: 'tok_osc_anora', label: 'Anora', price: 1, volume24h: 0 },
      { id: 'brutalist', tokenId: 'tok_osc_bru', label: 'The Brutalist', price: 0, volume24h: 0 },
      { id: 'other', tokenId: 'tok_osc_other', label: 'Other', price: 0, volume24h: 0 },
    ],
    resolution: {
      outcome: 'anora',
      resolvedAt: '2026-03-03T05:18:00Z',
      status: 'final',
      payout: 1,
    },
    quote: null,
    orderbook: null,
    lastTrade: { price: 0.91, size: 1500, side: 'buy', ts: '2026-03-03T04:55:12Z' },
    volume24h: 0,
    volumeTotal: 9_840_000,
    openInterest: 0,
    liquidityUsd: 0,
    tradeCount24h: 0,
    feeBps: 10,
    tickSize: 0.01,
    minSize: 5,
    oracle: 'UMA Optimistic Oracle',
    resolutionSource: 'Academy of Motion Picture Arts and Sciences',
  },
];

export const SEED_MARKETS: SeedMarket[] = SEED_MARKETS_RAW.map(annotateSeed);

/** Bump when seed universe changes so desks re-pull catalog on load. */
export const MARKET_CATALOG_REVISION = 3;

export function syncMarketsFromRouters(routers: ConfiguredRouter[]): SyncedMarket[] {
  const liveRouters = routers.filter((item) => item.status === 'live');
  if (liveRouters.length === 0) return [];

  const syncedAt = new Date().toISOString();
  return liveRouters.flatMap((router, routerIndex) =>
    SEED_MARKETS.map((market) => ({
      ...market,
      id: routerIndex === 0 ? market.id : `${market.id}_r${routerIndex}`,
      conditionId:
        routerIndex === 0 ? market.conditionId : `${market.conditionId}_${routerIndex}`,
      routerId: router.id,
      routerName: router.name,
      venue: market.venue || router.exchangeType || 'Venue CLOB',
      syncedAt,
      quote: market.quote
        ? {
            ...market.quote,
            bid: Number((market.quote.bid + routerIndex * 0.005).toFixed(2)),
            ask: Number((market.quote.ask + routerIndex * 0.005).toFixed(2)),
            mid: Number((market.quote.mid + routerIndex * 0.005).toFixed(3)),
            last: Number((market.quote.last + routerIndex * 0.005).toFixed(2)),
            ts: syncedAt,
          }
        : null,
      orderbook: market.orderbook
        ? {
            ...market.orderbook,
            ts: syncedAt,
          }
        : null,
    })),
  );
}

/** Simulate a live ticker tick — small quote / book / volume drift for open markets. */
export function tickMarkets(markets: SyncedMarket[]): SyncedMarket[] {
  const ts = new Date().toISOString();
  return markets.map((market) => {
    if (market.status !== 'open' || !market.quote || !market.orderbook) return market;

    const drift = (Math.random() - 0.5) * 0.02;
    const last = Number(
      Math.min(0.98, Math.max(0.02, market.quote.last + drift)).toFixed(2),
    );
    const bid = Number(Math.max(0.01, last - 0.01).toFixed(2));
    const ask = Number(Math.min(0.99, last + 0.01).toFixed(2));
    const mid = Number(((bid + ask) / 2).toFixed(3));
    const sizeJitter = () => Math.round((Math.random() - 0.4) * 220);

    const nextBook: MarketOrderbook = {
      ts,
      bids: market.orderbook.bids.map((level, index) => ({
        price: Number(Math.max(0.01, bid - index * 0.01).toFixed(2)),
        size: Math.max(50, level.size + sizeJitter()),
        orders: Math.max(1, level.orders + (Math.random() > 0.7 ? 1 : 0)),
      })),
      asks: market.orderbook.asks.map((level, index) => ({
        price: Number(Math.min(0.99, ask + index * 0.01).toFixed(2)),
        size: Math.max(50, level.size + sizeJitter()),
        orders: Math.max(1, level.orders + (Math.random() > 0.7 ? 1 : 0)),
      })),
    };

    const tradeSize = Math.round(200 + Math.random() * 4000);
    const side = Math.random() > 0.5 ? 'buy' : 'sell';
    const n = market.outcomes.length;
    const primaryShare = n <= 1 ? 1 : Math.max(0.08, Math.min(0.92, last));
    const restShare = n <= 1 ? 0 : (1 - primaryShare) / (n - 1);

    return {
      ...market,
      quote: {
        ...market.quote,
        bid,
        ask,
        mid,
        last,
        change24h: Number((market.quote.change24h + drift * 0.15).toFixed(3)),
        ts,
      },
      orderbook: nextBook,
      lastTrade: {
        price: last,
        size: tradeSize,
        side,
        ts,
      },
      volume24h: market.volume24h + tradeSize,
      tradeCount24h: market.tradeCount24h + 1,
      liquidityUsd: Math.max(
        0,
        market.liquidityUsd + Math.round((Math.random() - 0.45) * 12000),
      ),
      updatedAt: ts,
      syncedAt: ts,
      outcomes: market.outcomes.map((outcome, index) => {
        const price =
          index === 0
            ? Number(primaryShare.toFixed(2))
            : Number(Math.max(0.01, restShare).toFixed(2));
        const volAdd = Math.round(tradeSize * (index === 0 ? 0.55 : 0.45 / Math.max(1, n - 1)));
        const liqBase = outcome.liquidityUsd ?? Math.round(market.liquidityUsd / Math.max(1, n));
        return {
          ...outcome,
          price,
          volume24h: outcome.volume24h + volAdd,
          liquidityUsd: Math.max(
            0,
            liqBase + Math.round((Math.random() - 0.45) * 4000),
          ),
        };
      }),
    };
  });
}

export function formatUsdCompact(value: number) {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(0)}`;
}

export function formatPct(value: number) {
  const sign = value > 0 ? '+' : '';
  return `${sign}${(value * 100).toFixed(1)}%`;
}
