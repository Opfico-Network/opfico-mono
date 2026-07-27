import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Banknote,
  BookMarked,
  BookOpen,
  Boxes,
  Braces,
  Cable,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDot,
  ClipboardList,
  Cloud,
  Code2,
  Cog,
  Coins,
  CreditCard,
  Database,
  Eye,
  EyeOff,
  Fingerprint,
  FlaskConical,
  Gauge,
  Gift,
  GitBranch,
  Globe,
  HeartPulse,
  Hexagon,
  Info,
  KeyRound,
  FileJson,
  Landmark,
  Layers,
  Link2,
  LoaderCircle,
  Lock,
  MessagesSquare,
  Network,
  Package,
  Pencil,
  Play,
  Radio,
  RefreshCw,
  Rocket,
  Save,
  Scale,
  Server,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Split,
  Store,
  Terminal,
  Timer,
  Undo2,
  UserCog,
  Wallet,
  Waves,
  Webhook,
  Zap,
  WandSparkles,
} from 'lucide-react';
import { ScrollHint } from '../components/ScrollHint';
import { scrollTourTarget } from '../components/scrollTourTarget';
import { DOCS_APP_URL } from '../urls';

const STEPS = [
  {
    id: 'stack',
    title: 'Integration stack',
    line1: 'Integration',
    line2: 'stack',
    full: 'Integration stack',
    detail: 'Engine, transports, language & environment',
    icon: Waves,
  },
  {
    id: 'auth',
    title: 'Authorize Accounts',
    line1: 'Authorize',
    line2: 'Accounts',
    full: 'Authorize Accounts',
    detail: 'Verify operator credentials',
    icon: Boxes,
  },
  {
    id: 'interface',
    title: 'Map Endpoints',
    line1: 'Map',
    line2: 'Endpoints',
    full: 'Map Endpoints',
    detail: 'Map, test & match standards',
    icon: BarChart3,
  },
  {
    id: 'policies',
    title: 'Routing Policies',
    line1: 'Routing',
    line2: 'Policies',
    full: 'Routing Policies',
    detail: 'Rules & automations for routes, risk & fills',
    icon: Settings2,
  },
  {
    id: 'deploy',
    title: 'Deploy Router',
    line1: 'Deploy',
    line2: 'Router',
    full: 'Deploy Router',
    detail: 'Deploy router to your cloud',
    icon: Cog,
  },
  {
    id: 'complete',
    title: 'Success',
    line1: 'Success',
    line2: '',
    full: 'Success',
    detail: 'Router live — open home',
    icon: Sparkles,
  },
] as const;

const WIZARD_STEPS = STEPS.filter((item) => item.id !== 'complete');

const TECH_PROFILE = [
  {
    id: 'engine',
    label: 'Engine',
    iconSrc: '/router-config/tech-engine.svg',
  },
  {
    id: 'database',
    label: 'Database',
    iconSrc: '/router-config/tech-database.svg',
  },
  {
    id: 'streaming',
    label: 'Streaming',
    iconSrc: '/router-config/tech-streaming.svg',
  },
  {
    id: 'endpoints',
    label: 'Endpoints',
    iconSrc: '/router-config/tech-endpoints.svg',
  },
  {
    id: 'language',
    label: 'Language',
    iconSrc: '/router-config/tech-language.svg',
  },
  {
    id: 'environment',
    label: 'Environment',
    iconSrc: '/router-config/tech-environment.svg',
  },
] as const;

type TechProfileId = (typeof TECH_PROFILE)[number]['id'];

const STACK_PROTOCOLS = [
  {
    id: 'rest',
    label: 'REST API',
    hint: 'HTTP/HTTPS',
    detail: 'Traditional RESTful API endpoints with JSON',
    icon: Globe,
  },
  {
    id: 'graphql',
    label: 'GraphQL',
    hint: 'Query Language',
    detail: 'GraphQL schema with queries, mutations & subscriptions',
    icon: Braces,
  },
  {
    id: 'grpc',
    label: 'gRPC',
    hint: 'RPC Framework',
    detail: 'High performance RPC with Protocol Buffers',
    icon: Server,
  },
  {
    id: 'fix',
    label: 'FIX Protocol',
    hint: 'Financial Information eXchange',
    detail: 'Standard for order entry and execution',
    icon: Cable,
  },
  {
    id: 'websocket',
    label: 'WebSocket',
    hint: 'Real-time',
    detail: 'WebSocket based real-time streaming interface',
    icon: Radio,
  },
  {
    id: 'jsonrpc',
    label: 'JSON-RPC',
    hint: 'RPC over JSON',
    detail: 'JSON-RPC 2.0 based communication',
    icon: FileJson,
  },
  {
    id: 'smart-contract',
    label: 'Smart Contract',
    hint: 'On-chain',
    detail: 'Interact via smart contracts on supported chains',
    icon: Hexagon,
  },
  {
    id: 'sdk',
    label: 'SDK / Library',
    hint: 'Native SDK',
    detail: 'Official SDK or client library provided by exchange',
    icon: Package,
  },
  {
    id: 'queue',
    label: 'Message Queue',
    hint: 'Kafka / NATS / RabbitMQ',
    detail: 'Message queue based integration',
    icon: MessagesSquare,
  },
  {
    id: 'custom',
    label: 'Custom Protocol',
    hint: 'Proprietary',
    detail: 'Custom binary or text protocol',
    icon: Settings2,
  },
] as const;

const STACK_LANGUAGES = [
  { id: 'typescript', label: 'TypeScript / Node' },
  { id: 'python', label: 'Python' },
  { id: 'go', label: 'Go' },
  { id: 'rust', label: 'Rust' },
  { id: 'java', label: 'Java / Kotlin' },
  { id: 'csharp', label: 'C# / .NET' },
  { id: 'other', label: 'Other' },
] as const;

const EXCHANGE_TYPES = [
  {
    id: 'clob',
    label: 'CLOB',
    hint: 'Central Limit Orderbook',
    style: 'Kalshi Style',
    styleTone: 'green',
    icon: Activity,
  },
  {
    id: 'clob-ctf',
    label: 'CLOB + CTF',
    hint: 'Hybrid Decentralized',
    style: 'Polymarket Style',
    styleTone: 'blue',
    icon: Layers,
  },
  {
    id: 'fpmm',
    label: 'FPMM',
    hint: 'Decentralized',
    style: 'Polymarket Style',
    styleTone: 'blue',
    icon: Gauge,
  },
  {
    id: 'cpmm',
    label: 'LMSR',
    hint: 'Backstop',
    style: 'Polymarket Style',
    styleTone: 'blue',
    icon: Boxes,
  },
  {
    id: 'rfq',
    label: 'RFQ',
    hint: 'Request quote',
    style: 'Quote Style',
    styleTone: 'blue',
    icon: Link2,
  },
  {
    id: 'custom',
    label: 'Custom',
    hint: 'Own adapter',
    style: 'Custom Style',
    styleTone: 'muted',
    icon: Settings2,
  },
] as const;

const ENGINE_FEATURED = ['clob', 'fpmm', 'cpmm', 'rfq'] as const;

const ENGINE_ART: Partial<Record<(typeof EXCHANGE_TYPES)[number]['id'], string>> = {
  clob: '/router-config/engine-clob.svg',
  'clob-ctf': '/router-config/engine-chart.svg',
  fpmm: '/router-config/engine-chart.svg',
  cpmm: '/router-config/engine-chart.svg',
  rfq: '/router-config/engine-chart.svg',
  custom: '/router-config/engine-chart.svg',
};

const AUTH_METHODS = [
  {
    id: 'api-key',
    label: 'API Key',
    hint: 'Simple API key in headers',
    icon: KeyRound,
  },
  {
    id: 'hmac',
    label: 'HMAC Signature',
    hint: 'HMAC-SHA256 signed requests',
    icon: Lock,
  },
  {
    id: 'oauth',
    label: 'OAuth 2.0',
    hint: 'OAuth 2.0 authorization flow',
    icon: ShieldCheck,
  },
  {
    id: 'jwt',
    label: 'JWT Bearer',
    hint: 'JWT token in Authorization header',
    icon: BadgeCheck,
  },
  {
    id: 'custom',
    label: 'Custom',
    hint: 'Custom auth mechanism',
    icon: Code2,
  },
] as const;

const ROUTING_OPTIONS = [
  { id: 'balanced', label: 'Balanced', hint: 'Blend fill quality and cost', icon: Gauge },
  { id: 'speed', label: 'Speed first', hint: 'Prefer fastest fills', icon: Zap },
  { id: 'depth', label: 'Depth first', hint: 'Prefer deepest books', icon: Layers },
] as const;

const POLICY_DOMAINS = [
  {
    id: 'smart-routing',
    label: 'Smart routing',
    hint: 'Route by objective',
    detail:
      'Apply the routing objective across venues and books for every liquidity request.',
    icon: GitBranch,
    group: 'optimize' as const,
  },
  {
    id: 'fill-quality',
    label: 'Fill quality',
    hint: 'Execution tune',
    detail: 'Prefer makers, batching, and time-in-force rules that improve fill quality.',
    icon: Sparkles,
    group: 'optimize' as const,
  },
  {
    id: 'venue-health',
    label: 'Venue health',
    hint: 'Failover',
    detail: 'Deprioritize or fail over when latency, errors, or stale books breach thresholds.',
    icon: HeartPulse,
    group: 'optimize' as const,
  },
  {
    id: 'inventory',
    label: 'Inventory balance',
    hint: 'Positioning',
    detail: 'Automate inventory skew and rebalance signals across markets.',
    icon: Boxes,
    group: 'optimize' as const,
  },
  {
    id: 'risk-limits',
    label: 'Risk limits',
    hint: 'Exposure caps',
    detail: 'Enforce per-market and portfolio notional, position, and loss limits.',
    icon: Scale,
    group: 'secure' as const,
  },
  {
    id: 'slippage-guard',
    label: 'Slippage guard',
    hint: 'Price protection',
    detail: 'Reject or reprice fills that breach max slippage or mid-price deviation.',
    icon: ShieldCheck,
    group: 'secure' as const,
  },
  {
    id: 'kill-switch',
    label: 'Kill switch',
    hint: 'Emergency halt',
    detail: 'Auto-pause routing on venue faults, data gaps, or an operator trigger.',
    icon: AlertTriangle,
    group: 'secure' as const,
  },
  {
    id: 'compliance',
    label: 'Compliance gates',
    hint: 'Trade filters',
    detail: 'Block disallowed markets, sizes, or counterparties before order send.',
    icon: Lock,
    group: 'secure' as const,
  },
] as const;

type PolicyDomainId = (typeof POLICY_DOMAINS)[number]['id'];

const DEFAULT_POLICY_DOMAINS: PolicyDomainId[] = [
  'smart-routing',
  'venue-health',
  'risk-limits',
  'slippage-guard',
  'kill-switch',
];

type SavedPolicy = {
  id: string;
  name: string;
  routingMode: (typeof ROUTING_OPTIONS)[number]['id'];
  domains: PolicyDomainId[];
  maxSlippageBps: string;
  maxNotional: string;
  maxDailyLoss: string;
  isDefault: boolean;
};

const INITIAL_DEFAULT_POLICY: SavedPolicy = {
  id: 'policy-default',
  name: 'Router default',
  routingMode: 'balanced',
  domains: DEFAULT_POLICY_DOMAINS,
  maxSlippageBps: '25',
  maxNotional: '250000',
  maxDailyLoss: '15000',
  isDefault: true,
};

const CLOUD_PROVIDERS = [
  {
    id: 'aws',
    label: 'Amazon Web Services',
    hint: 'EKS / ECS / EC2',
    detail: 'Deploy into your AWS account with operator-owned VPC and secrets.',
    icon: Cloud,
    regions: ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-south-1'],
  },
  {
    id: 'gcp',
    label: 'Google Cloud',
    hint: 'GKE / Cloud Run',
    detail: 'Run the router in your GCP project with Workload Identity.',
    icon: Globe,
    regions: ['us-central1', 'europe-west1', 'asia-south1'],
  },
  {
    id: 'azure',
    label: 'Microsoft Azure',
    hint: 'AKS / Container Apps',
    detail: 'Provision into your Azure subscription and resource group.',
    icon: Server,
    regions: ['eastus', 'westeurope', 'centralindia'],
  },
  {
    id: 'cloudflare',
    label: 'Cloudflare',
    hint: 'Workers / Containers',
    detail: 'Edge-proxied deploy with your Cloudflare account controls.',
    icon: Network,
    regions: ['global', 'enam', 'weur', 'apac'],
  },
  {
    id: 'digitalocean',
    label: 'DigitalOcean',
    hint: 'Kubernetes / Droplets',
    detail: 'Lightweight deploy for operators already on DigitalOcean.',
    icon: Waves,
    regions: ['nyc1', 'sfo3', 'ams3', 'blr1'],
  },
  {
    id: 'kubernetes',
    label: 'Bring your own K8s',
    hint: 'Any certified cluster',
    detail: 'Install into a cluster you operate — AWS, GCP, bare metal, or private cloud.',
    icon: Hexagon,
    regions: ['custom'],
  },
] as const;

type CloudProviderId = (typeof CLOUD_PROVIDERS)[number]['id'];

/**
 * Capability groups for prediction-market liquidity infrastructure.
 * Router maps these so Opfico can coordinate demand, authenticate provisioners,
 * execute inside the Opfico interface onto the venue, and keep a source of truth.
 */
const FUNDED_TEST_MIN_DEPOSIT = 100;
const FUNDED_TEST_CURRENCY = 'USDC';

type SecurityTier = 'observational' | 'elevated' | 'critical';

const CAPABILITY_GROUPS = [
  {
    id: 'identity',
    title: 'Venue identity',
    detail: 'Venue profile, fees, and health as the registry entry',
    icon: Fingerprint,
    requiresFundedAccount: false,
    operatorEnables: [
      'Register the venue in Opfico with fees and product types',
      'Gate routing on health / maintenance status',
    ],
    provisionerEnables: [
      'Discover venue metadata before committing capital',
      'See which Opfico capabilities the venue declares',
    ],
    security: {
      tier: 'observational' as SecurityTier,
      confidence: 'High when read-only and public metadata only',
      summary: 'Low blast radius — do not expose admin secrets on these targets.',
      controls: [
        'Prefer unauthenticated or read-scoped credentials',
        'No PII or private key material in profile/health payloads',
        'Rate-limit health checks to prevent probing abuse',
      ],
    },
  },
  {
    id: 'provisioner-auth',
    title: 'Provisioner auth',
    detail: 'Bind exchange keys to Liquidity Protocol provisioner identity',
    icon: UserCog,
    requiresFundedAccount: false,
    operatorEnables: [
      'Bind Protocol provisioners to venue accounts under scoped sessions',
      'Rotate and revoke provisioner access without remapping the whole router',
    ],
    provisionerEnables: [
      'Trade and fund through Opfico using bound venue credentials',
      'Refresh short-lived sessions without re-sharing long-lived secrets',
    ],
    security: {
      tier: 'critical' as SecurityTier,
      confidence: 'High only with scoped keys, encryption at rest, and no key echo in responses',
      summary: 'Highest sensitivity — binding leaks equal account takeover.',
      controls: [
        'Never return raw API secrets in bind/refresh responses',
        'Enforce least-privilege scopes per provisioner',
        'TLS everywhere; short-lived access tokens with refresh',
        'Audit bind / revoke / refresh events',
      ],
    },
  },
  {
    id: 'catalog',
    title: 'Market catalog',
    detail: 'Markets, outcomes, and condition metadata',
    icon: Store,
    requiresFundedAccount: false,
    operatorEnables: [
      'Publish tradeable markets into Manager demand routing',
      'Keep outcome / condition ids consistent across the network',
    ],
    provisionerEnables: [
      'Discover markets and outcome tokens to quote',
      'Align inventory with conditionId / tokenId metadata',
    ],
    security: {
      tier: 'observational' as SecurityTier,
      confidence: 'High for public catalog data with stable ids',
      summary: 'Safe to expose broadly if payloads stay non-sensitive.',
      controls: [
        'No account-level data in catalog responses',
        'Validate marketId / conditionId formats to avoid injection into downstream calls',
      ],
    },
  },
  {
    id: 'books',
    title: 'Books & quotes',
    detail: 'Depth snapshots and live quote streams',
    icon: Layers,
    requiresFundedAccount: false,
    operatorEnables: [
      'Route demand using live depth and top-of-book',
      'Compare venues on spread and available size',
    ],
    provisionerEnables: [
      'See the book they are quoting against',
      'Stream prices for quoting engines connected via Opfico',
    ],
    security: {
      tier: 'observational' as SecurityTier,
      confidence: 'High for public/market-data scopes; elevated if books are provisioner-private',
      summary: 'Market data leakage is usually acceptable; private books need scoped auth.',
      controls: [
        'Separate public MD credentials from trading credentials',
        'Authenticate private books; sign stream subscriptions',
        'Throttle snapshot fan-out',
      ],
    },
  },
  {
    id: 'events',
    title: 'Realtime events',
    detail: 'Webhooks and state streams for sync',
    icon: Waves,
    requiresFundedAccount: false,
    operatorEnables: [
      'Keep Opfico synchronized on fills, cancels, risk, and market changes',
      'Drive monitoring and SLA alerts from venue truth',
    ],
    provisionerEnables: [
      'Receive execution and risk events without polling',
      'Reconcile local bots against Opfico-mirrored state',
    ],
    security: {
      tier: 'elevated' as SecurityTier,
      confidence: 'Conditional — secure only with signed webhooks and authenticated streams',
      summary: 'Unsigned callbacks are a common vulnerability (spoofed fills/cancels).',
      controls: [
        'HMAC / signature verification on every webhook',
        'Rotate webhook secrets; reject skew / replay',
        'TLS to Opfico callback URLs; allowlist source IPs if possible',
      ],
    },
  },
  {
    id: 'execution',
    title: 'Order execution',
    detail: 'Place, amend, cancel — trades routed through Opfico',
    icon: ArrowLeftRight,
    requiresFundedAccount: true,
    operatorEnables: [
      'Route taker/maker flow onto the venue from Manager',
      'Enforce clientOrderId idempotency across retries',
    ],
    provisionerEnables: [
      'Place, amend, and cancel orders from the Opfico interface',
      'Trade under their bound venue account without leaving Opfico',
    ],
    security: {
      tier: 'critical' as SecurityTier,
      confidence: 'High only with funded test isolation, idempotency, and trade-scoped keys',
      summary: 'Direct capital at risk — weakest auth here is catastrophic.',
      controls: [
        'Dedicated funded test account before live mapping tests',
        'Trade scopes only — never reuse admin keys',
        'Require clientOrderId; reject idempotency conflicts',
        'Kill-switch path must be able to cancel working orders',
      ],
    },
  },
  {
    id: 'inventory',
    title: 'Fills & positions',
    detail: 'Execution reports and open exposure',
    icon: Activity,
    requiresFundedAccount: true,
    operatorEnables: [
      'Monitor fill quality and open exposure across provisioners',
      'Feed SLA and routing decisions with real executions',
    ],
    provisionerEnables: [
      'See fills and positions attributed to their account',
      'Manage inventory against Opfico-routed trades',
    ],
    security: {
      tier: 'elevated' as SecurityTier,
      confidence: 'High when responses are account-scoped and auth-bound',
      summary: 'Cross-tenant position leakage is the main vulnerability.',
      controls: [
        'Strict provisioner / account isolation on every query',
        'No global fill dumps without operator audit role',
        'Paginate and cursorize to limit bulk exfiltration',
      ],
    },
  },
  {
    id: 'capital',
    title: 'Capital & collateral',
    detail: 'Balances, deposits, withdrawals, locked funds',
    icon: Wallet,
    requiresFundedAccount: true,
    operatorEnables: [
      'See clearing balances that back routed liquidity',
      'Supervise deposit / withdraw rails used by provisioners',
    ],
    provisionerEnables: [
      'Fund and withdraw collateral for quoting',
      'Know available vs locked balances before accepting demand',
    ],
    security: {
      tier: 'critical' as SecurityTier,
      confidence: 'Conditional — withdraw paths need dual control and idempotency',
      summary: 'Funding endpoints are prime theft targets if over-scoped.',
      controls: [
        'Separate balances:read from funding:write scopes',
        'Idempotency-Key on every transfer',
        'Allowlist destinations; alert on anomalous withdraw size',
        'Funded test account only in sandbox mapping',
      ],
    },
  },
  {
    id: 'liquidity',
    title: 'Liquidity & demand',
    detail: 'Commitments plus routed demand / RFQ accept',
    icon: Zap,
    requiresFundedAccount: true,
    operatorEnables: [
      'Procure commitments against Manager demand clusters',
      'Route RFQs to eligible provisioners and capture quotes',
    ],
    provisionerEnables: [
      'Post liquidity commitments Opfico can route against',
      'Answer demand / RFQ and earn on accepted flow',
    ],
    security: {
      tier: 'elevated' as SecurityTier,
      confidence: 'High with authenticated dealers and quote binding',
      summary: 'RFQ spoofing / last-look abuse are the main risks.',
      controls: [
        'Authenticate every quote accept to the bound provisioner',
        'Bind quote TTL and size; reject stale accepts',
        'Audit commitment updates and pulls',
      ],
    },
  },
  {
    id: 'tokens',
    title: 'Conditional tokens',
    detail: 'Split, merge, and redeem prediction-market tokens',
    icon: Split,
    requiresFundedAccount: true,
    operatorEnables: [
      'Support CTF inventory ops required by CLOB+CTF venues',
      'Coordinate complete-set liquidity around resolution',
    ],
    provisionerEnables: [
      'Split / merge / redeem outcome inventory through Opfico',
      'Fund two-sided quotes from complete sets',
    ],
    security: {
      tier: 'critical' as SecurityTier,
      confidence: 'Conditional — on-chain/relayer paths need signed intents and replay protection',
      summary: 'Wrong conditionId or open redeem = irreversible fund loss.',
      controls: [
        'Validate conditionId / index sets server-side',
        'Sign or relay txs under the provisioner’s bound account only',
        'Simulate before broadcast where the chain stack allows',
      ],
    },
  },
  {
    id: 'lifecycle',
    title: 'Resolution & settle',
    detail: 'Outcome resolution and post-trade settlement',
    icon: Scale,
    requiresFundedAccount: false,
    operatorEnables: [
      'Track market resolution and dispute state',
      'Confirm trade settlement before releasing SLA credit',
    ],
    provisionerEnables: [
      'Know when inventory becomes redeemable',
      'Confirm settlement of Opfico-routed trades',
    ],
    security: {
      tier: 'elevated' as SecurityTier,
      confidence: 'High for read status; critical if your API allows proposing resolution',
      summary: 'Treat write-resolution as oracle-grade privilege.',
      controls: [
        'Prefer read-only resolution status for Opfico mapping',
        'If writes exist, restrict to oracle / admin roles — never provisioner trade keys',
      ],
    },
  },
  {
    id: 'incentives',
    title: 'Incentives',
    detail: 'Rewards accrual + non-custodial revenue-share payouts',
    icon: Gift,
    requiresFundedAccount: true,
    operatorEnables: [
      'Accrue maker/LP rewards and revenue-share obligations',
      'Instruct scheduled pulls from operator-controlled rails (never Opfico custody)',
      'Redistribute payout instructions to provisioner destinations',
    ],
    provisionerEnables: [
      'View accrued rewards and revenue share',
      'Receive payouts to their wallet/bank — Opfico only coordinates instructions',
    ],
    security: {
      tier: 'critical' as SecurityTier,
      confidence: 'High only when Opfico never holds balances and rails stay operator/provisioner-owned',
      summary: 'Non-custodial by design — Opfico instructs; it must not custody revenue or rewards.',
      controls: [
        'Operator retains control of escrow / revenue source accounts',
        'Destination allowlists for provisioner payouts',
        'Idempotent pull + payout instructions; full audit trail',
        'Mandatory when Settlement mode is Revenue share; optional for Escrow rewards',
      ],
    },
  },
  {
    id: 'risk',
    title: 'Risk controls',
    detail: 'Limits, kill switch, and exposure caps',
    icon: AlertTriangle,
    requiresFundedAccount: false,
    operatorEnables: [
      'Publish limits Opfico routing must honor',
      'Halt a provisioner, market, or venue under incident',
    ],
    provisionerEnables: [
      'See applicable limits before quoting',
      'Trigger cancel-all for their own account when scoped',
    ],
    security: {
      tier: 'critical' as SecurityTier,
      confidence: 'High when kill-switch is scoped and audited; dangerous if global and under-authenticated',
      summary: 'A forged kill-switch is a denial-of-liquidity attack.',
      controls: [
        'Separate read limits from kill-switch write authority',
        'Scope kill to provisioner by default; venue-wide only for operators',
        'Immutable audit log for every halt',
      ],
    },
  },
  {
    id: 'truth',
    title: 'Reconciliation',
    detail: 'Blotter and ledger sync — Opfico source of truth',
    icon: Database,
    requiresFundedAccount: false,
    operatorEnables: [
      'Rebuild Opfico truth after incidents or reconnects',
      'Prove fills and balances against venue checkpoints',
    ],
    provisionerEnables: [
      'Align their books with Opfico-reconciled history',
      'Dispute mismatches using canonical blotter rows',
    ],
    security: {
      tier: 'elevated' as SecurityTier,
      confidence: 'High with cursor auth and account scoping',
      summary: 'Full blotter exports are sensitive trading history.',
      controls: [
        'Authenticate and scope by provisioner / time window',
        'Cursor pagination; no unbounded dumps',
        'Integrity: treat venue checkpoint as authoritative, not stream cache',
      ],
    },
  },
] as const;

const PERF_CHECKS = [
  {
    id: 'latency',
    label: 'Latency',
    detail: 'Round-trip p50 / p99 under Opfico thresholds',
    icon: Timer,
    threshold: 'p99 < 250ms',
  },
  {
    id: 'speed',
    label: 'Speed',
    detail: 'Sustained request / event throughput',
    icon: Gauge,
    threshold: '≥ 40 rps',
  },
  {
    id: 'optimization',
    label: 'Optimization',
    detail: 'Payload efficiency and compression readiness',
    icon: Zap,
    threshold: 'payload ≤ 64KB',
  },
  {
    id: 'reliability',
    label: 'Reliability',
    detail: 'Success rate under concurrent load',
    icon: ShieldCheck,
    threshold: '≥ 99.5%',
  },
] as const;

