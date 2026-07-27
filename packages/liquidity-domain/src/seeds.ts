import type {
  ContractType,
  MarketSnapshot,
  ProcurementMode,
  ProtocolOffer,
  ProviderIdentity,
  SideBias,
} from './types';
import {
  attachMarketIds,
  binaryOutcomes,
  inferContractType,
  legacyYesNoFromOutcomes,
  outcomeDepthTargets,
  outcomesFromLabels,
} from './contracts';
import {
  type MakerPathway,
  procurementForPathway,
} from './pathways';
import { SEED_VENUES } from './venues';

const now = () => new Date().toISOString();

function basePlan(mode: ProcurementMode = 'hybrid', invites: string[] = []) {
  return {
    mode,
    rfqDeadlineHours: mode === 'rfq' ? 12 : 24,
    directedReservePct: 25,
    inviteProviderIds: invites,
    excludedProviderIds: [] as string[],
    maxRiskScore: 80,
    minProviders: 2,
  };
}

function baseKpi(objective: ProtocolOffer['kpi']['objective'] = 'depth') {
  return {
    objective,
    primaryMetric:
      objective === 'spread'
        ? 'Spread compress'
        : objective === 'volume'
          ? '24h volume'
          : objective === 'coverage'
            ? 'Book coverage'
            : 'Depth fill',
    successFillPct: 80,
    partialFillPct: 35,
    measurementHours: objective === 'volume' ? 48 : 72,
  };
}

function baseRules(spread = 40) {
  return {
    maxSpreadBps: spread,
    minQuoteSize: 500 + (spread > 40 ? 250 : 0),
    maxCancelRatePct: 35,
    inventorySkewPct: 25,
  };
}

function baseIncentives(pool: number) {
  return {
    poolUsd: pool,
    schedule: pool > 15_000 ? ('milestone' as const) : ('continuous' as const),
    depthRebateBps: 10 + Math.round(pool / 4000),
    spreadRebateBps: 6 + Math.round(pool / 6000),
    fillQualityBps: 5,
    clawbackOnBreach: true,
  };
}

/** Demo provider bound to LiquidityProvider.eth wallet session. */
export const DEMO_PROVIDER: ProviderIdentity = {
  id: 'prov-horizon-lp',
  name: 'Horizon LP Desk',
  region: 'EU',
  desk: 'Core MM',
  riskScore: 22,
  status: 'active',
};

export const DEMO_PROVIDER_ALT: ProviderIdentity = {
  id: 'prov-apex-mm',
  name: 'Apex Market Making',
  region: 'US',
  desk: 'Crypto',
  riskScore: 38,
  status: 'active',
};

type MarketDef = {
  slug: string;
  title: string;
  category: string;
  subcategory: string;
  liq: number;
  vol: number;
  spread: number;
  imb: number;
  contractType?: ContractType;
  /** Answer labels for categorical / range markets. */
  answers?: string[];
  scalar?: { unit: string; strike?: number; lowerBound?: number; upperBound?: number };
  rangeBuckets?: Array<{ label: string; min: number; max: number }>;
  /** Unit label for range buckets (defaults to seats). */
  rangeUnit?: string;
};

