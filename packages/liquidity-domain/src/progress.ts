import type {
  LockedFeature,
  MakerArchetypeId,
  MakerBadge,
  MakerPrivilege,
  MakerProgress,
  MakerRankId,
} from './types';

export const MAKER_RANKS: Array<{
  id: MakerRankId;
  label: string;
  xpRequired: number;
  blurb: string;
  locked?: boolean;
  upcoming?: boolean;
}> = [
  {
    id: 'apprentice',
    label: 'Apprentice',
    xpRequired: 0,
    blurb: 'Connect a port, browse demand, learn the maker loop.',
  },
  {
    id: 'desk',
    label: 'Desk',
    xpRequired: 120,
    blurb: 'First commits and fills on Standard Router.',
  },
  {
    id: 'market_maker',
    label: 'Market Maker',
    xpRequired: 400,
    blurb: 'Multi-venue book, disciplined spreads, live telemetry.',
  },
  {
    id: 'prime',
    label: 'Prime',
    xpRequired: 900,
    blurb: 'Priority Standard lanes and session replay coaching.',
  },
  {
    id: 'agency',
    label: 'Agency',
    xpRequired: 2_000,
    blurb: 'Multi-seat desk under one account — Liquidity Factory track.',
    locked: true,
    upcoming: true,
  },
  {
    id: 'factory',
    label: 'Factory',
    xpRequired: 5_000,
    blurb: 'Full Liquidity Factory — agencies, private routers, FI rails.',
    locked: true,
    upcoming: true,
  },
];

export const MAKER_ARCHETYPES: Array<{
  id: MakerArchetypeId;
  label: string;
  blurb: string;
  locked?: boolean;
  upcoming?: boolean;
}> = [
  {
    id: 'depth_keeper',
    label: 'Depth Keeper',
    blurb: 'Stabilize books with continuous two-sided size.',
  },
  {
    id: 'spread_hunter',
    label: 'Spread Hunter',
    blurb: 'Compress spreads and earn quality rebates.',
  },
  {
    id: 'rfq_specialist',
    label: 'RFQ Specialist',
    blurb: 'Win directed and RFQ packages under deadline pressure.',
  },
  {
    id: 'cross_venue',
    label: 'Cross-Venue Scout',
    blurb: 'Fan capital across Horizon, Apex, bridges, and more.',
  },
  {
    id: 'hft_pulse',
    label: 'HFT Pulse',
    blurb: 'Sub-20ms private lanes and micro-batch cancels.',
    locked: true,
    upcoming: true,
  },
  {
    id: 'quant_desk',
    label: 'Quant Desk',
    blurb: 'Signal packs, auto-skew, and research exports.',
    locked: true,
    upcoming: true,
  },
  {
    id: 'institutional',
    label: 'Institutional Rail',
    blurb: 'Credit limits, dual-control settlement, audit packs.',
    locked: true,
    upcoming: true,
  },
];

export const LOCKED_FEATURES: LockedFeature[] = [
  {
    id: 'feat-hft',
    title: 'HFT co-location lanes',
    pitch:
      'Private router paths with colo-grade latency, micro-batch cancels, and burst throughput for prop-style making.',
    audience: 'HFT · prop trading',
    status: 'upcoming',
    requires: 'Account upgrade → Liquidity Factory',
  },
  {
    id: 'feat-quant',
    title: 'Quant signal & auto-skew',
    pitch:
      'Streaming fair-value packs, inventory automation, and batch RFQ — systematic desks without leaving Protocol.',
    audience: 'Quants · systematic MM',
    status: 'upcoming',
    requires: 'Account upgrade → Private Quant Router',
  },
  {
    id: 'feat-fi',
    title: 'Institutional rails',
    pitch:
      'Credit caps, supervised clearance, and compliance exports matching bank and fund operating models.',
    audience: 'Financial institutions',
    status: 'upcoming',
    requires: 'Account upgrade → Institutional Rail',
  },
  {
    id: 'feat-factory',
    title: 'Liquidity Factory',
    pitch:
      'Individual makers become agencies — multi-seat desks, shared capital pools, and private router fleets under one upgraded account.',
    audience: 'Agencies · multi-trader orgs',
    status: 'upcoming',
    requires: 'Account upgrade (progressive ranks unlock the path)',
  },
  {
    id: 'feat-bot-fleet',
    title: 'Agency bot fleets',
    pitch:
      'Run many maker bots under one Factory account with shared capital, private routers, and supervised clearance.',
    audience: 'Agencies · multi-bot desks',
    status: 'upcoming',
    requires: 'Account upgrade → Liquidity Factory',
  },
  {
    id: 'feat-automata-pro',
    title: 'Pro Automata studio',
    pitch:
      'Author custom workflow maps, nested rules, and cross-desk automata that mirror institutional playbooks.',
    audience: 'Quants · ops · FI desks',
    status: 'upcoming',
    requires: 'Account upgrade · Private routers',
  },
];

