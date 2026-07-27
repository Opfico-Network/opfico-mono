/** Maker pathways — how provisioners participate in Opfico demand. */

export type MakerPathway =
  | 'open_clob'
  | 'directed_invite'
  | 'competitive_rfq'
  | 'private_rfq'
  | 'campaign_basket'
  | 'co_mm_mandate'
  | 'managed_fund'
  | 'inventory_swap';

export type PathwayAccent = 'teal' | 'blue' | 'amber' | 'slate' | 'red' | 'emerald' | 'ink';

export type PathwayMeta = {
  id: MakerPathway;
  label: string;
  shortLabel: string;
  blurb: string;
  /** Primary CTA on Protocol Offers / Commit */
  cta: string;
  bestFor: string;
  /** Invite / visibility semantics */
  visibility: 'public' | 'invite' | 'sealed' | 'subscription';
  /** Desk mark color for icons / accents */
  accent: PathwayAccent;
  upcoming?: boolean;
};

export const MAKER_PATHWAYS: PathwayMeta[] = [
  {
    id: 'open_clob',
    label: 'Open CLOB program',
    shortLabel: 'Open CLOB',
    blurb:
      'Public incentive programs — post two-sided quotes against published depth, spread, and coverage KPIs.',
    cta: 'Commit & quote',
    bestFor: 'Continuous making on live books',
    visibility: 'public',
    accent: 'teal',
  },
  {
    id: 'directed_invite',
    label: 'Directed private contract',
    shortLabel: 'Directed',
    blurb:
      'Venue shortlists trusted desks. Invited makers commit capacity under fixed SLA without a competitive auction.',
    cta: 'Accept invite',
    bestFor: 'Prime / relationship desks',
    visibility: 'invite',
    accent: 'blue',
  },
  {
    id: 'competitive_rfq',
    label: 'Competitive RFQ',
    shortLabel: 'RFQ',
    blurb:
      'Named desks submit competing quotes. Manager awards allocation and rebate share to winners.',
    cta: 'Submit RFQ quote',
    bestFor: 'Block size & price discovery',
    visibility: 'invite',
    accent: 'amber',
  },
  {
    id: 'private_rfq',
    label: 'Private / sealed RFQ',
    shortLabel: 'Private RFQ',
    blurb:
      'Dark RFQ for prime makers — size and identity stay sealed until award. Prediction-market block liquidity.',
    cta: 'Enter sealed RFQ',
    bestFor: 'Large silent fills',
    visibility: 'sealed',
    accent: 'ink',
  },
  {
    id: 'campaign_basket',
    label: 'Campaign basket',
    shortLabel: 'Campaign',
    blurb:
      'Multi-leg coverage mandate — capital weighted across a thematic or category basket with a shared incentive pool.',
    cta: 'Allocate basket',
    bestFor: 'Category / event coverage',
    visibility: 'public',
    accent: 'red',
  },
  {
    id: 'co_mm_mandate',
    label: 'Co-MM mandate',
    shortLabel: 'Co-MM',
    blurb:
      'Exclusive or semi-exclusive co-market-making seat on a venue or market with revenue share and uptime SLA.',
    cta: 'Apply for seat',
    bestFor: 'Designated liquidity seats',
    visibility: 'invite',
    accent: 'slate',
  },
  {
    id: 'managed_fund',
    label: 'Managed MM fund',
    shortLabel: 'Fund',
    blurb:
      'Allocate capital into a fund run by another market maker or Liquidity Factory desk — passive exposure to making P&L.',
    cta: 'Subscribe capital',
    bestFor: 'Passive / diversified making',
    visibility: 'subscription',
    accent: 'emerald',
  },
  {
    id: 'inventory_swap',
    label: 'Inventory / risk swap',
    shortLabel: 'Inv. swap',
    blurb:
      'Bilateral inventory or outcome-skew transfer between makers (or venue ↔ maker) without posting new notional.',
    cta: 'Propose swap',
    bestFor: 'Risk recycling between desks',
    visibility: 'invite',
    accent: 'slate',
    upcoming: true,
  },
];

export const PATHWAY_BY_ID: Record<MakerPathway, PathwayMeta> = Object.fromEntries(
  MAKER_PATHWAYS.map((p) => [p.id, p]),
) as Record<MakerPathway, PathwayMeta>;

export function pathwayMeta(id: MakerPathway | undefined): PathwayMeta {
  return PATHWAY_BY_ID[id ?? 'open_clob'] ?? PATHWAY_BY_ID.open_clob;
}

export function formatPathway(id: MakerPathway | undefined): string {
  return pathwayMeta(id).shortLabel;
}

/** Map legacy procurement + offer kind → maker pathway. */
export function inferPathway(input: {
  kind?: string;
  procurement?: string;
  pathway?: MakerPathway;
}): MakerPathway {
  if (input.pathway) return input.pathway;
  if (input.kind === 'fund') return 'managed_fund';
  if (input.kind === 'mandate') return 'co_mm_mandate';
  if (input.kind === 'swap') return 'inventory_swap';
  if (input.kind === 'campaign') return 'campaign_basket';
  switch (input.procurement) {
    case 'directed':
      return 'directed_invite';
    case 'rfq':
      return 'competitive_rfq';
    case 'open-broadcast':
    case 'hybrid':
    default:
      return 'open_clob';
  }
}

/** Default procurement mode for a pathway (invite mechanics under the plan). */
export function procurementForPathway(
  pathway: MakerPathway,
): 'open-broadcast' | 'directed' | 'rfq' | 'hybrid' {
  switch (pathway) {
    case 'directed_invite':
    case 'co_mm_mandate':
    case 'managed_fund':
    case 'inventory_swap':
      return 'directed';
    case 'competitive_rfq':
    case 'private_rfq':
      return 'rfq';
    case 'campaign_basket':
      return 'hybrid';
    case 'open_clob':
    default:
      return 'open-broadcast';
  }
}