/** Extensive market universe — applied per venue that lists the category. */
const MARKET_UNIVERSE: MarketDef[] = [
  // Politics
  { slug: 'us-pres-2028', title: 'US 2028 — Democratic nominee wins', category: 'Politics', subcategory: 'US Elections', liq: 2_180_000, vol: 1_633_000, spread: 2.1, imb: 8, contractType: 'binary' },
  { slug: 'us-senate-flip', title: 'US Senate majority flips in midterms', category: 'Politics', subcategory: 'US Congress', liq: 890_000, vol: 410_000, spread: 3.4, imb: -12, contractType: 'binary' },
  { slug: 'uk-ge-next', title: 'UK next GE — Labour retains majority', category: 'Politics', subcategory: 'UK', liq: 620_000, vol: 280_000, spread: 2.8, imb: 5, contractType: 'binary' },
  { slug: 'eu-parl-seat', title: 'EU Parliament — Greens gain ≥20 seats', category: 'Politics', subcategory: 'EU', liq: 340_000, vol: 120_000, spread: 4.2, imb: -6, contractType: 'scalar', scalar: { unit: 'seats', strike: 20 } },
  { slug: 'india-lok', title: 'India Lok Sabha — BJP seat band 280–320', category: 'Politics', subcategory: 'Asia', liq: 510_000, vol: 190_000, spread: 3.9, imb: 14, contractType: 'range', rangeBuckets: [
    { label: '<280', min: 0, max: 279 },
    { label: '280–320', min: 280, max: 320 },
    { label: '>320', min: 321, max: 543 },
  ]},
  { slug: 'us-dem-nominee', title: 'US 2028 Democratic nominee — field', category: 'Politics', subcategory: 'US Elections', liq: 2_180_000, vol: 1_450_000, spread: 2.0, imb: 6, contractType: 'neg_risk', answers: ['Whitmer', 'Newsom', 'Harris', 'Other'] },
  // Macro
  { slug: 'fed-june-hold', title: 'Fed Funds — June decision', category: 'Macro', subcategory: 'Central Banks', liq: 1_420_000, vol: 880_000, spread: 1.8, imb: -4, contractType: 'categorical', answers: ['Hold', 'Cut', 'Hike'] },
  { slug: 'ecb-cut', title: 'ECB cuts 25bps before Sept', category: 'Macro', subcategory: 'Central Banks', liq: 760_000, vol: 390_000, spread: 2.4, imb: 9, contractType: 'binary' },
  { slug: 'cpi-print', title: 'US CPI YoY prints ≤2.5% next release', category: 'Macro', subcategory: 'Inflation', liq: 980_000, vol: 520_000, spread: 2.6, imb: -11, contractType: 'scalar', scalar: { unit: '% YoY', strike: 2.5, upperBound: 2.5 } },
  { slug: 'cpi-band', title: 'US CPI YoY — next print band', category: 'Macro', subcategory: 'Inflation', liq: 720_000, vol: 310_000, spread: 2.9, imb: -4, contractType: 'range', rangeUnit: '% YoY', rangeBuckets: [
    { label: '<2.0%', min: 0, max: 1.99 },
    { label: '2.0–2.5%', min: 2.0, max: 2.5 },
    { label: '2.5–3.0%', min: 2.5, max: 3.0 },
    { label: '>3.0%', min: 3.01, max: 20 },
  ]},
  { slug: 'nfp-beat', title: 'NFP beats consensus by ≥50k', category: 'Macro', subcategory: 'Labor', liq: 540_000, vol: 260_000, spread: 3.1, imb: 7, contractType: 'scalar', scalar: { unit: 'jobs', strike: 50_000 } },
  { slug: 'ust-10y', title: 'US 10Y yield closes week above 4.25%', category: 'Macro', subcategory: 'Rates', liq: 670_000, vol: 310_000, spread: 2.9, imb: -3, contractType: 'scalar', scalar: { unit: '%', strike: 4.25 } },
  { slug: 'recession-12m', title: 'US recession declared within 12 months', category: 'Macro', subcategory: 'Growth', liq: 1_100_000, vol: 640_000, spread: 3.5, imb: 16, contractType: 'binary' },
  // Crypto
  { slug: 'btc-100k', title: 'BTC ≥ $100k before year-end', category: 'Crypto', subcategory: 'BTC', liq: 2_400_000, vol: 1_900_000, spread: 1.6, imb: 11, contractType: 'scalar', scalar: { unit: 'USD', strike: 100_000 } },
  { slug: 'eth-etf-flow', title: 'ETH ETF net inflow positive for 5 days', category: 'Crypto', subcategory: 'ETFs', liq: 820_000, vol: 470_000, spread: 2.7, imb: -8, contractType: 'binary' },
  { slug: 'sol-ath', title: 'SOL prints new ATH this quarter', category: 'Crypto', subcategory: 'Alts', liq: 610_000, vol: 350_000, spread: 3.3, imb: 19, contractType: 'binary' },
  { slug: 'stablecoin-supply', title: 'USDT+USDC supply ≥ $220B', category: 'Crypto', subcategory: 'Infrastructure', liq: 390_000, vol: 140_000, spread: 4.0, imb: 2, contractType: 'scalar', scalar: { unit: 'USD bn', strike: 220 } },
  { slug: 'l2-tvl', title: 'Ethereum L2 TVL ≥ $60B', category: 'Crypto', subcategory: 'Infrastructure', liq: 480_000, vol: 210_000, spread: 3.6, imb: -5, contractType: 'scalar', scalar: { unit: 'USD bn', strike: 60 } },
  // Sports
  { slug: 'nba-finals', title: 'NBA Finals — conference winner', category: 'Sports', subcategory: 'NBA', liq: 1_050_000, vol: 720_000, spread: 2.2, imb: 13, contractType: 'categorical', answers: ['West', 'East'] },
  { slug: 'epl-winner', title: 'EPL title — club winner', category: 'Sports', subcategory: 'Soccer', liq: 740_000, vol: 430_000, spread: 2.5, imb: 4, contractType: 'categorical', answers: ['Man City', 'Arsenal', 'Liverpool', 'Other'] },
  { slug: 'nfl-superbowl', title: 'Super Bowl — AFC champion wins', category: 'Sports', subcategory: 'NFL', liq: 1_280_000, vol: 910_000, spread: 2.0, imb: -7, contractType: 'binary' },
  { slug: 'epl-title', title: 'EPL title — current leader holds', category: 'Sports', subcategory: 'Soccer', liq: 740_000, vol: 430_000, spread: 2.5, imb: 4, contractType: 'binary' },
  { slug: 'f1-wdc', title: 'F1 WDC — championship leader after round 12', category: 'Sports', subcategory: 'Motorsport', liq: 420_000, vol: 180_000, spread: 3.8, imb: -14, contractType: 'binary' },
  { slug: 'ucl-final', title: 'UCL Final — English club wins', category: 'Sports', subcategory: 'Soccer', liq: 860_000, vol: 510_000, spread: 2.9, imb: 6, contractType: 'binary' },
  // Tech
  { slug: 'ai-model-release', title: 'Frontier AI model public release this quarter', category: 'Tech', subcategory: 'AI', liq: 690_000, vol: 340_000, spread: 3.2, imb: 10, contractType: 'binary' },
  { slug: 'nvda-earn', title: 'NVDA earnings beat revenue consensus', category: 'Tech', subcategory: 'Earnings', liq: 1_150_000, vol: 780_000, spread: 2.3, imb: -9, contractType: 'binary' },
  { slug: 'apple-vr', title: 'Apple ships next headset SKU this year', category: 'Tech', subcategory: 'Hardware', liq: 310_000, vol: 95_000, spread: 4.5, imb: 1, contractType: 'binary' },
  { slug: 'chip-export', title: 'US expands AI chip export controls', category: 'Tech', subcategory: 'Policy', liq: 450_000, vol: 170_000, spread: 3.7, imb: 15, contractType: 'binary' },
  // Commodities
  { slug: 'wti-80', title: 'WTI settles week ≥ $80', category: 'Commodities', subcategory: 'Energy', liq: 720_000, vol: 390_000, spread: 2.8, imb: -2, contractType: 'scalar', scalar: { unit: 'USD', strike: 80 } },
  { slug: 'gold-2400', title: 'Gold spot ≥ $2,400/oz', category: 'Commodities', subcategory: 'Metals', liq: 580_000, vol: 250_000, spread: 3.0, imb: 8, contractType: 'scalar', scalar: { unit: 'USD/oz', strike: 2400 } },
  { slug: 'natgas-spike', title: 'Henry Hub ≥ $4.50 within 30 days', category: 'Commodities', subcategory: 'Energy', liq: 360_000, vol: 130_000, spread: 4.1, imb: -17, contractType: 'scalar', scalar: { unit: 'USD', strike: 4.5 } },
  { slug: 'copper-rally', title: 'Copper LME ≥ $10,000/t', category: 'Commodities', subcategory: 'Metals', liq: 290_000, vol: 88_000, spread: 4.4, imb: 3, contractType: 'scalar', scalar: { unit: 'USD/t', strike: 10_000 } },
  // Culture / Entertainment
  { slug: 'oscars-bp', title: 'Oscars Best Picture — nominees', category: 'Culture', subcategory: 'Awards', liq: 410_000, vol: 160_000, spread: 3.6, imb: 12, contractType: 'categorical', answers: ['Anora', 'The Brutalist', 'Other'] },
  { slug: 'grammy-aoty', title: 'Grammy Album of the Year — streaming leader', category: 'Entertainment', subcategory: 'Music', liq: 280_000, vol: 92_000, spread: 4.3, imb: -6, contractType: 'binary' },
  { slug: 'box-office', title: 'Weekend box office #1 clears $80M', category: 'Entertainment', subcategory: 'Film', liq: 330_000, vol: 110_000, spread: 3.9, imb: 5, contractType: 'scalar', scalar: { unit: 'USD M', strike: 80 } },
  // Weather
  { slug: 'hurricane-named', title: 'Named Atlantic storm makes US landfall', category: 'Weather', subcategory: 'Storms', liq: 520_000, vol: 200_000, spread: 3.4, imb: -10, contractType: 'binary' },
  { slug: 'nyc-heat', title: 'NYC hits ≥ 95°F this month', category: 'Weather', subcategory: 'Temperature', liq: 240_000, vol: 70_000, spread: 4.6, imb: 7, contractType: 'scalar', scalar: { unit: '°F', strike: 95 } },
  { slug: 'enso-el-nino', title: 'ENSO state — next NOAA update', category: 'Weather', subcategory: 'Climate', liq: 380_000, vol: 125_000, spread: 3.8, imb: -1, contractType: 'categorical', answers: ['El Niño', 'Neutral', 'La Niña'] },
  // Geopolitics
  { slug: 'ceasefire', title: 'Formal ceasefire agreement signed this quarter', category: 'Geopolitics', subcategory: 'Conflict', liq: 960_000, vol: 540_000, spread: 3.1, imb: 18, contractType: 'binary' },
  { slug: 'nato-expand', title: 'NATO adds a new member this year', category: 'Geopolitics', subcategory: 'Alliances', liq: 440_000, vol: 150_000, spread: 4.0, imb: -8 },
  { slug: 'sanctions-pack', title: 'G7 announces new energy sanctions package', category: 'Geopolitics', subcategory: 'Sanctions', liq: 370_000, vol: 115_000, spread: 4.2, imb: 4 },
  { slug: 'taiwan-strait', title: 'Taiwan Strait incident elevates DEFCON this year', category: 'Geopolitics', subcategory: 'Asia', liq: 710_000, vol: 320_000, spread: 3.5, imb: 11 },
  // Extra Politics / Macro / Crypto depth
  { slug: 'fr-snap', title: 'France snap election — largest party under 30%', category: 'Politics', subcategory: 'EU', liq: 390_000, vol: 145_000, spread: 3.7, imb: -5 },
  { slug: 'brics-currency', title: 'BRICS announces shared settlement unit', category: 'Politics', subcategory: 'Global', liq: 470_000, vol: 175_000, spread: 4.1, imb: 9 },
  { slug: 'boj-hike', title: 'BoJ hikes policy rate this quarter', category: 'Macro', subcategory: 'Central Banks', liq: 630_000, vol: 290_000, spread: 2.7, imb: -13 },
  { slug: 'oil-inventory', title: 'US crude inventories draw ≥5M barrels', category: 'Macro', subcategory: 'Energy', liq: 410_000, vol: 155_000, spread: 3.3, imb: 6 },
  { slug: 'btc-etf-aum', title: 'Spot BTC ETF AUM ≥ $120B', category: 'Crypto', subcategory: 'ETFs', liq: 920_000, vol: 510_000, spread: 2.4, imb: 8 },
  { slug: 'eth-gas', title: 'ETH base fee averages ≤ 15 gwei for a week', category: 'Crypto', subcategory: 'Infrastructure', liq: 350_000, vol: 120_000, spread: 3.9, imb: -4 },
  { slug: 'world-cup-group', title: 'World Cup — host nation exits group stage', category: 'Sports', subcategory: 'Soccer', liq: 680_000, vol: 400_000, spread: 2.6, imb: 15 },
  { slug: 'tennis-slam', title: 'Grand Slam — top seed wins title', category: 'Sports', subcategory: 'Tennis', liq: 390_000, vol: 160_000, spread: 3.5, imb: -2 },
  { slug: 'ipo-mega', title: 'Mega-cap tech IPO prices this half', category: 'Tech', subcategory: 'Markets', liq: 540_000, vol: 220_000, spread: 3.4, imb: 7 },
  { slug: 'antitrust-fine', title: 'Major platform faces ≥ $5B antitrust fine', category: 'Tech', subcategory: 'Policy', liq: 460_000, vol: 180_000, spread: 3.8, imb: -11 },
  { slug: 'wheat-rally', title: 'CBOT wheat ≥ $7.50/bu', category: 'Commodities', subcategory: 'Ag', liq: 310_000, vol: 95_000, spread: 4.2, imb: 5 },
  { slug: 'lithium-price', title: 'Battery-grade lithium rises ≥20% QoQ', category: 'Commodities', subcategory: 'Metals', liq: 275_000, vol: 82_000, spread: 4.5, imb: -7 },
  { slug: 'tony-best', title: 'Tony Best Musical — frontrunner wins', category: 'Culture', subcategory: 'Awards', liq: 220_000, vol: 65_000, spread: 4.4, imb: 3 },
  { slug: 'met-gala', title: 'Met Gala — theme dominates social share', category: 'Culture', subcategory: 'Fashion', liq: 195_000, vol: 58_000, spread: 4.7, imb: 10 },
  { slug: 'streaming-hit', title: 'Streaming series tops charts for 4 weeks', category: 'Entertainment', subcategory: 'TV', liq: 340_000, vol: 125_000, spread: 3.7, imb: -3 },
  { slug: 'game-awards', title: 'Game of the Year — indie title wins', category: 'Entertainment', subcategory: 'Games', liq: 410_000, vol: 190_000, spread: 3.3, imb: 14 },
  { slug: 'drought-west', title: 'Western US drought severity reaches D3+', category: 'Weather', subcategory: 'Climate', liq: 300_000, vol: 90_000, spread: 4.0, imb: -9 },
  { slug: 'tokyo-typhoon', title: 'Tokyo metro hits typhoon warning this season', category: 'Weather', subcategory: 'Storms', liq: 265_000, vol: 78_000, spread: 4.3, imb: 2 },
];