function badgeCatalog(): MakerBadge[] {
  return [
    {
      id: 'badge-first-port',
      name: 'Port Linked',
      description: 'Connected at least one venue port.',
    },
    {
      id: 'badge-first-commit',
      name: 'Capital On Book',
      description: 'Committed capacity against live demand.',
    },
    {
      id: 'badge-first-fill',
      name: 'First Fill',
      description: 'Executed a fill through the Standard Router.',
    },
    {
      id: 'badge-bot',
      name: 'Bot Linked',
      description: 'Brought a custom bot online on Protocol.',
      locked: true,
    },
    {
      id: 'badge-automata',
      name: 'Automata Armed',
      description: 'Armed a prebuilt workflow on the rules engine.',
      locked: true,
    },
    {
      id: 'badge-multi-venue',
      name: 'Multi-Venue',
      description: 'Touched three or more exchange venues.',
      locked: true,
    },
    {
      id: 'badge-spread',
      name: 'Spread Discipline',
      description: 'Posted 10 live quotes inside max spread.',
      locked: true,
    },
    {
      id: 'badge-prime',
      name: 'Prime Path',
      description: 'Reached Prime rank on Standard Router.',
      locked: true,
    },
    {
      id: 'badge-agency',
      name: 'Agency Founder',
      description: 'Upgrade path into Liquidity Factory.',
      locked: true,
      upcoming: true,
    },
    {
      id: 'badge-factory',
      name: 'Factory Key',
      description: 'Full Factory privileges unlocked.',
      locked: true,
      upcoming: true,
    },
  ];
}

function privilegeCatalog(rankId: MakerRankId): MakerPrivilege[] {
  const order: MakerRankId[] = [
    'apprentice',
    'desk',
    'market_maker',
    'prime',
    'agency',
    'factory',
  ];
  const idx = order.indexOf(rankId);
  const unlocked = (need: MakerRankId) => idx >= order.indexOf(need);

  return [
    {
      id: 'priv-ports',
      label: 'Venue ports',
      description: 'Connect public exchange venues and receive demand.',
      unlocked: true,
      requiresRank: 'apprentice',
    },
    {
      id: 'priv-standard-router',
      label: 'Standard Router',
      description: 'Free execution path — port → router → venue.',
      unlocked: true,
      requiresRank: 'apprentice',
    },
    {
      id: 'priv-commit',
      label: 'Capital commits',
      description: 'Allocate wallet capital into campaigns and broadcasts.',
      unlocked: unlocked('desk') || unlocked('apprentice'),
      requiresRank: 'apprentice',
    },
    {
      id: 'priv-telemetry',
      label: 'Execution telemetry',
      description: 'Realtime liquidity, efficiency, and performance scores.',
      unlocked: unlocked('desk'),
      requiresRank: 'desk',
    },
    {
      id: 'priv-bots',
      label: 'Custom bots',
      description: 'Integrate webhook and SDK bots into the router path.',
      unlocked: unlocked('desk'),
      requiresRank: 'desk',
    },
    {
      id: 'priv-automata',
      label: 'Automata engine',
      description: 'Arm prebuilt workflows and desk rules.',
      unlocked: unlocked('desk'),
      requiresRank: 'desk',
    },
    {
      id: 'priv-prime-router',
      label: 'Prime Router lane',
      description: 'Priority queues and session replay on Standard tier.',
      unlocked: unlocked('prime'),
      requiresRank: 'prime',
    },
    {
      id: 'priv-private-routers',
      label: 'Private routers',
      description: 'HFT, Quant, and Institutional dedicated paths.',
      unlocked: false,
      requiresRank: 'agency',
      upcoming: true,
    },
    {
      id: 'priv-agency-seats',
      label: 'Agency seats',
      description: 'Invite traders under one Factory account.',
      unlocked: false,
      requiresRank: 'agency',
      upcoming: true,
    },
    {
      id: 'priv-factory',
      label: 'Liquidity Factory',
      description: 'Product upgrade — individuals become agencies.',
      unlocked: false,
      requiresRank: 'factory',
      upcoming: true,
    },
  ];
}

