import type {
  PortAuthMethodId,
  PortCapability,
  PortConnection,
  PortConnectionSpec,
  VenuePort,
  VenueRegion,
} from './types';

const commonCaps = (extra: PortCapability[] = []): PortCapability[] => [
  {
    id: 'markets.read',
    label: 'Markets read',
    description: 'List open markets, categories, and settlement calendars.',
    required: true,
    scope: 'markets:read',
  },
  {
    id: 'book.read',
    label: 'Book / depth',
    description: 'Stream top-of-book and depth for quoting.',
    required: true,
    scope: 'book:read',
  },
  {
    id: 'quotes.write',
    label: 'Post quotes',
    description: 'Submit and amend maker quotes on the CLOB.',
    required: true,
    scope: 'quotes:write',
  },
  {
    id: 'fills.read',
    label: 'Fills & trades',
    description: 'Receive fill events and trade confirmations.',
    required: true,
    scope: 'fills:read',
  },
  {
    id: 'positions.read',
    label: 'Positions',
    description: 'Read inventory and open interest for risk.',
    scope: 'positions:read',
  },
  ...extra,
];

function apiKeySecretFields(prefix = 'API'): PortConnectionSpec['authMethods'][0]['fields'] {
  return [
    {
      id: 'apiKey',
      label: `${prefix} key`,
      kind: 'text',
      placeholder: 'pk_live_…',
      required: true,
      help: 'Issued in the exchange developer console.',
    },
    {
      id: 'apiSecret',
      label: `${prefix} secret`,
      kind: 'password',
      placeholder: 'sk_live_…',
      required: true,
      help: 'Shown once — Protocol stores a masked copy only.',
    },
  ];
}

type VenueSeed = Omit<VenuePort, 'status' | 'connectedAt' | 'openDemand' | 'connection'> & {
  defaultConnected?: boolean;
};