const MODES: ProcurementMode[] = ['open-broadcast', 'hybrid', 'rfq', 'directed'];
const BIASES: SideBias[] = ['balanced', 'yes-heavy', 'no-heavy'];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

function buildOutcomesForDef(def: MarketDef, liq: number, yesPrice: number) {
  if (def.rangeBuckets?.length) {
    return {
      contractType: 'range' as const,
      outcomes: outcomesFromLabels(
        def.rangeBuckets.map((b) => b.label),
        liq,
      ),
      range: {
        unit: def.rangeUnit ?? def.scalar?.unit ?? 'units',
        buckets: def.rangeBuckets.map((b, i) => ({
          id: `b${i}`,
          label: b.label,
          min: b.min,
          max: b.max,
        })),
      },
      scalar: undefined,
    };
  }
  if (def.answers?.length) {
    return {
      contractType: (def.contractType ?? 'categorical') as ContractType,
      outcomes: outcomesFromLabels(def.answers, liq),
      range: undefined,
      scalar: def.scalar,
    };
  }
  const contractType =
    def.contractType ??
    inferContractType({ title: def.title, contractType: def.contractType });
  return {
    contractType,
    outcomes: binaryOutcomes(liq, yesPrice),
    range: undefined,
    scalar: def.scalar,
  };
}

