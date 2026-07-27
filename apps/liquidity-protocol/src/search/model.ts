import { formatUsd, inferPathway, pathwayMeta, type ProtocolOffer } from '@opfico/liquidity-domain';
import type { DeskNavId } from '../domain/DeskContext';
import type { ProtocolDeskState } from '../domain/store';

export type SearchGroup = 'Navigate' | 'Makerbook' | 'Book' | 'Ports';

export type SearchResult = {
  id: string;
  group: SearchGroup;
  title: string;
  subtitle: string;
  /** Lowercased haystack for matching. */
  haystack: string;
};

export type SearchAction =
  | { kind: 'nav'; nav: DeskNavId }
  | { kind: 'offer'; offerId: string }
  | { kind: 'position'; positionId: string }
  | { kind: 'port'; portId: string };

export type SearchItem = SearchResult & { action: SearchAction };

const NAV_ITEMS: Array<{
  nav: DeskNavId;
  title: string;
  subtitle: string;
  aliases: string;
}> = [
  {
    nav: 'overview',
    title: 'Workspace',
    subtitle: 'Provisioner home & demand board',
    aliases: 'home dashboard overview desk',
  },
  {
    nav: 'makerbook',
    title: 'Makerbook',
    subtitle: 'Eligible demand & pathways',
    aliases: 'offers demand listings rfq fund campaign',
  },
  {
    nav: 'positions',
    title: 'Positions',
    subtitle: 'Committed book & Force mirrors',
    aliases: 'book allocate capacity commitments',
  },
  {
    nav: 'trading',
    title: 'Trading',
    subtitle: 'Execution telemetry & tape',
    aliases: 'quotes fills terminal execution',
  },
  {
    nav: 'ports',
    title: 'Ports',
    subtitle: 'Venue connections',
    aliases: 'venues exchange connect auth catalog',
  },
  {
    nav: 'routers',
    title: 'Routers',
    subtitle: 'Opfico execution path',
    aliases: 'path latency throughput private',
  },
  {
    nav: 'integrations',
    title: 'Adapters',
    subtitle: 'Bots & Automata marketplace',
    aliases: 'adapters bots automata webhook sdk integrations',
  },
  {
    nav: 'risk',
    title: 'Risk Engine',
    subtitle: 'Plane scan, exposure & kill switch',
    aliases: 'risk manager exposure concentration util halt engine',
  },
  {
    nav: 'clearance',
    title: 'Clearance',
    subtitle: 'Claims & settlement readiness',
    aliases: 'claim rewards escrow clearing',
  },
  {
    nav: 'wallet',
    title: 'Wallet',
    subtitle: 'Available, allocated, withdraw',
    aliases: 'capital funds balance rails',
  },
  {
    nav: 'forum',
    title: 'Maker Forum',
    subtitle: 'Live maker chat & insights',
    aliases: 'forum chat social lounge insights spread community',
  },
  {
    nav: 'profile',
    title: 'Profile',
    subtitle: 'Standing, KYC, agency & Factory',
    aliases: 'account kyc kyb identity settings me progress xp rank badge standing',
  },
  {
    nav: 'settings',
    title: 'Settings',
    subtitle: 'Session & desk shortcuts',
    aliases: 'preferences config tools',
  },
];

function pack(...parts: Array<string | undefined | null | number | boolean>) {
  return parts
    .filter((p) => p !== undefined && p !== null && p !== false)
    .map(String)
    .join(' ')
    .toLowerCase();
}

export function buildSearchIndex(input: {
  offers: ProtocolOffer[];
  state: ProtocolDeskState;
}): SearchItem[] {
  const nav = NAV_ITEMS.map((item) => ({
    id: `nav:${item.nav}`,
    group: 'Navigate' as const,
    title: item.title,
    subtitle: item.subtitle,
    haystack: pack(item.title, item.subtitle, item.aliases, item.nav),
    action: { kind: 'nav' as const, nav: item.nav },
  }));

  const makerbook = input.offers.slice(0, 40).map((offer) => {
    const path = inferPathway(offer);
    const meta = pathwayMeta(path);
    return {
      id: `offer:${offer.requestId}`,
      group: 'Makerbook' as const,
      title: offer.title,
      subtitle: `${offer.venueName} · ${meta.shortLabel} · ${formatUsd(offer.capitalUsd)}`,
      haystack: pack(
        offer.title,
        offer.venueName,
        offer.kind,
        meta.label,
        meta.shortLabel,
        path,
        offer.requestId,
        ...offer.markets.map((m) => m.category),
        ...offer.markets.map((m) => m.title),
      ),
      action: { kind: 'offer' as const, offerId: offer.requestId },
    };
  });

  const book = input.state.positions
    .filter((p) => p.status !== 'closed')
    .slice(0, 24)
    .map((p) => ({
      id: `pos:${p.id}`,
      group: 'Book' as const,
      title: p.title,
      subtitle: `${p.venueName ?? 'Venue'} · ${formatUsd(p.capacityUsd)} · ${Math.round(p.fillPct)}% fill`,
      haystack: pack(p.title, p.venueName, p.kind, p.status, p.offerId, p.id),
      action: { kind: 'position' as const, positionId: p.id },
    }));

  const ports = input.state.ports.slice(0, 24).map((p) => ({
    id: `port:${p.id}`,
    group: 'Ports' as const,
    title: p.name,
    subtitle: `${p.shortName} · ${p.status}${p.openDemand ? ` · ${p.openDemand} demand` : ''}`,
    haystack: pack(p.name, p.shortName, p.status, p.id, p.region, 'port venue'),
    action: { kind: 'port' as const, portId: p.id },
  }));

  return [...nav, ...makerbook, ...book, ...ports];
}

export function filterSearchResults(items: SearchItem[], query: string, limit = 12) {
  const q = query.trim().toLowerCase();
  if (!q) {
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

export function groupResults(results: SearchItem[]) {
  const order: SearchGroup[] = ['Navigate', 'Makerbook', 'Book', 'Ports'];
  return order
    .map((group) => ({
      group,
      items: results.filter((item) => item.group === group),
    }))
    .filter((section) => section.items.length > 0);
}
