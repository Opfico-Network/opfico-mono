import type { InsightArticle, InsightCategoryMeta } from './types';

export const CATEGORIES: InsightCategoryMeta[] = [
  {
    id: 'insights',
    label: 'Insights',
    description: 'Market structure, liquidity theory, and network thinking.',
  },
  {
    id: 'case-studies',
    label: 'Case studies',
    description: 'How venues and desks deepen books with Opfico.',
  },
  {
    id: 'partnerships',
    label: 'Partnerships',
    description: 'Integrations and collaboration across the ecosystem.',
  },
  {
    id: 'operators',
    label: 'For operators',
    description: 'Education on liquidity control, SLAs, and venue growth.',
  },
  {
    id: 'providers',
    label: 'For providers',
    description: 'Guides, hacks, and tips for market makers and provisioners.',
  },
];

export const ARTICLES: InsightArticle[] = [
  {
    slug: 'liquidity-as-infrastructure',
    title: 'Liquidity is infrastructure — not a side quest',
    excerpt:
      'Why prediction markets need a dedicated liquidity layer the same way venues need clearing and custody.',
    category: 'insights',
    audience: 'Network',
    date: '2026-06-12',
    readMinutes: 6,
    featured: true,
    body: [
      {
        type: 'p',
        text: 'Most prediction markets treat liquidity as something that “shows up” once volume arrives. In practice, volume follows continuous, reliable quoting — and quoting follows clear demand, incentives, and feedback loops.',
      },
      { type: 'h2', text: 'The infrastructure framing' },
      {
        type: 'ul',
        items: [
          'Operators need measurable depth and spread without standing up a desk.',
          'Providers need portable offers and settlement across venues.',
          'Neither side should rebuild routing and monitoring for every market.',
        ],
      },
      {
        type: 'quote',
        text: 'Liquidity is not a feature you ship once. It is a service you operate continuously.',
        cite: 'Opfico Network thesis',
      },
      {
        type: 'callout',
        title: 'Read next',
        text: 'See the Network thesis in Docs for the product framing behind this essay.',
      },
    ],
  },
  {
    slug: 'tight-books-start-with-clear-demand',
    title: 'Tight books start with clear demand',
    excerpt:
      'Operators who specify depth, spread, and SLA windows get better maker matching than those who ask for “more liquidity.”',
    category: 'operators',
    audience: 'Operators',
    date: '2026-06-18',
    readMinutes: 5,
    featured: true,
    body: [
      {
        type: 'p',
        text: 'Vague demand produces vague supply. When a venue asks for “better liquidity,” providers cannot price risk, presence, or reward structure — so they either over-quote conservatively or skip the market.',
      },
      { type: 'h2', text: 'What to specify first' },
      {
        type: 'ul',
        items: [
          'Minimum depth bands during peak hours.',
          'Maximum acceptable spread by market cluster.',
          'Response expectations around news and gaps.',
          'How performance will be reviewed week over week.',
        ],
      },
      {
        type: 'callout',
        title: 'In the product',
        text: 'Liquidity Manager is built so these targets become first-class inputs — not a spreadsheet on the side.',
      },
    ],
  },
  {
    slug: 'provider-playbook-start-narrow',
    title: 'Provider playbook: start narrow, then scale',
    excerpt:
      'Desks that win on Opfico Protocol usually begin with one Makerbook listing they fully understand before spraying capital.',
    category: 'providers',
    audience: 'Providers',
    date: '2026-06-22',
    readMinutes: 5,
    featured: true,
    body: [
      {
        type: 'p',
        text: 'Permissionless access does not mean undisciplined allocation. The fastest way to lose edge is quoting every open offer with thin attention.',
      },
      { type: 'h2', text: 'A practical sequence' },
      {
        type: 'ul',
        items: [
          'Pick one offer with clear constraints and reward mechanics.',
          'Quote for a full cycle and review fill quality.',
          'Tighten your internal rules before adding a second cluster.',
          'Scale capital only after presence and PnL are stable.',
        ],
      },
      {
        type: 'quote',
        text: 'Width of markets is vanity. Consistency of presence is the edge.',
      },
    ],
  },
  {
    slug: 'venue-deepening-pilot',
    title: 'Case study: deepening a mid-tier venue in six weeks',
    excerpt:
      'How a prediction market operator moved from patchy books to SLA-backed depth using a focused Manager pilot.',
    category: 'case-studies',
    audience: 'Operators',
    date: '2026-07-02',
    readMinutes: 7,
    featured: true,
    body: [
      {
        type: 'p',
        text: 'A mid-tier venue came in with strong event coverage and thin continuous markets. Weekend depth collapsed; weekday spreads blew out after headlines.',
      },
      { type: 'h2', text: 'What changed' },
      {
        type: 'ul',
        items: [
          'Defined one cluster of ten high-traffic markets.',
          'Set conservative SLAs for presence and spread.',
          'Matched two providers through the network with weekly reviews.',
          'Expanded to a second cluster only after fill quality stabilized.',
        ],
      },
      {
        type: 'callout',
        title: 'Outcome pattern',
        text: 'Early wins came from narrower scope — not from turning every market “on” at once.',
      },
    ],
  },
  {
    slug: 'partnering-for-portable-liquidity',
    title: 'Partnerships: portable liquidity across venues',
    excerpt:
      'Why ecosystem partners integrate Opfico — and what “portable liquidity” means for operators and makers.',
    category: 'partnerships',
    audience: 'Partners',
    date: '2026-07-08',
    readMinutes: 4,
    body: [
      {
        type: 'p',
        text: 'Integrations matter when they reduce repeated work. Partners plug into Opfico so operators can express demand once and providers can evaluate offers without a bespoke stack per venue.',
      },
      { type: 'h2', text: 'What good partnerships look like' },
      {
        type: 'ul',
        items: [
          'Clear market metadata and offer surfaces.',
          'Shared performance signals both sides can trust.',
          'Settlement paths that do not invent new custody models.',
        ],
      },
    ],
  },
  {
    slug: 'sla-without-bureaucracy',
    title: 'SLAs without bureaucracy',
    excerpt:
      'How operators can write performance expectations that makers can actually execute against.',
    category: 'operators',
    audience: 'Operators',
    date: '2026-07-10',
    readMinutes: 5,
    body: [
      {
        type: 'p',
        text: 'An SLA that reads like a legal novel will not get quoted. An SLA that is three measurable bands often will.',
      },
      { type: 'h2', text: 'Keep it executable' },
      {
        type: 'ul',
        items: [
          'Presence windows instead of vague “always on.”',
          'Spread caps tied to market regimes.',
          'Escalation that starts with a conversation, not a penalty theater.',
        ],
      },
    ],
  },
  {
    slug: 'quoting-hacks-for-event-markets',
    title: 'Quoting hacks for event-driven markets',
    excerpt:
      'Tips provisioners use around news spikes, thin tails, and inventory that refuses to flatten.',
    category: 'providers',
    audience: 'Providers',
    date: '2026-07-14',
    readMinutes: 6,
    body: [
      {
        type: 'p',
        text: 'Event markets punish lazy inventory. The desks that survive treat news windows as first-class operating modes — not surprises.',
      },
      { type: 'h2', text: 'Field tips' },
      {
        type: 'ul',
        items: [
          'Pre-define widen / pull rules before the catalyst, not during it.',
          'Size down at the tails; most pain lives where depth is fake.',
          'Review missed fills separately from adverse selection — they teach different lessons.',
          'If an offer’s SLA conflicts with your risk book, skip it. Capacity is strategy.',
        ],
      },
      {
        type: 'callout',
        title: 'In Protocol',
        text: 'Read offer constraints carefully before allocating. Permissionless does not mean obligation-free.',
      },
    ],
  },
  {
    slug: 'measuring-what-matters',
    title: 'Measuring what matters in prediction-market liquidity',
    excerpt:
      'Depth, spread, and presence are table stakes. Here is how to read them without fooling yourself.',
    category: 'insights',
    audience: 'Network',
    date: '2026-07-16',
    readMinutes: 6,
    body: [
      {
        type: 'p',
        text: 'Averages lie. A market can look “liquid” on a daily average while being unusable for the two hours that matter.',
      },
      { type: 'h2', text: 'Prefer distributions' },
      {
        type: 'ul',
        items: [
          'Time-weighted presence over snapshot depth.',
          'Spread percentiles during peak demand.',
          'Recovery time after gaps — not just whether a gap happened.',
        ],
      },
    ],
  },
  {
    slug: 'maker-desk-checklist',
    title: 'A maker desk checklist before taking a new offer',
    excerpt:
      'Five questions provisioners should answer before committing capital on Protocol.',
    category: 'providers',
    audience: 'Providers',
    date: '2026-07-18',
    readMinutes: 4,
    body: [
      {
        type: 'ul',
        items: [
          'What is the presence window and can we staff it?',
          'What inventory can we absorb if the market gaps against us?',
          'How is reward calculated — and when does it settle?',
          'What does “good performance” look like for the operator?',
          'What is our exit rule if the cluster stops making sense?',
        ],
      },
    ],
  },
  {
    slug: 'operator-education-cluster-thinking',
    title: 'Think in clusters, not single markets',
    excerpt:
      'Operator education: why market clusters produce clearer demand and cleaner provider matching.',
    category: 'operators',
    audience: 'Operators',
    date: '2026-07-20',
    readMinutes: 5,
    body: [
      {
        type: 'p',
        text: 'Single-market RFQs create thrash. Clusters let you describe the book you actually need — correlated events, similar risk, shared hours.',
      },
      {
        type: 'callout',
        title: 'Try this',
        text: 'Start with ten markets that move together. Expand only after SLAs hold for a full cycle.',
      },
    ],
  },
];

export const ARTICLE_BY_SLUG = Object.fromEntries(
  ARTICLES.map((article) => [article.slug, article]),
) as Record<string, InsightArticle>;

export function articlesByCategory(category?: string) {
  if (!category || category === 'all') return ARTICLES;
  return ARTICLES.filter((article) => article.category === category);
}

export const FEATURED = ARTICLES.filter((article) => article.featured);
