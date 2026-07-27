import { liveJitter } from './useLivePulse';

export type ForumChannelId =
  | 'lounge'
  | 'spreads'
  | 'inventory'
  | 'routers'
  | 'insights'
  | 'agency';

export type ForumPostKind = 'chat' | 'insight' | 'alert' | 'question';

export type ForumChannel = {
  id: ForumChannelId;
  label: string;
  blurb: string;
};

export type ForumMaker = {
  id: string;
  name: string;
  handle: string;
  desk: string;
  region: string;
  rank: string;
  online: boolean;
  accent: number;
};

export type ForumPost = {
  id: string;
  channel: ForumChannelId;
  kind: ForumPostKind;
  authorId: string;
  body: string;
  tags: string[];
  createdAt: number;
  reactions: { fire: number; useful: number; agree: number };
  replies: number;
  pinned?: boolean;
  mine?: boolean;
};

export const FORUM_CHANNELS: ForumChannel[] = [
  { id: 'lounge', label: 'Lounge', blurb: 'Open maker chatter' },
  { id: 'spreads', label: 'Spreads', blurb: 'Quote width & skew' },
  { id: 'inventory', label: 'Inventory', blurb: 'Risk & book balance' },
  { id: 'routers', label: 'Routers', blurb: 'Path latency & hops' },
  { id: 'insights', label: 'Insights', blurb: 'Thesis & playbooks' },
  { id: 'agency', label: 'Agency', blurb: 'Factory & multi-seat' },
];

export const FORUM_MAKERS: ForumMaker[] = [
  {
    id: 'mk-nova',
    name: 'Nova Chen',
    handle: 'nova',
    desk: 'Apex Desk',
    region: 'APAC',
    rank: 'Prime',
    online: true,
    accent: 0,
  },
  {
    id: 'mk-rio',
    name: 'Rio Alvarez',
    handle: 'rio',
    desk: 'Horizon MM',
    region: 'AMER',
    rank: 'Maker',
    online: true,
    accent: 1,
  },
  {
    id: 'mk-sana',
    name: 'Sana Okonkwo',
    handle: 'sana',
    desk: 'Volt Prop',
    region: 'EMEA',
    rank: 'Prime',
    online: true,
    accent: 2,
  },
  {
    id: 'mk-kai',
    name: 'Kai Mendel',
    handle: 'kai',
    desk: 'Northline',
    region: 'EMEA',
    rank: 'Apprentice',
    online: true,
    accent: 3,
  },
  {
    id: 'mk-mira',
    name: 'Mira Soto',
    handle: 'mira',
    desk: 'Cascade Funds',
    region: 'AMER',
    rank: 'Agency',
    online: true,
    accent: 4,
  },
  {
    id: 'mk-jun',
    name: 'Jun Park',
    handle: 'jun',
    desk: 'Meridian Quant',
    region: 'APAC',
    rank: 'Maker',
    online: false,
    accent: 5,
  },
  {
    id: 'mk-eli',
    name: 'Eli Hart',
    handle: 'eli',
    desk: 'Atlas Co-MM',
    region: 'AMER',
    rank: 'Prime',
    online: true,
    accent: 0,
  },
  {
    id: 'mk-zara',
    name: 'Zara Ndiaye',
    handle: 'zara',
    desk: 'Prime Rails',
    region: 'EMEA',
    rank: 'Maker',
    online: true,
    accent: 2,
  },
];

