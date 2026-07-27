import { INTEGRATION_PAGES } from './integration';
import type { DocNavGroup, DocPage } from './types';

export const DOC_NAV: DocNavGroup[] = [
  {
    title: 'Network',
    items: [
      { label: 'Overview', href: '/network/overview' },
      { label: 'Thesis', href: '/network/thesis' },
      { label: 'Architecture', href: '/network/architecture' },
    ],
  },
  {
    title: 'Liquidity Manager',
    items: [
      { label: 'Getting started', href: '/manager/getting-started' },
      { label: 'Operator onboarding', href: '/manager/onboarding' },
      { label: 'Opfico Standards', href: '/manager/standards' },
      { label: 'Authentication', href: '/manager/authentication' },
      { label: 'Endpoints & transforms', href: '/manager/endpoints' },
      { label: 'Capabilities & stack exposure', href: '/manager/stack-contract' },
      { label: 'CLOB venues', href: '/manager/integrate-clob' },
      { label: 'CLOB + CTF venues', href: '/manager/integrate-clob-ctf' },
      { label: 'AMM venues', href: '/manager/integrate-amm' },
      { label: 'FIX venues', href: '/manager/integrate-fix' },
      { label: 'RFQ & custom', href: '/manager/integrate-rfq' },
      { label: 'Liquidity control', href: '/manager/liquidity-control' },
      { label: 'SLAs & monitoring', href: '/manager/sla' },
    ],
  },
  {
    title: 'Liquidity Protocol',
    items: [
      { label: 'Getting started', href: '/protocol/getting-started' },
      { label: 'Connect wallet', href: '/protocol/connect-wallet' },
      { label: 'Earning & offers', href: '/protocol/earning' },
      { label: 'Markets', href: '/protocol/markets' },
    ],
  },
  {
    title: 'Guides',
    items: [
      { label: 'For operators', href: '/guides/operators' },
      { label: 'For providers', href: '/guides/providers' },
      { label: 'Case studies', href: '/guides/case-studies' },
    ],
  },
  {
    title: 'Help',
    items: [
      { label: 'Accounts & access', href: '/help/accounts' },
      { label: 'Recovery', href: '/help/recovery' },
      { label: 'Support', href: '/help/support' },
    ],
  },
];