function buildMarket(
  def: MarketDef,
  venue: (typeof SEED_VENUES)[number],
  _t: string,
): MarketSnapshot {
  const jitter = (hash(venue.id + def.slug) % 17) / 100;
  const liq = Math.round(def.liq * (0.85 + jitter));
  const yesPrice = Number((0.42 + ((hash(def.slug) % 20) / 100)).toFixed(2));
  const shaped = buildOutcomesForDef(def, liq, yesPrice);
  return {
    id: `mkt-${venue.id.replace('venue-', '')}-${def.slug}`,
    title: def.title,
    category: def.category,
    subcategory: def.subcategory,
    conditionId: `cond-${def.slug}-${venue.id.slice(-4)}`,
    status: 'open',
    routerId: venue.id,
    routerName: venue.name,
    venueId: venue.id,
    venueName: venue.name,
    contractType: shaped.contractType,
    outcomes: shaped.outcomes,
    scalar: shaped.scalar,
    range: shaped.range,
    liquidityUsd: liq,
    volume24h: Math.round(def.vol * (0.8 + jitter)),
    openInterest: Math.round(def.liq * 0.55),
    feeBps: venue.feeBps,
    spreadCents: Number((def.spread * (0.9 + jitter)).toFixed(1)),
    imbalancePct: def.imb + ((hash(def.slug) % 9) - 4),
    endDate: '2026-12-31T23:59:00Z',
  };
}