/** Canonical venue catalog — makers connect via Protocol ports with per-exchange auth. */
export const SEED_VENUES: VenueSeed[] = [
  {
    id: 'venue-horizon',
    name: 'Horizon Markets',
    shortName: 'Horizon',
    region: 'EU',
    exchangeType: 'CLOB',
    latencyMs: 42,
    feeBps: 10,
    marketsLive: 128,
    categories: ['Politics', 'Macro', 'Crypto', 'Sports', 'Tech'],
    apiEndpoint: 'wss://ports.opfico.network/horizon',
    defaultConnected: true,
    notes: 'Primary EU prediction CLOB — Opfico sandbox default.',
    connectionSpec: {
      defaultAuthMethod: 'api_key_secret',
      apiBaseUrl: 'https://api.horizon.markets',
      restPath: '/v1',
      wsPath: '/v1/stream',
      rateLimitRpm: 600,
      kycRequired: true,
      ipAllowlistRequired: false,
      requirements: [
        'EU entity or MiFID-eligible maker desk',
        'API key with maker role from Horizon console',
        'TLS 1.3 outbound to api.horizon.markets',
      ],
      handshakeSteps: [
        'Validate API key against Horizon IAM',
        'Negotiate WS session ticket',
        'Subscribe markets + book channels',
        'Confirm quote write capability',
      ],
      authMethods: [
        {
          id: 'api_key_secret',
          label: 'API key + secret',
          description: 'Standard Horizon maker credentials from the developer console.',
          docsUrl: 'https://docs.horizon.markets/api/auth',
          fields: apiKeySecretFields('Horizon'),
        },
        {
          id: 'oauth2',
          label: 'OAuth2 desk SSO',
          description: 'Enterprise SSO for multi-seat Horizon desks.',
          fields: [
            {
              id: 'clientId',
              label: 'Client ID',
              kind: 'text',
              required: true,
              placeholder: 'hrz_oauth_…',
            },
            {
              id: 'clientSecret',
              label: 'Client secret',
              kind: 'password',
              required: true,
            },
            {
              id: 'tenant',
              label: 'Desk tenant',
              kind: 'text',
              required: true,
              placeholder: 'desk-eu-01',
            },
          ],
        },
      ],
      capabilities: commonCaps([
        {
          id: 'settle.read',
          label: 'Settlement feed',
          description: 'Horizon settlement and dispute events.',
          scope: 'settle:read',
        },
      ]),
    },
  },
  {
    id: 'venue-apex',
    name: 'Apex Predict',
    shortName: 'Apex',
    region: 'US',
    exchangeType: 'Hybrid CLOB',
    latencyMs: 38,
    feeBps: 12,
    marketsLive: 96,
    categories: ['Crypto', 'Macro', 'Tech', 'Commodities'],
    apiEndpoint: 'wss://ports.opfico.network/apex',
    defaultConnected: true,
    notes: 'US crypto + macro specialist desk.',
    connectionSpec: {
      defaultAuthMethod: 'hmac_signed',
      apiBaseUrl: 'https://api.apexpredict.io',
      restPath: '/maker/v2',
      wsPath: '/maker/v2/ws',
      rateLimitRpm: 900,
      kycRequired: true,
      ipAllowlistRequired: true,
      requirements: [
        'US or approved offshore maker account',
        'HMAC-signed requests (timestamp + nonce)',
        'Static egress IP allowlisted in Apex console',
      ],
      handshakeSteps: [
        'Verify HMAC signing pair',
        'Check IP allowlist match',
        'Open hybrid CLOB channel',
        'Ping quote ack latency',
      ],
      authMethods: [
        {
          id: 'hmac_signed',
          label: 'HMAC API pair',
          description: 'Access key + signing secret for Apex hybrid CLOB.',
          docsUrl: 'https://docs.apexpredict.io/auth/hmac',
          fields: [
            ...apiKeySecretFields('Apex'),
            {
              id: 'egressIp',
              label: 'Egress IP',
              kind: 'text',
              required: true,
              placeholder: '203.0.113.10',
              help: 'Must match an allowlisted IP on Apex.',
            },
          ],
        },
      ],
      capabilities: commonCaps([
        {
          id: 'orders.write',
          label: 'Aggressive orders',
          description: 'Optional take liquidity for inventory skew.',
          scope: 'orders:write',
        },
      ]),
    },
  },
  {
    id: 'venue-northline',
    name: 'Northline Exchange',
    shortName: 'Northline',
    region: 'US',
    exchangeType: 'CLOB',
    latencyMs: 55,
    feeBps: 8,
    marketsLive: 74,
    categories: ['Sports', 'Culture', 'Politics', 'Weather'],
    apiEndpoint: 'wss://ports.opfico.network/northline',
    defaultConnected: true,
    notes: 'Sports-first US CLOB with OAuth desk login.',
    connectionSpec: {
      defaultAuthMethod: 'oauth2',
      apiBaseUrl: 'https://api.northline.exchange',
      restPath: '/v1',
      wsPath: '/v1/feed',
      rateLimitRpm: 480,
      kycRequired: true,
      ipAllowlistRequired: false,
      requirements: [
        'Northline maker program enrollment',
        'OAuth2 authorization code for desk identity',
        'Optional API key for machine quoting',
      ],
      handshakeSteps: [
        'Exchange OAuth code for access token',
        'Bind machine API key',
        'Subscribe sports + event books',
        'Enable quote write scope',
      ],
      authMethods: [
        {
          id: 'oauth2',
          label: 'OAuth2 + API key',
          description: 'Human desk SSO plus machine credentials.',
          fields: [
            {
              id: 'authCode',
              label: 'OAuth auth code',
              kind: 'password',
              required: true,
              placeholder: 'nl_code_…',
              help: 'Paste code from Northline authorize redirect.',
            },
            {
              id: 'apiKey',
              label: 'Machine API key',
              kind: 'text',
              required: true,
              placeholder: 'nl_mk_…',
            },
            {
              id: 'apiSecret',
              label: 'Machine secret',
              kind: 'password',
              required: true,
            },
          ],
        },
      ],
      capabilities: commonCaps(),
    },
  },
  {
    id: 'venue-harbor',
    name: 'Harbor Markets',
    shortName: 'Harbor',
    region: 'EU',
    exchangeType: 'RFQ + CLOB',
    latencyMs: 61,
    feeBps: 11,
    marketsLive: 52,
    categories: ['Macro', 'Commodities', 'Geopolitics', 'Politics'],
    apiEndpoint: 'wss://ports.opfico.network/harbor',
    notes: 'RFQ desk + CLOB — requires desk code for directed packages.',
    connectionSpec: {
      defaultAuthMethod: 'rfq_desk',
      apiBaseUrl: 'https://api.harbor.markets',
      restPath: '/rfq/v1',
      wsPath: '/rfq/v1/stream',
      rateLimitRpm: 360,
      kycRequired: true,
      ipAllowlistRequired: false,
      requirements: [
        'Harbor RFQ desk invitation or open-maker tier',
        'Desk code for directed RFQ packages',
        'API key for CLOB quote path',
      ],
      handshakeSteps: [
        'Validate desk code',
        'Register RFQ responder endpoint',
        'Open CLOB quote channel',
        'Confirm RFQ respond capability',
      ],
      authMethods: [
        {
          id: 'rfq_desk',
          label: 'Desk code + API key',
          description: 'Harbor RFQ desk identity bound to maker API credentials.',
          fields: [
            {
              id: 'deskCode',
              label: 'RFQ desk code',
              kind: 'text',
              required: true,
              placeholder: 'HRB-DESK-…',
            },
            ...apiKeySecretFields('Harbor'),
          ],
        },
      ],
      capabilities: commonCaps([
        {
          id: 'rfq.respond',
          label: 'RFQ respond',
          description: 'Receive and answer directed RFQ packages.',
          required: true,
          scope: 'rfq:respond',
        },
      ]),
    },
  },
  {
    id: 'venue-orbit',
    name: 'Orbit Event Markets',
    shortName: 'Orbit',
    region: 'APAC',
    exchangeType: 'CLOB',
    latencyMs: 78,
    feeBps: 14,
    marketsLive: 88,
    categories: ['Crypto', 'Tech', 'Sports', 'Culture', 'Weather'],
    apiEndpoint: 'wss://ports.opfico.network/orbit',
    notes: 'APAC event CLOB — region pin required on connect.',
    connectionSpec: {
      defaultAuthMethod: 'api_key_secret',
      apiBaseUrl: 'https://api.orbit.events',
      restPath: '/v1',
      wsPath: '/v1/ws',
      rateLimitRpm: 420,
      kycRequired: true,
      ipAllowlistRequired: false,
      requirements: [
        'Orbit APAC maker agreement',
        'Region pin matching quoting venue (SG / HK / TOK)',
        'API key from Orbit console',
      ],
      handshakeSteps: [
        'Validate API credentials',
        'Lock region pin',
        'Open APAC market feed',
        'Confirm quote path latency',
      ],
      authMethods: [
        {
          id: 'api_key_secret',
          label: 'API key + region pin',
          description: 'Orbit credentials with forced APAC region routing.',
          fields: [
            ...apiKeySecretFields('Orbit'),
            {
              id: 'regionPin',
              label: 'Region pin',
              kind: 'select',
              required: true,
              options: ['SG', 'HK', 'TOK'],
              help: 'Quotes route through the selected APAC PoP.',
            },
          ],
        },
      ],
      capabilities: commonCaps(),
    },
  },
  {
    id: 'venue-signalforge',
    name: 'SignalForge Exchange',
    shortName: 'SignalForge',
    region: 'US',
    exchangeType: 'CLOB',
    latencyMs: 33,
    feeBps: 9,
    marketsLive: 110,
    categories: ['Politics', 'Macro', 'Tech', 'Geopolitics', 'Entertainment'],
    apiEndpoint: 'wss://ports.opfico.network/signalforge',
    notes: 'Low-latency US CLOB — webhook secret for fill callbacks.',
    connectionSpec: {
      defaultAuthMethod: 'api_key_secret',
      apiBaseUrl: 'https://api.signalforge.xyz',
      restPath: '/maker/v1',
      wsPath: '/maker/v1/stream',
      rateLimitRpm: 1_200,
      kycRequired: true,
      ipAllowlistRequired: false,
      requirements: [
        'SignalForge maker API pair',
        'Webhook URL + signing secret for fill callbacks',
        'Sub-50ms path recommended',
      ],
      handshakeSteps: [
        'Validate API pair',
        'Register webhook endpoint',
        'Ping signed callback',
        'Open low-latency quote stream',
      ],
      authMethods: [
        {
          id: 'api_key_secret',
          label: 'API key + webhook secret',
          description: 'Credentials plus outbound fill webhook signing.',
          fields: [
            ...apiKeySecretFields('SignalForge'),
            {
              id: 'webhookUrl',
              label: 'Fill webhook URL',
              kind: 'url',
              required: true,
              placeholder: 'https://hooks.example.maker/signalforge',
            },
            {
              id: 'webhookSecret',
              label: 'Webhook signing secret',
              kind: 'password',
              required: true,
            },
          ],
        },
      ],
      capabilities: commonCaps([
        {
          id: 'webhooks.fills',
          label: 'Fill webhooks',
          description: 'Signed HTTP callbacks on each fill.',
          required: true,
          scope: 'webhooks:fills',
        },
      ]),
    },
  },
  {
    id: 'venue-kalshi-bridge',
    name: 'Kalshi Bridge Port',
    shortName: 'Kalshi',
    region: 'US',
    exchangeType: 'Regulated CLOB',
    latencyMs: 90,
    feeBps: 15,
    marketsLive: 64,
    categories: ['Macro', 'Weather', 'Politics', 'Culture'],
    apiEndpoint: 'wss://ports.opfico.network/kalshi-bridge',
    notes: 'Demo bridge — regulated US event contracts.',
    connectionSpec: {
      defaultAuthMethod: 'member_kyc',
      apiBaseUrl: 'https://api.elections.kalshi.com',
      restPath: '/trade-api/v2',
      wsPath: '/trade-api/ws/v2',
      rateLimitRpm: 240,
      kycRequired: true,
      ipAllowlistRequired: false,
      requirements: [
        'Kalshi member account with maker permissions',
        'Completed KYC / identity attestation',
        'OAuth member token or API key from Kalshi',
        'Compliance reporting scope for regulated books',
      ],
      handshakeSteps: [
        'Verify member identity',
        'Confirm KYC attestation',
        'Exchange OAuth / API session',
        'Enable compliance report scope',
        'Subscribe regulated market feed',
      ],
      authMethods: [
        {
          id: 'member_kyc',
          label: 'Member ID + KYC attest',
          description: 'Regulated member path with explicit KYC confirmation.',
          docsUrl: 'https://docs.kalshi.com/getting_started',
          fields: [
            {
              id: 'memberId',
              label: 'Member ID',
              kind: 'text',
              required: true,
              placeholder: 'KALSHI-MEM-…',
            },
            {
              id: 'apiKey',
              label: 'API key',
              kind: 'text',
              required: true,
            },
            {
              id: 'apiSecret',
              label: 'API private key',
              kind: 'password',
              required: true,
            },
            {
              id: 'kycAttest',
              label: 'KYC attestation',
              kind: 'select',
              required: true,
              options: ['I attest KYC is complete on Kalshi', 'Pending — cannot connect'],
              help: 'Required for regulated event contracts.',
            },
          ],
        },
        {
          id: 'oauth2',
          label: 'OAuth member session',
          description: 'Kalshi OAuth for interactive desks.',
          fields: [
            {
              id: 'accessToken',
              label: 'OAuth access token',
              kind: 'password',
              required: true,
            },
            {
              id: 'memberId',
              label: 'Member ID',
              kind: 'text',
              required: true,
            },
          ],
        },
      ],
      capabilities: commonCaps([
        {
          id: 'compliance.report',
          label: 'Compliance report',
          description: 'Export trade activity for regulated books.',
          required: true,
          scope: 'compliance:report',
        },
      ]),
    },
  },
  {
    id: 'venue-poly-bridge',
    name: 'Polymarket Bridge Port',
    shortName: 'Polymarket',
    region: 'Global',
    exchangeType: 'On-chain CLOB',
    latencyMs: 110,
    feeBps: 0,
    marketsLive: 140,
    categories: ['Politics', 'Crypto', 'Sports', 'Culture', 'Geopolitics', 'Entertainment'],
    apiEndpoint: 'wss://ports.opfico.network/poly-bridge',
    notes: 'Demo bridge — global on-chain prediction books.',
    connectionSpec: {
      defaultAuthMethod: 'wallet_signature',
      apiBaseUrl: 'https://clob.polymarket.com',
      restPath: '',
      wsPath: '/ws',
      rateLimitRpm: 300,
      kycRequired: false,
      ipAllowlistRequired: false,
      requirements: [
        'EOA or proxy wallet funded for gas + collateral',
        'EIP-712 session signature for CLOB API',
        'Optional builder API key for higher rate limits',
      ],
      handshakeSteps: [
        'Request EIP-712 auth message',
        'Verify wallet signature',
        'Derive CLOB API creds',
        'Bind proxy wallet (if any)',
        'Subscribe on-chain CLOB channels',
      ],
      authMethods: [
        {
          id: 'wallet_signature',
          label: 'Wallet signature (EIP-712)',
          description: 'Sign a session message to mint CLOB API credentials.',
          docsUrl: 'https://docs.polymarket.com/developers/CLOB/authentication',
          fields: [
            {
              id: 'walletAddress',
              label: 'Wallet address',
              kind: 'wallet',
              required: true,
              placeholder: '0x…',
            },
            {
              id: 'signature',
              label: 'EIP-712 signature',
              kind: 'password',
              required: true,
              placeholder: '0x…signed…',
              help: 'Demo: paste any 0x-prefixed hex ≥ 20 chars.',
            },
            {
              id: 'proxyWallet',
              label: 'Proxy wallet (optional)',
              kind: 'wallet',
              placeholder: '0x…',
            },
            {
              id: 'apiKey',
              label: 'Builder API key (optional)',
              kind: 'text',
              placeholder: 'poly_builder_…',
            },
          ],
        },
      ],
      capabilities: commonCaps([
        {
          id: 'onchain.sign',
          label: 'On-chain sign',
          description: 'Authorize order payloads for the on-chain CLOB.',
          required: true,
          scope: 'onchain:sign',
        },
      ]),
    },
  },
];