export const DOC_PAGES: DocPage[] = [
  {
    slug: 'network/overview',
    title: 'Network overview',
    description: 'How Opfico connects operators, providers, and prediction markets.',
    section: 'Network',
    body: [
      {
        type: 'p',
        text: 'Opfico is the liquidity infrastructure layer for prediction markets. It coordinates demand from market operators with capital and quoting from liquidity providers — so books stay deep, tight, and available.',
      },
      { type: 'h2', text: 'Three surfaces, one network' },
      {
        type: 'ul',
        items: [
          'Liquidity Manager — control plane for operators to define demand, SLAs, and monitoring.',
          'Liquidity Protocol — permissionless surface for providers to discover Makerbook and earn.',
          'Liquidity Factory — programmable tooling for custom market-making strategies (coming soon).',
        ],
      },
      {
        type: 'callout',
        title: 'Start here',
        text: 'Operators should begin with Manager getting started. Providers should begin with Protocol getting started.',
      },
    ],
  },
  {
    slug: 'network/thesis',
    title: 'Thesis',
    description: 'Why prediction markets need a dedicated liquidity layer.',
    section: 'Network',
    body: [
      {
        type: 'p',
        text: 'Prediction markets only work when prices are continuous and capital is reliably present. Fragmented venues, thin books, and ad-hoc maker relationships make that hard to sustain at scale.',
      },
      { type: 'h2', text: 'The gap' },
      {
        type: 'ul',
        items: [
          'Operators need measurable depth and spread without building a desk from scratch.',
          'Providers need clear offers, settlement, and performance feedback across venues.',
          'Neither side should rebuild the same routing, monitoring, and reward rails repeatedly.',
        ],
      },
      { type: 'h2', text: 'What Opfico ships' },
      {
        type: 'p',
        text: 'A shared network where demand is specified, capital is matched, fill quality is monitored, and rewards settle transparently — across Manager and Protocol as one stack.',
      },
      {
        type: 'callout',
        title: 'Product direction',
        text: 'Serious infrastructure first: operator control, provider access, and programmable liquidity — not a consumer social layer.',
      },
    ],
  },
  {
    slug: 'network/architecture',
    title: 'Architecture',
    description: 'How demand, routing, and settlement fit together.',
    section: 'Network',
    body: [
      { type: 'h2', text: 'Demand → supply → settlement' },
      {
        type: 'steps',
        items: [
          {
            title: 'Operators define demand',
            text: 'Set depth, spread, and SLA targets per market cluster inside Liquidity Manager.',
          },
          {
            title: 'Providers supply liquidity',
            text: 'Qualified makers discover offers in Liquidity Protocol and quote into live markets.',
          },
          {
            title: 'Opfico routes & settles',
            text: 'The network monitors fill quality, enforces performance, and settles rewards.',
          },
        ],
      },
      { type: 'h2', text: 'Boundaries' },
      {
        type: 'ul',
        items: [
          'Manager is authenticated and operator-facing.',
          'Protocol is wallet-connected and provider-facing.',
          'Shared network metrics and brand surfaces live on the Opfico website.',
        ],
      },
    ],
  },
  {
    slug: 'manager/getting-started',
    title: 'Manager — Getting started',
    description: 'Stand up Liquidity Manager for your prediction market venue.',
    section: 'Liquidity Manager',
    body: [
      {
        type: 'p',
        text: 'Liquidity Manager helps operators attract, route, and monitor liquidity with real-time control.',
      },
      { type: 'h2', text: 'Quick path' },
      {
        type: 'ol',
        items: [
          'Create an operator account and verify email.',
          'Complete profile setup (organization, role, region, timezone).',
          'Connect your venue in Router Configuration using Opfico Standards.',
          'Open the dashboard and define your first market cluster demand.',
          'Attach SLA targets and invite or discover providers through the network.',
        ],
      },
      {
        type: 'callout',
        title: 'Integration first',
        text: 'Before defining demand, map your exchange interface: Opfico Standards → Authentication → Endpoints & transforms, then the guide for your venue type (CLOB, CLOB + CTF, AMM, or RFQ & custom).',
      },
    ],
  },
  {
    slug: 'manager/onboarding',
    title: 'Operator onboarding',
    description: 'Accounts, verification, and profile setup for venues.',
    section: 'Liquidity Manager',
    body: [
      { type: 'h2', text: 'Account lifecycle' },
      {
        type: 'ul',
        items: [
          'Sign up with work email and secure password.',
          'Verify email before accessing operator tooling.',
          'Complete organization profile so routing and support can identify your venue.',
        ],
      },
      { type: 'h2', text: 'Recovery' },
      {
        type: 'p',
        text: 'Use account recovery if you lose access. Recovery links expire; request a new one from the login screen if needed. See Help → Recovery for details.',
      },
    ],
  },
  ...INTEGRATION_PAGES,
  {
    slug: 'manager/liquidity-control',
    title: 'Liquidity control',
    description: 'Procure, route, and monitor depth across markets.',
    section: 'Liquidity Manager',
    body: [
      {
        type: 'p',
        text: 'The control plane lets operators express demand clearly: which markets need liquidity, how deep, how tight, and under which performance rules.',
      },
      { type: 'h2', text: 'Core controls' },
      {
        type: 'ul',
        items: [
          'Market clusters — group related markets for shared targets.',
          'Depth & spread — define acceptable book quality.',
          'Routing preferences — prioritize providers that meet SLA history.',
          'Live monitoring — watch fill quality and availability in one place.',
        ],
      },
    ],
  },
  {
    slug: 'manager/sla',
    title: 'SLAs & monitoring',
    description: 'Define performance expectations and review outcomes.',
    section: 'Liquidity Manager',
    body: [
      {
        type: 'p',
        text: 'SLAs turn liquidity from a vague expectation into a measurable contract between operators and providers.',
      },
      { type: 'h2', text: 'What to specify' },
      {
        type: 'ul',
        items: [
          'Uptime / quoting presence during target windows.',
          'Maximum spread and minimum depth bands.',
          'Response expectations when markets gap or news hits.',
          'Escalation path when performance drifts.',
        ],
      },
      {
        type: 'callout',
        title: 'Tip',
        text: 'Start with a small cluster and tighten SLAs once baseline fill quality is stable.',
      },
    ],
  },
  {
    slug: 'protocol/getting-started',
    title: 'Protocol — Getting started',
    description: 'Provide liquidity and earn across prediction markets.',
    section: 'Liquidity Protocol',
    body: [
      {
        type: 'p',
        text: 'Liquidity Protocol connects providers with global prediction markets through permissionless market making.',
      },
      { type: 'h2', text: 'Quick path' },
      {
        type: 'ol',
        items: [
          'Open Protocol and connect a supported wallet.',
          'Review permissions — Opfico is non-custodial; you approve transactions.',
          'Browse open offers and markets.',
          'Allocate capital, quote, and track rewards.',
        ],
      },
    ],
  },
  {
    slug: 'protocol/connect-wallet',
    title: 'Connect wallet',
    description: 'Secure, non-custodial connection flow for providers.',
    section: 'Liquidity Protocol',
    body: [
      { type: 'h2', text: 'What connection means' },
      {
        type: 'ul',
        items: [
          'Secure & non-custodial — you keep control of funds and keys.',
          'View-only access first — public address visibility for session context.',
          'No signing without approval — every transaction requires your confirmation.',
        ],
      },
      {
        type: 'callout',
        title: 'Safety',
        text: 'Never share seed phrases. Opfico will never ask for them in-app or over support channels.',
      },
    ],
  },
  {
    slug: 'protocol/earning',
    title: 'Earning & offers',
    description: 'Discover offers, allocate capital, and track rewards.',
    section: 'Liquidity Protocol',
    body: [
      {
        type: 'p',
        text: 'Offers express operator demand in a form providers can evaluate: markets, targets, and expected reward mechanics.',
      },
      { type: 'h2', text: 'Provider loop' },
      {
        type: 'steps',
        items: [
          { title: 'Discover', text: 'Browse open offers across integrated markets.' },
          { title: 'Allocate', text: 'Commit capital and quote according to the offer constraints.' },
          { title: 'Earn', text: 'Track fills, performance, and rewards as activity settles.' },
        ],
      },
    ],
  },
  {
    slug: 'protocol/markets',
    title: 'Markets',
    description: 'How Protocol surfaces integrated prediction markets.',
    section: 'Liquidity Protocol',
    body: [
      {
        type: 'p',
        text: 'Protocol aggregates demand across venues so providers do not need a bespoke integration for every market operator.',
      },
      {
        type: 'ul',
        items: [
          'Integrated markets appear with clear offer metadata.',
          'Performance and uptime expectations are visible before you allocate.',
          'Settlement and rewards follow network rules for that offer.',
        ],
      },
    ],
  },
  {
    slug: 'guides/operators',
    title: 'Guide — Operators',
    description: 'Playbook for standing up institutional-grade liquidity.',
    section: 'Guides',
    body: [
      {
        type: 'p',
        text: 'Use this guide if you run a prediction market venue and need reliable depth without building a full market-making desk.',
      },
      { type: 'h2', text: 'Recommended sequence' },
      {
        type: 'ol',
        items: [
          'Read Network overview and Thesis.',
          'Complete Manager onboarding.',
          'Map your venue with Opfico Standards (Auth → Interface → Establish connection).',
          'Follow the exchange-type guide that matches you: CLOB, CLOB + CTF, AMM, or RFQ & custom.',
          'Define one market cluster with conservative SLAs in Liquidity control.',
          'Monitor for a full cycle, then expand clusters.',
        ],
      },
      {
        type: 'callout',
        title: 'Integration docs',
        text: 'Start with Opfico Standards, then Authentication and Endpoints & transforms. Use the CLOB / CLOB + CTF / AMM / RFQ guides for venue-specific mapping.',
      },
    ],
  },
  {
    slug: 'guides/providers',
    title: 'Guide — Providers',
    description: 'Playbook for market makers earning on Opfico Protocol.',
    section: 'Guides',
    body: [
      {
        type: 'p',
        text: 'Use this guide if you supply liquidity and want a clear path from wallet connect to rewards.',
      },
      { type: 'h2', text: 'Recommended sequence' },
      {
        type: 'ol',
        items: [
          'Read Protocol getting started and Connect wallet.',
          'Start with a single offer you fully understand.',
          'Track fill quality before scaling capital.',
          'Use earning docs to interpret rewards and performance.',
        ],
      },
    ],
  },
  {
    slug: 'guides/case-studies',
    title: 'Case studies',
    description: 'How venues deepen books and tighten spreads with Opfico.',
    section: 'Guides',
    body: [
      {
        type: 'p',
        text: 'Long-form case studies and partnership stories live in Opfico Insights. Early patterns we see across deployments:',
      },
      {
        type: 'ul',
        items: [
          'Operators who specify SLAs early get clearer provider matching.',
          'Providers who start narrow and scale after stable fills outperform opportunistic spraying.',
          'Shared monitoring reduces back-and-forth between venues and makers.',
        ],
      },
      {
        type: 'callout',
        title: 'Open Insights',
        text: 'Browse published case studies and partnership stories in Opfico Insights under Case studies.',
      },
    ],
  },
  {
    slug: 'help/accounts',
    title: 'Accounts & access',
    description: 'Login, signup, verification, and roles.',
    section: 'Help',
    body: [
      {
        type: 'p',
        text: 'Operator accounts live in Liquidity Manager. Protocol providers authenticate with wallets rather than Manager passwords.',
      },
      { type: 'h2', text: 'Common tasks' },
      {
        type: 'ul',
        items: [
          'Create an account from Manager signup.',
          'Verify email before dashboard access.',
          'Update organization profile during setup.',
          'Contact support if your role or venue needs to be remapped.',
        ],
      },
    ],
  },
  {
    slug: 'help/recovery',
    title: 'Recovery',
    description: 'Regain access to your Liquidity Manager account.',
    section: 'Help',
    body: [
      {
        type: 'ol',
        items: [
          'Open Manager login and choose account recovery.',
          'Enter the email on the account.',
          'Follow the reset link before it expires.',
          'Set a new password and sign in again.',
        ],
      },
      {
        type: 'callout',
        title: 'Still locked out?',
        text: 'Email support@opfico.network from your registered address with the organization name.',
      },
    ],
  },
  {
    slug: 'help/support',
    title: 'Support',
    description: 'How to reach Opfico for operators and providers.',
    section: 'Help',
    body: [
      {
        type: 'p',
        text: 'For product issues, onboarding blockers, or SLA escalations, contact support@opfico.network.',
      },
      {
        type: 'ul',
        items: [
          'Include your organization or wallet address (as relevant).',
          'Describe the market cluster or offer involved.',
          'Attach screenshots or transaction hashes when useful.',
        ],
      },
    ],
  },
];

export const DOC_BY_SLUG = Object.fromEntries(DOC_PAGES.map((page) => [page.slug, page])) as Record<
  string,
  DocPage
>;

export const DOC_HOME_CARDS = [
  {
    title: 'Network thesis',
    text: 'Why prediction markets need a dedicated liquidity layer.',
    href: '/network/thesis',
    tone: 'network' as const,
  },
  {
    title: 'Opfico Standards',
    text: 'Endpoint contracts, auth, transforms, and venue-type integration.',
    href: '/manager/standards',
    tone: 'manager' as const,
  },
  {
    title: 'Provider guides',
    text: 'Connect a wallet, take offers, and earn on Protocol.',
    href: '/guides/providers',
    tone: 'protocol' as const,
  },
  {
    title: 'Help center',
    text: 'Accounts, recovery, and how to reach support.',
    href: '/help/accounts',
    tone: 'help' as const,
  },
];