const SAMPLE_BODIES: Array<{
  channel: ForumChannelId;
  kind: ForumPostKind;
  body: string;
  tags: string[];
}> = [
  {
    channel: 'spreads',
    kind: 'insight',
    body: 'Tightening 2bps on Horizon binary after inventory flipped short — still two-sided on the RFQ lane.',
    tags: ['horizon', 'bps'],
  },
  {
    channel: 'lounge',
    kind: 'chat',
    body: 'Anyone else seeing Apex fill rate spike after the campaign top-up? Desk just cleared three blocks.',
    tags: ['apex', 'fills'],
  },
  {
    channel: 'inventory',
    kind: 'alert',
    body: 'Util sitting at 78% on Cascade sports — pausing new commits until Force mirrors settle.',
    tags: ['cascade', 'util'],
  },
  {
    channel: 'routers',
    kind: 'insight',
    body: 'Standard path median 41ms → 36ms this hour. Private lane still locked but colo tease is real.',
    tags: ['latency', 'path'],
  },
  {
    channel: 'insights',
    kind: 'insight',
    body: 'Playbook: when directed contracts widen >12bps vs CLOB mid, fade with half size and restock on fill.',
    tags: ['directed', 'playbook'],
  },
  {
    channel: 'agency',
    kind: 'question',
    body: 'Factory seat plan — who runs shared clearance with dual-control on withdraw? Looking for ops notes.',
    tags: ['factory', 'clearance'],
  },
  {
    channel: 'lounge',
    kind: 'chat',
    body: 'gm makers — Meridian just posted a co-MM seat. Capital looks light; might be a scoop.',
    tags: ['co-mm'],
  },
  {
    channel: 'spreads',
    kind: 'chat',
    body: 'Skewing yes on election basket. RFQ counterparties still leaning no — edge is thin but sticky.',
    tags: ['rfq', 'skew'],
  },
  {
    channel: 'inventory',
    kind: 'insight',
    body: 'Swapped $180k inventory into Volt via risk-swap pathway. Book concentration down to 31%.',
    tags: ['swap', 'concentration'],
  },
  {
    channel: 'routers',
    kind: 'alert',
    body: 'Brief hop storm on Atlas → Prime. Quotes auto-pulled for 40s then recovered. Check path health.',
    tags: ['atlas', 'halt'],
  },
  {
    channel: 'insights',
    kind: 'insight',
    body: 'Fund pathway rebate stacks better than raw CLOB fees when fill% > 55. Tracking on Northline soccer.',
    tags: ['fund', 'rebate'],
  },
  {
    channel: 'agency',
    kind: 'chat',
    body: 'Drafting KYC packet tonight. Anyone know if source-of-funds attestation blocks private routers?',
    tags: ['kyc'],
  },
  {
    channel: 'lounge',
    kind: 'question',
    body: 'What XP farm are you running this week — ports, commits, or quote volume?',
    tags: ['xp', 'progress'],
  },
  {
    channel: 'spreads',
    kind: 'alert',
    body: 'Breached max spread on a Kalshi-style contract — desk risk blocked the quote. Policy saved us.',
    tags: ['risk', 'breach'],
  },
  {
    channel: 'inventory',
    kind: 'chat',
    body: 'Pending claimable just ticked — Clearance still pending though. Anyone syncing Manager?',
    tags: ['clearance'],
  },
];

let postSeq = 0;

function pick<T>(arr: T[], tick: number, salt: number): T {
  const j = liveJitter(tick, salt);
  const idx = Math.abs(Math.floor((j + 1) * 50 + tick + salt)) % arr.length;
  return arr[idx]!;
}

export function seedForumPosts(now = Date.now()): ForumPost[] {
  const makers = FORUM_MAKERS.filter((m) => m.id !== 'mk-jun');
  return SAMPLE_BODIES.slice(0, 10).map((sample, i) => {
    const author = makers[i % makers.length]!;
    postSeq += 1;
    return {
      id: `fp-seed-${postSeq}`,
      channel: sample.channel,
      kind: sample.kind,
      authorId: author.id,
      body: sample.body,
      tags: sample.tags,
      createdAt: now - (10 - i) * 47_000 - i * 3100,
      reactions: {
        fire: 2 + ((i * 3) % 7),
        useful: 1 + ((i * 5) % 9),
        agree: (i * 2) % 6,
      },
      replies: (i * 3) % 5,
      pinned: i === 4,
    };
  });
}

export function generateLiveForumPost(tick: number, now: number): ForumPost {
  const sample = pick(SAMPLE_BODIES, tick, 11);
  const makers = FORUM_MAKERS.filter((m) => m.online);
  const author = pick(makers.length ? makers : FORUM_MAKERS, tick, 19);
  postSeq += 1;
  const j = liveJitter(tick, 7);
  return {
    id: `fp-live-${postSeq}-${tick}`,
    channel: sample.channel,
    kind: sample.kind,
    authorId: author.id,
    body: sample.body,
    tags: sample.tags,
    createdAt: now,
    reactions: {
      fire: Math.max(0, Math.round(1 + j * 2)),
      useful: Math.max(0, Math.round(1 + liveJitter(tick, 3) * 2)),
      agree: Math.max(0, Math.round(liveJitter(tick, 5) + 1)),
    },
    replies: 0,
  };
}

export function onlineMakerCount(tick: number): number {
  const base = FORUM_MAKERS.filter((m) => m.online).length;
  return Math.max(3, base + Math.round(liveJitter(tick, 2) * 2));
}

export function typingMaker(tick: number): ForumMaker | null {
  if (tick % 4 !== 0 && tick % 5 !== 0) return null;
  const online = FORUM_MAKERS.filter((m) => m.online);
  return pick(online, tick, 41);
}

export function formatForumTime(ts: number, now: number): string {
  const delta = Math.max(0, now - ts);
  if (delta < 8_000) return 'just now';
  if (delta < 60_000) return `${Math.floor(delta / 1000)}s`;
  if (delta < 3_600_000) return `${Math.floor(delta / 60_000)}m`;
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

export function makerById(id: string) {
  return FORUM_MAKERS.find((m) => m.id === id);
}

export function makerInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'MM'
  );
}