/** All markets for seed universe across venues that list each category. */
export function seedProtocolMarkets(): MarketSnapshot[] {
  const t = now();
  const out: MarketSnapshot[] = [];
  for (const venue of SEED_VENUES) {
    const defs = MARKET_UNIVERSE.filter((m) => venue.categories.includes(m.category));
    for (const def of defs) {
      out.push(buildMarket(def, venue, t));
    }
  }
  return out;
}

function makeBroadcast(
  market: MarketSnapshot,
  idx: number,
  t: string,
): ProtocolOffer {
  const seed = hash(market.id + String(idx));
  const mode = pick(MODES, seed);
  const capital = Math.max(25_000, Math.round((market.liquidityUsd ?? 100_000) * 0.08));
  const pool = Math.max(2_000, Math.round(capital * 0.08));
  const spread = 28 + (seed % 22);
  const fill = 5 + (seed % 55);
  const bias = pick(BIASES, seed + 3);
  const floors = attachMarketIds(
    outcomeDepthTargets(market.outcomes ?? binaryOutcomes(capital), capital, bias),
    market.id,
  );
  const legacy = legacyYesNoFromOutcomes(floors);
  const pathway: MakerPathway =
    mode === 'rfq'
      ? seed % 3 === 0
        ? 'private_rfq'
        : 'competitive_rfq'
      : mode === 'directed'
        ? 'directed_invite'
        : 'open_clob';
  return {
    requestId: `bcast-${market.id}`,
    kind: 'broadcast',
    title: market.title,
    status: fill >= 35 ? 'partial' : 'broadcast',
    procurement: mode,
    pathway,
    markets: [market],
    capitalUsd: capital,
    fillPct: fill,
    rewardPoolUsd: pool,
    maxSpreadBps: spread,
    kpi: baseKpi(pick(['depth', 'spread', 'volume', 'coverage'] as const, seed)),
    rules: baseRules(spread),
    incentives: baseIncentives(pool),
    escrow: {
      requiredUsd: Math.round(capital * 0.14),
      releaseAtFillPct: 55 + (seed % 15),
      holdOnFlaggedProvider: true,
    },
    sla: {
      quoteUptimePct: 92 + (seed % 7),
      maxResponseMins: 4 + (seed % 10),
      windowDays: 3 + (seed % 7),
    },
    capacity: {
      targetCoveragePct: 50 + (seed % 30),
      preferredRegions: [market.venueId?.includes('orbit') ? 'APAC' : 'US', 'EU'],
      autoSeedForce: mode !== 'rfq',
    },
    procurementPlan: basePlan(
      mode,
      mode === 'rfq' || mode === 'directed' ? [DEMO_PROVIDER.id, DEMO_PROVIDER_ALT.id] : [],
    ),
    sideBias: bias,
    minYesDepthUsd: legacy.minYesDepthUsd,
    minNoDepthUsd: legacy.minNoDepthUsd,
    outcomeDepths: floors,
    lineage: { waivers: [], multisigId: seed % 4 === 0 ? `msig-${market.venueId}` : undefined },
    routerId: market.routerId,
    venueId: market.venueId ?? market.routerId,
    venueName: market.venueName ?? market.routerName,
    providersInterested: 1 + (seed % 8),
    updatedAt: t,
    notes:
      pathway === 'private_rfq'
        ? 'Private sealed RFQ — size stays dark until award.'
        : pathway === 'competitive_rfq'
          ? 'Competitive RFQ — respond with a quote to compete for allocation.'
          : pathway === 'directed_invite'
            ? 'Directed private contract — invited desks only.'
            : `${market.category} · ${market.subcategory ?? 'spot'} · ${market.contractType ?? 'binary'} open CLOB demand from ${market.venueName}.`,
    live: true,
  };
}