function demoConnection(venue: VenueSeed): PortConnection {
  const method = venue.connectionSpec.defaultAuthMethod;
  const scopes = venue.connectionSpec.capabilities
    .filter((c) => c.required)
    .map((c) => c.scope);
  return {
    authMethod: method,
    scopes: scopes.length
      ? scopes
      : venue.connectionSpec.capabilities.slice(0, 4).map((c) => c.scope),
    apiKeyMasked: `••••${venue.shortName.slice(0, 3).toUpperCase()}42`,
    fields: { apiKey: `demo_${venue.id}` },
    verifiedAt: new Date().toISOString(),
    handshakeLatencyMs: venue.latencyMs,
    memberId: method === 'member_kyc' ? 'KALSHI-MEM-DEMO' : undefined,
    walletAddress: method === 'wallet_signature' ? '0xDemo…Poly' : undefined,
  };
}

export function seedVenuePorts(connectedIds?: string[]): VenuePort[] {
  const defaults = new Set(
    connectedIds ??
      SEED_VENUES.filter((v) => v.defaultConnected).map((v) => v.id),
  );
  const now = new Date().toISOString();
  return SEED_VENUES.map((v) => {
    const connected = defaults.has(v.id);
    return {
      id: v.id,
      name: v.name,
      shortName: v.shortName,
      region: v.region as VenueRegion,
      exchangeType: v.exchangeType,
      latencyMs: v.latencyMs,
      feeBps: v.feeBps,
      marketsLive: v.marketsLive,
      categories: v.categories,
      apiEndpoint: v.apiEndpoint,
      notes: v.notes,
      connectionSpec: v.connectionSpec,
      status: connected ? 'connected' : 'available',
      openDemand: 0,
      connectedAt: connected ? now : undefined,
      connection: connected ? demoConnection(v) : undefined,
    };
  });
}

export function venueById(id: string) {
  return SEED_VENUES.find((v) => v.id === id);
}

export function maskSecret(value: string): string {
  const cleaned = value.trim();
  if (cleaned.length <= 4) return '••••';
  return `••••${cleaned.slice(-4)}`;
}

export type PortConnectInput = {
  venueId: string;
  authMethod: PortAuthMethodId;
  fields: Record<string, string>;
  scopes: string[];
  handshakeLatencyMs?: number;
};
