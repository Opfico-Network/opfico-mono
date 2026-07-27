import type { SyncedMarket } from '../markets/types';
import type { LabState } from '../lab/types';
import type { RequestbookState } from '../requestbook/types';

export type SearchNavId =
  | 'workspace'
  | 'markets'
  | 'lab'
  | 'requestbook'
  | 'settings'
  | 'members'
  | 'billings'
  | 'profile'
  | 'router'
  | 'clearing-house'
  | 'force';

export type SearchResult = {
  id: string;
  group: 'Navigate' | 'Markets' | 'Requestbook' | 'Lab';
  title: string;
  subtitle: string;
  /** Lowercased haystack for matching. */
  haystack: string;
};

export type SearchAction =
  | { kind: 'nav'; nav: SearchNavId }
  | { kind: 'market'; marketId: string }
  | { kind: 'request'; requestId: string }
  | { kind: 'lab-tab'; tab: 'surveillance' | 'reports' | 'tasks' | 'consensus' | 'multisig' };

const NAV_ITEMS: Array<{
  nav: SearchNavId;
  title: string;
  subtitle: string;
  aliases: string;
}> = [
  {
    nav: 'workspace',
    title: 'Workspace',
    subtitle: 'Home checklist & setup',
    aliases: 'home dashboard start',
  },
  {
    nav: 'clearing-house',
    title: 'Clearing House',
    subtitle: 'Escrows, incentives, settlement, wallets',
    aliases: 'clearing escrow settle payment wallet incentive fulfillment deposit withdraw finance',
  },
  {
    nav: 'markets',
    title: 'Markets',
    subtitle: 'Synced venue catalog',
    aliases: 'catalog quotes orderbook',
  },
  {
    nav: 'lab',
    title: 'Lab',
    subtitle: 'Surveillance, consensus, multisig',
    aliases: 'analysis scan vote sign',
  },
  {
    nav: 'requestbook',
    title: 'Requestbook',
    subtitle: 'Campaigns & broadcasts',
    aliases: 'procure liquidity rfq',
  },
  {
    nav: 'force',
    title: 'Liquidity Force',
    subtitle: 'Provider capacity vs live demand',
    aliases: 'force capacity allocate providers desks coverage',
  },
  {
    nav: 'router',
    title: 'Router',
    subtitle: 'Configure & runtime',
    aliases: 'exchange connect settings router',
  },
  {
    nav: 'settings',
    title: 'Settings',
    subtitle: 'Workspace modules',
    aliases: 'preferences config',
  },
  {
    nav: 'members',
    title: 'Members',
    subtitle: 'Desk access',
    aliases: 'team users invite',
  },
  {
    nav: 'billings',
    title: 'Billings',
    subtitle: 'Plan & invoices',
    aliases: 'billing invoice payment',
  },
  {
    nav: 'profile',
    title: 'Profile',
    subtitle: 'Account & KYB',
    aliases: 'account me avatar',
  },
];

function pack(...parts: Array<string | undefined | null>) {
  return parts.filter(Boolean).join(' ').toLowerCase();
}