function makeCampaign(
  venue: (typeof SEED_VENUES)[number],
  markets: MarketSnapshot[],
  title: string,
  idx: number,
  t: string,
): ProtocolOffer {
  const seed = hash(venue.id + title + String(idx));
  const mode = pick(['hybrid', 'open-broadcast', 'directed'] as ProcurementMode[], seed);
  const capital = 120_000 + (seed % 8) * 40_000;
  const pool = Math.round(capital * 0.06);
  const spread = 30 + (seed % 18);
  const fill = 8 + (seed % 48);
  const legs = markets.slice(0, Math.min(4, markets.length));
  const weight = Math.floor(100 / Math.max(1, legs.length));
  return {
    requestId: `camp-${venue.id.replace('venue-', '')}-${idx}`,
    kind: 'campaign',
    title,
    status: fill >= 35 ? 'filling' : 'open',
    procurement: mode,
    pathway: 'campaign_basket' as MakerPathway,
    markets: legs,
    capitalUsd: capital,
    fillPct: fill,
    rewardPoolUsd: pool,
    maxSpreadBps: spread,
    kpi: baseKpi('coverage'),
    rules: baseRules(spread),
    incentives: baseIncentives(pool),
    escrow: {
      requiredUsd: Math.round(capital * 0.12),
      releaseAtFillPct: 60,
      holdOnFlaggedProvider: true,
    },
    sla: { quoteUptimePct: 94 + (seed % 5), maxResponseMins: 5, windowDays: 7 },
    capacity: {
      targetCoveragePct: 65 + (seed % 20),
      preferredRegions: [venue.region === 'Global' ? 'US' : venue.region, 'EU'],
      autoSeedForce: true,
    },
    procurementPlan: basePlan(mode, mode === 'directed' ? [DEMO_PROVIDER.id] : []),
    allocations: legs.map((m, i) => ({
      marketId: m.id,
      weightPct: i === legs.length - 1 ? 100 - weight * (legs.length - 1) : weight,
    })),
    lineage: { waivers: [], multisigId: `msig-${venue.shortName.toLowerCase()}-${idx}` },
    routerId: venue.id,
    venueId: venue.id,
    venueName: venue.name,
    providersInterested: 2 + (seed % 6),
    updatedAt: t,
    notes: `Multi-leg basket on ${venue.name} · ${legs.map((m) => m.category).join('/')}.`,
    live: true,
  };
}

/**
 * Extensive Protocol seed demand — broadcasts, campaigns, co-MM, funds, and more.
 * Typically 100+ live offers across all connected venues/categories.
 */