const INTERFACE_ENDPOINTS = [
  {
    id: 'venue-profile',
    label: 'Venue profile',
    hint: 'Exchange identity, fee schedule, supported products',
    placeholder: 'https://api.exchange.com/v1/venue',
    icon: Fingerprint,
    group: 'identity' as const,
  },
  {
    id: 'venue-health',
    label: 'Health & capabilities',
    hint: 'Uptime, maintenance, declared Opfico capabilities',
    placeholder: 'https://api.exchange.com/v1/health',
    icon: HeartPulse,
    group: 'identity' as const,
  },
  {
    id: 'provisioner-bind',
    label: 'Provisioner key bind',
    hint: 'Link exchange API credentials to a Protocol provisioner',
    placeholder: 'https://api.exchange.com/v1/auth/bind',
    icon: UserCog,
    group: 'provisioner-auth' as const,
  },
  {
    id: 'auth-scopes',
    label: 'Auth scopes',
    hint: 'Granted permissions for market, trade, and capital actions',
    placeholder: 'https://api.exchange.com/v1/auth/scopes',
    icon: KeyRound,
    group: 'provisioner-auth' as const,
  },
  {
    id: 'auth-refresh',
    label: 'Session refresh',
    hint: 'Rotate tokens / signed-session renewal for live routing',
    placeholder: 'https://api.exchange.com/v1/auth/refresh',
    icon: RefreshCw,
    group: 'provisioner-auth' as const,
  },
  {
    id: 'markets',
    label: 'Markets catalog',
    hint: 'Tradeable prediction markets and status',
    placeholder: 'https://api.exchange.com/v1/markets',
    icon: Store,
    group: 'catalog' as const,
  },
  {
    id: 'outcomes',
    label: 'Outcomes & conditions',
    hint: 'Outcome tokens, condition IDs, strike metadata',
    placeholder: 'https://api.exchange.com/v1/markets/{id}/outcomes',
    icon: BookMarked,
    group: 'catalog' as const,
  },
  {
    id: 'orderbook',
    label: 'Order book snapshot',
    hint: 'Depth, mid, and tick for routing decisions',
    placeholder: 'https://api.exchange.com/v1/book',
    icon: Layers,
    group: 'books' as const,
  },
  {
    id: 'quotes',
    label: 'Live quotes stream',
    hint: 'Realtime bid / ask for Opfico routing',
    placeholder: 'wss://api.exchange.com/v1/quotes',
    icon: Radio,
    group: 'books' as const,
  },
  {
    id: 'webhooks',
    label: 'Event webhooks',
    hint: 'Fills, cancels, risk, and market-state callbacks',
    placeholder: 'https://api.exchange.com/v1/webhooks',
    icon: Webhook,
    group: 'events' as const,
  },
  {
    id: 'state-stream',
    label: 'State event stream',
    hint: 'Websocket feed Opfico mirrors as coordination truth',
    placeholder: 'wss://api.exchange.com/v1/events',
    icon: Waves,
    group: 'events' as const,
  },
  {
    id: 'orders',
    label: 'Order lifecycle',
    hint: 'Place / amend / cancel orders from Opfico UI',
    placeholder: 'https://api.exchange.com/v1/orders',
    icon: ArrowLeftRight,
    group: 'execution' as const,
  },
  {
    id: 'order-status',
    label: 'Order status',
    hint: 'Query working orders and reject reasons',
    placeholder: 'https://api.exchange.com/v1/orders/{id}',
    icon: ClipboardList,
    group: 'execution' as const,
  },
  {
    id: 'fills',
    label: 'Fills / executions',
    hint: 'Fill reports for trades executed through Opfico',
    placeholder: 'https://api.exchange.com/v1/fills',
    icon: Activity,
    group: 'inventory' as const,
  },
  {
    id: 'positions',
    label: 'Open positions',
    hint: 'Provisioner exposure by market / outcome',
    placeholder: 'https://api.exchange.com/v1/positions',
    icon: Gauge,
    group: 'inventory' as const,
  },
  {
    id: 'balances',
    label: 'Balances & collateral',
    hint: 'Available, locked, and clearing balances',
    placeholder: 'https://api.exchange.com/v1/balances',
    icon: Wallet,
    group: 'capital' as const,
  },
  {
    id: 'funding',
    label: 'Deposit & withdraw',
    hint: 'Move capital onto / off the venue for provisioning',
    placeholder: 'https://api.exchange.com/v1/funding',
    icon: Landmark,
    group: 'capital' as const,
  },
  {
    id: 'liquidity',
    label: 'Liquidity commitments',
    hint: 'Commit, update, and pull liquidity for Opfico demand',
    placeholder: 'https://api.exchange.com/v1/liquidity',
    icon: Zap,
    group: 'liquidity' as const,
  },
  {
    id: 'demand-rfq',
    label: 'Demand / RFQ accept',
    hint: 'Accept routed demand and return quotes to Manager',
    placeholder: 'https://api.exchange.com/v1/rfq',
    icon: Link2,
    group: 'liquidity' as const,
  },
  {
    id: 'token-split',
    label: 'Token split / merge',
    hint: 'Mint and recombine conditional outcome tokens',
    placeholder: 'https://api.exchange.com/v1/ctf/split',
    icon: Split,
    group: 'tokens' as const,
  },
  {
    id: 'token-redeem',
    label: 'Token redeem',
    hint: 'Redeem winning outcomes after resolution',
    placeholder: 'https://api.exchange.com/v1/ctf/redeem',
    icon: Coins,
    group: 'tokens' as const,
  },
  {
    id: 'resolutions',
    label: 'Market resolution',
    hint: 'Outcome declare, dispute, and finalization',
    placeholder: 'https://api.exchange.com/v1/resolutions',
    icon: Scale,
    group: 'lifecycle' as const,
  },
  {
    id: 'settlement',
    label: 'Trade settlement',
    hint: 'Mandatory clearing / settlement status for executed trades',
    placeholder: 'https://api.exchange.com/v1/settlements',
    icon: Banknote,
    group: 'lifecycle' as const,
    mandatory: true,
  },
  {
    id: 'rewards',
    label: 'Rewards accrual',
    hint: 'Maker rebates, escrow credits, and revenue-share balances',
    placeholder: 'https://api.exchange.com/v1/rewards',
    icon: Gift,
    group: 'incentives' as const,
    mandatoryForRevenueShare: true,
  },
  {
    id: 'revenue-share',
    label: 'Revenue share pull',
    hint: 'Scheduled non-custodial pull instruction from operator revenue rails',
    placeholder: 'https://api.exchange.com/v1/revenue/pull',
    icon: Landmark,
    group: 'incentives' as const,
    mandatoryForRevenueShare: true,
  },
  {
    id: 'incentives',
    label: 'Provisioner payout',
    hint: 'Instruct payout to provisioner destinations (Opfico never custodians)',
    placeholder: 'https://api.exchange.com/v1/incentives/payout',
    icon: Gift,
    group: 'incentives' as const,
    mandatoryForRevenueShare: true,
  },
  {
    id: 'risk-limits',
    label: 'Risk limits',
    hint: 'Position, notional, and rate limits Opfico must honor',
    placeholder: 'https://api.exchange.com/v1/risk/limits',
    icon: AlertTriangle,
    group: 'risk' as const,
  },
  {
    id: 'kill-switch',
    label: 'Kill switch',
    hint: 'Cancel-all / freeze routing for a provisioner or venue',
    placeholder: 'https://api.exchange.com/v1/risk/kill',
    icon: ShieldCheck,
    group: 'risk' as const,
  },
  {
    id: 'blotter',
    label: 'Trade blotter sync',
    hint: 'Canonical trade history for Opfico reconciliation',
    placeholder: 'https://api.exchange.com/v1/blotter',
    icon: ClipboardList,
    group: 'truth' as const,
  },
  {
    id: 'ledger',
    label: 'Ledger checkpoint',
    hint: 'Balance and position checkpoints as source of truth',
    placeholder: 'https://api.exchange.com/v1/ledger/checkpoint',
    icon: Database,
    group: 'truth' as const,
  },
] as const;

/** What configuring each endpoint enables, plus exposure security posture. */
const ENDPOINT_IMPACT: Record<
  (typeof INTERFACE_ENDPOINTS)[number]['id'],
  {
    operator: string;
    provisioner: string;
    tier: SecurityTier;
    assurance: string;
    harden: string;
  }
> = {
  'venue-profile': {
    operator: 'Publish venue fees/products into the Opfico registry',
    provisioner: 'Evaluate venue economics before allocating capital',
    tier: 'observational',
    assurance: 'High — safe when read-only and free of secrets',
    harden: 'No admin credentials on this path; strip internal-only fields',
  },
  'venue-health': {
    operator: 'Auto-pause routing when the venue is unhealthy',
    provisioner: 'Know when the venue can accept flow',
    tier: 'observational',
    assurance: 'High — prefer public health with capability flags only',
    harden: 'Rate-limit; never embed diagnostics that leak infra topology',
  },
  'provisioner-bind': {
    operator: 'Attach Protocol identities to venue accounts',
    provisioner: 'Activate trading under their exchange keys via Opfico',
    tier: 'critical',
    assurance: 'High only if secrets never leave encrypted storage / responses',
    harden: 'Scope keys; encrypt at rest; audit binds; no secret echo',
  },
  'auth-scopes': {
    operator: 'Verify least-privilege before enabling write capabilities',
    provisioner: 'See which actions their binding allows',
    tier: 'elevated',
    assurance: 'High when scopes are authoritative and short-lived',
    harden: 'Fail closed on missing trade/fund scopes for funded groups',
  },
  'auth-refresh': {
    operator: 'Keep provisioner sessions alive without re-collecting secrets',
    provisioner: 'Rotate access tokens for continuous quoting',
    tier: 'critical',
    assurance: 'Conditional — refresh tokens are equivalent to keys if leaked',
    harden: 'Rotate refresh tokens; bind to provisionerId; TLS only',
  },
  markets: {
    operator: 'Load markets into demand clusters and routing',
    provisioner: 'Discover tradeable markets',
    tier: 'observational',
    assurance: 'High for public catalogs',
    harden: 'Stable marketId namespace; no account data',
  },
  outcomes: {
    operator: 'Map outcomes/conditions for PM-native routing',
    provisioner: 'Align quotes and CTF inventory to token ids',
    tier: 'observational',
    assurance: 'High when ids are canonical and public',
    harden: 'Validate conditionId / tokenId formats',
  },
  orderbook: {
    operator: 'Price and size routing decisions from depth',
    provisioner: 'See resting liquidity before posting',
    tier: 'observational',
    assurance: 'High for public books; elevated for private',
    harden: 'Separate MD credentials from trading keys',
  },
  quotes: {
    operator: 'Stream top-of-book for live routing',
    provisioner: 'Feed quoting engines with venue mids',
    tier: 'observational',
    assurance: 'High with authenticated private streams',
    harden: 'Auth subscribe; protect against quote spoof injection',
  },
  webhooks: {
    operator: 'Receive signed venue callbacks into Opfico',
    provisioner: 'Get near-real-time fill/cancel/risk updates',
    tier: 'elevated',
    assurance: 'Low until signatures verify — unsigned hooks are unsafe',
    harden: 'HMAC secret, replay window, HTTPS callback, IP allowlist',
  },
  'state-stream': {
    operator: 'Mirror venue state as coordination truth',
    provisioner: 'Subscribe to account/market event topics',
    tier: 'elevated',
    assurance: 'Conditional on authenticated, topic-scoped streams',
    harden: 'Per-provisioner topics; signed frames; reconnect auth',
  },
  orders: {
    operator: 'Route order intents from Manager onto the venue',
    provisioner: 'Place/amend/cancel inside the Opfico interface',
    tier: 'critical',
    assurance: 'High only with trade-scoped keys + idempotency',
    harden: 'Funded test account; clientOrderId; never admin keys',
  },
  'order-status': {
    operator: 'Inspect working orders and rejects for SLA',
    provisioner: 'Track their order lifecycle',
    tier: 'elevated',
    assurance: 'High when account-scoped',
    harden: 'Forbid cross-account orderId reads',
  },
  fills: {
    operator: 'Measure fill quality and fee outcomes',
    provisioner: 'Reconcile executions to their strategy',
    tier: 'elevated',
    assurance: 'High with strict tenant isolation',
    harden: 'Scope by provisioner; paginate; no global dumps',
  },
  positions: {
    operator: 'Monitor open exposure across the network',
    provisioner: 'Manage inventory and risk limits',
    tier: 'elevated',
    assurance: 'High when provisioner-scoped',
    harden: 'Isolate positions; mask other makers’ books',
  },
  balances: {
    operator: 'See collateral backing routed liquidity',
    provisioner: 'Know available vs locked capital',
    tier: 'elevated',
    assurance: 'High for read with balances:read only',
    harden: 'Do not couple to withdraw authority',
  },
  funding: {
    operator: 'Supervise deposit/withdraw rails',
    provisioner: 'Move collateral on/off the venue',
    tier: 'critical',
    assurance: 'Conditional — withdraw is high-theft surface',
    harden: 'Idempotency-Key; destination allowlist; dual scope separation',
  },
  liquidity: {
    operator: 'Procure commitments against demand',
    provisioner: 'Post/update/pull liquidity Opfico can route',
    tier: 'elevated',
    assurance: 'High with authenticated dealers',
    harden: 'Bind commitment to provisioner; audit pulls',
  },
  'demand-rfq': {
    operator: 'Send demand and capture firm quotes',
    provisioner: 'Answer RFQs and win routed flow',
    tier: 'elevated',
    assurance: 'Conditional — requires quote TTL + auth',
    harden: 'Reject stale/spoofed accepts; bind quote to requestId',
  },
  'token-split': {
    operator: 'Enable complete-set inventory for CTF venues',
    provisioner: 'Mint/recombine outcome tokens for two-sided quotes',
    tier: 'critical',
    assurance: 'Conditional on signed/relayed intents + condition checks',
    harden: 'Validate conditionId; provisioner-bound signing; simulate when possible',
  },
  'token-redeem': {
    operator: 'Complete post-resolution capital release path',
    provisioner: 'Redeem winning outcomes to collateral',
    tier: 'critical',
    assurance: 'Conditional — wrong redeem params lose funds',
    harden: 'Gate on resolved markets; bind to holder account',
  },
  resolutions: {
    operator: 'Track outcome finality for SLA and redeem',
    provisioner: 'Know when redeem / settle is allowed',
    tier: 'elevated',
    assurance: 'High for read; critical if write/oracle propose is exposed',
    harden: 'Map read-only status to Opfico; lock oracle writes to admin',
  },
  settlement: {
    operator: 'Mandatory clearing status for Opfico-routed trades',
    provisioner: 'See settlement status of their executions',
    tier: 'elevated',
    assurance: 'High when read-scoped — required for every live router',
    harden: 'Mandatory map; no settlement mutation via trade keys',
  },
  rewards: {
    operator: 'Track escrow credits and revenue-share accruals',
    provisioner: 'See earned incentives / share balances',
    tier: 'observational',
    assurance: 'High for read accrual',
    harden: 'Keep separate from pull/payout write authority',
  },
  'revenue-share': {
    operator: 'Instruct scheduled pulls from operator-owned revenue rails',
    provisioner: 'Benefit from redistributed share — funds never sit at Opfico',
    tier: 'critical',
    assurance: 'High only when pulls are instructions to operator rails (non-custodial)',
    harden: 'Opfico must not hold balances; idempotent pull ids; rail allowlists',
  },
  incentives: {
    operator: 'Instruct provisioner payouts from escrow or pulled revenue',
    provisioner: 'Receive payouts to their wallet/bank destinations',
    tier: 'critical',
    assurance: 'Conditional — destination allowlists; Opfico coordinates only',
    harden: 'Non-custodial instruct-only; rate-limit; audit every payout',
  },
  'risk-limits': {
    operator: 'Publish caps Opfico must honor when routing',
    provisioner: 'See their notional/position/rate limits',
    tier: 'elevated',
    assurance: 'High for read limits',
    harden: 'Authoritative limits from risk system; cache short TTL',
  },
  'kill-switch': {
    operator: 'Halt provisioner/market/venue under incident',
    provisioner: 'Cancel-all for their own account when scoped',
    tier: 'critical',
    assurance: 'High when scoped + audited; unsafe if global under trade keys',
    harden: 'Separate kill authority; audit every halt; default provisioner scope',
  },
  blotter: {
    operator: 'Rebuild trade truth after incidents',
    provisioner: 'Canonical history for disputes',
    tier: 'elevated',
    assurance: 'High with cursor auth and time bounds',
    harden: 'No unbounded export; scope by account/window',
  },
  ledger: {
    operator: 'Checkpoint balances/positions as SoT',
    provisioner: 'Align books to venue checkpoint',
    tier: 'elevated',
    assurance: 'High when authenticated and as-of bounded',
    harden: 'Integrity checks; restrict who can pull full ledgers',
  },
};

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'SUBSCRIBE';
type ArgKind = 'path' | 'query' | 'body' | 'header';
type EndpointArgDef = {
  key: string;
  label: string;
  kind: ArgKind;
  required: boolean;
  placeholder: string;
  sample: string;
};

/** Request contract: method + arguments required when mapping / testing. */
const ENDPOINT_REQUESTS: Record<
  (typeof INTERFACE_ENDPOINTS)[number]['id'],
  { method: RequestMethod; args: EndpointArgDef[] }
> = {
  'venue-profile': {
    method: 'GET',
    args: [
      {
        key: 'environment',
        label: 'Environment',
        kind: 'query',
        required: false,
        placeholder: 'sandbox | production',
        sample: 'sandbox',
      },
    ],
  },
  'venue-health': {
    method: 'GET',
    args: [
      {
        key: 'verbose',
        label: 'Verbose capabilities',
        kind: 'query',
        required: false,
        placeholder: 'true',
        sample: 'true',
      },
    ],
  },
  'provisioner-bind': {
    method: 'POST',
    args: [
      {
        key: 'provisionerId',
        label: 'Provisioner ID',
        kind: 'body',
        required: true,
        placeholder: 'prov_…',
        sample: 'prov_01',
      },
      {
        key: 'venueAccountId',
        label: 'Venue account',
        kind: 'body',
        required: true,
        placeholder: 'acct_…',
        sample: 'acct_88',
      },
      {
        key: 'apiKeyId',
        label: 'API key ID',
        kind: 'body',
        required: true,
        placeholder: 'key_…',
        sample: 'key_demo',
      },
      {
        key: 'scopes',
        label: 'Requested scopes',
        kind: 'body',
        required: true,
        placeholder: 'read,trade,fund',
        sample: 'read,trade,fund',
      },
    ],
  },
  'auth-scopes': {
    method: 'GET',
    args: [
      {
        key: 'provisionerId',
        label: 'Provisioner ID',
        kind: 'query',
        required: true,
        placeholder: 'prov_…',
        sample: 'prov_01',
      },
    ],
  },
  'auth-refresh': {
    method: 'POST',
    args: [
      {
        key: 'refreshToken',
        label: 'Refresh token',
        kind: 'body',
        required: true,
        placeholder: 'rt_…',
        sample: 'rt_demo',
      },
      {
        key: 'provisionerId',
        label: 'Provisioner ID',
        kind: 'body',
        required: true,
        placeholder: 'prov_…',
        sample: 'prov_01',
      },
    ],
  },
  markets: {
    method: 'GET',
    args: [
      {
        key: 'status',
        label: 'Status filter',
        kind: 'query',
        required: false,
        placeholder: 'open | closed | all',
        sample: 'open',
      },
      {
        key: 'cursor',
        label: 'Cursor',
        kind: 'query',
        required: false,
        placeholder: 'page token',
        sample: '',
      },
      {
        key: 'limit',
        label: 'Limit',
        kind: 'query',
        required: false,
        placeholder: '50',
        sample: '50',
      },
    ],
  },
  outcomes: {
    method: 'GET',
    args: [
      {
        key: 'marketId',
        label: 'Market ID',
        kind: 'path',
        required: true,
        placeholder: 'mkt_…',
        sample: 'mkt_elec',
      },
    ],
  },
  orderbook: {
    method: 'GET',
    args: [
      {
        key: 'marketId',
        label: 'Market ID',
        kind: 'query',
        required: true,
        placeholder: 'mkt_…',
        sample: 'mkt_elec',
      },
      {
        key: 'depth',
        label: 'Depth levels',
        kind: 'query',
        required: false,
        placeholder: '20',
        sample: '20',
      },
    ],
  },
  quotes: {
    method: 'SUBSCRIBE',
    args: [
      {
        key: 'marketIds',
        label: 'Market IDs',
        kind: 'query',
        required: true,
        placeholder: 'mkt_a,mkt_b',
        sample: 'mkt_elec',
      },
      {
        key: 'channel',
        label: 'Channel',
        kind: 'query',
        required: false,
        placeholder: 'top | full',
        sample: 'top',
      },
    ],
  },
  webhooks: {
    method: 'POST',
    args: [
      {
        key: 'url',
        label: 'Callback URL',
        kind: 'body',
        required: true,
        placeholder: 'https://hooks.opfico…',
        sample: 'https://hooks.opfico.network/v1/venue',
      },
      {
        key: 'events',
        label: 'Events',
        kind: 'body',
        required: true,
        placeholder: 'fill,cancel,risk,market',
        sample: 'fill,cancel,risk,market',
      },
      {
        key: 'secret',
        label: 'Signing secret',
        kind: 'body',
        required: false,
        placeholder: 'whsec_…',
        sample: 'whsec_demo',
      },
    ],
  },
  'state-stream': {
    method: 'SUBSCRIBE',
    args: [
      {
        key: 'channels',
        label: 'Channels',
        kind: 'query',
        required: true,
        placeholder: 'orders,fills,markets',
        sample: 'orders,fills,markets,risk',
      },
      {
        key: 'provisionerId',
        label: 'Provisioner ID',
        kind: 'query',
        required: true,
        placeholder: 'prov_…',
        sample: 'prov_01',
      },
    ],
  },
  orders: {
    method: 'POST',
    args: [
      {
        key: 'marketId',
        label: 'Market ID',
        kind: 'body',
        required: true,
        placeholder: 'mkt_…',
        sample: 'mkt_elec',
      },
      {
        key: 'outcomeId',
        label: 'Outcome',
        kind: 'body',
        required: true,
        placeholder: 'yes | no | …',
        sample: 'yes',
      },
      {
        key: 'side',
        label: 'Side',
        kind: 'body',
        required: true,
        placeholder: 'buy | sell',
        sample: 'buy',
      },
      {
        key: 'price',
        label: 'Price',
        kind: 'body',
        required: true,
        placeholder: '0.00–1.00',
        sample: '0.55',
      },
      {
        key: 'size',
        label: 'Size',
        kind: 'body',
        required: true,
        placeholder: 'quantity',
        sample: '100',
      },
      {
        key: 'type',
        label: 'Order type',
        kind: 'body',
        required: true,
        placeholder: 'limit | market',
        sample: 'limit',
      },
      {
        key: 'clientOrderId',
        label: 'Client order ID',
        kind: 'body',
        required: true,
        placeholder: 'idempotency key',
        sample: 'cli_ord_01',
      },
    ],
  },
  'order-status': {
    method: 'GET',
    args: [
      {
        key: 'orderId',
        label: 'Order ID',
        kind: 'path',
        required: true,
        placeholder: 'ord_…',
        sample: 'ord_01',
      },
    ],
  },
  fills: {
    method: 'GET',
    args: [
      {
        key: 'marketId',
        label: 'Market ID',
        kind: 'query',
        required: false,
        placeholder: 'mkt_…',
        sample: 'mkt_elec',
      },
      {
        key: 'since',
        label: 'Since',
        kind: 'query',
        required: false,
        placeholder: 'ISO timestamp',
        sample: '2026-07-25T00:00:00Z',
      },
      {
        key: 'limit',
        label: 'Limit',
        kind: 'query',
        required: false,
        placeholder: '100',
        sample: '100',
      },
    ],
  },
  positions: {
    method: 'GET',
    args: [
      {
        key: 'marketId',
        label: 'Market ID',
        kind: 'query',
        required: false,
        placeholder: 'mkt_…',
        sample: 'mkt_elec',
      },
      {
        key: 'provisionerId',
        label: 'Provisioner ID',
        kind: 'query',
        required: true,
        placeholder: 'prov_…',
        sample: 'prov_01',
      },
    ],
  },
  balances: {
    method: 'GET',
    args: [
      {
        key: 'provisionerId',
        label: 'Provisioner ID',
        kind: 'query',
        required: true,
        placeholder: 'prov_…',
        sample: 'prov_01',
      },
      {
        key: 'asset',
        label: 'Asset',
        kind: 'query',
        required: false,
        placeholder: 'USDC',
        sample: 'USDC',
      },
    ],
  },
  funding: {
    method: 'POST',
    args: [
      {
        key: 'direction',
        label: 'Direction',
        kind: 'body',
        required: true,
        placeholder: 'deposit | withdraw',
        sample: 'deposit',
      },
      {
        key: 'asset',
        label: 'Asset',
        kind: 'body',
        required: true,
        placeholder: 'USDC',
        sample: 'USDC',
      },
      {
        key: 'amount',
        label: 'Amount',
        kind: 'body',
        required: true,
        placeholder: '1000',
        sample: '1000',
      },
      {
        key: 'idempotencyKey',
        label: 'Idempotency key',
        kind: 'header',
        required: true,
        placeholder: 'idem_…',
        sample: 'idem_fund_01',
      },
    ],
  },
  liquidity: {
    method: 'POST',
    args: [
      {
        key: 'marketId',
        label: 'Market ID',
        kind: 'body',
        required: true,
        placeholder: 'mkt_…',
        sample: 'mkt_elec',
      },
      {
        key: 'side',
        label: 'Side',
        kind: 'body',
        required: true,
        placeholder: 'bid | ask | both',
        sample: 'both',
      },
      {
        key: 'size',
        label: 'Committed size',
        kind: 'body',
        required: true,
        placeholder: 'notional or shares',
        sample: '5000',
      },
      {
        key: 'maxSpread',
        label: 'Max spread',
        kind: 'body',
        required: false,
        placeholder: '0.04',
        sample: '0.04',
      },
    ],
  },
  'demand-rfq': {
    method: 'POST',
    args: [
      {
        key: 'requestId',
        label: 'RFQ / demand ID',
        kind: 'body',
        required: true,
        placeholder: 'rfq_…',
        sample: 'rfq_01',
      },
      {
        key: 'marketId',
        label: 'Market ID',
        kind: 'body',
        required: true,
        placeholder: 'mkt_…',
        sample: 'mkt_elec',
      },
      {
        key: 'side',
        label: 'Side',
        kind: 'body',
        required: true,
        placeholder: 'buy | sell',
        sample: 'buy',
      },
      {
        key: 'size',
        label: 'Size',
        kind: 'body',
        required: true,
        placeholder: 'quantity',
        sample: '250',
      },
      {
        key: 'price',
        label: 'Quote price',
        kind: 'body',
        required: true,
        placeholder: '0.00–1.00',
        sample: '0.52',
      },
    ],
  },
  'token-split': {
    method: 'POST',
    args: [
      {
        key: 'conditionId',
        label: 'Condition ID',
        kind: 'body',
        required: true,
        placeholder: 'cond_…',
        sample: 'cond_01',
      },
      {
        key: 'amount',
        label: 'Amount',
        kind: 'body',
        required: true,
        placeholder: 'collateral units',
        sample: '100',
      },
      {
        key: 'collateral',
        label: 'Collateral asset',
        kind: 'body',
        required: true,
        placeholder: 'USDC',
        sample: 'USDC',
      },
    ],
  },
  'token-redeem': {
    method: 'POST',
    args: [
      {
        key: 'conditionId',
        label: 'Condition ID',
        kind: 'body',
        required: true,
        placeholder: 'cond_…',
        sample: 'cond_01',
      },
      {
        key: 'amount',
        label: 'Amount',
        kind: 'body',
        required: true,
        placeholder: 'token units',
        sample: '100',
      },
      {
        key: 'indexSets',
        label: 'Index sets',
        kind: 'body',
        required: false,
        placeholder: '1,2',
        sample: '1',
      },
    ],
  },
  resolutions: {
    method: 'GET',
    args: [
      {
        key: 'marketId',
        label: 'Market ID',
        kind: 'query',
        required: true,
        placeholder: 'mkt_…',
        sample: 'mkt_elec',
      },
    ],
  },
  settlement: {
    method: 'GET',
    args: [
      {
        key: 'tradeId',
        label: 'Trade ID',
        kind: 'query',
        required: true,
        placeholder: 'tr_…',
        sample: 'tr_01',
      },
    ],
  },
  rewards: {
    method: 'GET',
    args: [
      {
        key: 'provisionerId',
        label: 'Provisioner ID',
        kind: 'query',
        required: true,
        placeholder: 'prov_…',
        sample: 'prov_01',
      },
      {
        key: 'marketId',
        label: 'Market ID',
        kind: 'query',
        required: false,
        placeholder: 'mkt_…',
        sample: 'mkt_elec',
      },
    ],
  },
  'revenue-share': {
    method: 'POST',
    args: [
      {
        key: 'cadence',
        label: 'Cadence',
        kind: 'body',
        required: true,
        placeholder: 'daily | weekly | monthly',
        sample: 'weekly',
      },
      {
        key: 'rail',
        label: 'Payment rail',
        kind: 'body',
        required: true,
        placeholder: 'smart-contract | banking | stablecoin | other',
        sample: 'smart-contract',
      },
      {
        key: 'sourceAccount',
        label: 'Operator source account',
        kind: 'body',
        required: true,
        placeholder: 'operator-controlled revenue account',
        sample: 'acct_operator_rev',
      },
      {
        key: 'amount',
        label: 'Amount',
        kind: 'body',
        required: true,
        placeholder: 'pull amount',
        sample: '1000',
      },
      {
        key: 'asset',
        label: 'Asset',
        kind: 'body',
        required: true,
        placeholder: 'USDC',
        sample: 'USDC',
      },
      {
        key: 'idempotencyKey',
        label: 'Idempotency key',
        kind: 'header',
        required: true,
        placeholder: 'idem_pull_…',
        sample: 'idem_pull_01',
      },
    ],
  },
  incentives: {
    method: 'POST',
    args: [
      {
        key: 'amount',
        label: 'Amount',
        kind: 'body',
        required: true,
        placeholder: 'payout amount',
        sample: '25',
      },
      {
        key: 'asset',
        label: 'Asset',
        kind: 'body',
        required: true,
        placeholder: 'USDC',
        sample: 'USDC',
      },
      {
        key: 'destination',
        label: 'Provisioner destination',
        kind: 'body',
        required: true,
        placeholder: 'wallet / bank account',
        sample: 'acct_88',
      },
      {
        key: 'rail',
        label: 'Payout rail',
        kind: 'body',
        required: true,
        placeholder: 'smart-contract | banking | stablecoin | other',
        sample: 'stablecoin',
      },
    ],
  },
  'risk-limits': {
    method: 'GET',
    args: [
      {
        key: 'provisionerId',
        label: 'Provisioner ID',
        kind: 'query',
        required: true,
        placeholder: 'prov_…',
        sample: 'prov_01',
      },
    ],
  },
  'kill-switch': {
    method: 'POST',
    args: [
      {
        key: 'scope',
        label: 'Scope',
        kind: 'body',
        required: true,
        placeholder: 'provisioner | venue | market',
        sample: 'provisioner',
      },
      {
        key: 'targetId',
        label: 'Target ID',
        kind: 'body',
        required: true,
        placeholder: 'prov_ / mkt_ …',
        sample: 'prov_01',
      },
      {
        key: 'reason',
        label: 'Reason',
        kind: 'body',
        required: true,
        placeholder: 'operator note',
        sample: 'manual halt for risk review',
      },
    ],
  },
  blotter: {
    method: 'GET',
    args: [
      {
        key: 'since',
        label: 'Since',
        kind: 'query',
        required: true,
        placeholder: 'ISO timestamp',
        sample: '2026-07-25T00:00:00Z',
      },
      {
        key: 'cursor',
        label: 'Cursor',
        kind: 'query',
        required: false,
        placeholder: 'page token',
        sample: '',
      },
      {
        key: 'limit',
        label: 'Limit',
        kind: 'query',
        required: false,
        placeholder: '200',
        sample: '200',
      },
    ],
  },
  ledger: {
    method: 'GET',
    args: [
      {
        key: 'asOf',
        label: 'As of',
        kind: 'query',
        required: true,
        placeholder: 'ISO timestamp',
        sample: '2026-07-25T08:00:00Z',
      },
      {
        key: 'provisionerId',
        label: 'Provisioner ID',
        kind: 'query',
        required: false,
        placeholder: 'prov_…',
        sample: 'prov_01',
      },
    ],
  },
};