export function rankForXp(xp: number): MakerRankId {
  let current: MakerRankId = 'apprentice';
  for (const r of MAKER_RANKS) {
    if (r.locked || r.upcoming) break;
    if (xp >= r.xpRequired) current = r.id;
  }
  return current;
}

export function seedMakerProgress(partial?: Partial<MakerProgress>): MakerProgress {
  const xp = partial?.xp ?? 40;
  const rankId = partial?.rankId ?? rankForXp(xp);
  const badges = (partial?.badges ?? badgeCatalog()).map((b) => {
    if (b.id === 'badge-first-port') {
      return { ...b, earnedAt: new Date().toISOString(), locked: false };
    }
    return b;
  });
  return {
    xp,
    rankId,
    archetypeId: partial?.archetypeId ?? 'depth_keeper',
    badges,
    privileges: privilegeCatalog(rankId),
    commitsCount: partial?.commitsCount ?? 0,
    fillsCount: partial?.fillsCount ?? 0,
    venuesTouched: partial?.venuesTouched ?? 1,
  };
}

/** Apply XP / badge unlocks after desk actions. */
export function advanceMakerProgress(
  progress: MakerProgress,
  event: {
    kind: 'commit' | 'fill' | 'port' | 'quote' | 'bot' | 'automata';
    venueId?: string;
    venuesConnected?: number;
  },
): MakerProgress {
  let xp = progress.xp;
  let commitsCount = progress.commitsCount;
  let fillsCount = progress.fillsCount;
  let venuesTouched = progress.venuesTouched;
  const badges = progress.badges.map((b) => ({ ...b }));

  const earn = (id: string) => {
    const b = badges.find((x) => x.id === id);
    if (b && !b.earnedAt && !b.upcoming) {
      b.earnedAt = new Date().toISOString();
      b.locked = false;
      xp += 25;
    }
  };

  if (event.kind === 'port') {
    xp += 15;
    venuesTouched = Math.max(venuesTouched, event.venuesConnected ?? venuesTouched);
    earn('badge-first-port');
    if (venuesTouched >= 3) earn('badge-multi-venue');
  }
  if (event.kind === 'commit') {
    xp += 40;
    commitsCount += 1;
    earn('badge-first-commit');
  }
  if (event.kind === 'quote') {
    xp += 8;
  }
  if (event.kind === 'fill') {
    xp += 35;
    fillsCount += 1;
    earn('badge-first-fill');
    if (fillsCount + commitsCount >= 10) earn('badge-spread');
  }
  if (event.kind === 'bot') {
    xp += 30;
    earn('badge-bot');
  }
  if (event.kind === 'automata') {
    xp += 28;
    earn('badge-automata');
  }

  const rankId = rankForXp(xp);
  if (rankId === 'prime') earn('badge-prime');

  let archetypeId = progress.archetypeId;
  if (venuesTouched >= 3) archetypeId = 'cross_venue';
  else if (fillsCount >= 5) archetypeId = 'spread_hunter';
  else if (commitsCount >= 2) archetypeId = 'depth_keeper';

  return {
    xp,
    rankId,
    archetypeId,
    badges,
    privileges: privilegeCatalog(rankId),
    commitsCount,
    fillsCount,
    venuesTouched,
  };
}

export function nextRank(progress: MakerProgress) {
  const order = MAKER_RANKS;
  const idx = order.findIndex((r) => r.id === progress.rankId);
  return order[idx + 1] ?? null;
}