export function seedProtocolOffers(): ProtocolOffer[] {
  const t = now();
  const markets = seedProtocolMarkets();
  const broadcasts = markets.map((m, i) => makeBroadcast(m, i, t));

  const campaigns: ProtocolOffer[] = [];
  let campIdx = 0;
  for (const venue of SEED_VENUES) {
    const venueMarkets = markets.filter((m) => m.venueId === venue.id);
    const byCat = new Map<string, MarketSnapshot[]>();
    for (const m of venueMarkets) {
      const list = byCat.get(m.category) ?? [];
      list.push(m);
      byCat.set(m.category, list);
    }
    for (const [category, list] of byCat) {
      if (list.length < 2) continue;
      campaigns.push(
        makeCampaign(
          venue,
          list,
          `${venue.shortName} ${category} depth week`,
          campIdx++,
          t,
        ),
      );
    }
    if (venueMarkets.length >= 3) {
      campaigns.push(
        makeCampaign(
          venue,
          venueMarkets,
          `${venue.shortName} multi-asset coverage pack`,
          campIdx++,
          t,
        ),
      );
    }
  }

  const specials = seedSpecialPathways(markets, t);
  return [...specials, ...campaigns, ...broadcasts].sort(
    (a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.capitalUsd - a.capitalUsd,
  );
}

/** Co-MM seats, managed funds, private RFQs, inventory swaps — expanded maker pathways. */
function seedSpecialPathways(markets: MarketSnapshot[], t: string): ProtocolOffer[] {
  const out: ProtocolOffer[] = [];
  // Prefer default-connected venues so sandbox desks see specials without opening every port.
  const venues =
    SEED_VENUES.filter((v) => v.defaultConnected).length > 0
      ? SEED_VENUES.filter((v) => v.defaultConnected)
      : SEED_VENUES.slice(0, 4);

  venues.forEach((venue, i) => {
    const legs = markets.filter((m) => m.venueId === venue.id).slice(0, 3);
    if (!legs.length) return;
    const capital = 250_000 + i * 80_000;
    const invite = [DEMO_PROVIDER.id, DEMO_PROVIDER_ALT.id];

    out.push({
      requestId: `mandate-${venue.id}`,
      kind: 'mandate',
      title: `${venue.shortName} designated co-MM seat`,
      status: 'open',
      procurement: procurementForPathway('co_mm_mandate'),
      pathway: 'co_mm_mandate',
      markets: legs,
      capitalUsd: capital,
      fillPct: 12 + i * 8,
      rewardPoolUsd: Math.round(capital * 0.1),
      maxSpreadBps: 28,
      kpi: baseKpi('coverage'),
      rules: baseRules(28),
      incentives: baseIncentives(Math.round(capital * 0.1)),
      escrow: { requiredUsd: Math.round(capital * 0.2), releaseAtFillPct: 70, holdOnFlaggedProvider: true },
      sla: { quoteUptimePct: 98, maxResponseMins: 3, windowDays: 14 },
      capacity: {
        targetCoveragePct: 85,
        preferredRegions: [venue.region === 'Global' ? 'US' : venue.region],
        autoSeedForce: true,
      },
      procurementPlan: basePlan('directed', invite),
      allocations: legs.map((m, idx) => ({
        marketId: m.id,
        weightPct:
          idx === legs.length - 1
            ? 100 - Math.floor(100 / legs.length) * (legs.length - 1)
            : Math.floor(100 / legs.length),
      })),
      routerId: venue.id,
      venueId: venue.id,
      venueName: venue.name,
      providersInterested: 2 + i,
      updatedAt: t,
      notes: 'Exclusive co-MM mandate with revenue share and uptime SLA. Invitation required.',
      live: true,
    });

    // Second co-MM seat per venue for denser pathway samples.
    out.push({
      requestId: `mandate-${venue.id}-alt`,
      kind: 'mandate',
      title: `${venue.shortName} category co-MM · ${legs[0]?.category ?? 'core'}`,
      status: i % 2 === 0 ? 'open' : 'filling',
      procurement: procurementForPathway('co_mm_mandate'),
      pathway: 'co_mm_mandate',
      markets: legs.slice(0, 2),
      capitalUsd: 180_000 + i * 40_000,
      fillPct: 28 + i * 6,
      rewardPoolUsd: 18_000 + i * 2_000,
      maxSpreadBps: 32,
      kpi: baseKpi('spread'),
      rules: baseRules(32),
      incentives: baseIncentives(18_000 + i * 2_000),
      escrow: { requiredUsd: 40_000, releaseAtFillPct: 65, holdOnFlaggedProvider: true },
      sla: { quoteUptimePct: 96, maxResponseMins: 4, windowDays: 10 },
      capacity: {
        targetCoveragePct: 75,
        preferredRegions: [venue.region === 'Global' ? 'US' : venue.region, 'EU'],
        autoSeedForce: true,
      },
      procurementPlan: basePlan('directed', invite),
      routerId: venue.id,
      venueId: venue.id,
      venueName: venue.name,
      providersInterested: 3 + i,
      updatedAt: t,
      notes: 'Semi-exclusive category co-MM with shared rebate pool.',
      live: true,
    });

    out.push({
      requestId: `fund-${venue.id}`,
      kind: 'fund',
      title: `${venue.shortName} Horizon MM Fund`,
      status: 'open',
      procurement: procurementForPathway('managed_fund'),
      pathway: 'managed_fund',
      markets: legs,
      capitalUsd: 500_000 + i * 120_000,
      fillPct: 40 + i * 5,
      rewardPoolUsd: 0,
      maxSpreadBps: 40,
      kpi: baseKpi('volume'),
      rules: baseRules(40),
      incentives: baseIncentives(8_000),
      escrow: { requiredUsd: 25_000, releaseAtFillPct: 50, holdOnFlaggedProvider: false },
      sla: { quoteUptimePct: 90, maxResponseMins: 60, windowDays: 30 },
      capacity: { targetCoveragePct: 100, preferredRegions: ['US', 'EU'], autoSeedForce: false },
      procurementPlan: basePlan('directed', [DEMO_PROVIDER.id]),
      routerId: venue.id,
      venueId: venue.id,
      venueName: venue.name,
      providersInterested: 6 + i,
      updatedAt: t,
      notes:
        'Subscribe capital into a fund run by an active MM desk. Passive share of making P&L; no quoting required.',
      live: true,
    });

    out.push({
      requestId: `fund-${venue.id}-satellite`,
      kind: 'fund',
      title: `${venue.shortName} Satellite making sleeve`,
      status: 'filling',
      procurement: procurementForPathway('managed_fund'),
      pathway: 'managed_fund',
      markets: legs.slice(0, 2),
      capitalUsd: 220_000 + i * 50_000,
      fillPct: 55 + i * 4,
      rewardPoolUsd: 0,
      maxSpreadBps: 45,
      kpi: baseKpi('coverage'),
      rules: baseRules(45),
      incentives: baseIncentives(5_000),
      escrow: { requiredUsd: 15_000, releaseAtFillPct: 40, holdOnFlaggedProvider: false },
      sla: { quoteUptimePct: 88, maxResponseMins: 90, windowDays: 21 },
      capacity: { targetCoveragePct: 100, preferredRegions: ['US'], autoSeedForce: false },
      procurementPlan: basePlan('directed', invite),
      routerId: venue.id,
      venueId: venue.id,
      venueName: venue.name,
      providersInterested: 4 + i,
      updatedAt: t,
      notes: 'Lower-ticket sleeve for desks allocating into another maker’s program.',
      live: true,
    });

    // Dedicated sealed private RFQs (broadcast RFQs alone are sparse).
    for (let pr = 0; pr < 2; pr++) {
      const m = legs[pr % legs.length];
      if (!m) continue;
      out.push({
        requestId: `prf-${venue.id}-${pr}`,
        kind: 'broadcast',
        title: `Sealed RFQ · ${m.title}`,
        status: pr === 0 ? 'broadcast' : 'partial',
        procurement: 'rfq',
        pathway: 'private_rfq',
        markets: [m],
        capitalUsd: 90_000 + i * 25_000 + pr * 15_000,
        fillPct: 10 + pr * 18,
        rewardPoolUsd: 6_000 + pr * 1_500,
        maxSpreadBps: 35,
        kpi: baseKpi('depth'),
        rules: baseRules(35),
        incentives: baseIncentives(6_000 + pr * 1_500),
        escrow: {
          requiredUsd: 12_000,
          releaseAtFillPct: 70,
          holdOnFlaggedProvider: true,
        },
        sla: { quoteUptimePct: 95, maxResponseMins: 8, windowDays: 2 },
        capacity: {
          targetCoveragePct: 60,
          preferredRegions: ['US', 'EU'],
          autoSeedForce: false,
        },
        procurementPlan: basePlan('rfq', invite),
        routerId: venue.id,
        venueId: venue.id,
        venueName: venue.name,
        providersInterested: 2 + pr,
        updatedAt: t,
        notes: 'Private sealed RFQ — size and identity stay dark until award.',
        live: true,
      });
    }

    const swapMarket = legs[0];
    if (swapMarket) {
      out.push({
        requestId: `swap-${venue.id}`,
        kind: 'swap',
        title: `Inventory swap · ${venue.shortName} ${swapMarket.category} skew`,
        status: 'broadcast',
        procurement: procurementForPathway('inventory_swap'),
        pathway: 'inventory_swap',
        pathwayLocked: true,
        markets: [swapMarket],
        capitalUsd: 75_000 + i * 20_000,
        fillPct: 0,
        rewardPoolUsd: 1_500,
        maxSpreadBps: 50,
        kpi: baseKpi('coverage'),
        rules: baseRules(50),
        incentives: baseIncentives(1_500),
        escrow: { requiredUsd: 5_000, releaseAtFillPct: 100, holdOnFlaggedProvider: true },
        sla: { quoteUptimePct: 0, maxResponseMins: 120, windowDays: 3 },
        capacity: { targetCoveragePct: 50, preferredRegions: ['US'], autoSeedForce: false },
        procurementPlan: basePlan('directed', [DEMO_PROVIDER.id]),
        routerId: swapMarket.routerId,
        venueId: swapMarket.venueId ?? swapMarket.routerId,
        venueName: swapMarket.venueName ?? swapMarket.routerName,
        providersInterested: 1,
        updatedAt: t,
        notes: 'Upcoming — bilateral inventory / outcome-skew transfer between desks.',
        live: true,
      });
    }
  });

  return out;
}

/** Map wallet account name → demo provider. */
export function providerForWallet(accountName: string): ProviderIdentity {
  if (/trading/i.test(accountName)) {
    return { ...DEMO_PROVIDER_ALT, name: accountName };
  }
  return { ...DEMO_PROVIDER, name: accountName || DEMO_PROVIDER.name };
}