/** Required response fields per Opfico Standards (stack-agnostic shape). */
const ENDPOINT_SCHEMAS: Record<
  (typeof INTERFACE_ENDPOINTS)[number]['id'],
  {
    required: string[];
    sample: Record<string, unknown>;
    native: Record<string, unknown>;
    suggestedMap: Record<string, string>;
  }
> = {
  'venue-profile': {
    required: ['venueId', 'name', 'fees', 'products'],
    sample: {
      venueId: 'ex_acme',
      name: 'Acme Exchange',
      fees: { makerBps: 0, takerBps: 10 },
      products: ['binary', 'categorical'],
    },
    native: {
      id: 'ex_acme',
      exchange_name: 'Acme Exchange',
      fee_schedule: { maker: 0, taker: 10 },
      product_types: ['binary', 'categorical'],
    },
    suggestedMap: {
      venueId: 'id',
      name: 'exchange_name',
      fees: 'fee_schedule',
      products: 'product_types',
    },
  },
  'venue-health': {
    required: ['status', 'capabilities', 'ts'],
    sample: {
      status: 'healthy',
      capabilities: ['orders', 'books', 'ctf', 'rfq'],
      ts: '2026-07-25T08:00:00Z',
    },
    native: {
      state: 'healthy',
      caps: ['orders', 'books', 'ctf', 'rfq'],
      checked_at: '2026-07-25T08:00:00Z',
    },
    suggestedMap: { status: 'state', capabilities: 'caps', ts: 'checked_at' },
  },
  'provisioner-bind': {
    required: ['provisionerId', 'venueAccountId', 'scopes', 'status'],
    sample: {
      provisionerId: 'prov_01',
      venueAccountId: 'acct_88',
      scopes: ['read', 'trade', 'fund'],
      status: 'bound',
    },
    native: {
      opfico_provider: 'prov_01',
      exchange_account: 'acct_88',
      permissions: ['read', 'trade', 'fund'],
      state: 'bound',
    },
    suggestedMap: {
      provisionerId: 'opfico_provider',
      venueAccountId: 'exchange_account',
      scopes: 'permissions',
      status: 'state',
    },
  },
  'auth-scopes': {
    required: ['scopes', 'expiresAt'],
    sample: {
      scopes: ['markets:read', 'orders:write', 'balances:read'],
      expiresAt: '2026-07-26T08:00:00Z',
    },
    native: {
      grants: ['markets:read', 'orders:write', 'balances:read'],
      expiry: '2026-07-26T08:00:00Z',
    },
    suggestedMap: { scopes: 'grants', expiresAt: 'expiry' },
  },
  'auth-refresh': {
    required: ['accessToken', 'expiresAt', 'status'],
    sample: {
      accessToken: 'tok_…',
      expiresAt: '2026-07-25T09:00:00Z',
      status: 'active',
    },
    native: {
      token: 'tok_…',
      valid_until: '2026-07-25T09:00:00Z',
      state: 'active',
    },
    suggestedMap: { accessToken: 'token', expiresAt: 'valid_until', status: 'state' },
  },
  markets: {
    required: ['markets', 'updatedAt'],
    sample: {
      markets: [{ id: 'mkt_elec', title: 'US election', status: 'open' }],
      updatedAt: '2026-07-25T08:00:00Z',
    },
    native: {
      data: [{ market_id: 'mkt_elec', name: 'US election', state: 'open' }],
      last_synced: '2026-07-25T08:00:00Z',
    },
    suggestedMap: { markets: 'data', updatedAt: 'last_synced' },
  },
  outcomes: {
    required: ['marketId', 'outcomes', 'conditionId'],
    sample: {
      marketId: 'mkt_elec',
      conditionId: 'cond_01',
      outcomes: [
        { id: 'yes', tokenId: 'tok_yes' },
        { id: 'no', tokenId: 'tok_no' },
      ],
    },
    native: {
      market: 'mkt_elec',
      condition: 'cond_01',
      legs: [
        { key: 'yes', token: 'tok_yes' },
        { key: 'no', token: 'tok_no' },
      ],
    },
    suggestedMap: { marketId: 'market', outcomes: 'legs', conditionId: 'condition' },
  },
  orderbook: {
    required: ['marketId', 'bids', 'asks', 'ts'],
    sample: {
      marketId: 'mkt_elec',
      bids: [[0.54, 1200]],
      asks: [[0.56, 900]],
      ts: '2026-07-25T08:00:01Z',
    },
    native: {
      market: 'mkt_elec',
      buy: [[0.54, 1200]],
      sell: [[0.56, 900]],
      timestamp: '2026-07-25T08:00:01Z',
    },
    suggestedMap: { marketId: 'market', bids: 'buy', asks: 'sell', ts: 'timestamp' },
  },
  quotes: {
    required: ['marketId', 'bid', 'ask', 'ts'],
    sample: {
      marketId: 'mkt_elec',
      bid: 0.54,
      ask: 0.56,
      ts: '2026-07-25T08:00:01Z',
    },
    native: {
      market: 'mkt_elec',
      best_bid: 0.54,
      best_ask: 0.56,
      time: '2026-07-25T08:00:01Z',
    },
    suggestedMap: { marketId: 'market', bid: 'best_bid', ask: 'best_ask', ts: 'time' },
  },
  webhooks: {
    required: ['subscriptionId', 'events', 'status'],
    sample: {
      subscriptionId: 'wh_01',
      events: ['fill', 'cancel', 'risk', 'resolution'],
      status: 'active',
    },
    native: {
      hook_id: 'wh_01',
      topics: ['fill', 'cancel', 'risk', 'resolution'],
      state: 'active',
    },
    suggestedMap: { subscriptionId: 'hook_id', events: 'topics', status: 'state' },
  },
  'state-stream': {
    required: ['streamId', 'topics', 'status'],
    sample: {
      streamId: 'stream_01',
      topics: ['book', 'fill', 'market'],
      status: 'subscribed',
    },
    native: {
      channel: 'stream_01',
      feeds: ['book', 'fill', 'market'],
      state: 'subscribed',
    },
    suggestedMap: { streamId: 'channel', topics: 'feeds', status: 'state' },
  },
  orders: {
    required: ['orderId', 'status', 'side', 'size', 'marketId'],
    sample: {
      orderId: 'ord_01',
      marketId: 'mkt_elec',
      status: 'accepted',
      side: 'buy',
      size: '100',
    },
    native: {
      id: 'ord_01',
      market: 'mkt_elec',
      state: 'accepted',
      direction: 'buy',
      qty: '100',
    },
    suggestedMap: {
      orderId: 'id',
      marketId: 'market',
      status: 'state',
      side: 'direction',
      size: 'qty',
    },
  },
  'order-status': {
    required: ['orderId', 'status', 'filledSize', 'ts'],
    sample: {
      orderId: 'ord_01',
      status: 'partial',
      filledSize: '40',
      ts: '2026-07-25T08:01:00Z',
    },
    native: {
      id: 'ord_01',
      state: 'partial',
      filled: '40',
      updated: '2026-07-25T08:01:00Z',
    },
    suggestedMap: {
      orderId: 'id',
      status: 'state',
      filledSize: 'filled',
      ts: 'updated',
    },
  },
  fills: {
    required: ['fills', 'ts'],
    sample: {
      fills: [{ fillId: 'f_01', orderId: 'ord_01', price: '0.55', size: '40' }],
      ts: '2026-07-25T08:01:00Z',
    },
    native: {
      executions: [{ exec_id: 'f_01', order: 'ord_01', px: '0.55', qty: '40' }],
      as_of: '2026-07-25T08:01:00Z',
    },
    suggestedMap: { fills: 'executions', ts: 'as_of' },
  },
  positions: {
    required: ['positions', 'ts'],
    sample: {
      positions: [{ marketId: 'mkt_elec', outcomeId: 'yes', size: '40', avgPrice: '0.55' }],
      ts: '2026-07-25T08:01:00Z',
    },
    native: {
      open_positions: [{ market: 'mkt_elec', leg: 'yes', qty: '40', avg: '0.55' }],
      as_of: '2026-07-25T08:01:00Z',
    },
    suggestedMap: { positions: 'open_positions', ts: 'as_of' },
  },
  balances: {
    required: ['balances', 'currency'],
    sample: {
      currency: 'USDC',
      balances: { available: '250000', locked: '12000' },
    },
    native: {
      asset: 'USDC',
      wallet: { free: '250000', held: '12000' },
    },
    suggestedMap: { currency: 'asset', balances: 'wallet' },
  },
  funding: {
    required: ['transferId', 'direction', 'amount', 'status'],
    sample: {
      transferId: 'tr_01',
      direction: 'deposit',
      amount: '10000',
      status: 'confirmed',
    },
    native: {
      id: 'tr_01',
      side: 'deposit',
      value: '10000',
      state: 'confirmed',
    },
    suggestedMap: {
      transferId: 'id',
      direction: 'side',
      amount: 'value',
      status: 'state',
    },
  },
  liquidity: {
    required: ['commitmentId', 'status', 'notional', 'marketId'],
    sample: {
      commitmentId: 'liq_01',
      marketId: 'mkt_elec',
      status: 'active',
      notional: '50000',
    },
    native: {
      commitment_id: 'liq_01',
      market: 'mkt_elec',
      state: 'active',
      size_usd: '50000',
    },
    suggestedMap: {
      commitmentId: 'commitment_id',
      marketId: 'market',
      status: 'state',
      notional: 'size_usd',
    },
  },
  'demand-rfq': {
    required: ['rfqId', 'status', 'quote', 'marketId'],
    sample: {
      rfqId: 'rfq_01',
      marketId: 'mkt_elec',
      status: 'quoted',
      quote: { bid: 0.53, ask: 0.57, size: '5000' },
    },
    native: {
      request_id: 'rfq_01',
      market: 'mkt_elec',
      state: 'quoted',
      response: { bid: 0.53, ask: 0.57, size: '5000' },
    },
    suggestedMap: {
      rfqId: 'request_id',
      marketId: 'market',
      status: 'state',
      quote: 'response',
    },
  },
  'token-split': {
    required: ['txId', 'conditionId', 'amount', 'status'],
    sample: {
      txId: 'ctf_01',
      conditionId: 'cond_01',
      amount: '1000',
      status: 'confirmed',
    },
    native: {
      hash: 'ctf_01',
      condition: 'cond_01',
      qty: '1000',
      state: 'confirmed',
    },
    suggestedMap: {
      txId: 'hash',
      conditionId: 'condition',
      amount: 'qty',
      status: 'state',
    },
  },
  'token-redeem': {
    required: ['txId', 'conditionId', 'payout', 'status'],
    sample: {
      txId: 'red_01',
      conditionId: 'cond_01',
      payout: '1000',
      status: 'confirmed',
    },
    native: {
      hash: 'red_01',
      condition: 'cond_01',
      value: '1000',
      state: 'confirmed',
    },
    suggestedMap: {
      txId: 'hash',
      conditionId: 'condition',
      payout: 'value',
      status: 'state',
    },
  },
  resolutions: {
    required: ['marketId', 'outcome', 'resolvedAt', 'status'],
    sample: {
      marketId: 'mkt_elec',
      outcome: 'yes',
      resolvedAt: '2026-07-25T12:00:00Z',
      status: 'final',
    },
    native: {
      market_id: 'mkt_elec',
      result: 'yes',
      settled_at: '2026-07-25T12:00:00Z',
      state: 'final',
    },
    suggestedMap: {
      marketId: 'market_id',
      outcome: 'result',
      resolvedAt: 'settled_at',
      status: 'state',
    },
  },
  settlement: {
    required: ['settlementId', 'tradeIds', 'status', 'settledAt'],
    sample: {
      settlementId: 'set_01',
      tradeIds: ['f_01', 'f_02'],
      status: 'settled',
      settledAt: '2026-07-25T12:05:00Z',
    },
    native: {
      id: 'set_01',
      trades: ['f_01', 'f_02'],
      state: 'settled',
      completed_at: '2026-07-25T12:05:00Z',
    },
    suggestedMap: {
      settlementId: 'id',
      tradeIds: 'trades',
      status: 'state',
      settledAt: 'completed_at',
    },
  },
  rewards: {
    required: ['accrued', 'currency', 'ts'],
    sample: {
      accrued: '1250.5',
      currency: 'USDC',
      ts: '2026-07-25T08:00:00Z',
    },
    native: {
      earned: '1250.5',
      asset: 'USDC',
      as_of: '2026-07-25T08:00:00Z',
    },
    suggestedMap: { accrued: 'earned', currency: 'asset', ts: 'as_of' },
  },
  'revenue-share': {
    required: ['pullId', 'cadence', 'rail', 'status', 'custodial'],
    sample: {
      pullId: 'pull_01',
      cadence: 'weekly',
      rail: 'smart-contract',
      status: 'instructed',
      custodial: false,
    },
    native: {
      id: 'pull_01',
      schedule: 'weekly',
      payment_rail: 'smart-contract',
      state: 'instructed',
      holds_funds: false,
    },
    suggestedMap: {
      pullId: 'id',
      cadence: 'schedule',
      rail: 'payment_rail',
      status: 'state',
      custodial: 'holds_funds',
    },
  },
  incentives: {
    required: ['payoutId', 'amount', 'rail', 'status', 'custodial'],
    sample: {
      payoutId: 'inc_01',
      amount: '1250.5',
      rail: 'stablecoin',
      status: 'instructed',
      custodial: false,
    },
    native: {
      payout_id: 'inc_01',
      value: '1250.5',
      payment_rail: 'stablecoin',
      state: 'instructed',
      holds_funds: false,
    },
    suggestedMap: {
      payoutId: 'payout_id',
      amount: 'value',
      rail: 'payment_rail',
      status: 'state',
      custodial: 'holds_funds',
    },
  },
  'risk-limits': {
    required: ['limits', 'ts'],
    sample: {
      limits: { maxNotional: '500000', maxPosition: '50000', maxOrdersPerSec: 20 },
      ts: '2026-07-25T08:00:00Z',
    },
    native: {
      caps: { notional: '500000', position: '50000', ops: 20 },
      as_of: '2026-07-25T08:00:00Z',
    },
    suggestedMap: { limits: 'caps', ts: 'as_of' },
  },
  'kill-switch': {
    required: ['actionId', 'scope', 'status'],
    sample: {
      actionId: 'kill_01',
      scope: 'provisioner',
      status: 'armed',
    },
    native: {
      id: 'kill_01',
      target: 'provisioner',
      state: 'armed',
    },
    suggestedMap: { actionId: 'id', scope: 'target', status: 'state' },
  },
  blotter: {
    required: ['trades', 'cursor', 'ts'],
    sample: {
      trades: [{ tradeId: 'f_01', marketId: 'mkt_elec', price: '0.55', size: '40' }],
      cursor: 'cur_100',
      ts: '2026-07-25T08:01:00Z',
    },
    native: {
      rows: [{ trade_id: 'f_01', market: 'mkt_elec', px: '0.55', qty: '40' }],
      next: 'cur_100',
      as_of: '2026-07-25T08:01:00Z',
    },
    suggestedMap: { trades: 'rows', cursor: 'next', ts: 'as_of' },
  },
  ledger: {
    required: ['checkpointId', 'balances', 'positions', 'ts'],
    sample: {
      checkpointId: 'cp_01',
      balances: { USDC: '238000' },
      positions: [{ marketId: 'mkt_elec', size: '40' }],
      ts: '2026-07-25T08:01:00Z',
    },
    native: {
      id: 'cp_01',
      wallets: { USDC: '238000' },
      exposure: [{ market: 'mkt_elec', qty: '40' }],
      as_of: '2026-07-25T08:01:00Z',
    },
    suggestedMap: {
      checkpointId: 'id',
      balances: 'wallets',
      positions: 'exposure',
      ts: 'as_of',
    },
  },
};

type EndpointId = (typeof INTERFACE_ENDPOINTS)[number]['id'];
type GroupId = (typeof CAPABILITY_GROUPS)[number]['id'];
type PerfId = (typeof PERF_CHECKS)[number]['id'];
type ProtocolId = (typeof STACK_PROTOCOLS)[number]['id'];
type LanguageId = (typeof STACK_LANGUAGES)[number]['id'];
type EndpointLane = 'request' | 'stream';
type CheckStatus = 'idle' | 'checking' | 'pass' | 'fail';
type FieldMap = Record<string, string>;
type ArgValues = Record<string, string>;
type EndpointTest = {
  status: CheckStatus;
  message: string;
  missing: string[];
  missingArgs: string[];
  requestPreview: string;
  rawSample: string;
  transformedSample: string;
  usedTransform: boolean;
};
type PerfResult = {
  status: CheckStatus;
  metric: string;
  message: string;
};

/** How well each transport fits request-style vs stream-style capabilities. */
const PROTOCOL_LANE_SCORE: Record<ProtocolId, Record<EndpointLane, number>> = {
  rest: { request: 100, stream: 25 },
  graphql: { request: 90, stream: 75 },
  grpc: { request: 88, stream: 70 },
  websocket: { request: 35, stream: 100 },
  fix: { request: 96, stream: 15 },
  jsonrpc: { request: 86, stream: 20 },
  'smart-contract': { request: 80, stream: 5 },
  sdk: { request: 78, stream: 78 },
  queue: { request: 45, stream: 96 },
  custom: { request: 60, stream: 60 },
};

const DEFAULT_STACK_PROTOCOLS: ProtocolId[] = ['rest', 'websocket'];

function protocolLabel(id: ProtocolId) {
  return STACK_PROTOCOLS.find((item) => item.id === id)?.label ?? id;
}

function formatProtocolLabels(protocols: ProtocolId[]) {
  if (!protocols.length) return protocolLabel('rest');
  if (protocols.length === 1) return protocolLabel(protocols[0]);
  if (protocols.length === 2) {
    return `${protocolLabel(protocols[0])} + ${protocolLabel(protocols[1])}`;
  }
  return `${protocols.slice(0, -1).map(protocolLabel).join(', ')} + ${protocolLabel(
    protocols[protocols.length - 1],
  )}`;
}

function protocolsKey(protocols: ProtocolId[]) {
  return [...protocols].sort().join(',');
}