export function buildSearchIndex(input: {
  markets: SyncedMarket[];
  requestbook: RequestbookState;
  lab: LabState;
}): Array<SearchResult & { action: SearchAction }> {
  const nav = NAV_ITEMS.map((item) => ({
    id: `nav:${item.nav}`,
    group: 'Navigate' as const,
    title: item.title,
    subtitle: item.subtitle,
    haystack: pack(item.title, item.subtitle, item.aliases, item.nav),
    action: { kind: 'nav' as const, nav: item.nav },
  }));

  const markets = input.markets.map((market) => ({
    id: `mkt:${market.id}`,
    group: 'Markets' as const,
    title: market.title,
    subtitle: `${market.category} · ${market.status} · ${market.eventTitle}`,
    haystack: pack(
      market.title,
      market.eventTitle,
      market.category,
      market.subcategory,
      market.slug,
      market.id,
      market.status,
      market.venue,
      ...market.tags,
      ...market.outcomes.map((o) => o.label),
    ),
    action: { kind: 'market' as const, marketId: market.id },
  }));

  const campaigns = input.requestbook.campaigns.map((item) => ({
    id: `cmp:${item.id}`,
    group: 'Requestbook' as const,
    title: item.title,
    subtitle: `Campaign · ${item.status} · ${item.markets.length} markets`,
    haystack: pack(item.title, item.status, item.objective, item.procurement, 'campaign'),
    action: { kind: 'request' as const, requestId: item.id },
  }));

  const broadcasts = input.requestbook.broadcasts.map((item) => ({
    id: `bc:${item.id}`,
    group: 'Requestbook' as const,
    title: item.title,
    subtitle: `Broadcast · ${item.status} · ${item.market.category}`,
    haystack: pack(
      item.title,
      item.status,
      item.procurement,
      item.market.title,
      item.market.category,
      'broadcast',
    ),
    action: { kind: 'request' as const, requestId: item.id },
  }));

  const lab: Array<SearchResult & { action: SearchAction }> = [
    {
      id: 'lab:surveillance',
      group: 'Lab',
      title: 'Surveillance',
      subtitle: `${input.lab.surveillance.length} scans`,
      haystack: pack('surveillance scan health liquidity lab'),
      action: { kind: 'lab-tab', tab: 'surveillance' },
    },
    {
      id: 'lab:reports',
      group: 'Lab',
      title: 'Reports',
      subtitle: `${input.lab.reports.length} briefs`,
      haystack: pack('reports briefs publish lab'),
      action: { kind: 'lab-tab', tab: 'reports' },
    },
    {
      id: 'lab:tasks',
      group: 'Lab',
      title: 'Tasks',
      subtitle: `${input.lab.tasks.filter((t) => t.status !== 'done').length} open`,
      haystack: pack('tasks collaboration todo lab'),
      action: { kind: 'lab-tab', tab: 'tasks' },
    },
    {
      id: 'lab:consensus',
      group: 'Lab',
      title: 'Consensus',
      subtitle: `${input.lab.decisions.filter((d) => d.status === 'voting').length} voting`,
      haystack: pack('consensus vote decision approve lab'),
      action: { kind: 'lab-tab', tab: 'consensus' },
    },
    {
      id: 'lab:multisig',
      group: 'Lab',
      title: 'Multisig',
      subtitle: `${input.lab.multisigs.length} proceedings`,
      haystack: pack('multisig sign signature lab'),
      action: { kind: 'lab-tab', tab: 'multisig' },
    },
    ...input.lab.surveillance.slice(0, 12).map((item) => ({
      id: `lab-surv:${item.id}`,
      group: 'Lab' as const,
      title: item.marketTitle,
      subtitle: `Surveillance · ${item.grade}`,
      haystack: pack(item.marketTitle, item.category, item.grade, 'surveillance'),
      action: { kind: 'lab-tab' as const, tab: 'surveillance' as const },
    })),
  ];

  return [...nav, ...markets, ...campaigns, ...broadcasts, ...lab];
}

export function filterSearchResults(
  items: Array<SearchResult & { action: SearchAction }>,
  query: string,
  limit = 12,
) {
  const q = query.trim().toLowerCase();
  if (!q) {
    // Empty query: show quick navigate destinations.
    return items.filter((item) => item.group === 'Navigate').slice(0, 8);
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const scored = items
    .map((item) => {
      let score = 0;
      const title = item.title.toLowerCase();
      if (title.startsWith(q)) score += 40;
      else if (title.includes(q)) score += 24;
      if (item.haystack.includes(q)) score += 12;
      for (const token of tokens) {
        if (item.haystack.includes(token)) score += 6;
        else score -= 8;
      }
      if (item.group === 'Navigate') score += 2;
      return { item, score };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));

  return scored.slice(0, limit).map((row) => row.item);
}

export function groupResults(results: SearchResult[]) {
  const order: SearchResult['group'][] = ['Navigate', 'Markets', 'Requestbook', 'Lab'];
  return order
    .map((group) => ({
      group,
      items: results.filter((item) => item.group === group),
    }))
    .filter((section) => section.items.length > 0);
}