function endpointLane(endpointId: EndpointId): EndpointLane {
  const item = INTERFACE_ENDPOINTS.find((entry) => entry.id === endpointId);
  if (item && /^wss?:\/\//i.test(item.placeholder)) return 'stream';
  if (ENDPOINT_REQUESTS[endpointId]?.method === 'SUBSCRIBE') return 'stream';
  return 'request';
}

/** Pick the best selected transport for this capability (override wins when still selected). */
function protocolForEndpoint(
  endpointId: EndpointId,
  selected: ProtocolId[],
  override?: ProtocolId,
): ProtocolId {
  const selectedSafe = selected.length ? selected : DEFAULT_STACK_PROTOCOLS;
  if (override && selectedSafe.includes(override)) return override;

  const lane = endpointLane(endpointId);
  let best = selectedSafe[0];
  let bestScore = -1;
  for (const id of selectedSafe) {
    const score = PROTOCOL_LANE_SCORE[id][lane];
    if (score > bestScore) {
      bestScore = score;
      best = id;
    }
  }
  return best;
}

function toggleProtocolSelection(current: ProtocolId[], id: ProtocolId): ProtocolId[] {
  if (current.includes(id)) {
    if (current.length <= 1) return current;
    return current.filter((entry) => entry !== id);
  }
  return [...current, id];
}

const EMPTY_ENDPOINTS = Object.fromEntries(
  INTERFACE_ENDPOINTS.map((item) => [item.id, '']),
) as Record<EndpointId, string>;

const EMPTY_TESTS = Object.fromEntries(
  INTERFACE_ENDPOINTS.map((item) => [
    item.id,
    {
      status: 'idle' as const,
      message: '',
      missing: [] as string[],
      missingArgs: [] as string[],
      requestPreview: '',
      rawSample: '',
      transformedSample: '',
      usedTransform: false,
    },
  ]),
) as unknown as Record<EndpointId, EndpointTest>;

const EMPTY_ARGS = Object.fromEntries(
  INTERFACE_ENDPOINTS.map((item) => [
    item.id,
    Object.fromEntries(ENDPOINT_REQUESTS[item.id].args.map((arg) => [arg.key, ''])),
  ]),
) as unknown as Record<EndpointId, ArgValues>;

const EMPTY_TRANSFORMS = Object.fromEntries(
  INTERFACE_ENDPOINTS.map((item) => [
    item.id,
    Object.fromEntries(ENDPOINT_SCHEMAS[item.id].required.map((field) => [field, ''])),
  ]),
) as unknown as Record<EndpointId, FieldMap>;

const EMPTY_GROUP_PASSED = Object.fromEntries(
  CAPABILITY_GROUPS.map((item) => [item.id, false]),
) as unknown as Record<GroupId, boolean>;

const EMPTY_PERF = Object.fromEntries(
  CAPABILITY_GROUPS.map((group) => [
    group.id,
    Object.fromEntries(
      PERF_CHECKS.map((check) => [
        check.id,
        { status: 'idle' as const, metric: '', message: '' },
      ]),
    ),
  ]),
) as unknown as Record<GroupId, Record<PerfId, PerfResult>>;

function endpointsForGroup(groupId: GroupId) {
  return INTERFACE_ENDPOINTS.filter((item) => item.group === groupId);
}

function groupRequiresFundedAccount(groupId: GroupId) {
  return Boolean(CAPABILITY_GROUPS.find((group) => group.id === groupId)?.requiresFundedAccount);
}

function securityTierLabel(tier: SecurityTier) {
  if (tier === 'critical') return 'Critical exposure';
  if (tier === 'elevated') return 'Elevated exposure';
  return 'Observational';
}

function toPascalCase(id: string) {
  return id
    .split(/[-_./]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function toDotCase(id: string) {
  return id.replace(/-/g, '.');
}

function capabilityPath(placeholder: string, endpointId: string) {
  if (/^(https?|wss?):\/\//i.test(placeholder)) {
    try {
      const normalized = placeholder.replace(/^wss:/i, 'https:').replace(/^ws:/i, 'http:');
      const pathname = new URL(normalized).pathname.replace(/^\//, '');
      if (pathname) return pathname;
    } catch {
      /* fall through */
    }
  }
  return `v1/${endpointId}`;
}

/** Rewrite a capability’s REST-shaped placeholder into the selected transport target. */
function adaptTargetForProtocol(
  protocol: ProtocolId,
  placeholder: string,
  endpointId: string,
  host = 'api.exchange.com',
) {
  const path = capabilityPath(placeholder, endpointId);
  const pascal = toPascalCase(endpointId);
  const dotted = toDotCase(endpointId);
  const isStream =
    ENDPOINT_REQUESTS[endpointId as EndpointId]?.method === 'SUBSCRIBE' ||
    /^wss?:\/\//i.test(placeholder);

  switch (protocol) {
    case 'graphql':
      return isStream
        ? `wss://${host}/graphql#${pascal}`
        : `https://${host}/graphql#${pascal}`;
    case 'grpc':
      return `${host}:443/opfico.v1.Exchange/${pascal}`;
    case 'websocket':
      return `wss://${host}/v1/stream#${endpointId}`;
    case 'fix':
      return `fix://${host}:9876?BeginString=FIX.4.4&MsgType=D&OpficoCap=${endpointId}`;
    case 'jsonrpc':
      return `https://${host}/rpc#${dotted}`;
    case 'smart-contract':
      return `chain://polygon/0xExchange…#${pascal}`;
    case 'sdk':
      return `sdk://@exchange/client#${dotted}`;
    case 'queue':
      return isStream
        ? `kafka://opfico.${dotted}?group=opfico`
        : `kafka://opfico.${dotted}.commands?group=opfico`;
    case 'custom':
      return `adapter://exchange/${path}`;
    case 'rest':
    default:
      if (/^(https?|wss?):\/\//i.test(placeholder)) {
        return placeholder.replace(/api\.exchange\.com/gi, host);
      }
      return isStream ? `wss://${host}/${path}` : `https://${host}/${path}`;
  }
}

function placeholderForProtocol(
  protocol: ProtocolId,
  base: string,
  endpointId?: EndpointId,
) {
  if (!endpointId) {
    // Backward-compatible coarse placeholders when id is unknown.
    if (protocol === 'graphql') return 'https://api.exchange.com/graphql#Operation';
    if (protocol === 'grpc') return 'api.exchange.com:443/opfico.v1.Exchange/Operation';
    if (protocol === 'websocket') return 'wss://api.exchange.com/v1/stream#channel';
    if (protocol === 'fix') {
      return 'fix://exchange.example.com:9876?BeginString=FIX.4.4&MsgType=D';
    }
    if (protocol === 'jsonrpc') return 'https://api.exchange.com/rpc#method';
    if (protocol === 'smart-contract') return 'chain://polygon/0xExchange…#method';
    if (protocol === 'sdk') return 'sdk://@exchange/client#method';
    if (protocol === 'queue') return 'kafka://opfico.topic?group=opfico';
    if (protocol === 'custom') return 'adapter://exchange/capability';
    return base;
  }
  return adaptTargetForProtocol(protocol, base, endpointId);
}

function verbForProtocol(protocol: ProtocolId, method: RequestMethod) {
  if (protocol === 'graphql') {
    if (method === 'SUBSCRIBE') return 'SUB';
    if (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
      return 'MUTATION';
    }
    return 'QUERY';
  }
  if (protocol === 'grpc') return 'RPC';
  if (protocol === 'websocket') return method === 'SUBSCRIBE' ? 'SUB' : 'MSG';
  if (protocol === 'fix') return 'FIX';
  if (protocol === 'jsonrpc') return 'RPC';
  if (protocol === 'smart-contract') return 'CALL';
  if (protocol === 'sdk') return 'SDK';
  if (protocol === 'queue') return method === 'SUBSCRIBE' ? 'CONSUME' : 'PUBLISH';
  if (protocol === 'custom') return 'INVOKE';
  return method;
}

function argKindLabel(protocol: ProtocolId, kind: EndpointArgDef['kind']) {
  if (protocol === 'graphql') {
    if (kind === 'body') return 'variable';
    if (kind === 'query') return 'argument';
    if (kind === 'path') return 'fragment';
  }
  if (protocol === 'grpc' || protocol === 'jsonrpc' || protocol === 'sdk') {
    if (kind === 'body' || kind === 'query') return 'field';
    if (kind === 'path') return 'param';
  }
  if (protocol === 'queue') {
    if (kind === 'path') return 'key';
    if (kind === 'body') return 'payload';
    if (kind === 'query') return 'header';
  }
  if (protocol === 'smart-contract') {
    if (kind === 'body' || kind === 'query') return 'arg';
    if (kind === 'path') return 'selector';
  }
  return kind;
}

/** Demo targets include "opfico" so the harness returns Standards-shaped JSON. */
function demoTargetForEndpoint(
  item: (typeof INTERFACE_ENDPOINTS)[number],
  protocol: ProtocolId,
) {
  return adaptTargetForProtocol(protocol, item.placeholder, item.id, 'demo.opfico.network').replace(
    /0xExchange/g,
    '0xOpficoDemo',
  );
}

function looksValidTarget(protocol: ProtocolId, value: string) {
  const trimmed = value.trim();
  if (trimmed.length < 6) return false;
  // Groups may mix HTTP + streaming targets even when a primary protocol is selected.
  if (/^(https?|wss?):\/\//i.test(trimmed)) return true;
  if (/^fix(s)?:\/\//i.test(trimmed)) return true;
  if (/^(sdk|kafka|nats|amqp|chain|adapter):\/\//i.test(trimmed)) return true;
  if (protocol === 'fix') {
    return /fix/i.test(trimmed) || /:\d+/.test(trimmed) || /MsgType=/i.test(trimmed);
  }
  if (protocol === 'smart-contract') {
    return /0x[a-fA-F0-9]{6,}/.test(trimmed) || /chain:/i.test(trimmed);
  }
  if (protocol === 'sdk') {
    return /sdk:/i.test(trimmed) || trimmed.includes('#') || trimmed.includes('@');
  }
  if (protocol === 'queue') {
    return /(kafka|nats|amqp|queue):/i.test(trimmed) || trimmed.includes('topic');
  }
  if (protocol === 'jsonrpc') {
    return trimmed.includes('rpc') || /^(https?):\/\//i.test(trimmed);
  }
  if (protocol === 'grpc') return /[:/]/.test(trimmed);
  return trimmed.includes('://') || trimmed.includes('/');
}

function getByPath(source: unknown, path: string): unknown {
  if (!path.trim()) return undefined;
  return path.split('.').reduce<unknown>((current, key) => {
    if (current == null || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[key];
  }, source);
}

function missingRequiredArgs(id: EndpointId, values: ArgValues) {
  return ENDPOINT_REQUESTS[id].args
    .filter((arg) => arg.required && !values[arg.key]?.trim())
    .map((arg) => arg.key);
}

function buildRequestPreview(
  id: EndpointId,
  target: string,
  values: ArgValues,
  protocol: ProtocolId = 'rest',
) {
  const spec = ENDPOINT_REQUESTS[id];
  let path = target.trim();
  const query: Record<string, string> = {};
  const body: Record<string, string> = {};
  const headers: Record<string, string> = {};

  for (const arg of spec.args) {
    const value = values[arg.key]?.trim() ?? '';
    if (!value) continue;
    if (arg.kind === 'path') {
      path = path
        .replace(`{${arg.key}}`, encodeURIComponent(value))
        .replace(`:${arg.key}`, encodeURIComponent(value));
    } else if (arg.kind === 'query') {
      query[arg.key] = value;
    } else if (arg.kind === 'body') {
      body[arg.key] = value;
    } else if (arg.kind === 'header') {
      headers[arg.key] = value;
    }
  }

  const verb = verbForProtocol(protocol, spec.method);
  const params = { ...query, ...body };

  if (protocol === 'graphql') {
    return JSON.stringify(
      {
        transport: 'graphql',
        operationType: verb.toLowerCase(),
        endpoint: path,
        variables: params,
        ...(Object.keys(headers).length ? { headers } : {}),
      },
      null,
      2,
    );
  }

  if (protocol === 'grpc') {
    return JSON.stringify(
      {
        transport: 'grpc',
        rpc: path,
        request: params,
        ...(Object.keys(headers).length ? { metadata: headers } : {}),
      },
      null,
      2,
    );
  }

  if (protocol === 'websocket') {
    return JSON.stringify(
      {
        transport: 'websocket',
        channel: path,
        action: verb,
        payload: params,
      },
      null,
      2,
    );
  }

  if (protocol === 'fix') {
    return JSON.stringify(
      {
        transport: 'fix',
        session: path,
        fields: params,
      },
      null,
      2,
    );
  }

  if (protocol === 'jsonrpc') {
    return JSON.stringify(
      {
        transport: 'jsonrpc',
        jsonrpc: '2.0',
        method: path.includes('#') ? path.split('#').pop() : path,
        params,
        ...(Object.keys(headers).length ? { headers } : {}),
      },
      null,
      2,
    );
  }

  if (protocol === 'smart-contract') {
    return JSON.stringify(
      {
        transport: 'smart-contract',
        call: path,
        args: params,
      },
      null,
      2,
    );
  }

  if (protocol === 'sdk') {
    return JSON.stringify(
      {
        transport: 'sdk',
        method: path,
        args: params,
      },
      null,
      2,
    );
  }

  if (protocol === 'queue') {
    return JSON.stringify(
      {
        transport: 'queue',
        topic: path,
        action: verb,
        message: params,
      },
      null,
      2,
    );
  }

  if (protocol === 'custom') {
    return JSON.stringify(
      {
        transport: 'custom',
        invoke: path,
        args: params,
        ...(Object.keys(headers).length ? { headers } : {}),
      },
      null,
      2,
    );
  }

  const search = new URLSearchParams(query).toString();
  const url = search ? `${path}${path.includes('?') ? '&' : '?'}${search}` : path;
  return JSON.stringify(
    {
      transport: 'rest',
      method: verb,
      url,
      ...(Object.keys(headers).length ? { headers } : {}),
      ...(Object.keys(body).length ? { body } : {}),
    },
    null,
    2,
  );
}

function applyFieldTransform(raw: Record<string, unknown>, map: FieldMap) {
  const entries = Object.entries(map).filter(([, source]) => source.trim());
  if (entries.length === 0) return null;
  const output: Record<string, unknown> = {};
  for (const [target, source] of entries) {
    output[target] = getByPath(raw, source);
  }
  return output;
}

function missingRequiredFields(payload: Record<string, unknown> | null, required: string[]) {
  if (!payload) return [...required];
  return required.filter((field) => payload[field] === undefined || payload[field] === null);
}

function hasActiveTransform(map: FieldMap) {
  return Object.values(map).some((value) => value.trim().length > 0);
}

export type RouterConfigCompletePayload = {
  name: string;
  exchangeType: string;
  environment: string;
  protocols: string;
  language: string;
  authMethod: string;
  routingMode: string;
  policyCount: number;
  defaultPolicyName: string;
  savedPolicyCount: number;
  cloudProvider: string;
  cloudRegion: string;
};

type RouterConfigViewProps = {
  onExit: () => void;
  onComplete: (payload: RouterConfigCompletePayload) => void;
  /** Emits wizard step index for the live instructor overlay. */
  onStepChange?: (step: number) => void;
  /** Emits Integration stack tech-profile submenu for the live instructor. */
  onTechPanelChange?: (panel: string) => void;
};

export function RouterConfigView({
  onExit,
  onComplete,
  onStepChange,
  onTechPanelChange,
}: RouterConfigViewProps) {
  const [step, setStep] = useState(0);
  const [techPanel, setTechPanel] = useState<TechProfileId>('engine');
  const [stackVisited, setStackVisited] = useState<Set<TechProfileId>>(
    () => new Set<TechProfileId>(['engine']),
  );
  const [exchangeName, setExchangeName] = useState('');
  const [exchangeType, setExchangeType] = useState<(typeof EXCHANGE_TYPES)[number]['id']>('clob');
  const [environment, setEnvironment] = useState<'production' | 'sandbox'>('production');
  const [protocols, setProtocols] = useState<ProtocolId[]>(DEFAULT_STACK_PROTOCOLS);
  const [endpointProtocolOverrides, setEndpointProtocolOverrides] = useState<
    Partial<Record<EndpointId, ProtocolId>>
  >({});
  const [language, setLanguage] = useState<LanguageId>('typescript');
  const [authMethod, setAuthMethod] = useState<(typeof AUTH_METHODS)[number]['id']>('api-key');
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [authTokenUrl, setAuthTokenUrl] = useState('');
  const [authPassphrase, setAuthPassphrase] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [authState, setAuthState] = useState<'idle' | 'verifying' | 'authenticated' | 'failed'>(
    'idle',
  );
  const [routingMode, setRoutingMode] = useState<(typeof ROUTING_OPTIONS)[number]['id']>('balanced');
  const [policyDomains, setPolicyDomains] = useState<PolicyDomainId[]>(DEFAULT_POLICY_DOMAINS);
  const [maxSlippageBps, setMaxSlippageBps] = useState('25');
  const [maxNotional, setMaxNotional] = useState('250000');
  const [maxDailyLoss, setMaxDailyLoss] = useState('15000');
  const [policyProfileName, setPolicyProfileName] = useState(INITIAL_DEFAULT_POLICY.name);
  const [savedPolicies, setSavedPolicies] = useState<SavedPolicy[]>([INITIAL_DEFAULT_POLICY]);
  const [activePolicyId, setActivePolicyId] = useState(INITIAL_DEFAULT_POLICY.id);
  const [cloudProvider, setCloudProvider] = useState<CloudProviderId | ''>('');
  const [cloudRegion, setCloudRegion] = useState('');
  const [billingAcknowledged, setBillingAcknowledged] = useState(false);
  // Settlement is no longer a wizard step; escrow keeps Incentives optional in Interface.
  const settlementMode = 'escrow' as const;
  const [endpoints, setEndpoints] = useState<Record<EndpointId, string>>(EMPTY_ENDPOINTS);
  const [endpointArgs, setEndpointArgs] = useState<Record<EndpointId, ArgValues>>(EMPTY_ARGS);
  const [endpointTests, setEndpointTests] = useState<Record<EndpointId, EndpointTest>>(EMPTY_TESTS);
  const [transforms, setTransforms] = useState<Record<EndpointId, FieldMap>>(EMPTY_TRANSFORMS);
  const [activeGroupIndex, setActiveGroupIndex] = useState(0);
  const [groupPassed, setGroupPassed] = useState<Record<GroupId, boolean>>(EMPTY_GROUP_PASSED);
  const [perfResults, setPerfResults] = useState<Record<GroupId, Record<PerfId, PerfResult>>>(
    EMPTY_PERF,
  );
  const [connectionState, setConnectionState] = useState<
    'idle' | 'validating' | 'connected' | 'failed'
  >('idle');
  const [fundedAccountId, setFundedAccountId] = useState('');
  const [fundedApiKey, setFundedApiKey] = useState('');
  const [fundedApiSecret, setFundedApiSecret] = useState('');
  const [fundedDepositConfirmed, setFundedDepositConfirmed] = useState('');
  const [showFundedKey, setShowFundedKey] = useState(false);
  const [showFundedSecret, setShowFundedSecret] = useState(false);
  const [fundedAuthState, setFundedAuthState] = useState<
    'idle' | 'verifying' | 'authenticated' | 'failed'
  >('idle');
  const [fundedBalanceState, setFundedBalanceState] = useState<
    'idle' | 'checking' | 'funded' | 'insufficient' | 'failed'
  >('idle');
  const [fundedBalanceLabel, setFundedBalanceLabel] = useState('');

  const fundedTestReady =
    fundedAuthState === 'authenticated' && fundedBalanceState === 'funded';

  const stackKey = protocolsKey(protocols);

  // Interface targets are transport-shaped; reset mapping progress when stack set changes.
  useEffect(() => {
    setEndpoints(EMPTY_ENDPOINTS);
    setEndpointArgs(EMPTY_ARGS);
    setEndpointTests(EMPTY_TESTS);
    setTransforms(EMPTY_TRANSFORMS);
    setEndpointProtocolOverrides({});
    setGroupPassed(EMPTY_GROUP_PASSED);
    setPerfResults(EMPTY_PERF);
    setConnectionState('idle');
    setActiveGroupIndex(0);
  }, [stackKey]);

  const exchangeLabel = exchangeName.trim() || 'Your exchange';
  const exchangeInitial = exchangeLabel.slice(0, 1).toUpperCase();
  const selectedType = EXCHANGE_TYPES.find((item) => item.id === exchangeType) ?? EXCHANGE_TYPES[0];
  const protocolLabels = formatProtocolLabels(protocols);
  const selectedLanguage =
    STACK_LANGUAGES.find((item) => item.id === language) ?? STACK_LANGUAGES[0];
  const resolveEndpointProtocol = (id: EndpointId) =>
    protocolForEndpoint(id, protocols, endpointProtocolOverrides[id]);
  const isLast = step >= STEPS.length - 1;
  const isFirst = step === 0;
  const mappedEndpointCount = INTERFACE_ENDPOINTS.filter((item) => endpoints[item.id].trim()).length;
  const testedEndpointCount = INTERFACE_ENDPOINTS.filter(
    (item) => endpointTests[item.id].status === 'pass',
  ).length;
  const requiredCapabilityGroups = CAPABILITY_GROUPS.filter((group) => {
    if (
      group.id === 'incentives' &&
      (settlementMode as 'escrow' | 'revenue-share' | '') !== 'revenue-share'
    ) {
      return false;
    }
    return true;
  });
  const passedGroupCount = requiredCapabilityGroups.filter((group) => groupPassed[group.id]).length;
  const allGroupsPassed =
    requiredCapabilityGroups.length > 0 &&
    passedGroupCount === requiredCapabilityGroups.length &&
    groupPassed.lifecycle === true;
  const defaultPolicy = savedPolicies.find((item) => item.isDefault) ?? savedPolicies[0] ?? null;
  const policiesStepReady =
    Boolean(routingMode) &&
    policyDomains.includes('smart-routing') &&
    policyDomains.includes('risk-limits') &&
    policyDomains.includes('kill-switch') &&
    Number(maxSlippageBps) > 0 &&
    Number(maxNotional) > 0 &&
    Number(maxDailyLoss) > 0 &&
    Boolean(defaultPolicy);
  const selectedCloudProvider =
    CLOUD_PROVIDERS.find((item) => item.id === cloudProvider) ?? null;
  const deployStepReady =
    Boolean(cloudProvider) &&
    Boolean(cloudRegion.trim()) &&
    billingAcknowledged;
  const stackTourComplete = TECH_PROFILE.every((item) => stackVisited.has(item.id));
  const canContinue =
    (step === 0 &&
      exchangeName.trim().length > 0 &&
      protocols.length > 0 &&
      stackTourComplete) ||
    (step === 1 && authState === 'authenticated') ||
    (step === 2 && connectionState === 'connected') ||
    (step === 3 && policiesStepReady) ||
    (step === 4 && deployStepReady) ||
    step > 4;
  const canContinueRef = useRef(canContinue);
  canContinueRef.current = canContinue;
  const techPanelRef = useRef(techPanel);
  techPanelRef.current = techPanel;
  const showStudioChrome = step < STEPS.length - 1;
  const activeWizardIndex = Math.min(step, WIZARD_STEPS.length - 1);

  function invalidateGroup(groupId: GroupId) {
    setGroupPassed((currentValue) => ({ ...currentValue, [groupId]: false }));
    setPerfResults((currentValue) => ({
      ...currentValue,
      [groupId]: Object.fromEntries(
        PERF_CHECKS.map((check) => [check.id, { status: 'idle', metric: '', message: '' }]),
      ) as Record<PerfId, PerfResult>,
    }));
    setConnectionState('idle');
  }

  function runCapabilitySuite(groupId: GroupId) {
    const groupEndpoints = endpointsForGroup(groupId);
    const endpointsReady = groupEndpoints.every(
      (item) => endpoints[item.id].trim() && endpointTests[item.id].status === 'pass',
    );
    if (!endpointsReady) {
      setPerfResults((currentValue) => ({
        ...currentValue,
        [groupId]: Object.fromEntries(
          PERF_CHECKS.map((check) => [
            check.id,
            {
              status: 'fail',
              metric: '—',
              message: 'Map and pass every endpoint in this capability first.',
            },
          ]),
        ) as Record<PerfId, PerfResult>,
      }));
      setGroupPassed((currentValue) => ({ ...currentValue, [groupId]: false }));
      setConnectionState('idle');
      return;
    }

    setPerfResults((currentValue) => ({
      ...currentValue,
      [groupId]: Object.fromEntries(
        PERF_CHECKS.map((check) => [
          check.id,
          { status: 'checking', metric: '…', message: 'Running capability probe…' },
        ]),
      ) as Record<PerfId, PerfResult>,
    }));
    setGroupPassed((currentValue) => ({ ...currentValue, [groupId]: false }));
    setConnectionState('idle');

    window.setTimeout(() => {
      const metrics: Record<PerfId, { metric: string; pass: boolean; message: string }> = {
        latency: { metric: 'p99 168ms', pass: true, message: 'Within Opfico latency budget.' },
        speed: { metric: '62 rps', pass: true, message: 'Throughput meets speed target.' },
        optimization: {
          metric: '18KB avg',
          pass: true,
          message: 'Payload size within optimization budget.',
        },
        reliability: {
          metric: '99.8%',
          pass: true,
          message: 'Success rate above reliability floor.',
        },
      };
      const allPass = PERF_CHECKS.every((check) => metrics[check.id].pass);
      setPerfResults((currentValue) => ({
        ...currentValue,
        [groupId]: Object.fromEntries(
          PERF_CHECKS.map((check) => [
            check.id,
            {
              status: metrics[check.id].pass ? 'pass' : 'fail',
              metric: metrics[check.id].metric,
              message: metrics[check.id].message,
            },
          ]),
        ) as Record<PerfId, PerfResult>,
      }));
      setGroupPassed((currentValue) => ({ ...currentValue, [groupId]: allPass }));
      if (allPass) setConnectionState('idle');
    }, 900);
  }

  function runEndpointTest(
    id: EndpointId,
    mapOverride?: FieldMap,
    overrides?: { value?: string; args?: ArgValues; ignoreFundedGate?: boolean },
  ) {
    const value = overrides?.value ?? endpoints[id];
    const args = overrides?.args ?? endpointArgs[id];
    const endpointMeta = INTERFACE_ENDPOINTS.find((item) => item.id === id);
    const groupId = endpointMeta?.group;
    const endpointProtocol = resolveEndpointProtocol(id);
    const endpointProtocolLabel = protocolLabel(endpointProtocol);
    const requestPreview = buildRequestPreview(id, value, args, endpointProtocol);
    const idleFail = (message: string, missingArgKeys: string[] = []) => {
      setEndpointTests((currentValue) => ({
        ...currentValue,
        [id]: {
          status: 'fail',
          message,
          missing: ENDPOINT_SCHEMAS[id].required,
          missingArgs: missingArgKeys,
          requestPreview,
          rawSample: '',
          transformedSample: '',
          usedTransform: false,
        },
      }));
      if (groupId) invalidateGroup(groupId);
      else setConnectionState('idle');
    };

    if (!value.trim()) {
      idleFail('Map a target before running the test.');
      return;
    }
    if (!looksValidTarget(endpointProtocol, value)) {
      idleFail(`Target does not look valid for ${endpointProtocolLabel}.`);
      return;
    }

    const missingArgs = missingRequiredArgs(id, args);
    if (missingArgs.length > 0) {
      idleFail(
        `Provide required request arguments before testing: ${missingArgs.join(', ')}.`,
        missingArgs,
      );
      return;
    }

    if (
      groupId &&
      groupRequiresFundedAccount(groupId) &&
      !fundedTestReady &&
      !overrides?.ignoreFundedGate
    ) {
      idleFail(
        `Authenticate and fund a dedicated test account (≥ ${FUNDED_TEST_MIN_DEPOSIT} ${FUNDED_TEST_CURRENCY}) before testing this capability.`,
      );
      return;
    }

    const map = mapOverride ?? transforms[id];

    setEndpointTests((currentValue) => ({
      ...currentValue,
      [id]: {
        ...currentValue[id],
        status: 'checking',
        message: `Calling ${endpointProtocolLabel} target and checking Opfico Standards shape…`,
        missing: [],
        missingArgs: [],
        requestPreview,
      },
    }));
    setConnectionState('idle');

    window.setTimeout(() => {
      const schema = ENDPOINT_SCHEMAS[id];
      // Demo harness: /opfico/ paths return standards-shaped JSON; others return venue-native.
      const standardsNative = /opfico/i.test(value);
      const raw = standardsNative ? schema.sample : schema.native;
      const active = hasActiveTransform(map);
      const transformed = active ? applyFieldTransform(raw, map) : null;
      const evaluated = transformed ?? raw;
      const missing = missingRequiredFields(evaluated, schema.required);
      const pass = missing.length === 0;
      const usedTransform = Boolean(transformed) && pass;

      if (!pass && !hasActiveTransform(map)) {
        setTransforms((currentValue) => ({
          ...currentValue,
          [id]: { ...schema.suggestedMap },
        }));
      }

      setEndpointTests((currentValue) => ({
        ...currentValue,
        [id]: {
          status: pass ? 'pass' : 'fail',
          message: pass
            ? usedTransform
              ? 'Request accepted; transformed response matches Opfico Standards schema.'
              : 'Request accepted; response matches Opfico Standards schema.'
            : `Response missing required fields: ${missing.join(', ')}. Map source fields below, then re-test.`,
          missing,
          missingArgs: [],
          requestPreview,
          rawSample: JSON.stringify(raw, null, 2),
          transformedSample: transformed ? JSON.stringify(transformed, null, 2) : '',
          usedTransform,
        },
      }));
      if (!pass && groupId) invalidateGroup(groupId);
      else if (!groupId) setConnectionState('idle');
    }, 700);
  }

  function fillDemoAndTestGroup(groupId: GroupId) {
    const items = endpointsForGroup(groupId);
    const nextEndpoints = { ...endpoints };
    const nextArgs = { ...endpointArgs };

    for (const item of items) {
      nextEndpoints[item.id] = demoTargetForEndpoint(
        item,
        resolveEndpointProtocol(item.id),
      );
      nextArgs[item.id] = Object.fromEntries(
        ENDPOINT_REQUESTS[item.id].args.map((arg) => [arg.key, arg.sample]),
      );
    }

    setEndpoints(nextEndpoints);
    setEndpointArgs(nextArgs);
    setConnectionState('idle');
    setGroupPassed((currentValue) => ({ ...currentValue, [groupId]: false }));
    setPerfResults((currentValue) => ({
      ...currentValue,
      [groupId]: Object.fromEntries(
        PERF_CHECKS.map((check) => [check.id, { status: 'idle', metric: '', message: '' }]),
      ) as Record<PerfId, PerfResult>,
    }));

    if (groupRequiresFundedAccount(groupId)) {
      setFundedAccountId('acct_demo_sandbox');
      setFundedApiKey('key_demo_sandbox');
      setFundedApiSecret('sec_demo_sandbox');
      setFundedDepositConfirmed(String(FUNDED_TEST_MIN_DEPOSIT));
      setFundedAuthState('authenticated');
      setFundedBalanceState('funded');
      setFundedBalanceLabel(`${FUNDED_TEST_MIN_DEPOSIT} ${FUNDED_TEST_CURRENCY} demo`);
    }

    items.forEach((item, index) => {
      window.setTimeout(() => {
        runEndpointTest(item.id, undefined, {
          value: nextEndpoints[item.id],
          args: nextArgs[item.id],
          ignoreFundedGate: groupRequiresFundedAccount(groupId),
        });
      }, 80 + index * 120);
    });
  }

  // Auto-run performance checks (and auto-pass the capability) once every endpoint passes.
  useEffect(() => {
    for (const group of CAPABILITY_GROUPS) {
      if (group.requiresFundedAccount && !fundedTestReady) continue;
      const items = endpointsForGroup(group.id);
      if (items.length === 0) continue;
      const endpointsReady = items.every((item) => endpointTests[item.id].status === 'pass');
      if (!endpointsReady) continue;
      const suite = perfResults[group.id];
      const checking = PERF_CHECKS.some((check) => suite[check.id].status === 'checking');
      const alreadyPass = PERF_CHECKS.every((check) => suite[check.id].status === 'pass');
      if (alreadyPass) {
        if (!groupPassed[group.id]) {
          setGroupPassed((currentValue) => ({ ...currentValue, [group.id]: true }));
        }
        continue;
      }
      if (checking || groupPassed[group.id]) continue;
      runCapabilitySuite(group.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- trigger on endpoint/funded readiness only
  }, [endpointTests, fundedTestReady]);

  const completePayload = useMemo<RouterConfigCompletePayload>(
    () => ({
      name: exchangeLabel,
      exchangeType: selectedType.label,
      environment,
      protocols: protocolLabels,
      language: selectedLanguage.label,
      authMethod: AUTH_METHODS.find((item) => item.id === authMethod)?.label ?? authMethod,
      routingMode:
        ROUTING_OPTIONS.find((item) => item.id === routingMode)?.label ?? routingMode,
      policyCount: policyDomains.length,
      defaultPolicyName: defaultPolicy?.name ?? policyProfileName,
      savedPolicyCount: savedPolicies.length,
      cloudProvider: selectedCloudProvider?.label ?? 'Not set',
      cloudRegion: cloudRegion || '—',
    }),
    [
      exchangeLabel,
      selectedType.label,
      environment,
      protocolLabels,
      selectedLanguage.label,
      authMethod,
      routingMode,
      policyDomains.length,
      defaultPolicy?.name,
      policyProfileName,
      savedPolicies.length,
      selectedCloudProvider?.label,
      cloudRegion,
    ],
  );

  function applySavedPolicy(policy: SavedPolicy) {
    setActivePolicyId(policy.id);
    setPolicyProfileName(policy.name);
    setRoutingMode(policy.routingMode);
    setPolicyDomains(policy.domains);
    setMaxSlippageBps(policy.maxSlippageBps);
    setMaxNotional(policy.maxNotional);
    setMaxDailyLoss(policy.maxDailyLoss);
  }

  function saveCurrentPolicy(asDefault: boolean) {
    const name = policyProfileName.trim() || 'Router default';
    const existing = savedPolicies.find(
      (item) => item.id === activePolicyId || item.name.toLowerCase() === name.toLowerCase(),
    );
    const id = existing?.id ?? `policy-${Date.now()}`;
    const nextItem: SavedPolicy = {
      id,
      name,
      routingMode,
      domains: [...policyDomains],
      maxSlippageBps,
      maxNotional,
      maxDailyLoss,
      isDefault: false,
    };
    setSavedPolicies((current) => {
      let next = existing
        ? current.map((item) => (item.id === existing.id ? nextItem : item))
        : [...current, nextItem];
      const shouldBeDefault =
        asDefault || existing?.isDefault || !next.some((item) => item.isDefault);
      if (shouldBeDefault) {
        next = next.map((item) => ({ ...item, isDefault: item.id === id }));
      }
      return next;
    });
    setActivePolicyId(id);
    setPolicyProfileName(name);
  }

  function setPolicyAsDefault(policyId: string) {
    setSavedPolicies((current) =>
      current.map((item) => ({ ...item, isDefault: item.id === policyId })),
    );
  }

  const finishRef = useRef(false);

  function finishToHome() {
    if (finishRef.current) return;
    finishRef.current = true;
    onComplete(completePayload);
  }

  useEffect(() => {
    if (step !== STEPS.length - 1) {
      finishRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      finishToHome();
    }, 4200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- redirect once when success step mounts
  }, [step]);

  function goNext() {
    if (isLast) {
      finishToHome();
      return;
    }
    // Use ref — instructor events can call a stale goNext closed over canContinue=false.
    if (!canContinueRef.current) return;
    setStep((currentStep) => Math.min(currentStep + 1, STEPS.length - 1));
  }

  function goBack() {
    if (isFirst) {
      onExit();
      return;
    }
    setStep((currentStep) => Math.max(currentStep - 1, 0));
  }

  type FillBeat = {
    label: string;
    /** Short value shown in the checklist */
    value?: string;
    /** What is happening on screen right now */
    happening: string;
    /** What this setting/control does in the product */
    does: string;
    /** Why it matters for the desk / Opfico */
    why: string;
    target?: string;
    delayMs?: number;
    apply: () => void | Promise<void>;
  };

  async function typeInto(setter: (value: string) => void, value: string, msPerChar = 58) {
    setter('');
    for (let i = 1; i <= value.length; i += 1) {
      setter(value.slice(0, i));
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, msPerChar);
      });
    }
  }

  function explainPauseMs(item: FillBeat) {
    const speak = `${item.label}. ${item.does}`;
    const speakMs = speak.length * 32 + 500;
    const readMs = `${item.does} ${item.why}`.length * 22 + 1200;
    const base = Math.max(speakMs, readMs, 2600);
    if (item.delayMs != null) return Math.max(item.delayMs, base);
    return Math.min(7000, base);
  }

  function waitForCoachPace(minMs: number) {
    return new Promise<void>((resolve) => {
      let speakDone = false;
      let minElapsed = false;
      let settled = false;

      const tryFinish = () => {
        if (settled || !minElapsed || !speakDone) return;
        settled = true;
        window.removeEventListener('lm-instructor-speak-done', onSpeakDone);
        // Extra beat so Does / Why can be read after speech ends.
        window.setTimeout(resolve, 1100);
      };

      const onSpeakDone = () => {
        speakDone = true;
        tryFinish();
      };

      window.addEventListener('lm-instructor-speak-done', onSpeakDone);
      window.setTimeout(() => {
        minElapsed = true;
        tryFinish();
      }, minMs);
      // Safety: never block forever if speak-done is missed.
      window.setTimeout(() => {
        speakDone = true;
        minElapsed = true;
        tryFinish();
      }, minMs + 6000);
    });
  }

  function ensureProtocol(id: ProtocolId) {
    setProtocols((current) => (current.includes(id) ? current : [...current, id]));
  }

  function fillScriptForStackPanel(panel: TechProfileId): FillBeat[] {
    if (panel === 'engine') {
      return [
        {
          label: 'Exchange name',
          value: 'Horizon Markets',
          happening: 'Naming the venue.',
          does: 'Identifies your exchange on Opfico.',
          why: 'Needed so liquidity can be routed to the right venue.',
          target: '[data-lm-tour="router-profile"]',
          apply: () => setExchangeName('Horizon Markets'),
        },
        {
          label: 'Match engine',
          value: 'CLOB',
          happening: 'Selecting CLOB.',
          does: 'Tells Opfico you run a central limit order book.',
          why: 'Changes how books and fills are mapped later.',
          target: '[data-lm-tour="router-stack"]',
          apply: () => setExchangeType('clob'),
        },
      ];
    }
    if (panel === 'database') {
      return [
        {
          label: 'Database scope',
          value: 'API-first',
          happening: 'Noting API-first.',
          does: 'Opfico never takes DB credentials.',
          why: 'Your database stays inside your stack.',
          target: '[data-lm-tour="router-stack"]',
          apply: () => {
            /* narrative-only */
          },
        },
      ];
    }
    if (panel === 'streaming') {
      return [
        {
          label: 'Streaming transport',
          value: 'WebSocket',
          happening: 'Selecting WebSocket.',
          does: 'Live channel for quotes and fills.',
          why: 'Without it, Markets can’t update in real time.',
          target: '[data-lm-tour="router-stack"]',
          apply: () => ensureProtocol('websocket'),
        },
      ];
    }
    if (panel === 'endpoints') {
      return [
        {
          label: 'Request transport',
          value: 'REST API',
          happening: 'Selecting REST.',
          does: 'Path for orders, balances, and account calls.',
          why: 'Desk actions need request/response, not only streams.',
          target: '[data-lm-tour="router-stack"]',
          apply: () => ensureProtocol('rest'),
        },
      ];
    }
    if (panel === 'language') {
      return [
        {
          label: 'SDK language',
          value: 'TypeScript',
          happening: 'Setting TypeScript.',
          does: 'Labels generated client helpers.',
          why: 'So mapped snippets match your stack.',
          target: '[data-lm-tour="router-stack"]',
          apply: () => setLanguage('typescript'),
        },
      ];
    }
    return [
      {
        label: 'Environment',
        value: 'Sandbox',
        happening: 'Setting Sandbox.',
        does: 'Uses demo traffic, not production.',
        why: 'Learn the desk without live capital.',
        target: '[data-lm-tour="router-stack"]',
        apply: () => setEnvironment('sandbox'),
      },
    ];
  }

  function fillScriptForStep(current: number): FillBeat[] {
    if (current === 0) {
      return fillScriptForStackPanel(techPanelRef.current);
    }
    if (current === 1) {
      return [
        {
          label: 'Auth method',
          value: 'API key + secret',
          happening: 'Selecting API key + secret.',
          does: 'How Opfico proves identity to the venue.',
          why: 'Wrong method fails the handshake.',
          target: '[data-lm-tour="router-auth-method"]',
          delayMs: 2400,
          apply: () => setAuthMethod('api-key'),
        },
        {
          label: 'API key',
          value: 'demo_key_horizon',
          happening: 'Typing API key.',
          does: 'Operator identity for venue calls.',
          why: 'Required before orders or balances.',
          target: '[data-lm-tour="router-auth-key"]',
          delayMs: 2000,
          apply: async () => {
            setShowKey(true);
            await typeInto(setApiKey, 'demo_key_horizon', 55);
          },
        },
        {
          label: 'API secret',
          value: 'demo_secret_horizon',
          happening: 'Typing API secret.',
          does: 'Signs requests with the key.',
          why: 'Key alone can’t authenticate.',
          target: '[data-lm-tour="router-auth-secret"]',
          delayMs: 2000,
          apply: async () => {
            setShowSecret(true);
            await typeInto(setApiSecret, 'demo_secret_horizon', 55);
          },
        },
        {
          label: 'Verify credentials',
          value: 'Probing venue…',
          happening: 'Running verify.',
          does: 'Probes the venue auth handshake.',
          why: 'Catch bad credentials before mapping endpoints.',
          target: '[data-lm-tour="router-auth-verify"]',
          delayMs: 2800,
          apply: () => setAuthState('verifying'),
        },
        {
          label: 'Handshake result',
          value: 'Authenticated',
          happening: 'Auth passed.',
          does: 'Locks this operator onto the router.',
          why: 'Next steps need a verified session.',
          target: '[data-lm-tour="router-auth-verify"]',
          delayMs: 2200,
          apply: () => setAuthState('authenticated'),
        },
      ];
    }
    if (current === 2) {
      return [
        {
          label: 'Demo-map capabilities',
          value: `${CAPABILITY_GROUPS.length} groups`,
          happening: 'Mapping capability groups.',
          does: 'Declares what Opfico can call on your venue.',
          why: 'Requestbook needs these to route safely.',
          target: '[data-lm-tour="router-interface"]',
          delayMs: 2800,
          apply: () => {
            CAPABILITY_GROUPS.forEach((group, index) => {
              window.setTimeout(() => fillDemoAndTestGroup(group.id as GroupId), index * 120);
            });
          },
        },
        {
          label: 'Pass standards checks',
          value: 'All endpoints',
          happening: 'Passing standards checks.',
          does: 'Confirms responses match Opfico schemas.',
          why: 'Mismatches break routing across venues.',
          target: '[data-lm-tour="router-interface"]',
          delayMs: 2800,
          apply: () => {
            setEndpointTests((currentTests) => {
              const next = { ...currentTests };
              for (const id of Object.keys(next) as EndpointId[]) {
                next[id] = {
                  ...next[id],
                  status: 'pass',
                  message: 'Sandbox quick-fill — standards match.',
                  missing: [],
                };
              }
              return next;
            });
            setGroupPassed(
              Object.fromEntries(CAPABILITY_GROUPS.map((group) => [group.id, true])) as Record<
                GroupId,
                boolean
              >,
            );
          },
        },
        {
          label: 'Validate connection',
          value: 'Connected',
          happening: 'Validating connection.',
          does: 'End-to-end reachability check.',
          why: 'Policies and deploy need a live interface.',
          target: '[data-lm-tour="router-interface"]',
          delayMs: 2600,
          apply: () => {
            setConnectionState('validating');
            window.setTimeout(() => setConnectionState('connected'), 900);
          },
        },
      ];
    }
    if (current === 3) {
      return [
        {
          label: 'Routing mode',
          value: 'Balanced',
          happening: 'Setting Balanced.',
          does: 'Default fill-quality vs cost tradeoff.',
          why: 'Used when Requestbook demand has no override.',
          target: '[data-lm-tour="router-policies-routing"]',
          apply: () => setRoutingMode('balanced'),
        },
        {
          label: 'Policy domains',
          value: 'Routing · risk · kill-switch',
          happening: 'Enabling required domains.',
          does: 'Turns on routing, risk caps, and kill-switch.',
          why: 'Baseline controls for live demand.',
          target: '[data-lm-tour="router-policies-domains"]',
          apply: () => setPolicyDomains([...DEFAULT_POLICY_DOMAINS]),
        },
        {
          label: 'Risk limits',
          value: '25 bps · $250k · $15k/day',
          happening: 'Setting risk caps.',
          does: 'Limits slippage, size, and daily loss.',
          why: 'Protects the desk on every request.',
          target: '[data-lm-tour="router-policies-limits"]',
          apply: () => {
            setMaxSlippageBps('25');
            setMaxNotional('250000');
            setMaxDailyLoss('15000');
          },
        },
        {
          label: 'Default policy',
          value: 'Router default',
          happening: 'Saving default policy.',
          does: 'Auto-applies on new demand.',
          why: 'Every request starts with a known risk posture.',
          target: '[data-lm-tour="router-policies-default"]',
          apply: () => {
            setPolicyProfileName(INITIAL_DEFAULT_POLICY.name);
            setSavedPolicies([{ ...INITIAL_DEFAULT_POLICY }]);
            setActivePolicyId(INITIAL_DEFAULT_POLICY.id);
          },
        },
      ];
    }
    if (current === 4) {
      return [
        {
          label: 'Cloud provider',
          value: 'AWS',
          happening: 'Selecting AWS.',
          does: 'Where the router runtime is provisioned.',
          why: 'Still in your account; Opfico coordinates.',
          target: '[data-lm-tour="router-deploy"]',
          apply: () => setCloudProvider('aws'),
        },
        {
          label: 'Region',
          value: 'us-east-1',
          happening: 'Setting region.',
          does: 'Pins runtime geography.',
          why: 'Keeps latency predictable.',
          target: '[data-lm-tour="router-deploy"]',
          apply: () => setCloudRegion('us-east-1'),
        },
        {
          label: 'Billing acknowledge',
          value: 'Postpaid accepted',
          happening: 'Acknowledging billing.',
          does: 'Accepts usage charges once live.',
          why: 'Required to finish deploy.',
          target: '[data-lm-tour="router-deploy"]',
          apply: () => setBillingAcknowledged(true),
        },
      ];
    }
    return [];
  }

  async function runNarratedFill() {
    const script = fillScriptForStep(step);
    if (script.length === 0) return;
    const fillingPanel = techPanelRef.current;
    window.dispatchEvent(
      new CustomEvent('lm-instructor-fill-start', {
        detail: { step, total: script.length, panel: fillingPanel },
      }),
    );
    for (let i = 0; i < script.length; i += 1) {
      const item = script[i];
      if (item.target) {
        scrollTourTarget(item.target);
      }
      const tickBase = {
        index: i,
        total: script.length,
        label: item.label,
        value: item.value ?? '',
        happening: item.happening,
        does: item.does,
        why: item.why,
        target: item.target ?? '',
      };
      window.dispatchEvent(
        new CustomEvent('lm-instructor-fill-tick', {
          detail: { ...tickBase, status: 'active' },
        }),
      );
      // Start pace wait before apply so we don't miss speak-done during typing fills.
      const pace = waitForCoachPace(explainPauseMs(item));
      await Promise.resolve(item.apply());
      await pace;
      window.dispatchEvent(
        new CustomEvent('lm-instructor-fill-tick', {
          detail: { ...tickBase, status: 'done' },
        }),
      );
    }
    // Mid stack panels unlock Continue without the wizard gate.
    const waitForWizardGate = step !== 0 || fillingPanel === 'environment';
    if (waitForWizardGate) {
      for (let wait = 0; wait < 40 && !canContinueRef.current; wait += 1) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, 50);
        });
      }
    }
    window.dispatchEvent(new CustomEvent('lm-instructor-fill-done'));
  }

  function quickFillCurrentStep() {
    void runNarratedFill();
  }

  const goNextRef = useRef(goNext);
  goNextRef.current = goNext;

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  useEffect(() => {
    onTechPanelChange?.(techPanel);
  }, [techPanel, onTechPanelChange]);

  useEffect(() => {
    if (step !== 0) return;
    setStackVisited((current) => {
      if (current.has(techPanel)) return current;
      const next = new Set(current);
      next.add(techPanel);
      return next;
    });
  }, [techPanel, step]);

  useEffect(() => {
    const onQuick = () => {
      void runNarratedFill();
    };
    const onContinue = () => {
      // Integration stack: walk each Tech Profile submenu before Authorize.
      if (step === 0) {
        const panel = techPanelRef.current;
        const idx = TECH_PROFILE.findIndex((item) => item.id === panel);
        if (idx >= 0 && idx < TECH_PROFILE.length - 1) {
          setTechPanel(TECH_PROFILE[idx + 1].id);
          return;
        }
      }
      const advance = () => {
        setStep((currentStep) => {
          if (currentStep >= STEPS.length - 1) return currentStep;
          return currentStep + 1;
        });
      };
      const tryGo = (attempts: number) => {
        if (canContinueRef.current) {
          goNextRef.current();
          return;
        }
        if (attempts <= 0) {
          if (step === 0) {
            setExchangeName((name) => name.trim() || 'Horizon Markets');
            setProtocols((current) =>
              current.length ? current : [...DEFAULT_STACK_PROTOCOLS],
            );
            setStackVisited(new Set(TECH_PROFILE.map((item) => item.id)));
          }
          window.setTimeout(advance, 60);
          return;
        }
        window.setTimeout(() => tryGo(attempts - 1), 80);
      };
      window.requestAnimationFrame(() => tryGo(40));
    };
    window.addEventListener('lm-instructor-quickfill', onQuick);
    window.addEventListener('lm-instructor-continue', onContinue);
    return () => {
      window.removeEventListener('lm-instructor-quickfill', onQuick);
      window.removeEventListener('lm-instructor-continue', onContinue);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- instructor events use refs for latest handlers
  }, [step, techPanel]);
  return (
    <div className="lm-router lm-router--studio">
      {showStudioChrome ? (
        <nav className="lm-router__stepper" aria-label="Setup steps">
          <button type="button" className="lm-router__stepper-back" onClick={goBack}>
            <Undo2 size={20} strokeWidth={2.4} aria-hidden="true" />
            <span className="lm-router__stepper-back-copy">
              <small>Go back to</small>
              <strong>Settings</strong>
            </span>
          </button>
          <ol className="lm-router__stepper-list">
            {WIZARD_STEPS.map((item, index) => {
              const state =
                index === activeWizardIndex
                  ? 'is-active'
                  : index < activeWizardIndex
                    ? 'is-done'
                    : 'is-upcoming';
              const Icon = item.icon;
              return (
                <li key={item.id} className={state}>
                  <button
                    type="button"
                    onClick={() => setStep(index)}
                    title={item.detail}
                    aria-current={index === activeWizardIndex ? 'step' : undefined}
                  >
                    <span className="lm-router__stepper-icon" aria-hidden="true">
                      {index < activeWizardIndex ? (
                        <Check size={16} strokeWidth={2.5} />
                      ) : (
                        <Icon size={16} strokeWidth={2} />
                      )}
                    </span>
                    <span className="lm-router__stepper-copy">
                      <strong>{item.line1}</strong>
                      {item.line2 ? <small>{item.line2}</small> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      ) : null}

      <div
        className={[
          'lm-router__workspace',
          step === 0 ? 'has-rails' : '',
          !showStudioChrome ? 'is-complete' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {step === 0 ? (
          <aside className="lm-router__tech" aria-label="Tech profile">
            <p className="lm-router__tech-label">Tech Profile.</p>
            <ul>
              {TECH_PROFILE.map((item) => {
                const active = techPanel === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={active ? 'is-active' : ''}
                      onClick={() => setTechPanel(item.id)}
                      aria-current={active ? 'true' : undefined}
                      data-lm-tour={`router-tech-${item.id}`}
                    >
                      <img
                        className="lm-router__tech-icon"
                        src={item.iconSrc}
                        alt=""
                        width={18}
                        height={18}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        ) : null}

        <div className="lm-router__main">
          <div className={['lm-router__card', step === 0 ? 'has-overview' : ''].filter(Boolean).join(' ')}>
            <div className="lm-router__form">
              <ScrollHint
                className="lm-router__form-scroll-shell"
                viewportClassName="lm-router__form-scroll"
                fadeColor="#ffffff"
                cue="More below"
              >
                {step === 0 ? (
                  <IntegrationStackStep
                    techPanel={techPanel}
                    onTechPanelChange={setTechPanel}
                    exchangeName={exchangeName}
                    onExchangeNameChange={setExchangeName}
                    exchangeType={exchangeType}
                    onExchangeTypeChange={setExchangeType}
                    environment={environment}
                    onEnvironmentChange={setEnvironment}
                    protocols={protocols}
                    onToggleProtocol={(id) =>
                      setProtocols((current) => toggleProtocolSelection(current, id))
                    }
                    language={language}
                    onLanguageChange={setLanguage}
                  />
                ) : null}

                {step === 1 ? (
                  <AuthStep
                    authMethod={authMethod}
                    onAuthMethodChange={(value) => {
                      setAuthMethod(value);
                      setAuthState('idle');
                    }}
                    apiKey={apiKey}
                    onApiKeyChange={(value) => {
                      setApiKey(value);
                      setAuthState('idle');
                    }}
                    apiSecret={apiSecret}
                    onApiSecretChange={(value) => {
                      setApiSecret(value);
                      setAuthState('idle');
                    }}
                    authTokenUrl={authTokenUrl}
                    onAuthTokenUrlChange={(value) => {
                      setAuthTokenUrl(value);
                      setAuthState('idle');
                    }}
                    authPassphrase={authPassphrase}
                    onAuthPassphraseChange={(value) => {
                      setAuthPassphrase(value);
                      setAuthState('idle');
                    }}
                    showKey={showKey}
                    onToggleKey={() => setShowKey((value) => !value)}
                    showSecret={showSecret}
                    onToggleSecret={() => setShowSecret((value) => !value)}
                    authState={authState}
                    onVerify={() => {
                      const needsKeySecret = authMethod === 'api-key' || authMethod === 'hmac';
                      const needsOauth =
                        authMethod === 'oauth' &&
                        (!apiKey.trim() || !apiSecret.trim() || !authTokenUrl.trim());
                      const needsJwt = authMethod === 'jwt' && !apiKey.trim();
                      if (
                        (needsKeySecret && (!apiKey.trim() || !apiSecret.trim())) ||
                        needsOauth ||
                        needsJwt
                      ) {
                        setAuthState('failed');
                        return;
                      }
                      setAuthState('verifying');
                      window.setTimeout(() => setAuthState('authenticated'), 700);
                    }}
                  />
                ) : null}

                {step === 2 ? (
                  <InterfaceStep
                    exchangeLabel={exchangeLabel}
                    protocolLabel={protocolLabels}
                    languageLabel={selectedLanguage.label}
                    protocols={protocols}
                    endpointProtocolOverrides={endpointProtocolOverrides}
                    onEndpointProtocolChange={(id, value) => {
                      setEndpointProtocolOverrides((current) => {
                        const auto = protocolForEndpoint(id, protocols);
                        if (value === auto) {
                          const next = { ...current };
                          delete next[id];
                          return next;
                        }
                        return { ...current, [id]: value };
                      });
                      // Remap target shape to the chosen transport so Test validates against it.
                      setEndpoints((currentValue) => {
                        const item = INTERFACE_ENDPOINTS.find((entry) => entry.id === id);
                        if (!item) return currentValue;
                        const previous = currentValue[id]?.trim() ?? '';
                        const wasDemo = /demo\.opfico\.network/i.test(previous);
                        const nextTarget = wasDemo
                          ? demoTargetForEndpoint(item, value)
                          : adaptTargetForProtocol(value, item.placeholder, item.id);
                        return { ...currentValue, [id]: nextTarget };
                      });
                      setEndpointTests((currentValue) => ({
                        ...currentValue,
                        [id]: {
                          status: 'idle',
                          message: '',
                          missing: [],
                          missingArgs: [],
                          requestPreview: '',
                          rawSample: '',
                          transformedSample: '',
                          usedTransform: false,
                        },
                      }));
                      const groupId = INTERFACE_ENDPOINTS.find((item) => item.id === id)?.group;
                      if (groupId) invalidateGroup(groupId);
                      else setConnectionState('idle');
                    }}
                    endpoints={endpoints}
                    endpointArgs={endpointArgs}
                    onEndpointChange={(id, value) => {
                      const groupId = INTERFACE_ENDPOINTS.find((item) => item.id === id)?.group;
                      setEndpoints((currentValue) => ({ ...currentValue, [id]: value }));
                      setEndpointTests((currentValue) => ({
                        ...currentValue,
                        [id]: {
                          status: 'idle',
                          message: '',
                          missing: [],
                          missingArgs: [],
                          requestPreview: '',
                          rawSample: '',
                          transformedSample: '',
                          usedTransform: false,
                        },
                      }));
                      if (groupId) invalidateGroup(groupId);
                      else setConnectionState('idle');
                    }}
                    onArgChange={(id, key, value) => {
                      const groupId = INTERFACE_ENDPOINTS.find((item) => item.id === id)?.group;
                      setEndpointArgs((currentValue) => ({
                        ...currentValue,
                        [id]: { ...currentValue[id], [key]: value },
                      }));
                      setEndpointTests((currentValue) => ({
                        ...currentValue,
                        [id]: {
                          ...currentValue[id],
                          status:
                            currentValue[id].status === 'pass' ? 'idle' : currentValue[id].status,
                          message:
                            currentValue[id].status === 'pass'
                              ? 'Arguments changed — re-test to confirm.'
                              : currentValue[id].message,
                          missingArgs: currentValue[id].missingArgs.filter((item) => item !== key),
                        },
                      }));
                      if (groupId) invalidateGroup(groupId);
                      else setConnectionState('idle');
                    }}
                    onFillSampleArgs={(id) => {
                      setEndpointArgs((currentValue) => ({
                        ...currentValue,
                        [id]: Object.fromEntries(
                          ENDPOINT_REQUESTS[id].args.map((arg) => [arg.key, arg.sample]),
                        ),
                      }));
                      setConnectionState('idle');
                    }}
                    onTestEndpoint={runEndpointTest}
                    endpointTests={endpointTests}
                    fundedAccountId={fundedAccountId}
                    fundedApiKey={fundedApiKey}
                    fundedApiSecret={fundedApiSecret}
                    fundedDepositConfirmed={fundedDepositConfirmed}
                    showFundedKey={showFundedKey}
                    showFundedSecret={showFundedSecret}
                    fundedAuthState={fundedAuthState}
                    fundedBalanceState={fundedBalanceState}
                    fundedBalanceLabel={fundedBalanceLabel}
                    fundedTestReady={fundedTestReady}
                    onFundedAccountIdChange={(value) => {
                      setFundedAccountId(value);
                      setFundedAuthState('idle');
                      setFundedBalanceState('idle');
                      setFundedBalanceLabel('');
                    }}
                    onFundedApiKeyChange={(value) => {
                      setFundedApiKey(value);
                      setFundedAuthState('idle');
                      setFundedBalanceState('idle');
                      setFundedBalanceLabel('');
                    }}
                    onFundedApiSecretChange={(value) => {
                      setFundedApiSecret(value);
                      setFundedAuthState('idle');
                      setFundedBalanceState('idle');
                      setFundedBalanceLabel('');
                    }}
                    onFundedDepositConfirmedChange={(value) => {
                      setFundedDepositConfirmed(value);
                      setFundedBalanceState('idle');
                      setFundedBalanceLabel('');
                    }}
                    onToggleFundedKey={() => setShowFundedKey((value) => !value)}
                    onToggleFundedSecret={() => setShowFundedSecret((value) => !value)}
                    onAuthenticateFundedAccount={() => {
                      if (!fundedAccountId.trim() || !fundedApiKey.trim() || !fundedApiSecret.trim()) {
                        setFundedAuthState('failed');
                        setFundedBalanceState('idle');
                        return;
                      }
                      setFundedAuthState('verifying');
                      setFundedBalanceState('idle');
                      setFundedBalanceLabel('');
                      window.setTimeout(() => setFundedAuthState('authenticated'), 700);
                    }}
                    onVerifyFundedBalance={() => {
                      if (fundedAuthState !== 'authenticated') {
                        setFundedBalanceState('failed');
                        setFundedBalanceLabel('Authenticate the test account first.');
                        return;
                      }
                      const deposit = Number(fundedDepositConfirmed);
                      setFundedBalanceState('checking');
                      window.setTimeout(() => {
                        if (!Number.isFinite(deposit) || deposit < FUNDED_TEST_MIN_DEPOSIT) {
                          setFundedBalanceState('insufficient');
                          setFundedBalanceLabel(
                            `Minimum ${FUNDED_TEST_MIN_DEPOSIT} ${FUNDED_TEST_CURRENCY} required on this test account.`,
                          );
                          return;
                        }
                        setFundedBalanceState('funded');
                        setFundedBalanceLabel(
                          `${deposit.toLocaleString()} ${FUNDED_TEST_CURRENCY} confirmed · ready for live capability tests.`,
                        );
                      }, 700);
                    }}
                    transforms={transforms}
                    onTransformFieldChange={(id, field, source) => {
                      const groupId = INTERFACE_ENDPOINTS.find((item) => item.id === id)?.group;
                      setTransforms((currentValue) => ({
                        ...currentValue,
                        [id]: { ...currentValue[id], [field]: source },
                      }));
                      setEndpointTests((currentValue) => ({
                        ...currentValue,
                        [id]: {
                          ...currentValue[id],
                          status:
                            currentValue[id].status === 'pass' ? 'idle' : currentValue[id].status,
                          message:
                            currentValue[id].status === 'pass'
                              ? 'Transform changed — re-test to confirm.'
                              : currentValue[id].message,
                          usedTransform: false,
                        },
                      }));
                      if (groupId) invalidateGroup(groupId);
                      else setConnectionState('idle');
                    }}
                    onApplySuggested={(id) => {
                      setTransforms((currentValue) => ({
                        ...currentValue,
                        [id]: { ...ENDPOINT_SCHEMAS[id].suggestedMap },
                      }));
                      setConnectionState('idle');
                    }}
                    onClearTransform={(id) => {
                      const groupId = INTERFACE_ENDPOINTS.find((item) => item.id === id)?.group;
                      setTransforms((currentValue) => ({
                        ...currentValue,
                        [id]: Object.fromEntries(
                          ENDPOINT_SCHEMAS[id].required.map((field) => [field, '']),
                        ),
                      }));
                      setEndpointTests((currentValue) => ({
                        ...currentValue,
                        [id]: {
                          ...currentValue[id],
                          status: 'idle',
                          message: 'Transform cleared — re-test the endpoint.',
                          transformedSample: '',
                          usedTransform: false,
                        },
                      }));
                      if (groupId) invalidateGroup(groupId);
                      else setConnectionState('idle');
                    }}
                    activeGroupIndex={activeGroupIndex}
                    onSelectGroup={setActiveGroupIndex}
                    groupPassed={groupPassed}
                    perfResults={perfResults}
                    onRunCapabilitySuite={runCapabilitySuite}
                    onFillDemoGroup={fillDemoAndTestGroup}
                    connectionState={connectionState}
                    mappedCount={mappedEndpointCount}
                    testedCount={testedEndpointCount}
                    passedGroupCount={passedGroupCount}
                    requiredGroupCount={requiredCapabilityGroups.length}
                    allGroupsPassed={allGroupsPassed}
                    settlementMode={settlementMode}
                    onValidateConnection={() => {
                      if (!allGroupsPassed) {
                        setConnectionState('failed');
                        const firstIncomplete = CAPABILITY_GROUPS.findIndex(
                          (group) => !groupPassed[group.id],
                        );
                        if (firstIncomplete >= 0) setActiveGroupIndex(firstIncomplete);
                        return;
                      }
                      setConnectionState('validating');
                      window.setTimeout(() => setConnectionState('connected'), 800);
                    }}
                  />
                ) : null}

                {step === 3 ? (
                  <PoliciesStep
                    routingMode={routingMode}
                    onRoutingModeChange={setRoutingMode}
                    domains={policyDomains}
                    onToggleDomain={(domainId) => {
                      setPolicyDomains((current) =>
                        current.includes(domainId)
                          ? current.filter((id) => id !== domainId)
                          : [...current, domainId],
                      );
                    }}
                    maxSlippageBps={maxSlippageBps}
                    onMaxSlippageBpsChange={setMaxSlippageBps}
                    maxNotional={maxNotional}
                    onMaxNotionalChange={setMaxNotional}
                    maxDailyLoss={maxDailyLoss}
                    onMaxDailyLossChange={setMaxDailyLoss}
                    profileName={policyProfileName}
                    onProfileNameChange={setPolicyProfileName}
                    savedPolicies={savedPolicies}
                    activePolicyId={activePolicyId}
                    onApplySavedPolicy={applySavedPolicy}
                    onSavePolicy={saveCurrentPolicy}
                    onSetDefaultPolicy={setPolicyAsDefault}
                  />
                ) : null}

                {step === 4 ? (
                  <DeployStep
                    provider={cloudProvider}
                    onProviderChange={(value) => {
                      setCloudProvider(value);
                      const next = CLOUD_PROVIDERS.find((item) => item.id === value);
                      setCloudRegion(next?.regions[0] ?? '');
                    }}
                    region={cloudRegion}
                    onRegionChange={setCloudRegion}
                    billingAcknowledged={billingAcknowledged}
                    onBillingAcknowledgedChange={setBillingAcknowledged}
                  />
                ) : null}

                {step === 5 ? (
                  <div className="lm-router__complete">
                    <div className="lm-router__complete-visual" aria-hidden="true">
                      <SuccessGraphic />
                    </div>
                    <div className="lm-router__complete-copy">
                      <span className="lm-router__complete-icon">
                        <Sparkles size={18} strokeWidth={1.75} />
                      </span>
                      <span className="lm-pill lm-pill--live">Live</span>
                      <h2>Router configured successfully</h2>
                      <p>
                        <strong>{exchangeLabel}</strong> is live in{' '}
                        <strong>{environment}</strong> on{' '}
                        <strong>
                          {selectedCloudProvider
                            ? `${selectedCloudProvider.label} · ${cloudRegion}`
                            : 'your cloud'}
                        </strong>
                        . Routing policies are armed and the router is ready for liquidity
                        requests.
                      </p>
                      <div className="lm-router__complete-actions">
                        <button
                          type="button"
                          className="lm-btn lm-btn--primary"
                          onClick={finishToHome}
                        >
                          Open Workspace
                          <ArrowRight size={15} strokeWidth={1.75} />
                        </button>
                        <p className="lm-router__complete-redirect">
                          Taking you to Workspace in a few seconds…
                        </p>
                      </div>
                    </div>
                    <ul className="lm-router__complete-meta">
                      <li>
                        <Layers size={14} strokeWidth={1.75} />
                        <div>
                          <span>Type</span>
                          <strong>{selectedType.label}</strong>
                        </div>
                      </li>
                      <li>
                        <Code2 size={14} strokeWidth={1.75} />
                        <div>
                          <span>Stack</span>
                          <strong>
                            {protocolLabels} · {selectedLanguage.label}
                          </strong>
                        </div>
                      </li>
                      <li>
                        <KeyRound size={14} strokeWidth={1.75} />
                        <div>
                          <span>Auth</span>
                          <strong>
                            {AUTH_METHODS.find((item) => item.id === authMethod)?.label}
                          </strong>
                        </div>
                      </li>
                      <li>
                        <Scale size={14} strokeWidth={1.75} />
                        <div>
                          <span>Policies</span>
                          <strong>
                            Default “{defaultPolicy?.name ?? policyProfileName}” ·{' '}
                            {savedPolicies.length} saved
                          </strong>
                        </div>
                      </li>
                      <li>
                        <Cloud size={14} strokeWidth={1.75} />
                        <div>
                          <span>Deploy</span>
                          <strong>
                            {selectedCloudProvider
                              ? `${selectedCloudProvider.label} · ${cloudRegion}`
                              : 'Not set'}
                          </strong>
                        </div>
                      </li>
                      <li>
                        <CreditCard size={14} strokeWidth={1.75} />
                        <div>
                          <span>Billing</span>
                          <strong>Postpaid · clear monthly</strong>
                        </div>
                      </li>
                    </ul>
                  </div>
                ) : null}
              </ScrollHint>

            </div>
          </div>
        </div>

        {step === 0 ? (
          <aside className="lm-router__profile" aria-label="Exchange profile" data-lm-tour="router-profile">
            <div className="lm-router__profile-card">
              <div className="lm-router__profile-top">
                <span className="lm-router__overview-mark is-acme">{exchangeInitial}</span>
                <div>
                  <strong>{exchangeLabel === 'Your exchange' ? 'Acme Exchange Inc.' : exchangeLabel}</strong>
                  <p>Sports prediction Market with instant-realtime settlements.</p>
                </div>
                <button
                  type="button"
                  className="lm-router__profile-edit"
                  onClick={() => setTechPanel('engine')}
                  aria-label="Edit exchange profile"
                >
                  <Pencil size={13} strokeWidth={1.75} />
                </button>
              </div>
              <span className="lm-router__profile-badge">
                <ShieldCheck size={12} strokeWidth={2} />
                Not Verified
              </span>
              <label className="lm-router__profile-name">
                <span>Exchange name</span>
                <input
                  type="text"
                  value={exchangeName}
                  onChange={(event) => setExchangeName(event.target.value)}
                  placeholder="e.g. Acme Exchange Inc."
                  autoComplete="organization"
                />
              </label>
            </div>
          </aside>
        ) : null}
      </div>

      {showStudioChrome ? (
        <footer className="lm-router__footer" data-lm-tour="router-footer">
          <p className="lm-router__footer-status">
            <Check size={14} strokeWidth={2.25} />
            {step === 0 && !stackTourComplete
              ? 'Walk each Tech Profile item, then continue'
              : canContinue
                ? 'Step ready — continue'
                : 'Complete this step to continue'}
          </p>
          <div className="lm-router__footer-actions">
            <button
              type="button"
              className="lm-btn lm-btn--ghost"
              data-lm-tour="router-quickfill"
              onClick={quickFillCurrentStep}
            >
              Quick-fill
            </button>
            <button
              type="button"
              className="lm-btn lm-btn--primary"
              data-lm-tour="router-continue"
              onClick={goNext}
              disabled={!canContinue}
            >
              <Save size={15} strokeWidth={1.75} />
              {step === 4 ? 'Deploy & finish' : 'Continue'}
            </button>
          </div>
        </footer>
      ) : null}
    </div>
  );
}


function InterfaceStep({
  exchangeLabel,
  protocolLabel,
  languageLabel,
  protocols,
  endpointProtocolOverrides,
  onEndpointProtocolChange,
  endpoints,
  endpointArgs,
  onEndpointChange,
  onArgChange,
  onFillSampleArgs,
  onTestEndpoint,
  endpointTests,
  fundedAccountId,
  fundedApiKey,
  fundedApiSecret,
  fundedDepositConfirmed,
  showFundedKey,
  showFundedSecret,
  fundedAuthState,
  fundedBalanceState,
  fundedBalanceLabel,
  fundedTestReady,
  onFundedAccountIdChange,
  onFundedApiKeyChange,
  onFundedApiSecretChange,
  onFundedDepositConfirmedChange,
  onToggleFundedKey,
  onToggleFundedSecret,
  onAuthenticateFundedAccount,
  onVerifyFundedBalance,
  transforms,
  onTransformFieldChange,
  onApplySuggested,
  onClearTransform,
  activeGroupIndex,
  onSelectGroup,
  groupPassed,
  perfResults,
  onRunCapabilitySuite: _onRunCapabilitySuite,
  onFillDemoGroup,
  connectionState,
  mappedCount,
  testedCount,
  passedGroupCount,
  requiredGroupCount,
  allGroupsPassed,
  settlementMode,
  onValidateConnection,
}: {
  exchangeLabel: string;
  protocolLabel: string;
  languageLabel: string;
  protocols: ProtocolId[];
  endpointProtocolOverrides: Partial<Record<EndpointId, ProtocolId>>;
  onEndpointProtocolChange: (id: EndpointId, value: ProtocolId) => void;
  endpoints: Record<EndpointId, string>;
  endpointArgs: Record<EndpointId, ArgValues>;
  onEndpointChange: (id: EndpointId, value: string) => void;
  onArgChange: (id: EndpointId, key: string, value: string) => void;
  onFillSampleArgs: (id: EndpointId) => void;
  onTestEndpoint: (
    id: EndpointId,
    mapOverride?: FieldMap,
    overrides?: { value?: string; args?: ArgValues; ignoreFundedGate?: boolean },
  ) => void;
  endpointTests: Record<EndpointId, EndpointTest>;
  fundedAccountId: string;
  fundedApiKey: string;
  fundedApiSecret: string;
  fundedDepositConfirmed: string;
  showFundedKey: boolean;
  showFundedSecret: boolean;
  fundedAuthState: 'idle' | 'verifying' | 'authenticated' | 'failed';
  fundedBalanceState: 'idle' | 'checking' | 'funded' | 'insufficient' | 'failed';
  fundedBalanceLabel: string;
  fundedTestReady: boolean;
  onFundedAccountIdChange: (value: string) => void;
  onFundedApiKeyChange: (value: string) => void;
  onFundedApiSecretChange: (value: string) => void;
  onFundedDepositConfirmedChange: (value: string) => void;
  onToggleFundedKey: () => void;
  onToggleFundedSecret: () => void;
  onAuthenticateFundedAccount: () => void;
  onVerifyFundedBalance: () => void;
  transforms: Record<EndpointId, FieldMap>;
  onTransformFieldChange: (id: EndpointId, field: string, source: string) => void;
  onApplySuggested: (id: EndpointId) => void;
  onClearTransform: (id: EndpointId) => void;
  activeGroupIndex: number;
  onSelectGroup: (index: number) => void;
  groupPassed: Record<GroupId, boolean>;
  perfResults: Record<GroupId, Record<PerfId, PerfResult>>;
  onRunCapabilitySuite: (groupId: GroupId) => void;
  onFillDemoGroup: (groupId: GroupId) => void;
  connectionState: 'idle' | 'validating' | 'connected' | 'failed';
  mappedCount: number;
  testedCount: number;
  passedGroupCount: number;
  requiredGroupCount: number;
  allGroupsPassed: boolean;
  settlementMode: 'escrow' | 'revenue-share' | '';
  onValidateConnection: () => void;
}) {
  const activeGroup = CAPABILITY_GROUPS[activeGroupIndex] ?? CAPABILITY_GROUPS[0];
  const needsFundedAccount = activeGroup.requiresFundedAccount;
  const groupEndpoints = endpointsForGroup(activeGroup.id);
  const groupMapped = groupEndpoints.filter((item) => endpoints[item.id].trim()).length;
  const groupTested = groupEndpoints.filter((item) => endpointTests[item.id].status === 'pass').length;
  const endpointsReady = groupTested === groupEndpoints.length && groupEndpoints.length > 0;
  const perfReady = PERF_CHECKS.every(
    (check) => perfResults[activeGroup.id][check.id].status === 'pass',
  );
  const suiteRunning = PERF_CHECKS.some(
    (check) => perfResults[activeGroup.id][check.id].status === 'checking',
  );
  const groupIsPassed = groupPassed[activeGroup.id];
  const [stagePanel, setStagePanel] = useState<'account' | 'perf' | 'about' | null>(
    needsFundedAccount ? 'account' : null,
  );
  const [quickIntegrateGroupId, setQuickIntegrateGroupId] = useState<GroupId | null>(null);
  const [selectedEndpointId, setSelectedEndpointId] = useState<EndpointId | null>(
    groupEndpoints[0]?.id ?? null,
  );
  const [detailTab, setDetailTab] = useState<'standard' | 'args' | 'transform' | 'notes'>(
    'standard',
  );
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const GroupIcon = activeGroup.icon;
  const checklistDone = CAPABILITY_GROUPS.filter((group) => groupPassed[group.id]).length;
  const checklistTotal = CAPABILITY_GROUPS.length;
  const checklistPct = Math.round((checklistDone / checklistTotal) * 100);
  const quickIntegrateActive = quickIntegrateGroupId === activeGroup.id;
  const quickIntegrateBusy =
    quickIntegrateActive && !endpointsReady && !groupIsPassed;
  const quickIntegrateReady =
    quickIntegrateActive && (endpointsReady || groupIsPassed);
  const selectedEndpoint =
    groupEndpoints.find((item) => item.id === selectedEndpointId) ?? groupEndpoints[0] ?? null;
  const selectedTest = selectedEndpoint
    ? endpointTests[selectedEndpoint.id]
    : null;

  const prevEndpointStatusRef = useRef<Partial<Record<EndpointId, EndpointTest['status']>>>({});

  useEffect(() => {
    const group = CAPABILITY_GROUPS[activeGroupIndex];
    setStagePanel(group?.requiresFundedAccount ? 'account' : null);
    setQuickIntegrateGroupId(null);
    const firstId = groupEndpoints[0]?.id ?? null;
    setSelectedEndpointId(firstId);
    setDetailTab('standard');
    setConsoleOpen(true);
    setInspectorOpen(true);
    prevEndpointStatusRef.current = {};
  }, [activeGroupIndex]);

  useEffect(() => {
    if (fundedTestReady && stagePanel === 'account') {
      setStagePanel(null);
    }
  }, [fundedTestReady, stagePanel]);

  useEffect(() => {
    if (!selectedEndpoint || !selectedTest) return;
    if (selectedTest.status === 'fail') {
      setConsoleOpen(true);
      setInspectorOpen(true);
    }
  }, [selectedEndpoint?.id, selectedTest?.status]);

  function toggleStagePanel(panel: 'account' | 'perf' | 'about') {
    setStagePanel((current) => (current === panel ? null : panel));
  }

  useEffect(() => {
    if (!selectedEndpointId) return;
    const items = endpointsForGroup(activeGroup.id);
    const stillInGroup = items.some((item) => item.id === selectedEndpointId);
    if (!stillInGroup) {
      setSelectedEndpointId(items[0]?.id ?? null);
      setDetailTab('standard');
    }
  }, [selectedEndpointId, activeGroup.id]);

  useEffect(() => {
    const items = endpointsForGroup(activeGroup.id);
    for (const item of items) {
      const status = endpointTests[item.id].status;
      const prev = prevEndpointStatusRef.current[item.id];
      if (status === 'fail' && prev !== 'fail') {
        setSelectedEndpointId(item.id);
        setDetailTab(endpointTests[item.id].missingArgs.length > 0 ? 'args' : 'transform');
        setConsoleOpen(true);
      }
      prevEndpointStatusRef.current[item.id] = status;
    }
  }, [endpointTests, activeGroup.id]);

  function goToNextCapability() {
    const nextIndex = CAPABILITY_GROUPS.findIndex((group, index) => {
      if (index <= activeGroupIndex) return false;
      if (group.id === 'incentives' && settlementMode !== 'revenue-share') {
        return !groupPassed[group.id];
      }
      return !groupPassed[group.id];
    });
    if (nextIndex >= 0) {
      onSelectGroup(nextIndex);
      return;
    }
    const firstOpen = CAPABILITY_GROUPS.findIndex((group) => !groupPassed[group.id]);
    if (firstOpen >= 0) onSelectGroup(firstOpen);
  }

  const nextActionLabel = quickIntegrateReady
    ? allGroupsPassed
      ? 'Endpoints are ready — establish connection'
      : 'Endpoints are ready — move to the next capability'
    : needsFundedAccount && !fundedTestReady
      ? `Authenticate & fund test account (≥ ${FUNDED_TEST_MIN_DEPOSIT} ${FUNDED_TEST_CURRENCY})`
      : quickIntegrateBusy
        ? 'Quick integrate is mapping & testing endpoints…'
        : !endpointsReady
          ? `Map & test ${groupEndpoints.length - groupTested} remaining endpoint${
              groupEndpoints.length - groupTested === 1 ? '' : 's'
            }`
          : suiteRunning
            ? 'Running performance checks…'
            : groupIsPassed
              ? allGroupsPassed
                ? 'All capabilities passed — establish connection'
                : 'Capability passed — continue the checklist'
              : perfReady
                ? 'Capability checks passed'
                : 'Waiting for automatic performance checks';

  return (
    <div className="lm-router__interface" data-lm-tour="router-interface">
      <header className="lm-router__iface-head">
        <div className="lm-router__iface-head-main">
          <span className="lm-router__iface-mark" aria-hidden="true">
            <Cable size={16} strokeWidth={1.75} />
          </span>
          <div>
            <span className="lm-router__iface-kicker">
              {protocolLabel} · {languageLabel}
            </span>
            <h2>Map {exchangeLabel} interface</h2>
          </div>
        </div>
        <div className="lm-router__iface-head-aside">
          <span
            className={[
              'lm-router__connection-chip',
              connectionState === 'connected' ? 'is-connected' : '',
              connectionState === 'failed' ? 'is-failed' : '',
              connectionState === 'validating' ? 'is-checking' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {connectionState === 'connected' ? (
              <Check size={12} strokeWidth={2.5} />
            ) : connectionState === 'validating' ? (
              <LoaderCircle size={12} strokeWidth={2.25} className="lm-router__spin" />
            ) : (
              <CircleDot size={12} strokeWidth={2} />
            )}
            <span>
              {connectionState === 'connected'
                ? 'Connected'
                : connectionState === 'validating'
                  ? 'Connecting…'
                  : `${passedGroupCount}/${requiredGroupCount} required`}
            </span>
          </span>
          <button
            type="button"
            className={[
              'lm-router__quick-integrate',
              quickIntegrateBusy ? 'is-busy' : '',
              quickIntegrateReady ? 'is-ready' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            title="Fill sample targets and test this capability’s endpoints"
            onClick={() => {
              setQuickIntegrateGroupId(activeGroup.id);
              onFillDemoGroup(activeGroup.id);
            }}
            disabled={quickIntegrateBusy}
          >
            <span className="lm-router__quick-integrate-icon" aria-hidden="true">
              {quickIntegrateBusy ? (
                <LoaderCircle size={14} strokeWidth={2} className="lm-router__spin" />
              ) : quickIntegrateReady ? (
                <Check size={14} strokeWidth={2.5} />
              ) : (
                <WandSparkles size={14} strokeWidth={1.75} />
              )}
            </span>
            <span className="lm-router__quick-integrate-copy">
              <strong>
                {quickIntegrateBusy
                  ? 'Integrating…'
                  : quickIntegrateReady
                    ? 'Integrated'
                    : 'Quick Integrate'}
              </strong>
              <small>
                {quickIntegrateBusy
                  ? `Mapping ${activeGroup.title}`
                  : quickIntegrateReady
                    ? 'Endpoints ready'
                    : `Fill & test ${activeGroup.title}`}
              </small>
            </span>
          </button>
          <a
            href={`${DOCS_APP_URL}/manager/standards`}
            className="lm-router__info-btn"
            target="_blank"
            rel="noreferrer"
            title="Opfico Standards docs"
            aria-label="Open Opfico Standards documentation"
          >
            <BookOpen size={14} strokeWidth={1.75} />
          </a>
        </div>
      </header>

      <div
        className="lm-router__iface-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={checklistPct}
        aria-label="Interface checklist progress"
      >
        <span style={{ width: `${checklistPct}%` }} />
      </div>

      <div
        className={[
          'lm-router__iface-body',
          consoleOpen ? 'is-console-open' : 'is-console-collapsed',
          inspectorOpen ? 'is-inspector-open' : 'is-inspector-collapsed',
        ].join(' ')}
      >
        <div className="lm-router__iface-work">
        <div className="lm-router__iface-map">
          <section className="lm-router__cap-stage" aria-labelledby="lm-cap-stage-title">
        <div className="lm-router__cap-stage-head">
          <div className="lm-router__cap-picker" aria-label="Capability checklist">
            <button
              type="button"
              className="lm-router__cap-picker-nav"
              onClick={() => onSelectGroup(Math.max(0, activeGroupIndex - 1))}
              disabled={activeGroupIndex <= 0}
              aria-label="Previous capability"
            >
              <ChevronLeft size={14} strokeWidth={2} />
            </button>
            <label className="lm-router__cap-picker-select">
              <span className="lm-router__sr-only">Capability</span>
              <GroupIcon size={14} strokeWidth={1.75} aria-hidden="true" />
              <select
                id="lm-cap-stage-title"
                value={activeGroupIndex}
                onChange={(event) => onSelectGroup(Number(event.target.value))}
              >
                {CAPABILITY_GROUPS.map((group, index) => {
                  const passed = groupPassed[group.id];
                  const optional =
                    group.id === 'incentives' && settlementMode !== 'revenue-share';
                  const items = endpointsForGroup(group.id);
                  const tested = items.filter(
                    (item) => endpointTests[item.id].status === 'pass',
                  ).length;
                  const statusText = passed
                    ? 'Done'
                    : optional
                      ? `Opt ${tested}/${items.length}`
                      : `${tested}/${items.length}`;
                  return (
                    <option key={group.id} value={index}>
                      {index + 1}. {group.title} · {statusText}
                    </option>
                  );
                })}
              </select>
            </label>
            <button
              type="button"
              className="lm-router__cap-picker-nav"
              onClick={() =>
                onSelectGroup(Math.min(CAPABILITY_GROUPS.length - 1, activeGroupIndex + 1))
              }
              disabled={activeGroupIndex >= CAPABILITY_GROUPS.length - 1}
              aria-label="Next capability in checklist"
            >
              <ChevronRight size={14} strokeWidth={2} />
            </button>
            <span className="lm-router__cap-picker-count">
              {checklistDone}/{checklistTotal}
            </span>
            <p className="lm-router__cap-stage-status">
              <strong>
                {groupTested}/{groupEndpoints.length}
              </strong>{' '}
              passed
              <span aria-hidden="true">·</span>
              <strong>
                {groupMapped}/{groupEndpoints.length}
              </strong>{' '}
              mapped
              {groupIsPassed ? (
                <>
                  <span aria-hidden="true">·</span>
                  <em className="lm-router__cap-done">Done</em>
                </>
              ) : null}
            </p>
          </div>
          <div className="lm-router__stage-tools" role="toolbar" aria-label="Capability panels">
            {needsFundedAccount ? (
              <button
                type="button"
                className={[
                  'lm-router__stage-tool',
                  stagePanel === 'account' ? 'is-open' : '',
                  fundedTestReady ? 'is-ready' : 'is-needed',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => toggleStagePanel('account')}
                aria-expanded={stagePanel === 'account'}
              >
                <Wallet size={12} strokeWidth={1.75} aria-hidden="true" />
                Account
                <em>
                  {fundedTestReady
                    ? 'Ready'
                    : fundedAuthState === 'authenticated'
                      ? 'Verify'
                      : 'Required'}
                </em>
              </button>
            ) : null}
            <button
              type="button"
              className={[
                'lm-router__stage-tool',
                stagePanel === 'perf' ? 'is-open' : '',
                perfReady ? 'is-ready' : '',
                !endpointsReady ? 'is-locked' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => toggleStagePanel('perf')}
              aria-expanded={stagePanel === 'perf'}
            >
              <Gauge size={12} strokeWidth={1.75} aria-hidden="true" />
              Perf
              <em>
                {suiteRunning
                  ? 'Checking'
                  : perfReady
                    ? 'Passed'
                    : endpointsReady
                      ? 'Queued'
                      : 'Locked'}
              </em>
            </button>
            <button
              type="button"
              className={[
                'lm-router__stage-tool',
                stagePanel === 'about' ? 'is-open' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => toggleStagePanel('about')}
              aria-expanded={stagePanel === 'about'}
              title="Capability info"
            >
              <Info size={12} strokeWidth={1.75} aria-hidden="true" />
              Info
            </button>
            <button
              type="button"
              className={[
                'lm-router__stage-tool',
                inspectorOpen ? 'is-open' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setInspectorOpen((value) => !value)}
              aria-expanded={inspectorOpen}
              title={inspectorOpen ? 'Hide inspector' : 'Show inspector'}
            >
              <SlidersHorizontal size={12} strokeWidth={1.75} aria-hidden="true" />
              Detail
            </button>
            <button
              type="button"
              className={[
                'lm-router__stage-tool',
                consoleOpen ? 'is-open' : '',
                selectedTest?.status === 'fail' ? 'is-needed' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setConsoleOpen((value) => !value)}
              aria-expanded={consoleOpen}
              title={consoleOpen ? 'Hide console' : 'Show console'}
            >
              <Terminal size={12} strokeWidth={1.75} aria-hidden="true" />
              Console
            </button>
          </div>
        </div>

        {stagePanel ? (
          <div className="lm-router__stage-drawer" aria-live="polite">
            <div className="lm-router__stage-drawer-bar">
              <strong>
                {stagePanel === 'account'
                  ? 'Funded test account'
                  : stagePanel === 'perf'
                    ? 'Performance'
                    : 'Capability info'}
              </strong>
              <button
                type="button"
                className="lm-router__stage-drawer-close"
                onClick={() => setStagePanel(null)}
              >
                Close
              </button>
            </div>
            {stagePanel === 'about' ? (
              <div
                className={[
                  'lm-router__cap-about',
                  `is-${activeGroup.security.tier}`,
                ].join(' ')}
                aria-label={`${activeGroup.title} about`}
              >
                <header className="lm-router__cap-about-head">
                  <span
                    className={[
                      'lm-router__security-pill',
                      `is-${activeGroup.security.tier}`,
                    ].join(' ')}
                  >
                    {securityTierLabel(activeGroup.security.tier)}
                  </span>
                  <p>{activeGroup.security.summary}</p>
                </header>
                <p className="lm-router__cap-about-lead">{activeGroup.detail}</p>
                {activeGroup.id === 'lifecycle' ? (
                  <p className="lm-router__settle-banner is-mandatory">
                    <Banknote size={14} strokeWidth={1.75} />
                    <span>
                      <strong>Trade settlement is mandatory.</strong> Opfico requires clearing
                      status for every routed trade before SLA credit and reconciliation.
                    </span>
                  </p>
                ) : null}
                {activeGroup.id === 'incentives' ? (
                  <p
                    className={[
                      'lm-router__settle-banner',
                      settlementMode === 'revenue-share' ? 'is-mandatory' : 'is-optional',
                    ].join(' ')}
                  >
                    <Gift size={14} strokeWidth={1.75} />
                    <span>
                      {settlementMode === 'revenue-share' ? (
                        <>
                          <strong>Required for revenue share.</strong> Map pull + payout endpoints
                          so Opfico can instruct scheduled, non-custodial redistributions. Funds
                          stay on operator/provisioner rails.
                        </>
                      ) : (
                        <>
                          <strong>Optional for escrow rewards.</strong> If you pre-fund rewards
                          yourself, you can skip this group. Enable it only when sharing revenue
                          with provisioners.
                        </>
                      )}
                    </span>
                  </p>
                ) : null}
                <div className="lm-router__cap-about-grid">
                  <section>
                    <h4>
                      <UserCog size={13} strokeWidth={1.75} aria-hidden="true" />
                      Operators unlock
                    </h4>
                    <ul>
                      {activeGroup.operatorEnables.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </section>
                  <section>
                    <h4>
                      <Store size={13} strokeWidth={1.75} aria-hidden="true" />
                      Provisioners unlock
                    </h4>
                    <ul>
                      {activeGroup.provisionerEnables.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </section>
                </div>
                <div className="lm-router__cap-about-assure">
                  <div className="lm-router__cap-about-assure-head">
                    <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
                    <strong>Assurance</strong>
                    <span>{activeGroup.security.confidence}</span>
                  </div>
                  <ul className="lm-router__cap-about-chips">
                    {activeGroup.security.controls.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            {stagePanel === 'account' && needsFundedAccount ? (
              <div className="lm-router__funded">
                <p>
                  Provide a <strong>separate sandbox test account</strong> (not operator admin
                  keys) and confirm at least{' '}
                  <strong>
                    {FUNDED_TEST_MIN_DEPOSIT} {FUNDED_TEST_CURRENCY}
                  </strong>{' '}
                  before live endpoint tests.
                </p>
                <div className="lm-router__funded-grid">
                  <label>
                    <span>Test account ID</span>
                    <input
                      type="text"
                      value={fundedAccountId}
                      onChange={(event) => onFundedAccountIdChange(event.target.value)}
                      placeholder="acct_test_…"
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </label>
                  <label>
                    <span>Confirmed deposit ({FUNDED_TEST_CURRENCY})</span>
                    <input
                      type="number"
                      min={FUNDED_TEST_MIN_DEPOSIT}
                      step="1"
                      value={fundedDepositConfirmed}
                      onChange={(event) => onFundedDepositConfirmedChange(event.target.value)}
                      placeholder={`${FUNDED_TEST_MIN_DEPOSIT}`}
                    />
                  </label>
                  <label className="lm-router__funded-secret">
                    <span>Test API key</span>
                    <span className="lm-router__funded-input">
                      <input
                        type={showFundedKey ? 'text' : 'password'}
                        value={fundedApiKey}
                        onChange={(event) => onFundedApiKeyChange(event.target.value)}
                        placeholder="key_test_…"
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <button
                        type="button"
                        onClick={onToggleFundedKey}
                        aria-label="Toggle key visibility"
                      >
                        {showFundedKey ? (
                          <EyeOff size={14} strokeWidth={1.75} />
                        ) : (
                          <Eye size={14} strokeWidth={1.75} />
                        )}
                      </button>
                    </span>
                  </label>
                  <label className="lm-router__funded-secret">
                    <span>Test API secret</span>
                    <span className="lm-router__funded-input">
                      <input
                        type={showFundedSecret ? 'text' : 'password'}
                        value={fundedApiSecret}
                        onChange={(event) => onFundedApiSecretChange(event.target.value)}
                        placeholder="sec_test_…"
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <button
                        type="button"
                        onClick={onToggleFundedSecret}
                        aria-label="Toggle secret visibility"
                      >
                        {showFundedSecret ? (
                          <EyeOff size={14} strokeWidth={1.75} />
                        ) : (
                          <Eye size={14} strokeWidth={1.75} />
                        )}
                      </button>
                    </span>
                  </label>
                </div>
                <div className="lm-router__funded-actions">
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={onAuthenticateFundedAccount}
                    disabled={fundedAuthState === 'verifying'}
                  >
                    {fundedAuthState === 'verifying' ? (
                      <>
                        <LoaderCircle size={13} strokeWidth={2} className="lm-router__spin" />
                        Authenticating
                      </>
                    ) : fundedAuthState === 'authenticated' ? (
                      <>
                        <Check size={13} strokeWidth={2.5} />
                        Authenticated
                      </>
                    ) : (
                      <>
                        <KeyRound size={13} strokeWidth={1.75} />
                        Authenticate test account
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="lm-btn lm-btn--primary lm-btn--compact"
                    onClick={onVerifyFundedBalance}
                    disabled={
                      fundedAuthState !== 'authenticated' || fundedBalanceState === 'checking'
                    }
                  >
                    {fundedBalanceState === 'checking' ? (
                      <>
                        <LoaderCircle size={13} strokeWidth={2} className="lm-router__spin" />
                        Checking funds
                      </>
                    ) : fundedBalanceState === 'funded' ? (
                      <>
                        <Check size={13} strokeWidth={2.5} />
                        Funds verified
                      </>
                    ) : (
                      <>
                        <Wallet size={13} strokeWidth={1.75} />
                        Verify minimum deposit
                      </>
                    )}
                  </button>
                </div>
                {fundedAuthState === 'failed' ? (
                  <p className="lm-router__funded-msg is-fail">
                    Enter test account ID, API key, and secret — separate from operator Auth
                    credentials.
                  </p>
                ) : null}
                {fundedBalanceLabel ? (
                  <p
                    className={[
                      'lm-router__funded-msg',
                      fundedBalanceState === 'funded' ? 'is-pass' : '',
                      fundedBalanceState === 'insufficient' || fundedBalanceState === 'failed'
                        ? 'is-fail'
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {fundedBalanceLabel}
                  </p>
                ) : null}
              </div>
            ) : null}

            {stagePanel === 'perf' ? (
              <div className="lm-router__cap-section">
                <div className="lm-router__cap-section-label">
                  <strong>Performance</strong>
                  <span className="lm-router__cap-section-meta">
                    {suiteRunning
                      ? 'Auto-checking…'
                      : perfReady
                        ? 'Passed'
                        : endpointsReady
                          ? 'Queued'
                          : 'Unlocks after endpoints pass'}
                  </span>
                </div>
                {endpointsReady || suiteRunning || perfReady ? (
                  <ul className="lm-router__perf-check">
                    {PERF_CHECKS.map((check) => {
                      const result = perfResults[activeGroup.id][check.id];
                      return (
                        <li
                          key={check.id}
                          className={[
                            result.status === 'pass' ? 'is-pass' : '',
                            result.status === 'fail' ? 'is-fail' : '',
                            result.status === 'checking' ? 'is-checking' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          <span
                            className={[
                              'lm-router__check-mark',
                              result.status === 'pass' ? 'is-done' : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            aria-hidden="true"
                          >
                            {result.status === 'pass' ? (
                              <Check size={11} strokeWidth={2.75} />
                            ) : result.status === 'checking' ? (
                              <LoaderCircle
                                size={11}
                                strokeWidth={2.25}
                                className="lm-router__spin"
                              />
                            ) : null}
                          </span>
                          <span className="lm-router__perf-check-copy">
                            <strong>{check.label}</strong>
                            <small>
                              {result.status === 'pass'
                                ? result.metric || 'Pass'
                                : result.status === 'fail'
                                  ? result.metric || 'Fail'
                                  : result.status === 'checking'
                                    ? 'Checking…'
                                    : check.threshold}
                            </small>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="lm-router__stage-drawer-empty">
                    Map and pass every endpoint in this capability to unlock automatic performance
                    checks.
                  </p>
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        <div
          className={[
            'lm-router__cap-endpoints',
            needsFundedAccount && !fundedTestReady ? 'is-dimmed' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <div className="lm-router__endpoint-list" role="list">
            {groupEndpoints.map((item) => {
              const itemProtocol = protocolForEndpoint(
                item.id,
                protocols,
                endpointProtocolOverrides[item.id],
              );
              return (
                <EndpointField
                  key={item.id}
                  item={item}
                  protocol={itemProtocol}
                  protocols={protocols}
                  value={endpoints[item.id]}
                  test={endpointTests[item.id]}
                  settlementMode={settlementMode}
                  selected={selectedEndpoint?.id === item.id}
                  onSelect={() => {
                    setSelectedEndpointId(item.id);
                    setDetailTab('standard');
                    setInspectorOpen(true);
                    setStagePanel((current) =>
                      current === 'account' && needsFundedAccount && !fundedTestReady
                        ? current
                        : null,
                    );
                  }}
                  onProtocolChange={(value) => {
                    setSelectedEndpointId(item.id);
                    setDetailTab('standard');
                    setInspectorOpen(true);
                    onEndpointProtocolChange(item.id, value);
                  }}
                />
              );
            })}
          </div>
        </div>

        <footer className="lm-router__cap-footer" role="status" aria-live="polite">
          <p>
            <span className="lm-router__cap-footer-icon" aria-hidden="true">
              {suiteRunning || quickIntegrateBusy ? (
                <LoaderCircle size={14} strokeWidth={2} className="lm-router__spin" />
              ) : quickIntegrateReady || groupIsPassed ? (
                <Check size={14} strokeWidth={2.5} />
              ) : (
                <ArrowRight size={14} strokeWidth={1.75} />
              )}
            </span>
            {nextActionLabel}
          </p>
          <div className="lm-router__cap-footer-actions">
            {(groupIsPassed || quickIntegrateReady) && !allGroupsPassed ? (
              <button
                type="button"
                className="lm-btn lm-btn--primary"
                onClick={goToNextCapability}
              >
                Next capability
                <ArrowRight size={14} strokeWidth={1.75} />
              </button>
            ) : allGroupsPassed ? (
              <button
                type="button"
                className="lm-btn lm-btn--primary"
                onClick={onValidateConnection}
                disabled={connectionState === 'validating'}
              >
                {connectionState === 'validating' ? (
                  <>
                    <LoaderCircle size={14} strokeWidth={2} className="lm-router__spin" />
                    Connecting
                  </>
                ) : connectionState === 'connected' ? (
                  <>
                    <RefreshCw size={14} strokeWidth={1.75} />
                    Reconnect
                  </>
                ) : (
                  <>
                    <ShieldCheck size={14} strokeWidth={1.75} />
                    Establish connection
                  </>
                )}
              </button>
            ) : null}
          </div>
        </footer>
          </section>
        </div>

        {inspectorOpen ? (
        <EndpointInspector
          item={selectedEndpoint}
          protocol={
            selectedEndpoint
              ? protocolForEndpoint(
                  selectedEndpoint.id,
                  protocols,
                  endpointProtocolOverrides[selectedEndpoint.id],
                )
              : protocols[0] ?? 'rest'
          }
          protocols={protocols}
          onProtocolChange={(value) => {
            if (selectedEndpoint) onEndpointProtocolChange(selectedEndpoint.id, value);
          }}
          value={selectedEndpoint ? endpoints[selectedEndpoint.id] : ''}
          args={selectedEndpoint ? endpointArgs[selectedEndpoint.id] : {}}
          test={
            selectedEndpoint
              ? endpointTests[selectedEndpoint.id]
              : {
                  status: 'idle',
                  message: '',
                  missing: [],
                  missingArgs: [],
                  usedTransform: false,
                  rawSample: '',
                  transformedSample: '',
                  requestPreview: '',
                }
          }
          transform={selectedEndpoint ? transforms[selectedEndpoint.id] : {}}
          testLocked={needsFundedAccount && !fundedTestReady}
          detailTab={detailTab}
          onDetailTabChange={setDetailTab}
          onChange={(value) => {
            if (selectedEndpoint) onEndpointChange(selectedEndpoint.id, value);
          }}
          onArgChange={(key, value) => {
            if (selectedEndpoint) onArgChange(selectedEndpoint.id, key, value);
          }}
          onFillSampleArgs={() => {
            if (selectedEndpoint) onFillSampleArgs(selectedEndpoint.id);
          }}
          onTest={() => {
            if (selectedEndpoint) onTestEndpoint(selectedEndpoint.id);
          }}
          onTransformFieldChange={(field, source) => {
            if (selectedEndpoint) onTransformFieldChange(selectedEndpoint.id, field, source);
          }}
          onApplySuggested={() => {
            if (selectedEndpoint) onApplySuggested(selectedEndpoint.id);
          }}
          onClearTransform={() => {
            if (selectedEndpoint) onClearTransform(selectedEndpoint.id);
          }}
          onApplyAndRetest={() => {
            if (selectedEndpoint) onTestEndpoint(selectedEndpoint.id, transforms[selectedEndpoint.id]);
          }}
        />
        ) : null}
        </div>

        {consoleOpen ? (
          <EndpointConsole
            item={selectedEndpoint}
            protocol={
              selectedEndpoint
                ? protocolForEndpoint(
                    selectedEndpoint.id,
                    protocols,
                    endpointProtocolOverrides[selectedEndpoint.id],
                  )
                : protocols[0] ?? 'rest'
            }
            value={selectedEndpoint ? endpoints[selectedEndpoint.id] : ''}
            args={selectedEndpoint ? endpointArgs[selectedEndpoint.id] : {}}
            test={
              selectedEndpoint
                ? endpointTests[selectedEndpoint.id]
                : {
                    status: 'idle',
                    message: '',
                    missing: [],
                    missingArgs: [],
                    usedTransform: false,
                    rawSample: '',
                    transformedSample: '',
                    requestPreview: '',
                  }
            }
            testLocked={needsFundedAccount && !fundedTestReady}
            open={consoleOpen}
            onToggle={() => setConsoleOpen(false)}
            onOpenArgs={() => {
              setConsoleOpen(true);
              setDetailTab('args');
              setInspectorOpen(true);
            }}
            onOpenTransform={() => {
              setConsoleOpen(true);
              setDetailTab('transform');
              setInspectorOpen(true);
            }}
          />
        ) : null}
      </div>

      <p className="lm-router__iface-footnote">
        {mappedCount}/{INTERFACE_ENDPOINTS.length} endpoints mapped · {testedCount}/
        {INTERFACE_ENDPOINTS.length} schema-passed
      </p>
    </div>
  );
}

function EndpointConsole({
  item,
  protocol,
  value,
  args,
  test,
  testLocked = false,
  open,
  onToggle,
  onOpenArgs,
  onOpenTransform,
}: {
  item: (typeof INTERFACE_ENDPOINTS)[number] | null;
  protocol: ProtocolId;
  value: string;
  args: ArgValues;
  test: EndpointTest;
  testLocked?: boolean;
  open: boolean;
  onToggle: () => void;
  onOpenArgs: () => void;
  onOpenTransform: () => void;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const methodLabel = item
    ? verbForProtocol(protocol, ENDPOINT_REQUESTS[item.id].method)
    : '—';
  const expectedSample = item
    ? JSON.stringify(ENDPOINT_SCHEMAS[item.id].sample, null, 2)
    : '';
  const liveRequest =
    item && value.trim()
      ? buildRequestPreview(item.id, value, args, protocol)
      : test.requestPreview;
  const statusTone =
    test.status === 'pass'
      ? 'is-pass'
      : test.status === 'fail'
        ? 'is-fail'
        : test.status === 'checking'
          ? 'is-checking'
          : 'is-idle';
  const statusText =
    test.status === 'pass'
      ? 'pass'
      : test.status === 'fail'
        ? 'fail'
        : test.status === 'checking'
          ? 'running'
          : 'idle';

  useEffect(() => {
    if (!open) return;
    const el = bodyRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [
    open,
    test.status,
    test.message,
    test.rawSample,
    test.transformedSample,
    test.requestPreview,
    item?.id,
  ]);

  return (
    <section
      className={[
        'lm-router__iface-terminal',
        statusTone,
        open ? 'is-open' : 'is-collapsed',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label="Endpoint console"
    >
      <header className="lm-router__iface-terminal-head">
        <button
          type="button"
          className="lm-router__iface-terminal-toggle"
          onClick={onToggle}
          aria-expanded={open}
        >
          <Terminal size={13} strokeWidth={1.75} aria-hidden="true" />
          <strong>console</strong>
          <span aria-hidden="true">·</span>
          <em>{item ? item.label : 'No endpoint selected'}</em>
          {item ? (
            <>
              <span aria-hidden="true">·</span>
              <code>
                {protocolLabel(protocol)} {methodLabel}
              </code>
            </>
          ) : null}
        </button>
        <div className="lm-router__iface-terminal-actions">
          <span className={['lm-router__iface-terminal-status', statusTone].join(' ')}>
            {statusText}
          </span>
          <button
            type="button"
            className="lm-router__iface-terminal-chevron"
            onClick={onToggle}
            aria-expanded={open}
            aria-label={open ? 'Collapse console' : 'Expand console'}
          >
            {open ? (
              <ChevronDown size={14} strokeWidth={2} />
            ) : (
              <ChevronUp size={14} strokeWidth={2} />
            )}
          </button>
        </div>
      </header>
      {open ? (
        <div className="lm-router__iface-terminal-body" ref={bodyRef} tabIndex={0}>
          {!item ? (
            <p className="lm-router__term-line is-muted">
              <span>#</span> Select an endpoint above to inspect requests, responses, and errors.
            </p>
          ) : (
            <>
              <p className="lm-router__term-line is-muted">
                <span>#</span> {item.hint}
              </p>
              {testLocked ? (
                <p className="lm-router__term-line is-warn">
                  <span>!</span> Locked — authenticate and fund the test account before live calls.
                </p>
              ) : null}
              {liveRequest ? (
                <>
                  <p className="lm-router__term-line is-cmd">
                    <span>$</span> request
                  </p>
                  <pre className="lm-router__term-block">{liveRequest}</pre>
                </>
              ) : (
                <p className="lm-router__term-line is-muted">
                  <span>#</span> Map a target, then run Test to stream output here.
                </p>
              )}

              {test.status === 'checking' ? (
                <p className="lm-router__term-line is-checking">
                  <span>›</span>{' '}
                  {test.message || 'Calling target and checking Opfico Standards…'}
                </p>
              ) : null}

              {test.status === 'fail' && test.message ? (
                <p className="lm-router__term-line is-fail">
                  <span>✗</span> {test.message}
                  {test.missingArgs.length > 0 ? (
                    <>
                      {' '}
                      <button type="button" className="lm-router__term-link" onClick={onOpenArgs}>
                        open args
                      </button>
                    </>
                  ) : test.missing.length > 0 ? (
                    <>
                      {' '}
                      <button
                        type="button"
                        className="lm-router__term-link"
                        onClick={onOpenTransform}
                      >
                        open transform
                      </button>
                    </>
                  ) : null}
                </p>
              ) : null}

              {test.status === 'pass' ? (
                <p className="lm-router__term-line is-pass">
                  <span>✓</span>{' '}
                  {test.message ||
                    (test.usedTransform
                      ? 'Transformed response matches Opfico Standards.'
                      : 'Response matches Opfico Standards.')}
                </p>
              ) : null}

              {test.rawSample ? (
                <>
                  <p className="lm-router__term-line is-cmd">
                    <span>←</span> venue response
                  </p>
                  <pre className="lm-router__term-block">{test.rawSample}</pre>
                </>
              ) : null}

              {test.transformedSample ? (
                <>
                  <p className="lm-router__term-line is-cmd">
                    <span>→</span> after transform
                  </p>
                  <pre className="lm-router__term-block is-ok">{test.transformedSample}</pre>
                </>
              ) : null}

              {!test.rawSample ? (
                <>
                  <p className="lm-router__term-line is-muted">
                    <span>#</span> expected Standards sample
                  </p>
                  <pre className="lm-router__term-block is-dim">{expectedSample}</pre>
                </>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}

function EndpointField({
  item,
  protocol,
  protocols,
  value,
  test,
  settlementMode = '',
  selected,
  onSelect,
  onProtocolChange,
}: {
  item: (typeof INTERFACE_ENDPOINTS)[number];
  protocol: ProtocolId;
  protocols: ProtocolId[];
  value: string;
  test: EndpointTest;
  settlementMode?: 'escrow' | 'revenue-share' | '';
  selected: boolean;
  onSelect: () => void;
  onProtocolChange: (value: ProtocolId) => void;
}) {
  const request = ENDPOINT_REQUESTS[item.id];
  const argFail = test.missingArgs.length > 0;
  const failLabel = argFail ? 'Needs args' : 'Map fields';
  const isMandatory = 'mandatory' in item && Boolean(item.mandatory);
  const isRevenueShareRequired =
    'mandatoryForRevenueShare' in item &&
    Boolean(item.mandatoryForRevenueShare) &&
    settlementMode === 'revenue-share';
  const methodLabel = verbForProtocol(protocol, request.method);
  const lane = endpointLane(item.id);
  const multiStack = protocols.length > 1;
  const statusLabel =
    test.status === 'pass'
      ? 'Passed'
      : test.status === 'fail'
        ? failLabel
        : test.status === 'checking'
          ? 'Testing…'
          : value.trim()
            ? 'Mapped'
            : 'Map';

  return (
    <div
      role="listitem"
      className={[
        'lm-router__endpoint',
        selected ? 'is-selected' : '',
        test.status === 'pass' ? 'is-pass' : '',
        test.status === 'fail' ? 'is-fail' : '',
        isMandatory || isRevenueShareRequired ? 'is-mandatory' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="lm-router__endpoint-summary">
        <button
          type="button"
          className="lm-router__endpoint-summary-lead"
          onClick={onSelect}
          aria-pressed={selected}
          title={value.trim() || undefined}
        >
          <span
            className={[
              'lm-router__check-mark',
              test.status === 'pass' ? 'is-done' : '',
              test.status === 'fail' ? 'is-fail' : '',
              test.status === 'checking' ? 'is-progress' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-hidden="true"
          >
            {test.status === 'pass' ? (
              <Check size={11} strokeWidth={2.75} />
            ) : test.status === 'checking' ? (
              <LoaderCircle size={11} strokeWidth={2.25} className="lm-router__spin" />
            ) : null}
          </span>
          <strong className="lm-router__endpoint-summary-name">
            {item.label}
            {isMandatory ? (
              <em className="lm-router__mandatory-badge">Mandatory</em>
            ) : isRevenueShareRequired ? (
              <em className="lm-router__mandatory-badge is-revenue">Revenue share</em>
            ) : null}
          </strong>
        </button>
        <span className="lm-router__endpoint-summary-meta">
          {multiStack ? (
            <label className="lm-router__endpoint-protocol-pick">
              <span className="lm-router__sr-only">Transport for {item.label}</span>
              <select
                value={protocol}
                onClick={(event) => event.stopPropagation()}
                onChange={(event) => {
                  event.stopPropagation();
                  onProtocolChange(event.target.value as ProtocolId);
                }}
                aria-label={`Transport for ${item.label}`}
                title={lane === 'stream' ? 'Stream transport' : 'Request transport'}
              >
                {protocols.map((id) => (
                  <option key={id} value={id}>
                    {protocolLabel(id)}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span
              className={[
                'lm-router__endpoint-stack',
                lane === 'stream' ? 'is-stream' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {protocolLabel(protocol)}
            </span>
          )}
          <button
            type="button"
            className="lm-router__endpoint-summary-status"
            onClick={onSelect}
            aria-pressed={selected}
          >
            <span className="lm-router__endpoint-method" title={`${protocol} verb`}>
              {methodLabel}
            </span>
            <span
              className={[
                'lm-router__endpoint-status',
                test.status === 'pass' ? 'is-pass' : '',
                test.status === 'fail' ? 'is-fail' : '',
                test.status === 'checking' ? 'is-checking' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {statusLabel}
            </span>
          </button>
        </span>
      </div>
    </div>
  );
}

function EndpointInspector({
  item,
  protocol,
  protocols,
  onProtocolChange,
  value,
  args,
  test,
  transform,
  testLocked = false,
  detailTab,
  onDetailTabChange,
  onChange,
  onArgChange,
  onFillSampleArgs,
  onTest,
  onTransformFieldChange,
  onApplySuggested,
  onClearTransform,
  onApplyAndRetest,
}: {
  item: (typeof INTERFACE_ENDPOINTS)[number] | null;
  protocol: ProtocolId;
  protocols: ProtocolId[];
  onProtocolChange: (value: ProtocolId) => void;
  value: string;
  args: ArgValues;
  test: EndpointTest;
  transform: FieldMap;
  testLocked?: boolean;
  detailTab: 'standard' | 'args' | 'transform' | 'notes';
  onDetailTabChange: (tab: 'standard' | 'args' | 'transform' | 'notes') => void;
  onChange: (value: string) => void;
  onArgChange: (key: string, value: string) => void;
  onFillSampleArgs: () => void;
  onTest: () => void;
  onTransformFieldChange: (field: string, source: string) => void;
  onApplySuggested: () => void;
  onClearTransform: () => void;
  onApplyAndRetest: () => void;
}) {
  if (!item) {
    return (
      <aside className="lm-router__endpoint-inspector is-empty" aria-label="Endpoint details">
        <p>Select an endpoint to map its target, arguments, and field transform.</p>
      </aside>
    );
  }

  const required = ENDPOINT_SCHEMAS[item.id].required;
  const request = ENDPOINT_REQUESTS[item.id];
  const impact = ENDPOINT_IMPACT[item.id];
  const requiredArgCount = request.args.filter((arg) => arg.required).length;
  const filledRequiredArgs = request.args.filter(
    (arg) => arg.required && args[arg.key]?.trim(),
  ).length;
  const transformActive = hasActiveTransform(transform);
  const argFail = test.missingArgs.length > 0;
  const methodLabel = verbForProtocol(protocol, request.method);
  const lane = endpointLane(item.id);
  const activeTab =
    detailTab === 'args' && request.args.length === 0 ? 'standard' : detailTab;

  return (
    <aside
      className="lm-router__endpoint-inspector"
      aria-label={`${item.label} details`}
    >
      <header className="lm-router__endpoint-inspector-head">
        <div>
          <strong>{item.label}</strong>
          <p>{item.hint}</p>
        </div>
        <div className="lm-router__endpoint-protocol-bar">
          <label className="lm-router__endpoint-protocol-field">
            <span>{lane === 'stream' ? 'Stream via' : 'Request via'}</span>
            {protocols.length > 1 ? (
              <select
                value={protocol}
                onChange={(event) => onProtocolChange(event.target.value as ProtocolId)}
                aria-label={`Transport for ${item.label}`}
              >
                {protocols.map((id) => (
                  <option key={id} value={id}>
                    {protocolLabel(id)}
                  </option>
                ))}
              </select>
            ) : (
              <strong>{protocolLabel(protocol)}</strong>
            )}
          </label>
          <span className="lm-router__endpoint-protocol-verb" title={`${protocol} verb`}>
            {methodLabel}
          </span>
        </div>
      </header>

      <div className="lm-router__endpoint-row">
        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholderForProtocol(protocol, item.placeholder, item.id)}
          autoComplete="off"
          spellCheck={false}
          aria-label={`${item.label} ${protocolLabel(protocol)} target`}
        />
        <button
          type="button"
          className="lm-btn lm-btn--ghost lm-btn--compact lm-router__endpoint-test"
          onClick={onTest}
          disabled={test.status === 'checking' || testLocked}
          title={
            testLocked
              ? 'Authenticate and fund the dedicated test account first'
              : undefined
          }
        >
          {test.status === 'checking' ? (
            <LoaderCircle size={13} strokeWidth={2} className="lm-router__spin" />
          ) : (
            <Play size={13} strokeWidth={2} />
          )}
          Test
        </button>
      </div>

      {testLocked ? (
        <p className="lm-router__endpoint-msg">
          Locked until the funded test account is authenticated and deposit-verified.
        </p>
      ) : null}

      {test.status === 'fail' ? (
        <p className="lm-router__endpoint-msg is-fail">
          Test failed — see console below.
          {argFail ? (
            <>
              {' '}
              <button
                type="button"
                className="lm-router__tool-link is-active"
                onClick={() => onDetailTabChange('args')}
              >
                Fix Args
              </button>
            </>
          ) : (
            <>
              {' '}
              <button
                type="button"
                className="lm-router__tool-link is-active"
                onClick={() => onDetailTabChange('transform')}
              >
                Open Transform
              </button>
            </>
          )}
        </p>
      ) : null}

      <div
        className="lm-router__endpoint-inspector-tabs"
        role="tablist"
        aria-label={`${item.label} detail tabs`}
      >
        <button
          type="button"
          role="tab"
          className={activeTab === 'standard' ? 'is-active' : ''}
          aria-selected={activeTab === 'standard'}
          onClick={() => onDetailTabChange('standard')}
        >
          Standard
        </button>
        {request.args.length > 0 ? (
          <button
            type="button"
            role="tab"
            className={[
              activeTab === 'args' ? 'is-active' : '',
              filledRequiredArgs > 0 && activeTab !== 'args' ? 'is-ready' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-selected={activeTab === 'args'}
            onClick={() => onDetailTabChange('args')}
          >
            Args {filledRequiredArgs}/{requiredArgCount || request.args.length}
          </button>
        ) : null}
        <button
          type="button"
          role="tab"
          className={[
            activeTab === 'transform' ? 'is-active' : '',
            transformActive && activeTab !== 'transform' ? 'is-ready' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-selected={activeTab === 'transform'}
          onClick={() => onDetailTabChange('transform')}
        >
          Transform
        </button>
        <button
          type="button"
          role="tab"
          className={activeTab === 'notes' ? 'is-active' : ''}
          aria-selected={activeTab === 'notes'}
          onClick={() => onDetailTabChange('notes')}
        >
          Notes
        </button>
      </div>

      <div className="lm-router__endpoint-inspector-body">
        {activeTab === 'standard' ? (
          <div
            className="lm-router__panel lm-router__endpoint-standard"
            aria-label={`Opfico Standards result for ${item.label}`}
          >
            <header className="lm-router__panel-head">
              <span className="lm-router__panel-icon" aria-hidden="true">
                <FileJson size={14} strokeWidth={1.75} />
              </span>
              <div>
                <strong>Expected Standards shape</strong>
                <p>Required fields and sample response for this capability.</p>
              </div>
            </header>
            <div className="lm-router__panel-block">
              <div className="lm-router__panel-label">
                Required fields
                <em>{required.length}</em>
              </div>
              <ul className="lm-router__endpoint-standard-fields" aria-label="Required fields">
                {required.map((field) => (
                  <li key={field}>
                    <code>{field}</code>
                  </li>
                ))}
              </ul>
            </div>
            <p className="lm-router__endpoint-console-hint">
              Expected sample JSON and live test output appear in the console below.
            </p>
          </div>
        ) : null}

        {activeTab === 'args' && request.args.length > 0 ? (
          <div className="lm-router__panel lm-router__args" aria-label={`Arguments for ${item.label}`}>
            <header className="lm-router__panel-head">
              <span className="lm-router__panel-icon" aria-hidden="true">
                <SlidersHorizontal size={14} strokeWidth={1.75} />
              </span>
              <div>
                <strong>Call arguments</strong>
                <p>
                  Values sent with this{' '}
                  {STACK_PROTOCOLS.find((entry) => entry.id === protocol)?.label ?? 'stack'}{' '}
                  capability during test and routing.
                </p>
              </div>
              <button
                type="button"
                className="lm-router__panel-action"
                onClick={onFillSampleArgs}
              >
                Use samples
              </button>
            </header>
            <ul className="lm-router__args-rows">
              {request.args.map((arg) => {
                const missing = test.missingArgs.includes(arg.key);
                const filled = Boolean(args[arg.key]?.trim());
                const kind = argKindLabel(protocol, arg.kind);
                return (
                  <li
                    key={arg.key}
                    className={[missing ? 'is-missing' : '', filled ? 'is-filled' : '']
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div className="lm-router__args-meta">
                      <span className="lm-router__args-title">
                        <code>{arg.key}</code>
                        <em className={arg.required ? 'is-required' : ''}>
                          {kind}
                          {arg.required ? ' · required' : ' · optional'}
                        </em>
                      </span>
                      <small>{arg.label}</small>
                    </div>
                    <input
                      type="text"
                      value={args[arg.key] ?? ''}
                      onChange={(event) => onArgChange(arg.key, event.target.value)}
                      placeholder={arg.placeholder}
                      autoComplete="off"
                      spellCheck={false}
                      aria-label={`${arg.label} (${kind})`}
                    />
                  </li>
                );
              })}
            </ul>
              <p className="lm-router__endpoint-console-hint">
              Resolved request preview appears in the console when you test.
            </p>
          </div>
        ) : null}

        {activeTab === 'transform' ? (
          <div className="lm-router__panel lm-router__transform" aria-label={`Transform ${item.label}`}>
            <header className="lm-router__panel-head">
              <span className="lm-router__panel-icon" aria-hidden="true">
                <ArrowLeftRight size={14} strokeWidth={1.75} />
              </span>
              <div>
                <strong>Field mapping</strong>
                <p>Map venue response paths to Opfico Standards fields.</p>
              </div>
              <div className="lm-router__transform-actions">
                <button
                  type="button"
                  className="lm-router__panel-action"
                  onClick={onApplySuggested}
                >
                  Suggest
                </button>
                <button
                  type="button"
                  className="lm-router__panel-action"
                  onClick={onClearTransform}
                >
                  Clear
                </button>
              </div>
            </header>
            <div className="lm-router__transform-legend" aria-hidden="true">
              <span>Opfico field</span>
              <span />
              <span>Venue source path</span>
            </div>
            <ul className="lm-router__transform-rows">
              {required.map((field) => (
                <li key={field}>
                  <span className="lm-router__transform-target">
                    <code>{field}</code>
                  </span>
                  <ArrowLeftRight size={12} strokeWidth={1.75} aria-hidden="true" />
                  <input
                    type="text"
                    value={transform[field] ?? ''}
                    onChange={(event) => onTransformFieldChange(field, event.target.value)}
                    placeholder={ENDPOINT_SCHEMAS[item.id].suggestedMap[field] || 'source.path'}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </li>
              ))}
            </ul>
            <div className="lm-router__transform-foot">
              <button
                type="button"
                className="lm-btn lm-btn--primary lm-btn--compact"
                onClick={onApplyAndRetest}
                disabled={test.status === 'checking' || !transformActive || testLocked}
              >
                <Play size={13} strokeWidth={2} />
                Apply &amp; re-test
              </button>
            </div>
            <p className="lm-router__endpoint-console-hint">
              Venue response and transformed output stream into the console below.
            </p>
          </div>
        ) : null}

        {activeTab === 'notes' ? (
          <div
            className="lm-router__panel lm-router__endpoint-notes"
            aria-label={`${item.label} notes`}
          >
            <header className="lm-router__panel-head">
              <span className="lm-router__panel-icon" aria-hidden="true">
                <Info size={14} strokeWidth={1.75} />
              </span>
              <div>
                <strong>Endpoint notes</strong>
                <p>Who this unlocks and what to harden before expose.</p>
              </div>
            </header>
            <div className="lm-router__endpoint-notes-grid">
              <section>
                <h4>
                  <UserCog size={12} strokeWidth={1.75} aria-hidden="true" />
                  Operators
                </h4>
                <p>{impact.operator}</p>
              </section>
              <section>
                <h4>
                  <Store size={12} strokeWidth={1.75} aria-hidden="true" />
                  Provisioners
                </h4>
                <p>{impact.provisioner}</p>
              </section>
            </div>
            <p className="lm-router__endpoint-notes-harden">
              <ShieldCheck size={12} strokeWidth={1.75} aria-hidden="true" />
              <span>
                <strong>Before expose</strong>
                {impact.harden}
              </span>
            </p>
          </div>
        ) : null}
      </div>
    </aside>
  );
}

function AuthStep({
  authMethod,
  onAuthMethodChange,
  apiKey,
  onApiKeyChange,
  apiSecret,
  onApiSecretChange,
  authTokenUrl,
  onAuthTokenUrlChange,
  authPassphrase,
  onAuthPassphraseChange,
  showKey,
  onToggleKey,
  showSecret,
  onToggleSecret,
  authState,
  onVerify,
}: {
  authMethod: (typeof AUTH_METHODS)[number]['id'];
  onAuthMethodChange: (value: (typeof AUTH_METHODS)[number]['id']) => void;
  apiKey: string;
  onApiKeyChange: (value: string) => void;
  apiSecret: string;
  onApiSecretChange: (value: string) => void;
  authTokenUrl: string;
  onAuthTokenUrlChange: (value: string) => void;
  authPassphrase: string;
  onAuthPassphraseChange: (value: string) => void;
  showKey: boolean;
  onToggleKey: () => void;
  showSecret: boolean;
  onToggleSecret: () => void;
  authState: 'idle' | 'verifying' | 'authenticated' | 'failed';
  onVerify: () => void;
}) {
  const showKeySecret = authMethod === 'api-key' || authMethod === 'hmac';
  const showOauth = authMethod === 'oauth';
  const showJwt = authMethod === 'jwt';
  const showCustom = authMethod === 'custom';

  return (
    <>
      <div className="lm-router__section-head" data-lm-tour="router-auth">
        <span className="lm-router__section-icon" aria-hidden="true">
          <KeyRound size={16} strokeWidth={1.75} />
        </span>
        <div>
          <h2>Select authentication type</h2>
          <p>Choose the method your API uses to authenticate requests, then verify credentials.</p>
        </div>
      </div>

      <fieldset className="lm-router__fieldset" data-lm-tour="router-auth-method">
        <legend>Authentication method</legend>
        <div className="lm-router__auth-grid">
          {AUTH_METHODS.map((item) => {
            const Icon = item.icon;
            const selected = authMethod === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={['lm-router__auth', selected ? 'is-selected' : '']
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => onAuthMethodChange(item.id)}
                data-lm-tour={item.id === 'api-key' ? 'router-auth-apikey-card' : undefined}
              >
                {selected ? (
                  <span className="lm-router__type-check" aria-hidden="true">
                    <Check size={10} strokeWidth={2.5} />
                  </span>
                ) : null}
                <span aria-hidden="true">
                  <Icon size={15} strokeWidth={1.75} />
                </span>
                <div>
                  <strong>{item.label}</strong>
                  <small>{item.hint}</small>
                </div>
              </button>
            );
          })}
        </div>
      </fieldset>

      {showKeySecret ? (
        <div className="lm-router__creds">
          <label className="lm-router__field" data-lm-tour="router-auth-key">
            <span>{authMethod === 'hmac' ? 'Access key' : 'API Key'}</span>
            <div className="lm-router__secret">
              <span className="lm-router__secret-icon" aria-hidden="true">
                <KeyRound size={14} strokeWidth={1.75} />
              </span>
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(event) => onApiKeyChange(event.target.value)}
                placeholder={authMethod === 'hmac' ? 'Enter access key' : 'Enter API key'}
                autoComplete="off"
              />
              <button
                type="button"
                onClick={onToggleKey}
                aria-label={showKey ? 'Hide key' : 'Show key'}
              >
                {showKey ? <EyeOff size={15} strokeWidth={1.75} /> : <Eye size={15} strokeWidth={1.75} />}
              </button>
            </div>
          </label>
          <label className="lm-router__field" data-lm-tour="router-auth-secret">
            <span>{authMethod === 'hmac' ? 'Signing secret' : 'API Secret'}</span>
            <div className="lm-router__secret">
              <span className="lm-router__secret-icon" aria-hidden="true">
                <Lock size={14} strokeWidth={1.75} />
              </span>
              <input
                type={showSecret ? 'text' : 'password'}
                value={apiSecret}
                onChange={(event) => onApiSecretChange(event.target.value)}
                placeholder={
                  authMethod === 'hmac' ? 'Enter HMAC signing secret' : 'Enter API secret'
                }
                autoComplete="off"
              />
              <button
                type="button"
                onClick={onToggleSecret}
                aria-label={showSecret ? 'Hide secret' : 'Show secret'}
              >
                {showSecret ? (
                  <EyeOff size={15} strokeWidth={1.75} />
                ) : (
                  <Eye size={15} strokeWidth={1.75} />
                )}
              </button>
            </div>
          </label>
          {authMethod === 'hmac' ? (
            <label className="lm-router__field lm-router__field--full">
              <span>Passphrase (optional)</span>
              <input
                type="text"
                value={authPassphrase}
                onChange={(event) => onAuthPassphraseChange(event.target.value)}
                placeholder="Venue passphrase if required"
                autoComplete="off"
              />
            </label>
          ) : null}
        </div>
      ) : null}

      {showOauth ? (
        <div className="lm-router__creds">
          <label className="lm-router__field">
            <span>Client ID</span>
            <input
              type="text"
              value={apiKey}
              onChange={(event) => onApiKeyChange(event.target.value)}
              placeholder="oauth-client-id"
              autoComplete="off"
            />
          </label>
          <label className="lm-router__field">
            <span>Client secret</span>
            <div className="lm-router__secret">
              <span className="lm-router__secret-icon" aria-hidden="true">
                <Lock size={14} strokeWidth={1.75} />
              </span>
              <input
                type={showSecret ? 'text' : 'password'}
                value={apiSecret}
                onChange={(event) => onApiSecretChange(event.target.value)}
                placeholder="oauth-client-secret"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={onToggleSecret}
                aria-label={showSecret ? 'Hide client secret' : 'Show client secret'}
              >
                {showSecret ? (
                  <EyeOff size={15} strokeWidth={1.75} />
                ) : (
                  <Eye size={15} strokeWidth={1.75} />
                )}
              </button>
            </div>
          </label>
          <label className="lm-router__field lm-router__field--full">
            <span>Token URL</span>
            <input
              type="url"
              value={authTokenUrl}
              onChange={(event) => onAuthTokenUrlChange(event.target.value)}
              placeholder="https://auth.exchange.com/oauth/token"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <div className="lm-router__auth-note lm-router__field--full">
            <ShieldCheck size={14} strokeWidth={1.75} />
            <span>
              Verify runs a client-credentials style handshake against the token URL for this demo
              session.
            </span>
          </div>
        </div>
      ) : null}

      {showJwt ? (
        <div className="lm-router__creds lm-router__creds--single">
          <label className="lm-router__field lm-router__field--full">
            <span>JWT bearer token</span>
            <div className="lm-router__secret">
              <span className="lm-router__secret-icon" aria-hidden="true">
                <BadgeCheck size={14} strokeWidth={1.75} />
              </span>
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(event) => onApiKeyChange(event.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={onToggleKey}
                aria-label={showKey ? 'Hide JWT' : 'Show JWT'}
              >
                {showKey ? <EyeOff size={15} strokeWidth={1.75} /> : <Eye size={15} strokeWidth={1.75} />}
              </button>
            </div>
          </label>
          <label className="lm-router__field lm-router__field--full">
            <span>Audience / issuer (optional)</span>
            <input
              type="text"
              value={apiSecret}
              onChange={(event) => onApiSecretChange(event.target.value)}
              placeholder="https://api.exchange.com or iss claim"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <div className="lm-router__auth-note lm-router__field--full">
            <BadgeCheck size={14} strokeWidth={1.75} />
            <span>
              Opfico sends <code>Authorization: Bearer &lt;token&gt;</code> on authenticated
              Interface calls.
            </span>
          </div>
        </div>
      ) : null}

      {showCustom ? (
        <div className="lm-router__auth-note">
          <Code2 size={14} strokeWidth={1.75} />
          <span>
            Custom covers venue-specific signed headers, mTLS adapters, EIP-712 wrappers, or FIX
            Logon credentials. Verify accepts the adapter configuration for this demo session —
            document the exact header/scheme in your OpenAPI or FIX session notes.
          </span>
        </div>
      ) : null}

      <div className="lm-router__auth-verify" data-lm-tour="router-auth-verify">
        <div
          className={[
            'lm-router__connection-chip',
            authState === 'authenticated' ? 'is-connected' : '',
            authState === 'failed' ? 'is-failed' : '',
            authState === 'verifying' ? 'is-checking' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {authState === 'authenticated' ? (
            <Check size={12} strokeWidth={2.5} />
          ) : authState === 'verifying' ? (
            <LoaderCircle size={12} strokeWidth={2.25} className="lm-router__spin" />
          ) : (
            <CircleDot size={12} strokeWidth={2} />
          )}
          <span>
            {authState === 'authenticated'
              ? 'Authenticated'
              : authState === 'verifying'
                ? 'Verifying credentials'
                : authState === 'failed'
                  ? 'Credentials incomplete'
                  : 'Not authenticated'}
          </span>
        </div>
        <button
          type="button"
          className="lm-btn lm-btn--primary lm-btn--compact"
          onClick={onVerify}
          disabled={authState === 'verifying'}
        >
          {authState === 'verifying' ? (
            <>
              <LoaderCircle size={14} strokeWidth={2} className="lm-router__spin" />
              Verifying
            </>
          ) : authState === 'authenticated' ? (
            <>
              <RefreshCw size={14} strokeWidth={1.75} />
              Re-verify
            </>
          ) : (
            <>
              <ShieldCheck size={14} strokeWidth={1.75} />
              Verify credentials
            </>
          )}
        </button>
      </div>
    </>
  );
}

function IntegrationStackStep({
  techPanel,
  onTechPanelChange,
  exchangeName,
  onExchangeNameChange: _onExchangeNameChange,
  exchangeType,
  onExchangeTypeChange,
  environment,
  onEnvironmentChange,
  protocols,
  onToggleProtocol,
  language,
  onLanguageChange,
}: {
  techPanel: TechProfileId;
  onTechPanelChange: (value: TechProfileId) => void;
  exchangeName: string;
  onExchangeNameChange: (value: string) => void;
  exchangeType: (typeof EXCHANGE_TYPES)[number]['id'];
  onExchangeTypeChange: (value: (typeof EXCHANGE_TYPES)[number]['id']) => void;
  environment: 'production' | 'sandbox';
  onEnvironmentChange: (value: 'production' | 'sandbox') => void;
  protocols: ProtocolId[];
  onToggleProtocol: (value: ProtocolId) => void;
  language: LanguageId;
  onLanguageChange: (value: LanguageId) => void;
}) {
  const selectedLabels = formatProtocolLabels(protocols);
  const hasStream = protocols.some((id) => PROTOCOL_LANE_SCORE[id].stream >= 70);
  const hasRequest = protocols.some((id) => PROTOCOL_LANE_SCORE[id].request >= 70);
  const streamProtocols = STACK_PROTOCOLS.filter((item) => PROTOCOL_LANE_SCORE[item.id].stream >= 50);
  const requestProtocols = STACK_PROTOCOLS.filter((item) => PROTOCOL_LANE_SCORE[item.id].request >= 50);
  const stackTip = !hasRequest
    ? 'Add REST, GraphQL, or gRPC for request-style capabilities.'
    : !hasStream
      ? 'Add WebSocket or a queue for live quotes and event streams.'
      : null;

  const panelMeta: Record<
    TechProfileId,
    {
      titleLines: [string, string?];
      helpLines: [string, string?];
      icon: typeof Gauge;
    }
  > = {
    engine: {
      titleLines: ['Match Engine', 'Architecture'],
      helpLines: ['Help us understand your', 'orderbook implementation'],
      icon: BookMarked,
    },
    database: {
      titleLines: ['Database', 'Profile'],
      helpLines: [
        'Opfico connects through your exchange APIs —',
        'no direct database credentials required.',
      ],
      icon: Database,
    },
    streaming: {
      titleLines: ['Streaming', 'Transports'],
      helpLines: [
        'Choose real-time transports for quotes,',
        'fills, and event streams.',
      ],
      icon: Radio,
    },
    endpoints: {
      titleLines: ['Request', 'Endpoints'],
      helpLines: [
        'Select request-style transports used for',
        'orders, balances, and account calls.',
      ],
      icon: Cable,
    },
    language: {
      titleLines: ['Primary Runtime', 'Language'],
      helpLines: [
        'Pick the language your router runtime',
        'and SDKs are built with.',
      ],
      icon: Terminal,
    },
    environment: {
      titleLines: ['Deployment', 'Environment'],
      helpLines: [
        'Choose whether this router targets',
        'production or sandbox traffic.',
      ],
      icon: Globe,
    },
  };

  const meta = panelMeta[techPanel];
  const PanelIcon = meta.icon;
  const [titleLine1, titleLine2] = meta.titleLines;
  const [helpLine1, helpLine2] = meta.helpLines;

  return (
    <div className="lm-router__stack-studio" data-lm-tour="router-stack">
      <div className="lm-router__panel-head">
        <div className="lm-router__panel-title">
          <span className="lm-router__section-icon" aria-hidden="true">
            <PanelIcon size={20} strokeWidth={1.75} />
          </span>
          <h2>
            <strong>{titleLine1}</strong>
            {titleLine2 ? <span>{titleLine2}</span> : null}
          </h2>
          <p className="lm-router__panel-help">
            <span className="lm-router__panel-help-mark" aria-hidden="true">
              i
            </span>
            <span className="lm-router__panel-help-copy">
              <span>{helpLine1}</span>
              {helpLine2 ? <span>{helpLine2}</span> : null}
            </span>
          </p>
        </div>
        <button type="button" className="lm-router__panel-collapse" aria-label="Collapse section">
          <ChevronUp size={16} strokeWidth={1.75} />
        </button>
      </div>

      {techPanel === 'engine' ? (
        <div className="lm-router__engine">
          <div className="lm-router__engine-grid" role="group" aria-label="Match engine architecture">
            {EXCHANGE_TYPES.map((item) => {
              const selected = exchangeType === item.id;
              const art = ENGINE_ART[item.id];
              const featured = (ENGINE_FEATURED as readonly string[]).includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={[
                    'lm-router__engine-card',
                    selected ? 'is-selected' : '',
                    featured ? '' : 'is-secondary',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => onExchangeTypeChange(item.id)}
                >
                  {art ? (
                    <img className="lm-router__engine-art" src={art} alt="" draggable={false} />
                  ) : (
                    <span className="lm-router__engine-art lm-router__engine-art--icon" aria-hidden="true">
                      <item.icon size={28} strokeWidth={1.5} />
                    </span>
                  )}
                  <div className="lm-router__engine-copy">
                    <strong>{item.label}</strong>
                    <span>{item.hint}</span>
                    <em className={`lm-router__engine-tag is-${item.styleTone}`}>{item.style}</em>
                  </div>
                </button>
              );
            })}
          </div>
          {!exchangeName.trim() ? (
            <p className="lm-router__hint">
              Set your exchange name in the profile card on the right, then Save to continue.
            </p>
          ) : null}
        </div>
      ) : null}

      {techPanel === 'database' ? (
        <div className="lm-router__db-note">
          <Database size={18} strokeWidth={1.75} />
          <div>
            <strong>API-first integration</strong>
            <p>
              Match engines, books, and balances are accessed through the transports you select.
              Database connectivity stays inside your exchange stack.
            </p>
            <button type="button" className="lm-btn lm-btn--ghost lm-btn--compact" onClick={() => onTechPanelChange('streaming')}>
              Continue to Streaming
              <ArrowRight size={14} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      ) : null}

      {techPanel === 'streaming' ? (
        <fieldset className="lm-router__fieldset">
          <legend>
            Streaming technologies
            <span className="lm-router__fieldset-meta">
              {protocols.filter((id) => PROTOCOL_LANE_SCORE[id].stream >= 50).length} selected
            </span>
          </legend>
          <div className="lm-router__type-grid lm-router__type-grid--stack" role="group" aria-label="Streaming protocols">
            {streamProtocols.map((item) => {
              const Icon = item.icon;
              const selected = protocols.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={['lm-router__type', 'lm-router__type--stack', selected ? 'is-selected' : ''].filter(Boolean).join(' ')}
                  aria-pressed={selected}
                  onClick={() => onToggleProtocol(item.id)}
                >
                  {selected ? (
                    <span className="lm-router__type-check" aria-hidden="true">
                      <Check size={10} strokeWidth={2.5} />
                    </span>
                  ) : null}
                  <span className="lm-router__type-icon" aria-hidden="true">
                    <Icon size={15} strokeWidth={1.75} />
                  </span>
                  <strong>{item.label}</strong>
                  <span className="lm-router__type-hint">{item.hint}</span>
                  <small>{item.detail}</small>
                </button>
              );
            })}
          </div>
          {stackTip ? <p className="lm-router__hint">{stackTip}</p> : null}
        </fieldset>
      ) : null}

      {techPanel === 'endpoints' ? (
        <fieldset className="lm-router__fieldset">
          <legend>
            Request technologies
            <span className="lm-router__fieldset-meta">{selectedLabels}</span>
          </legend>
          <div className="lm-router__type-grid lm-router__type-grid--stack" role="group" aria-label="Request protocols">
            {requestProtocols.map((item) => {
              const Icon = item.icon;
              const selected = protocols.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={['lm-router__type', 'lm-router__type--stack', selected ? 'is-selected' : ''].filter(Boolean).join(' ')}
                  aria-pressed={selected}
                  onClick={() => onToggleProtocol(item.id)}
                >
                  {selected ? (
                    <span className="lm-router__type-check" aria-hidden="true">
                      <Check size={10} strokeWidth={2.5} />
                    </span>
                  ) : null}
                  <span className="lm-router__type-icon" aria-hidden="true">
                    <Icon size={15} strokeWidth={1.75} />
                  </span>
                  <strong>{item.label}</strong>
                  <span className="lm-router__type-hint">{item.hint}</span>
                  <small>{item.detail}</small>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {techPanel === 'language' ? (
        <fieldset className="lm-router__fieldset">
          <legend>Primary runtime language</legend>
          <div className="lm-router__lang-grid">
            {STACK_LANGUAGES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={['lm-router__lang', language === item.id ? 'is-selected' : ''].filter(Boolean).join(' ')}
                onClick={() => onLanguageChange(item.id)}
              >
                <Terminal size={13} strokeWidth={1.75} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {techPanel === 'environment' ? (
        <fieldset className="lm-router__fieldset">
          <legend>Deployment environment</legend>
          <div className="lm-router__env-grid">
            {(
              [
                {
                  id: 'production' as const,
                  label: 'Production',
                  hint: 'Live trading',
                  icon: Rocket,
                },
                {
                  id: 'sandbox' as const,
                  label: 'Sandbox',
                  hint: 'Test trading',
                  icon: FlaskConical,
                },
              ]
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={['lm-router__env', environment === item.id ? 'is-selected' : ''].filter(Boolean).join(' ')}
                  onClick={() => onEnvironmentChange(item.id)}
                >
                  <span className="lm-router__radio" aria-hidden="true" />
                  <span className="lm-router__env-icon" aria-hidden="true">
                    <Icon size={14} strokeWidth={1.75} />
                  </span>
                  <div>
                    <strong>{item.label}</strong>
                    <small>{item.hint}</small>
                  </div>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}
    </div>
  );
}


function DeployStep({
  provider,
  onProviderChange,
  region,
  onRegionChange,
  billingAcknowledged,
  onBillingAcknowledgedChange,
}: {
  provider: CloudProviderId | '';
  onProviderChange: (value: CloudProviderId) => void;
  region: string;
  onRegionChange: (value: string) => void;
  billingAcknowledged: boolean;
  onBillingAcknowledgedChange: (value: boolean) => void;
}) {
  const selected = CLOUD_PROVIDERS.find((item) => item.id === provider) ?? null;

  return (
    <div className="lm-router__status lm-router__deploy" data-lm-tour="router-deploy">
      <div className="lm-router__section-head">
        <span className="lm-router__section-icon" aria-hidden="true">
          <Cloud size={16} strokeWidth={1.75} />
        </span>
        <div>
          <h2>Deploy router</h2>
          <p>
            Deploy this router into a cloud provider of your choice. Infrastructure stays in your
            account — Opfico coordinates the runtime and policies you configured.
          </p>
        </div>
      </div>

      <p className="lm-router__settle-label">Cloud provider</p>
      <div className="lm-router__policy-grid" role="group" aria-label="Cloud providers">
        {CLOUD_PROVIDERS.map((option) => {
          const OptionIcon = option.icon;
          const selectedProvider = provider === option.id;
          return (
            <button
              key={option.id}
              type="button"
              className={['lm-router__policy-card', selectedProvider ? 'is-selected' : '']
                .filter(Boolean)
                .join(' ')}
              onClick={() => onProviderChange(option.id)}
              aria-pressed={selectedProvider}
            >
              {selectedProvider ? (
                <span className="lm-router__type-check" aria-hidden="true">
                  <Check size={10} strokeWidth={2.5} />
                </span>
              ) : null}
              <span className="lm-router__choice-icon" aria-hidden="true">
                <OptionIcon size={15} strokeWidth={1.75} />
              </span>
              <strong>{option.label}</strong>
              <span>{option.hint}</span>
              <small>{option.detail}</small>
            </button>
          );
        })}
      </div>

      {selected ? (
        <>
          <p className="lm-router__settle-label">Region / location</p>
          <div className="lm-router__cadence-row" role="group" aria-label="Deploy region">
            {selected.regions.map((item) => (
              <button
                key={item}
                type="button"
                className={['lm-router__cadence', region === item ? 'is-selected' : '']
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => onRegionChange(item)}
              >
                <strong>{item}</strong>
                <span>{selected.label}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="lm-router__settle-hint">Select a cloud provider to continue.</p>
      )}

      <div className="lm-router__billing-note" role="note">
        <CreditCard size={16} strokeWidth={1.75} />
        <div>
          <strong>Postpaid monthly billing</strong>
          <p>
            Router usage is billed <em>postpaid</em>. Operators must clear invoices monthly to keep
            routing and related services running. Unpaid balances can pause deploy, traffic, and
            support until the account is current.
          </p>
        </div>
      </div>

      <label className="lm-router__billing-ack">
        <input
          type="checkbox"
          checked={billingAcknowledged}
          onChange={(event) => onBillingAcknowledgedChange(event.target.checked)}
        />
        <span>
          I acknowledge that router usage is postpaid and that monthly invoices must be cleared to
          keep services continued.
        </span>
      </label>

      {provider && region && billingAcknowledged ? (
        <div className="lm-router__settle-note is-ready">
          <Check size={14} strokeWidth={2.5} />
          <p>
            Ready to deploy on <strong>{selected?.label}</strong> in <strong>{region}</strong> with
            postpaid monthly billing accepted.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function PoliciesStep({
  routingMode,
  onRoutingModeChange,
  domains,
  onToggleDomain,
  maxSlippageBps,
  onMaxSlippageBpsChange,
  maxNotional,
  onMaxNotionalChange,
  maxDailyLoss,
  onMaxDailyLossChange,
  profileName,
  onProfileNameChange,
  savedPolicies,
  activePolicyId,
  onApplySavedPolicy,
  onSavePolicy,
  onSetDefaultPolicy,
}: {
  routingMode: (typeof ROUTING_OPTIONS)[number]['id'];
  onRoutingModeChange: (value: (typeof ROUTING_OPTIONS)[number]['id']) => void;
  domains: PolicyDomainId[];
  onToggleDomain: (domainId: PolicyDomainId) => void;
  maxSlippageBps: string;
  onMaxSlippageBpsChange: (value: string) => void;
  maxNotional: string;
  onMaxNotionalChange: (value: string) => void;
  maxDailyLoss: string;
  onMaxDailyLossChange: (value: string) => void;
  profileName: string;
  onProfileNameChange: (value: string) => void;
  savedPolicies: SavedPolicy[];
  activePolicyId: string;
  onApplySavedPolicy: (policy: SavedPolicy) => void;
  onSavePolicy: (asDefault: boolean) => void;
  onSetDefaultPolicy: (policyId: string) => void;
}) {
  const optimizeDomains = POLICY_DOMAINS.filter((item) => item.group === 'optimize');
  const secureDomains = POLICY_DOMAINS.filter((item) => item.group === 'secure');
  const requiredMissing = (['smart-routing', 'risk-limits', 'kill-switch'] as PolicyDomainId[]).filter(
    (id) => !domains.includes(id),
  );
  const defaultPolicy = savedPolicies.find((item) => item.isDefault) ?? null;

  return (
    <div className="lm-router__status lm-router__policies" data-lm-tour="router-policies">
      <div className="lm-router__section-head">
        <span className="lm-router__section-icon" aria-hidden="true">
          <Scale size={16} strokeWidth={1.75} />
        </span>
        <div>
          <h2>Routing policies</h2>
          <p>
            Save routing rules and automations that secure trades, cap risk, and optimize fills.
            The profile configured here remains the router <strong>default</strong>; saved policies
            can also be applied when demanding liquidity on requestbook items.
          </p>
        </div>
      </div>

      <div className="lm-router__policy-note" role="note">
        <BookMarked size={15} strokeWidth={1.75} />
        <div>
          <strong>Default for the router · optional on requests</strong>
          <p>
            Liquidity demands on requestbook items can select any saved policy. If none is chosen, Opfico
            uses this router’s default policy
            {defaultPolicy ? (
              <>
                {' '}
                (<strong>{defaultPolicy.name}</strong>)
              </>
            ) : null}
            .
          </p>
        </div>
      </div>

      <p className="lm-router__settle-label">Saved policies</p>
      <div className="lm-router__policy-library" role="list">
        {savedPolicies.map((policy) => (
          <div
            key={policy.id}
            className={[
              'lm-router__policy-preset',
              activePolicyId === policy.id ? 'is-active' : '',
              policy.isDefault ? 'is-default' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            role="listitem"
          >
            <button
              type="button"
              className="lm-router__policy-preset-main"
              onClick={() => onApplySavedPolicy(policy)}
            >
              <strong>{policy.name}</strong>
              <span>
                {ROUTING_OPTIONS.find((item) => item.id === policy.routingMode)?.label ??
                  policy.routingMode}{' '}
                · {policy.domains.length} rules
              </span>
              {policy.isDefault ? <em>Default</em> : null}
            </button>
            {!policy.isDefault ? (
              <button
                type="button"
                className="lm-router__policy-preset-default"
                onClick={() => onSetDefaultPolicy(policy.id)}
              >
                Make default
              </button>
            ) : null}
          </div>
        ))}
      </div>

      <div className="lm-router__policy-save" data-lm-tour="router-policies-default">
        <label>
          <span>Policy name</span>
          <input
            type="text"
            value={profileName}
            onChange={(event) => onProfileNameChange(event.target.value)}
            placeholder="e.g. Aggressive fills, Conservative risk"
            autoComplete="off"
          />
        </label>
        <div className="lm-router__policy-save-actions">
          <button
            type="button"
            className="lm-btn lm-btn--ghost lm-btn--compact"
            onClick={() => onSavePolicy(false)}
          >
            Save policy
          </button>
          <button
            type="button"
            className="lm-btn lm-btn--primary lm-btn--compact"
            onClick={() => onSavePolicy(true)}
          >
            Save as router default
          </button>
        </div>
      </div>

      <p className="lm-router__settle-label">Routing objective</p>
      <div
        className="lm-router__choice-row lm-router__choice-row--3"
        data-lm-tour="router-policies-routing"
      >
        {ROUTING_OPTIONS.map((option) => {
          const OptionIcon = option.icon;
          return (
            <button
              key={option.id}
              type="button"
              className={['lm-router__choice', routingMode === option.id ? 'is-selected' : '']
                .filter(Boolean)
                .join(' ')}
              onClick={() => onRoutingModeChange(option.id)}
            >
              {routingMode === option.id ? (
                <span className="lm-router__type-check" aria-hidden="true">
                  <Check size={10} strokeWidth={2.5} />
                </span>
              ) : null}
              <span className="lm-router__choice-icon" aria-hidden="true">
                <OptionIcon size={16} strokeWidth={1.75} />
              </span>
              <strong>{option.label}</strong>
              <span>{option.hint}</span>
            </button>
          );
        })}
      </div>

      <div data-lm-tour="router-policies-domains">
        <p className="lm-router__settle-label">Optimize trades</p>
        <div className="lm-router__policy-grid" role="group" aria-label="Optimization policies">
          {optimizeDomains.map((domain) => {
            const DomainIcon = domain.icon;
            const selected = domains.includes(domain.id);
            const required = domain.id === 'smart-routing';
            return (
              <button
                key={domain.id}
                type="button"
                className={['lm-router__policy-card', selected ? 'is-selected' : '']
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => onToggleDomain(domain.id)}
                aria-pressed={selected}
              >
                {selected ? (
                  <span className="lm-router__type-check" aria-hidden="true">
                    <Check size={10} strokeWidth={2.5} />
                  </span>
                ) : null}
                <span className="lm-router__choice-icon" aria-hidden="true">
                  <DomainIcon size={15} strokeWidth={1.75} />
                </span>
                <strong>
                  {domain.label}
                  {required ? <em>Required</em> : null}
                </strong>
                <span>{domain.hint}</span>
                <small>{domain.detail}</small>
              </button>
            );
          })}
        </div>

        <p className="lm-router__settle-label">Secure risk & compliance</p>
        <div className="lm-router__policy-grid" role="group" aria-label="Security policies">
          {secureDomains.map((domain) => {
            const DomainIcon = domain.icon;
            const selected = domains.includes(domain.id);
            const required = domain.id === 'risk-limits' || domain.id === 'kill-switch';
            return (
              <button
                key={domain.id}
                type="button"
                className={['lm-router__policy-card', selected ? 'is-selected' : '']
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => onToggleDomain(domain.id)}
                aria-pressed={selected}
              >
                {selected ? (
                  <span className="lm-router__type-check" aria-hidden="true">
                    <Check size={10} strokeWidth={2.5} />
                  </span>
                ) : null}
                <span className="lm-router__choice-icon" aria-hidden="true">
                  <DomainIcon size={15} strokeWidth={1.75} />
                </span>
                <strong>
                  {domain.label}
                  {required ? <em>Required</em> : null}
                </strong>
                <span>{domain.hint}</span>
                <small>{domain.detail}</small>
              </button>
            );
          })}
        </div>
      </div>

      <p className="lm-router__settle-label">Risk thresholds</p>
      <div className="lm-router__policy-limits" data-lm-tour="router-policies-limits">
        <label>
          <span>Max slippage (bps)</span>
          <input
            type="number"
            min={1}
            step={1}
            value={maxSlippageBps}
            onChange={(event) => onMaxSlippageBpsChange(event.target.value)}
          />
        </label>
        <label>
          <span>Max notional / request (USD)</span>
          <input
            type="number"
            min={1}
            step={1000}
            value={maxNotional}
            onChange={(event) => onMaxNotionalChange(event.target.value)}
          />
        </label>
        <label>
          <span>Max daily loss (USD)</span>
          <input
            type="number"
            min={1}
            step={500}
            value={maxDailyLoss}
            onChange={(event) => onMaxDailyLossChange(event.target.value)}
          />
        </label>
      </div>

      {requiredMissing.length > 0 ? (
        <div className="lm-router__settle-note is-warn">
          <AlertTriangle size={14} strokeWidth={1.75} />
          <p>
            Keep <strong>Smart routing</strong>, <strong>Risk limits</strong>, and{' '}
            <strong>Kill switch</strong> enabled to continue — these are the baseline controls for
            live traffic.
          </p>
        </div>
      ) : (
        <div className="lm-router__settle-note is-ready">
          <Check size={14} strokeWidth={2.5} />
          <p>
            {domains.length} automation{domains.length === 1 ? '' : 's'} ready · default{' '}
            <strong>{defaultPolicy?.name ?? profileName}</strong> · {savedPolicies.length} saved
            polic{savedPolicies.length === 1 ? 'y' : 'ies'} available on requestbook liquidity demands.
          </p>
        </div>
      )}
    </div>
  );
}


function SuccessGraphic() {
  return (
    <svg viewBox="0 0 160 90" className="lm-router__success-art" aria-hidden="true">
      <circle cx="80" cy="45" r="34" fill="rgba(22,163,74,0.08)" />
      <circle cx="80" cy="45" r="24" fill="rgba(22,163,74,0.12)" stroke="#16a34a" strokeWidth="1.5" />
      <path d="M68 45 L77 54 L94 36" stroke="#16a34a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="22" r="4" fill="#ff3b30" opacity="0.7" />
      <circle cx="136" cy="28" r="3" fill="#16a34a" opacity="0.7" />
      <circle cx="128" cy="68" r="3.5" fill="#ff3b30" opacity="0.45" />
      <circle cx="30" cy="66" r="2.5" fill="#16a34a" opacity="0.55" />
    </svg>
  );
}
