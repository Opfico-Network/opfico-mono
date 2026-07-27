import { STACK_CONTRACT_PAGE } from './stack-contract';
import type { DocPage } from './types';

/**
 * Opfico Standards + venue integration guides.
 * Kept separate from docs.ts so the contract can stay extensive and maintainable.
 */
export const INTEGRATION_PAGES: DocPage[] = [
  {
    slug: 'manager/standards',
    title: 'Opfico Standards',
    description:
      'Canonical interface contract for connecting prediction-market venues to Opfico liquidity infrastructure.',
    section: 'Liquidity Manager',
    body: [
      {
        type: 'p',
        text: 'Opfico Standards define the semantic contract a venue must satisfy so Liquidity Manager can coordinate demand, Liquidity Protocol provisioners can authenticate with venue keys, trades can execute through the Opfico interface onto the exchange, and Opfico can reconcile books, fills, capital, and resolutions as a source of truth.',
      },
      {
        type: 'callout',
        title: 'What this is not',
        text: 'Standards are not a requirement to rewrite your stack in a specific language or framework. REST, GraphQL, gRPC, FIX, WebSocket, JSON-RPC, smart contracts, SDKs, message queues, or a proprietary protocol are all valid as long as the capability surface, request arguments, and response shapes match the contract below.',
      },
      { type: 'h2', text: 'How Opfico uses your interface' },
      {
        type: 'p',
        text: 'The router is a coordination plane, not a read-only market-data widget. Once connected, Opfico:',
      },
      {
        type: 'ul',
        items: [
          'Registers the venue identity, fees, and declared capabilities.',
          'Binds Liquidity Protocol provisioners to exchange API credentials under scoped sessions.',
          'Reads catalog, books, and streams to decide how demand should be routed.',
          'Places, amends, and cancels orders from inside Opfico onto your matching or AMM engine.',
          'Tracks fills, positions, collateral, CTF inventory, incentives, and risk limits.',
          'Reconciles blotter and ledger checkpoints so Opfico remains the coordination source of truth.',
        ],
      },
      { type: 'h2', text: 'Router Configuration flow' },
      {
        type: 'steps',
        items: [
          {
            title: 'Exchange',
            text: 'Name the venue, choose environment (sandbox / production), and select exchange type: CLOB + CTF, CLOB, FPMM, CPMM, RFQ, or Custom.',
          },
          {
            title: 'Stack',
            text: 'Declare interface technology (REST, GraphQL, gRPC, FIX, WebSocket, JSON-RPC, Smart Contract, SDK, Message Queue, or Custom) and primary runtime language. This does not change the semantic schema — only how targets are addressed.',
          },
          {
            title: 'Auth',
            text: 'Verify operator credentials (API key, OAuth, or custom signed headers) for the chosen environment.',
          },
          {
            title: 'Interface',
            text: 'Map every required capability group: targets, request arguments, schema tests, transforms, and performance probes.',
          },
          {
            title: 'Router → Settlement → Validation → Activation',
            text: 'Configure routing preference, then choose a mandatory settlement model (escrow rewards or non-custodial revenue share with cadence and payment rails). Validate end-to-end and activate.',
          },
        ],
      },
      { type: 'h2', text: 'Exchange types at a glance' },
      {
        type: 'table',
        headers: ['Type', 'Matching model', 'Inventory model', 'Primary guide'],
        rows: [
          [
            'CLOB + CTF',
            'Central limit order book',
            'Outcome tokens via Conditional Token Framework (split / merge / redeem)',
            'CLOB + CTF venues',
          ],
          [
            'CLOB',
            'Central limit order book',
            'Account / share balances without on-venue CTF rails',
            'CLOB venues',
          ],
          [
            'FPMM',
            'Fixed-product AMM curve',
            'Pool shares + outcome inventory',
            'AMM venues',
          ],
          [
            'CPMM',
            'Constant-product AMM curve',
            'Pool reserves + outcome inventory',
            'AMM venues',
          ],
          [
            'RFQ',
            'Request-for-quote / streaming quotes',
            'Bilateral inventory commitments',
            'RFQ & custom',
          ],
          [
            'Custom',
            'Adapter-defined',
            'Adapter-defined',
            'RFQ & custom',
          ],
        ],
      },
      {
        type: 'p',
        text: 'Every type still maps into the same capability groups. What changes is which endpoints are critical, how books/quotes are expressed, and whether Conditional Tokens are mandatory.',
      },
      { type: 'h2', text: 'Capability groups (required surface)' },
      {
        type: 'p',
        text: 'Interface organizes endpoints into fourteen capability groups. Work through them in any order. Each group must pass schema tests (and transforms if needed) plus latency, speed, optimization, and reliability probes before it can be marked passed. Required groups must pass before Establish connection. Trade settlement is always mandatory. The Incentives group is mandatory only when Settlement mode is Revenue share; it is optional for Escrow rewards.',
      },
        {
          type: 'table',
          headers: ['Group', 'Purpose', 'Endpoints', 'Funded test account'],
          rows: [
            [
              'Venue identity',
              'Registry entry for the exchange',
              'Venue profile · Health & capabilities',
              'No',
            ],
            [
              'Provisioner auth',
              'Bind venue keys to Liquidity Protocol identities',
              'Key bind · Auth scopes · Session refresh',
              'No',
            ],
            [
              'Market catalog',
              'Discoverable prediction markets',
              'Markets catalog · Outcomes & conditions',
              'No',
            ],
            [
              'Books & quotes',
              'Depth for routing decisions',
              'Order book snapshot · Live quotes stream',
              'No',
            ],
            [
              'Realtime events',
              'Keep Opfico state synchronized',
              'Event webhooks · State event stream',
              'No',
            ],
            [
              'Order execution',
              'Trades initiated inside Opfico',
              'Order lifecycle · Order status',
              'Yes — ≥ 100 USDC test account',
            ],
            [
              'Fills & positions',
              'Execution truth and exposure',
              'Fills / executions · Open positions',
              'Yes — ≥ 100 USDC test account',
            ],
            [
              'Capital & collateral',
              'Money that backs provisioning',
              'Balances & collateral · Deposit & withdraw',
              'Yes — ≥ 100 USDC test account',
            ],
            [
              'Liquidity & demand',
              'Commit depth and accept routed demand',
              'Liquidity commitments · Demand / RFQ accept',
              'Yes — ≥ 100 USDC test account',
            ],
            [
              'Conditional tokens',
              'CTF inventory operations',
              'Token split / merge · Token redeem',
              'Yes — ≥ 100 USDC test account',
            ],
            [
              'Resolution & settle',
              'Outcome finality and mandatory trade clearing',
              'Market resolution · Trade settlement (mandatory)',
              'No',
            ],
            [
              'Incentives',
              'Escrow credits + non-custodial revenue-share pulls/payouts',
              'Rewards accrual · Revenue share pull · Provisioner payout',
              'Yes — ≥ 100 USDC test account (required for Revenue share)',
            ],
            ['Risk controls', 'Safe routing bounds', 'Risk limits · Kill switch', 'No'],
            [
              'Reconciliation',
              'Opfico source of truth',
              'Trade blotter sync · Ledger checkpoint',
              'No',
            ],
          ],
        },
      {
        type: 'callout',
        title: 'Conditional tokens on non-CTF venues',
        text: 'CLOB-only, AMM, and RFQ venues still map the Conditional tokens group. If you do not run Gnosis-style CTF on-venue, expose equivalent inventory normalization endpoints (or an adapter) that return the same response schema so Opfico can treat outcome inventory uniformly across the network.',
      },
      { type: 'h2', text: 'Settlement models (mandatory)' },
      {
        type: 'p',
        text: 'Settlement covers two different obligations. Trade settlement (Interface → Resolution & settle) is always mandatory so Opfico can confirm clearing of routed trades. Separately, Router Configuration → Settlement chooses how rewards and revenue reach Liquidity Protocol provisioners.',
      },
      {
        type: 'table',
        headers: ['Model', 'Who funds', 'Incentives endpoints', 'Opfico role'],
        rows: [
          [
            'Escrow rewards',
            'Operator pre-funds a rewards / escrow wallet they control',
            'Not required — Incentives group optional',
            'Coordinates accrual visibility only; never holds escrow',
          ],
          [
            'Revenue share',
            'Operator revenue rails (smart contract, banking, stablecoin, other)',
            'Mandatory — Rewards accrual, Revenue share pull, Provisioner payout',
            'Instructs scheduled pulls and redistributes payout instructions; never custody',
          ],
        ],
      },
      {
        type: 'callout',
        title: 'Non-custodial guarantee',
        text: 'Opfico is a coordination plane. For revenue share it may instruct daily, weekly, or monthly pulls across operator-chosen payment rails and instruct redistribution to provisioner destinations — but balances always remain on operator- or provisioner-controlled accounts, wallets, contracts, or bank rails. Opfico must never hold, intermediate, or custody reward or revenue funds.',
      },
      {
        type: 'ul',
        items: [
          'Trade settlement endpoint: mandatory for every venue.',
          'Escrow rewards: operator deposits incentive capital upfront; no pull endpoints required.',
          'Revenue share: enable pull + payout endpoints; choose cadence (daily / weekly / monthly) and one or more rails (smart contract, banking, stablecoin, other).',
          'All payout flows are instruct-only with idempotent ids, destination allowlists, and full audit trails.',
        ],
      },
      { type: 'h2', text: 'What each capability enables — and how safely' },
      {
        type: 'p',
        text: 'In Router Configuration → Interface, every capability group and endpoint states (1) what it enables for operators, (2) what it enables for Liquidity Protocol provisioners, and (3) a security exposure tier with assurance language and harden-before-expose controls. Do not treat a green schema test as a security sign-off.',
      },
      {
        type: 'table',
        headers: ['Tier', 'Meaning', 'Examples'],
        rows: [
          [
            'Observational',
            'Low blast radius when read-only / public; high assurance if no secrets in payloads',
            'Venue profile, catalog, public books',
          ],
          [
            'Elevated',
            'Account-sensitive or spoofable if unsigned; assurance is conditional on scoping + signatures',
            'Webhooks, fills, positions, RFQ, incentives withdraw',
          ],
          [
            'Critical',
            'Direct capital, key material, or halt authority — expose only with least privilege and audits',
            'Provisioner bind, orders, funding, CTF, kill switch',
          ],
        ],
      },
      {
        type: 'callout',
        title: 'Assurance is conditional',
        text: 'Opfico’s confidence statements assume the listed controls are in place (scoped keys, signed webhooks, idempotency, funded test isolation, tenant isolation). Mapping an endpoint without those controls means you are exposing a known vulnerability class — not a standards-compliant integration.',
      },
      { type: 'h2', text: 'Request model' },
      {
        type: 'p',
        text: 'Mapping a URL is not enough. Every endpoint has a method and typed arguments (path, query, body, header). Required arguments must be filled before Test succeeds. Opfico shows a resolved request preview with path substitution, query strings, headers, and body so operators can confirm the call shape before schema checks run.',
      },
      {
        type: 'ul',
        items: [
          'Path — substitute placeholders such as {marketId} or {orderId}.',
          'Query — filters, cursors, depth, channels, and as-of timestamps.',
          'Body — order, funding, bind, RFQ, CTF, and kill-switch payloads.',
          'Header — idempotency keys and venue-specific signed headers when applicable.',
        ],
      },
      {
        type: 'p',
        text: 'Full argument matrices and response schemas live in Endpoints & transforms.',
      },
      { type: 'h2', text: 'Response model & transforms' },
      {
        type: 'p',
        text: 'Each test evaluates returned JSON (or equivalent structured data) against required Opfico fields. If your venue uses different names, keep your backend unchanged and attach a field transform: map each Opfico field to a source path (dot-paths supported), preview the transformed payload, and re-test. Transforms stay attached to the router connection.',
      },
      {
        type: 'code',
        title: 'Example transform (order book)',
        text: `Opfico field     Venue source path
marketId      →  market
bids          →  levels.bids
asks          →  levels.asks
ts            →  timestamp`,
      },
      { type: 'h2', text: 'Performance suite' },
      {
        type: 'table',
        headers: ['Probe', 'Intent', 'Default threshold'],
        rows: [
          ['Latency', 'Round-trip under routing budget', 'p99 < 250ms'],
          ['Speed', 'Sustained request / event throughput', '≥ 40 rps'],
          ['Optimization', 'Payload efficiency / compression readiness', 'avg payload ≤ 64KB'],
          ['Reliability', 'Success under concurrent load', '≥ 99.5%'],
        ],
      },
      { type: 'h2', text: 'Environments' },
      {
        type: 'p',
        text: 'Sandbox and production must expose the same interface shape and response schemas. Credentials are environment-scoped. Never reuse production keys in sandbox mapping; Opfico treats environment as part of the connection identity.',
      },
      { type: 'h2', text: 'Funded test account (required for money-moving capabilities)' },
      {
        type: 'p',
        text: 'Capabilities that place trades, move collateral, commit liquidity, operate conditional tokens, or withdraw incentives must not be tested with operator admin credentials or an empty wallet. Operators must provide a dedicated sandbox test account, authenticate it separately inside Interface, and confirm a minimum deposit before those endpoint tests unlock.',
      },
      {
        type: 'table',
        headers: ['Requirement', 'Standard'],
        rows: [
          [
            'Account type',
            'Separate venue sandbox trading / provisioner account — not the Router → Auth operator admin key',
          ],
          [
            'Minimum deposit',
            'At least 100 USDC (or the venue settlement currency equivalent) available on the test account',
          ],
          [
            'Authentication',
            'Authenticate the test account in Interface before any funded-group Test runs (account ID + API key + secret)',
          ],
          [
            'Fund verification',
            'Confirm deposit amount in Interface; Opfico unlocks Tests only after auth + funds pass',
          ],
          [
            'Scope',
            'Applies to: Order execution, Fills & positions, Capital & collateral, Liquidity & demand, Conditional tokens, Incentives',
          ],
          [
            'Read-only groups',
            'Venue identity, Market catalog, Books & quotes, Realtime events, Resolution & settle, Risk controls, and Reconciliation can be tested without the funded account',
          ],
        ],
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Create a sandbox test account on the venue',
            text: 'Issue API credentials with trade / funding / CTF scopes as needed. Do not reuse production maker wallets.',
          },
          {
            title: 'Deposit the minimum',
            text: 'Fund the account with at least 100 USDC (or declared settlement asset). Keep this capital reserved for Opfico Interface tests.',
          },
          {
            title: 'Authenticate separately in Interface',
            text: 'Open a funded capability group. Enter test account ID, API key, and secret. Click Authenticate test account — this is independent of Router → Auth.',
          },
          {
            title: 'Verify minimum deposit',
            text: 'Enter the confirmed deposit amount and click Verify minimum deposit. Endpoint Tests stay locked until status is Ready.',
          },
          {
            title: 'Run capability tests',
            text: 'Map endpoints, supply arguments, Test, transform if needed, then run the performance suite for that group.',
          },
        ],
      },
      {
        type: 'callout',
        title: 'Why this is mandatory',
        text: 'Live order, funding, CTF, and incentive probes can spend or lock capital. Isolating a funded test account protects production books, keeps operator admin keys out of execution paths, and makes insufficient_collateral failures diagnosable before Establish connection.',
      },
      { type: 'h2', text: 'Error semantics' },
      {
        type: 'ul',
        items: [
          'auth_failed — invalid or expired credentials / scopes.',
          'rate_limited — temporary throttle; include retry-after when possible.',
          'insufficient_collateral — funding or locked balance blocks the action.',
          'order_rejected — venue risk, tick, or self-match rules rejected the order.',
          'market_closed — catalog status no longer allows trading.',
          'idempotency_conflict — same client key reused with a different payload.',
        ],
      },
      { type: 'h2', text: 'Operator checklist' },
      {
        type: 'ul',
        items: [
          'Publish OpenAPI, GraphQL SDL, protobuf, or adapter docs for mapped targets.',
          'Provide scoped credentials covering catalog, execution, capital, CTF/inventory, and risk.',
          'Prepare a dedicated sandbox test account with ≥ 100 USDC (or equivalent) for funded capability tests.',
          'Authenticate that test account separately in Interface before testing trades, funding, CTF, or incentives.',
          'Return standards-shaped JSON (or transformable native JSON) for every endpoint.',
          'Support idempotent order, liquidity, and funding updates.',
          'Expose blotter + ledger checkpoints for reconciliation.',
          'Sign webhooks / streams so Opfico can verify event authenticity.',
          'Document fee schedule, tick sizes, and product types in Venue profile.',
        ],
      },
      { type: 'h3', text: 'Continue reading' },
      {
        type: 'ul',
        items: [
          'Capabilities & stack exposure — every capability, per-stack wiring, result shapes, and transforms for frozen APIs.',
          'Authentication — operator credentials and provisioner key bind.',
          'Endpoints & transforms — full request/response contract.',
          'CLOB venues · CLOB + CTF venues · AMM venues · FIX venues · RFQ & custom — type/stack-specific integration.',
        ],
      },
    ],
  },

  {
    slug: 'manager/authentication',
    title: 'Authentication',
    description:
      'How operators authenticate the venue and how Liquidity Protocol provisioners bind exchange keys under Opfico.',
    section: 'Liquidity Manager',
    body: [
      {
        type: 'p',
        text: 'Opfico authentication has two layers that must both succeed for live routing: (1) Operator Auth — Liquidity Manager verifies that the organization can administer the venue connection; (2) Provisioner Auth — Liquidity Protocol identities are bound to exchange API credentials so trades and capital actions execute under the correct venue account.',
      },
      {
        type: 'callout',
        title: 'Security posture',
        text: 'Opfico never requires provisioners to paste long-lived private keys into Manager chat or docs. Keys are entered in Auth / Provisioner bind flows, stored encrypted for the connection, and used only under declared scopes. Rotate credentials after sandbox validation before production activation.',
      },
      { type: 'h2', text: 'Layer 1 — Operator Auth (Router → Auth)' },
      {
        type: 'p',
        text: 'During Router Configuration → Auth, operators choose a method and verify credentials against the environment selected in Exchange.',
      },
      {
        type: 'table',
        headers: ['Method', 'Credentials', 'When to use'],
        rows: [
          [
            'API Key',
            'API key + secret (header or query per venue)',
            'Simple authenticated REST / admin APIs',
          ],
          [
            'HMAC Signature',
            'Access key + signing secret (+ optional passphrase)',
            'Exchange-style signed requests (timestamp + HMAC-SHA256 headers)',
          ],
          [
            'OAuth 2.0',
            'Client ID, client secret, token URL',
            'Delegated org access with rotating access tokens',
          ],
          [
            'JWT Bearer',
            'JWT in Authorization: Bearer (+ optional audience/issuer)',
            'Short-lived service tokens issued by the venue IdP',
          ],
          [
            'Custom',
            'Venue-specific signed headers, mTLS, EIP-712, or FIX Logon',
            'Anything that does not fit the four standard methods',
          ],
        ],
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Select method',
            text: 'Pick API Key, HMAC Signature, OAuth 2.0, JWT Bearer, or Custom to match your venue security model.',
          },
          {
            title: 'Enter environment credentials',
            text: 'Use sandbox credentials first. Production keys are verified only after sandbox mapping is green.',
          },
          {
            title: 'Verify',
            text: 'Manager calls a lightweight authenticated probe. Status must be Authenticated before Interface mapping can rely on protected targets.',
          },
        ],
      },
      {
        type: 'callout',
        title: 'HMAC vs Custom',
        text: 'Prefer HMAC Signature when the venue uses a documented HMAC-SHA256 scheme (key id + secret + timestamp). Use Custom for multi-step wallet signatures, mTLS client certs, or FIX session Logon that is not plain HMAC.',
      },
      { type: 'h2', text: 'Layer 2 — Provisioner Auth (Interface capability)' },
      {
        type: 'p',
        text: 'Provisioners on Liquidity Protocol supply liquidity and may execute through Opfico. Their venue keys are linked via the Provisioner auth capability group — not the operator Auth step alone.',
      },
      {
        type: 'table',
        headers: ['Endpoint', 'Method', 'Required args', 'Required response'],
        rows: [
          [
            'Provisioner key bind',
            'POST',
            'provisionerId, venueAccountId, apiKeyId, scopes',
            'provisionerId, venueAccountId, scopes, status',
          ],
          [
            'Auth scopes',
            'GET',
            'provisionerId',
            'scopes, expiresAt',
          ],
          [
            'Session refresh',
            'POST',
            'refreshToken, provisionerId',
            'accessToken, expiresAt, status',
          ],
        ],
      },
      { type: 'h3', text: 'Recommended scopes' },
      {
        type: 'ul',
        items: [
          'markets:read — catalog, outcomes, books, quotes.',
          'orders:write — place / amend / cancel.',
          'orders:read — status, fills, positions.',
          'balances:read — collateral and locked funds.',
          'funding:write — deposit / withdraw (often restricted).',
          'liquidity:write — commitments and RFQ responses.',
          'ctf:write — split / merge / redeem where applicable.',
          'risk:write — kill switch (operator-approved provisioners only).',
        ],
      },
      { type: 'h2', text: 'Signed-request venues (Custom auth)' },
      {
        type: 'p',
        text: 'Many prediction-market CLOBs use a two-level model: wallet or master credentials derive API credentials, then each trading request is HMAC- or EIP-712-signed. Map that into Opfico as Custom auth for the operator layer, and expose Provisioner bind so each Protocol provisioner receives its own derived API credential set.',
      },
      {
        type: 'code',
        title: 'Typical signed header set (illustrative)',
        text: `OPFICO-API-KEY: <key>
OPFICO-TIMESTAMP: <unix_seconds>
OPFICO-SIGNATURE: <hmac_or_eip712>
OPFICO-PASSPHRASE: <optional>
Idempotency-Key: <client_order_or_funding_key>`,
      },
      {
        type: 'p',
        text: 'Your adapter should validate timestamp skew, reject replayed signatures, and return auth_failed with a stable error code when verification fails.',
      },
      { type: 'h2', text: 'Session lifecycle' },
      {
        type: 'ol',
        items: [
          'Operator Auth establishes the connection admin session for Manager.',
          'Provisioner bind links Protocol identity → venue account → key material.',
          'Auth scopes publishes the granted permission set and expiry.',
          'Session refresh rotates short-lived access tokens without re-binding keys.',
          'On revoke or kill-switch, subsequent order and funding calls must fail closed.',
        ],
      },
      { type: 'h2', text: 'Sandbox vs production' },
      {
        type: 'ul',
        items: [
          'Identical path/argument/response schemas across environments.',
          'Separate key material and webhook secrets.',
          'Sandbox may use simulated fills but must still emit standards-shaped fill and blotter events.',
          'Production activation should require re-verification of Auth after Interface is fully mapped.',
        ],
      },
      { type: 'h2', text: 'Failure modes operators must handle' },
      {
        type: 'ul',
        items: [
          'Expired scopes — refresh or re-bind before routing resumes.',
          'Scope downgrade — Opfico invalidates capability groups that need missing permissions.',
          'Key compromise — rotate apiKeyId, re-bind provisioners, cancel open orders via kill switch.',
          'Clock skew — signed venues should allow a small timestamp window and document it.',
        ],
      },
      { type: 'h2', text: 'Layer 3 — Funded test account (Interface)' },
      {
        type: 'p',
        text: 'Operator Auth and Provisioner bind are not enough to unlock money-moving Interface tests. For Order execution, Fills & positions, Capital & collateral, Liquidity & demand, Conditional tokens, and Incentives, operators must authenticate a dedicated sandbox test account inside the capability panel and verify at least 100 USDC (or settlement equivalent) is deposited. Endpoint Tests remain locked until both steps succeed. Full policy lives in Opfico Standards → Funded test account.',
      },
      {
        type: 'callout',
        title: 'Related',
        text: 'See Endpoints & transforms for argument details on bind / scopes / refresh, and your exchange-type guide for how auth interacts with CLOB signing, AMM pool keys, or RFQ dealer credentials.',
      },
    ],
  },

  {
    slug: 'manager/endpoints',
    title: 'Endpoints & transforms',
    description:
      'Full request arguments, response schemas, testing, and field transforms for Opfico Standards.',
    section: 'Liquidity Manager',
    body: [
      {
        type: 'p',
        text: 'This page is the contract reference behind Router Configuration → Interface. For each endpoint: map a target, fill request arguments, run Test, transform if the venue shape differs, then clear the group performance suite.',
      },
      { type: 'h2', text: 'Testing model' },
      {
        type: 'steps',
        items: [
          {
            title: 'Map target',
            text: 'Provide a URL, GraphQL operation, gRPC method, WebSocket URL, FIX session/message target, or adapter path valid for your stack.',
          },
          {
            title: 'Supply arguments',
            text: 'Fill required path / query / body / header values (or Use samples). Test is blocked until required args are present.',
          },
          {
            title: 'Inspect resolved request',
            text: 'Confirm method, substituted URL, headers, and body before trusting the result.',
          },
          {
            title: 'Schema check',
            text: 'Opfico evaluates the response against required fields. Missing fields open Transform with suggested source paths.',
          },
          {
            title: 'Apply transform & re-test',
            text: 'Map Opfico fields to venue paths, apply, and re-test until status is Passed / Transformed.',
          },
        ],
      },
      {
        type: 'callout',
        title: 'Demo harness note',
        text: 'In Liquidity Manager demos, targets containing “opfico” return standards-shaped JSON; other targets return venue-native JSON so you can practice transforms without a live exchange.',
      },
      { type: 'h2', text: 'Identity & provisioner auth' },
      {
        type: 'table',
        headers: ['Endpoint', 'Method', 'Key args', 'Required response fields'],
        rows: [
          [
            'Venue profile',
            'GET',
            'environment (query, optional)',
            'venueId, name, fees, products',
          ],
          [
            'Health & capabilities',
            'GET',
            'verbose (query, optional)',
            'status, capabilities, ts',
          ],
          [
            'Provisioner key bind',
            'POST',
            'provisionerId, venueAccountId, apiKeyId, scopes',
            'provisionerId, venueAccountId, scopes, status',
          ],
          ['Auth scopes', 'GET', 'provisionerId', 'scopes, expiresAt'],
          [
            'Session refresh',
            'POST',
            'refreshToken, provisionerId',
            'accessToken, expiresAt, status',
          ],
        ],
      },
      { type: 'h2', text: 'Catalog, books, events' },
      {
        type: 'table',
        headers: ['Endpoint', 'Method', 'Key args', 'Required response fields'],
        rows: [
          [
            'Markets catalog',
            'GET',
            'status, cursor, limit',
            'markets, updatedAt',
          ],
          [
            'Outcomes & conditions',
            'GET',
            'marketId (path)',
            'marketId, outcomes, conditionId',
          ],
          [
            'Order book snapshot',
            'GET',
            'marketId, depth',
            'marketId, bids, asks, ts',
          ],
          [
            'Live quotes stream',
            'SUBSCRIBE',
            'marketIds, channel',
            'marketId, bid, ask, ts',
          ],
          [
            'Event webhooks',
            'POST',
            'url, events, secret',
            'subscriptionId, events, status',
          ],
          [
            'State event stream',
            'SUBSCRIBE',
            'channels, provisionerId',
            'streamId, topics, status',
          ],
        ],
      },
      {
        type: 'code',
        title: 'Standards-shaped order book (sample)',
        text: `{
  "marketId": "mkt_elec",
  "bids": [["0.54", "1200"], ["0.53", "800"]],
  "asks": [["0.56", "900"], ["0.57", "1500"]],
  "ts": "2026-07-25T08:00:00Z"
}`,
      },
      { type: 'h2', text: 'Execution, inventory, capital' },
      {
        type: 'table',
        headers: ['Endpoint', 'Method', 'Key args', 'Required response fields'],
        rows: [
          [
            'Order lifecycle',
            'POST',
            'marketId, outcomeId, side, price, size, type, clientOrderId',
            'orderId, status, side, size, marketId',
          ],
          [
            'Order status',
            'GET',
            'orderId (path)',
            'orderId, status, filledSize, ts',
          ],
          ['Fills / executions', 'GET', 'marketId, since, limit', 'fills, ts'],
          ['Open positions', 'GET', 'marketId, provisionerId', 'positions, ts'],
          ['Balances & collateral', 'GET', 'provisionerId, asset', 'balances, currency'],
          [
            'Deposit & withdraw',
            'POST',
            'direction, asset, amount + Idempotency-Key header',
            'transferId, direction, amount, status',
          ],
        ],
      },
      {
        type: 'callout',
        title: 'Idempotency',
        text: 'Orders require clientOrderId. Funding requires an Idempotency-Key header. Replaying the same key with the same payload must return the original result; a different payload must return idempotency_conflict.',
      },
      { type: 'h2', text: 'Liquidity, CTF, lifecycle, incentives' },
      {
        type: 'table',
        headers: ['Endpoint', 'Method', 'Key args', 'Required response fields'],
        rows: [
          [
            'Liquidity commitments',
            'POST',
            'marketId, side, size, maxSpread',
            'commitmentId, status, notional, marketId',
          ],
          [
            'Demand / RFQ accept',
            'POST',
            'requestId, marketId, side, size, price',
            'rfqId, status, quote, marketId',
          ],
          [
            'Token split / merge',
            'POST',
            'conditionId, amount, collateral',
            'txId, conditionId, amount, status',
          ],
          [
            'Token redeem',
            'POST',
            'conditionId, amount, indexSets',
            'txId, conditionId, payout, status',
          ],
          [
            'Market resolution',
            'GET',
            'marketId',
            'marketId, outcome, resolvedAt, status',
          ],
          [
            'Trade settlement',
            'GET',
            'tradeId',
            'settlementId, tradeIds, status, settledAt',
          ],
          ['Rewards accrual', 'GET', 'provisionerId, marketId', 'accrued, currency, ts'],
          [
            'Revenue share pull',
            'POST',
            'cadence, rail, sourceAccount, amount, asset, Idempotency-Key',
            'pullId, cadence, rail, status, custodial=false',
          ],
          [
            'Provisioner payout',
            'POST',
            'amount, asset, destination, rail',
            'payoutId, amount, rail, status, custodial=false',
          ],
        ],
      },
      { type: 'h2', text: 'Risk & reconciliation (source of truth)' },
      {
        type: 'table',
        headers: ['Endpoint', 'Method', 'Key args', 'Required response fields'],
        rows: [
          ['Risk limits', 'GET', 'provisionerId', 'limits, ts'],
          [
            'Kill switch',
            'POST',
            'scope, targetId, reason',
            'actionId, scope, status',
          ],
          ['Trade blotter sync', 'GET', 'since, cursor, limit', 'trades, cursor, ts'],
          [
            'Ledger checkpoint',
            'GET',
            'asOf, provisionerId',
            'checkpointId, balances, positions, ts',
          ],
        ],
      },
      {
        type: 'p',
        text: 'Blotter and ledger are how Opfico stays authoritative. After incidents, reconnects, or disputed fills, Manager re-syncs from these endpoints rather than trusting ephemeral stream state alone.',
      },
      { type: 'h2', text: 'Transforms in practice' },
      {
        type: 'p',
        text: 'Transforms are field maps from Opfico required keys to venue source paths. Nested paths use dots. Arrays are passed through when the source path points at the array root; element reshaping can be handled in your adapter if needed. If your API is already in production and cannot be renamed, map targets to the real stack and use transforms — full playbook in Capabilities & stack exposure.',
      },
      {
        type: 'code',
        title: 'Venue-native → Opfico (fills)',
        text: `Venue response:
{
  "executions": [
    { "exec_id": "f_01", "order": "ord_01", "px": "0.55", "qty": "40" }
  ],
  "server_time": "2026-07-25T08:00:00Z"
}

Transform:
fills → executions
ts    → server_time`,
      },
      {
        type: 'callout',
        title: 'Immutable APIs',
        text: 'Do not rewrite your backend to camelCase for Opfico. Map native JSON with Interface → Transform (Suggest → edit → Apply & re-test). Use a Custom adapter only when you need AMM book synthesis, multi-service fan-in, or cryptographic signing.',
      },
      { type: 'h2', text: 'Webhook & stream events' },
      {
        type: 'ul',
        items: [
          'fill — execution report with trade id, order id, price, size, fee.',
          'cancel — order canceled or expired.',
          'order — accepted / partially filled / rejected transitions.',
          'market — status, tick, or resolution changes.',
          'risk — limit breach or kill-switch acknowledgements.',
          'balance — collateral lock / unlock / transfer confirmations.',
        ],
      },
      {
        type: 'p',
        text: 'Sign callbacks with the webhook secret registered on Event webhooks. Opfico rejects unsigned or mismatched signatures and marks the Realtime events group unhealthy until delivery verifies.',
      },
      { type: 'h3', text: 'Next' },
      {
        type: 'ul',
        items: [
          'Capabilities & stack exposure — per-stack packaging, canonical results, transform limits.',
          'Pick your exchange-type guide for which endpoints are critical and how books, pools, or RFQs should behave.',
          'Review Authentication for operator vs provisioner credential flows.',
        ],
      },
    ],
  },

  STACK_CONTRACT_PAGE,

  {
    slug: 'manager/integrate-clob',
    title: 'CLOB venues',
    description:
      'Integrate central-limit-order-book prediction markets with Opfico Standards.',
    section: 'Liquidity Manager',
    body: [
      {
        type: 'p',
        text: 'Choose CLOB when your venue matches orders on a central book (off-chain or hybrid) and exposes resting bids/asks, order lifecycle, and fills. Inventory may be account-level shares rather than on-venue Conditional Tokens. If you also run CTF split/merge/redeem, use the CLOB + CTF guide instead.',
      },
      { type: 'h2', text: 'Architecture Opfico expects' },
      {
        type: 'ul',
        items: [
          'Market data: snapshot books + streaming top-of-book or depth deltas.',
          'Execution: limit/market orders with clientOrderId idempotency.',
          'Post-trade: fills, positions, settlement status.',
          'Risk: per-provisioner notional / position / rate limits and cancel-all.',
          'Truth: blotter cursor sync + ledger checkpoints.',
        ],
      },
      { type: 'h2', text: 'Critical capability focus' },
      {
        type: 'table',
        headers: ['Priority', 'Groups', 'Why'],
        rows: [
          ['P0', 'Venue identity, Provisioner auth, Market catalog', 'Connection and discoverability'],
          ['P0', 'Books & quotes, Order execution, Fills & positions', 'Core routing and trading'],
          ['P0', 'Realtime events, Risk controls, Reconciliation', 'Safety and source of truth'],
          ['P1', 'Capital & collateral, Liquidity & demand, Incentives', 'Provisioning economics'],
          [
            'P1',
            'Conditional tokens, Resolution & settle',
            'Map equivalents even if CTF is off-venue or simplified',
          ],
        ],
      },
      { type: 'h2', text: 'Book & quote conventions' },
      {
        type: 'ul',
        items: [
          'Prices for binary markets are typically in [0, 1] probability space unless Venue profile declares otherwise.',
          'bids / asks arrays should be sorted best-first: bids descending, asks ascending.',
          'Each level is [price, size] or an object transformable to that shape.',
          'Live quotes must include marketId, bid, ask, ts at minimum for router decisions.',
          'Declare tick size and lot size in catalog metadata or venue profile products.',
        ],
      },
      {
        type: 'code',
        title: 'Order lifecycle body (standards args)',
        text: `{
  "marketId": "mkt_elec",
  "outcomeId": "yes",
  "side": "buy",
  "price": "0.55",
  "size": "100",
  "type": "limit",
  "clientOrderId": "cli_ord_01"
}`,
      },
      { type: 'h2', text: 'Hybrid settlement notes' },
      {
        type: 'p',
        text: 'If matching is off-chain and settlement is on-chain, Order status may move through accepted → matched → settling → settled. Expose that progression in status fields and ensure Trade settlement + Blotter eventually converge. Do not mark fills as final until settlement risk is cleared per your venue rules — but still emit provisional fill events so Opfico can track working exposure.',
      },
      { type: 'h2', text: 'Auth pattern' },
      {
        type: 'p',
        text: 'Most CLOB venues fit API Key or Custom (HMAC) operator auth, plus Provisioner bind for each Protocol maker. If orders additionally require EIP-712 / wallet signatures, implement signing inside your adapter and treat Opfico’s order POST as the intent + auth envelope; return orderId only after the venue accepts the signed order.',
      },
      { type: 'h2', text: 'Integration checklist' },
      {
        type: 'ol',
        items: [
          'Set Exchange type to CLOB; verify Auth in sandbox.',
          'Map catalog with stable marketId and outcomeId values used by the book.',
          'Prove book snapshot + quotes stream against a liquid sandbox market.',
          'Place, amend, cancel with clientOrderId; confirm fills and positions update.',
          'Register webhooks for fill/cancel/risk; verify signatures.',
          'Pass risk limits + kill switch; sync blotter and ledger.',
          'Establish connection, then configure routing mode in Router step.',
        ],
      },
      {
        type: 'callout',
        title: 'Common failure',
        text: 'Catalog market IDs that do not match book/order market IDs. Opfico routing keys on marketId — keep one canonical ID across Markets, Outcomes, Books, Orders, and Fills.',
      },
    ],
  },

  {
    slug: 'manager/integrate-clob-ctf',
    title: 'CLOB + CTF venues',
    description:
      'Integrate order-book venues that tokenize outcomes with the Conditional Token Framework.',
    section: 'Liquidity Manager',
    body: [
      {
        type: 'p',
        text: 'CLOB + CTF is the richest prediction-market shape Opfico supports: a central book for price discovery and Conditional Token Framework rails for outcome inventory (split collateral into outcome tokens, merge sets back, redeem winners after resolution). This matches hybrid designs used by modern on-chain prediction markets — off-chain or operator-assisted matching with tokenized settlement.',
      },
      { type: 'h2', text: 'Domain model' },
      {
        type: 'table',
        headers: ['Concept', 'Opfico field', 'Notes'],
        rows: [
          ['Market', 'marketId', 'Tradeable question / event market'],
          ['Condition', 'conditionId', 'CTF condition tying outcomes together'],
          ['Outcome', 'outcomes[].id / tokenId', 'Yes/No or multi-outcome tokens'],
          ['Collateral', 'currency / collateral asset', 'Usually a stablecoin unit'],
          ['Book', 'bids / asks', 'Quoted on outcome tokens or market+outcome'],
          ['Inventory ops', 'token-split / token-redeem', 'Mint, recombine, redeem'],
        ],
      },
      { type: 'h2', text: 'Why CTF endpoints are mandatory here' },
      {
        type: 'p',
        text: 'Provisioners often need to invent or retire complete sets to quote both sides. Without split/merge/redeem, Opfico cannot safely manage inventory around resolution or fund two-sided commitments. Map Token split / merge and Token redeem to your CTF adapter (on-chain contract calls, relayer, or custody API) and return txId + status.',
      },
      {
        type: 'code',
        title: 'Split request args',
        text: `{
  "conditionId": "cond_01",
  "amount": "100",
  "collateral": "USDC"
}`,
      },
      {
        type: 'code',
        title: 'Outcomes response (standards)',
        text: `{
  "marketId": "mkt_elec",
  "conditionId": "cond_01",
  "outcomes": [
    { "id": "yes", "tokenId": "tok_yes" },
    { "id": "no", "tokenId": "tok_no" }
  ]
}`,
      },
      { type: 'h2', text: 'Negative-risk / multi-outcome markets' },
      {
        type: 'p',
        text: 'If your venue links mutually exclusive outcomes (neg-risk style), declare product type in Venue profile (for example categorical + neg_risk) and ensure Orders accept the correct outcomeId / tokenId. Opfico does not invent conversion paths — expose them via your adapter if makers need No↔Yes conversions across a set, and surface resulting balance changes on Positions and Balances.',
      },
      { type: 'h2', text: 'Resolution path' },
      {
        type: 'steps',
        items: [
          {
            title: 'Market closes',
            text: 'Catalog status moves to closed / awaiting_resolution; books may cancel resting orders.',
          },
          {
            title: 'Oracle / resolution',
            text: 'Market resolution returns outcome, resolvedAt, status (including dispute states).',
          },
          {
            title: 'Redeem',
            text: 'Winning tokens redeem to collateral via Token redeem; payout appears in balances.',
          },
          {
            title: 'Reconcile',
            text: 'Blotter and ledger checkpoint must reflect final inventory and cash.',
          },
        ],
      },
      { type: 'h2', text: 'Auth & signing' },
      {
        type: 'p',
        text: 'Expect Custom or API Key operator auth, Provisioner bind for makers, and often an additional signature on order and CTF transactions. Keep EIP-712 / wallet signing inside the venue adapter. Opfico’s Interface tests validate the semantic envelope; your adapter validates cryptographic acceptance by the exchange or chain.',
      },
      { type: 'h2', text: 'Liquidity commitments' },
      {
        type: 'p',
        text: 'Two-sided CLOB+CTF makers should map Liquidity commitments with side=both when they maintain inventories via complete sets. maxSpread helps Opfico decide whether a commitment meets Manager demand. Pair this with Demand / RFQ accept if you also stream dealer quotes.',
      },
      { type: 'h2', text: 'Integration checklist' },
      {
        type: 'ol',
        items: [
          'Exchange type = CLOB + CTF; Auth verified in sandbox.',
          'Catalog + Outcomes must return conditionId and tokenIds used by the book.',
          'Prove split → quote both outcomes → merge round-trip in sandbox.',
          'Place orders on tokenized outcomes; verify fills update positions per tokenId.',
          'Simulate resolution + redeem; confirm rewards/incentives if applicable.',
          'Kill switch must cancel open orders and optionally freeze CTF writes.',
          'Blotter/ledger reconcile after CTF ops and trades.',
        ],
      },
      {
        type: 'callout',
        title: 'Inventory invariant',
        text: 'Complete sets should conserve collateral: split(amount) creates outcome inventories that merge back to the same collateral amount (fees aside). Opfico reconciliation flags venues that break this invariant across ledger checkpoints.',
      },
    ],
  },

  {
    slug: 'manager/integrate-amm',
    title: 'AMM venues',
    description:
      'Integrate FPMM and CPMM prediction-market venues with Opfico Standards.',
    section: 'Liquidity Manager',
    body: [
      {
        type: 'p',
        text: 'Choose FPMM (fixed-product market maker) or CPMM (constant-product market maker) when prices come from a bonding curve / pool rather than a resting order book. Opfico still maps Books & quotes and Order execution — your adapter translates pool state into standards-shaped bids/asks and translates order intents into swap / add-liquidity / remove-liquidity operations.',
      },
      { type: 'h2', text: 'FPMM vs CPMM' },
      {
        type: 'table',
        headers: ['Type', 'Pricing intuition', 'Typical inventory', 'Opfico notes'],
        rows: [
          [
            'FPMM',
            'Fixed-product over outcome shares (classic prediction-market AMM)',
            'Pool outcome balances + LP shares',
            'Quotes often derived from share reserves; spreads may be implicit in price impact',
          ],
          [
            'CPMM',
            'Constant product across reserves (x·y=k style)',
            'Collateral + outcome reserves',
            'Map multi-outcome pools carefully; declare product types in Venue profile',
          ],
        ],
      },
      { type: 'h2', text: 'Mapping pool state to books & quotes' },
      {
        type: 'p',
        text: 'Routers expect bids/asks. For AMMs, synthesize a depth ladder from the curve at standard size notches (for example 100, 500, 2500 collateral units) and return those as bids/asks. Live quotes stream should push mid/bid/ask as the pool moves. Always include ts.',
      },
      {
        type: 'code',
        title: 'Synthetic book from pool (conceptual)',
        text: `for size in [100, 500, 2500]:
  buyPrice  = quoteBuy(marketId, size)
  sellPrice = quoteSell(marketId, size)
  asks.append([buyPrice, size])   # trader buys outcome
  bids.append([sellPrice, size])  # trader sells outcome`,
      },
      { type: 'h2', text: 'Order lifecycle on AMMs' },
      {
        type: 'ul',
        items: [
          'type=market — execute immediately against the curve; return filled size and effective price.',
          'type=limit — either reject unsupported, or rest as a “virtual” order your adapter monitors until pool price crosses (document behavior in Venue profile).',
          'clientOrderId remains mandatory for idempotent swaps.',
          'Partial fills are allowed when pool liquidity is thin; reflect filledSize on Order status.',
        ],
      },
      { type: 'h2', text: 'Liquidity commitments' },
      {
        type: 'p',
        text: 'For AMMs, Liquidity commitments usually mean adding/removing pool liquidity rather than posting two-sided CLOB quotes. Map side to the pool action your venue supports (both is common for LP deposits). notional should reflect collateral contributed. Demand / RFQ accept can still be used if you run a hybrid dealer desk beside the pool.',
      },
      { type: 'h2', text: 'Conditional tokens' },
      {
        type: 'p',
        text: 'Many FPMM deployments sit on top of CTF-style outcome tokens. If so, follow CLOB + CTF inventory rules and keep split/merge/redeem live. If your AMM uses an internal share accounting model, still expose Token endpoints as adapters that mint/burn the logical complete set Opfico tracks.',
      },
      { type: 'h2', text: 'Risk specifics' },
      {
        type: 'ul',
        items: [
          'Price impact limits — encode max slippage in order rejects (order_rejected).',
          'Pool pause — health status and market status must flip when the AMM is halted.',
          'LP concentration — risk limits may include max pool share per provisioner.',
          'Kill switch — should freeze swaps and optionally freeze LP withdrawals per policy.',
        ],
      },
      { type: 'h2', text: 'Integration checklist' },
      {
        type: 'ol',
        items: [
          'Exchange type = FPMM or CPMM; Auth verified.',
          'Venue profile products must include amm and curve family.',
          'Implement synthetic order book + live quotes from pool state.',
          'Map order lifecycle to swap primitives with idempotency.',
          'Map liquidity commitments to add/remove liquidity.',
          'Ensure resolution/redeem path updates pool and user balances coherently.',
          'Reconcile ledger after LP and swap activity.',
        ],
      },
      {
        type: 'callout',
        title: 'Do not leave books empty',
        text: 'An AMM that only exposes a single “price” field will fail Books & quotes schema tests. Always materialize bids/asks (even if one level) so Opfico routing can compare venues uniformly.',
      },
    ],
  },

  {
    slug: 'manager/integrate-rfq',
    title: 'RFQ & custom adapters',
    description:
      'Integrate request-for-quote desks and custom venue adapters with Opfico Standards.',
    section: 'Liquidity Manager',
    body: [
      {
        type: 'p',
        text: 'Choose RFQ when liquidity is quoted bilaterally (request → quote → accept) rather than continuously matched on a public book. Choose Custom when your matching engine or custody stack does not fit CLOB/AMM labels — you will still implement the same semantic groups behind an adapter.',
      },
      { type: 'h2', text: 'RFQ flow under Opfico' },
      {
        type: 'steps',
        items: [
          {
            title: 'Demand arrives',
            text: 'Liquidity Manager routes a demand request to eligible provisioners / the venue RFQ endpoint.',
          },
          {
            title: 'Quote',
            text: 'Venue or dealer responds via Demand / RFQ accept with bid/ask/size (quote object).',
          },
          {
            title: 'Accept & execute',
            text: 'Opfico confirms; Order lifecycle or a venue-specific accept finalizes the trade.',
          },
          {
            title: 'Report & reconcile',
            text: 'Fills, settlement, blotter, and ledger catch up as source of truth.',
          },
        ],
      },
      {
        type: 'code',
        title: 'RFQ accept body args',
        text: `{
  "requestId": "rfq_01",
  "marketId": "mkt_elec",
  "side": "buy",
  "size": "250",
  "price": "0.52"
}`,
      },
      { type: 'h2', text: 'Books & quotes for RFQ desks' },
      {
        type: 'p',
        text: 'Even RFQ venues should expose Books & quotes. Indicative two-way markets (indicative bids/asks) keep Opfico routing comparable across venue types. If you only quote on request, return sparse books and push firm quotes through the quotes stream when a dealer is online.',
      },
      { type: 'h2', text: 'Custom adapters' },
      {
        type: 'p',
        text: 'Custom means Opfico talks to your adapter protocol (adapter://…, private gRPC, etc.). The adapter must still speak Opfico semantics on the Manager side: same capability groups, args, and response fields. Internally you may call multiple venue systems (catalog service, risk engine, chain relayer).',
      },
      {
        type: 'ul',
        items: [
          'Keep one marketId namespace across all internal systems.',
          'Normalize timestamps to ISO-8601 UTC.',
          'Translate venue errors into Opfico error codes.',
          'Prefer making the adapter return standards-shaped JSON so transforms stay empty.',
          'Version the adapter; include version in Venue profile or health capabilities.',
        ],
      },
      { type: 'h2', text: 'When to use transforms vs adapter reshaping' },
      {
        type: 'table',
        headers: ['Approach', 'Use when', 'Trade-off'],
        rows: [
          [
            'Interface transforms',
            'Field renames / light nesting differences',
            'Fastest to map; limited for deep structural changes',
          ],
          [
            'Adapter reshaping',
            'AMM→book synthesis, multi-service fan-in, signing',
            'More engineering; cleaner long-term contract',
          ],
        ],
      },
      { type: 'h2', text: 'Auth for dealers' },
      {
        type: 'p',
        text: 'RFQ desks often issue per-dealer API keys with liquidity:write and orders:write but without funding:write. Map those scopes in Provisioner bind. Custom signed headers are common — see Authentication.',
      },
      { type: 'h2', text: 'Integration checklist' },
      {
        type: 'ol',
        items: [
          'Exchange type = RFQ or Custom; document adapter base target in Stack.',
          'Implement Demand / RFQ accept as a first-class path; prove quote object schema.',
          'Provide indicative books/quotes for routing comparability.',
          'Ensure accept path emits fills + settlement like any other venue.',
          'Wire kill switch to cancel open RFQs and working accepts.',
          'Reconcile blotter after each accepted quote.',
        ],
      },
      {
        type: 'callout',
        title: 'Related guides',
        text: 'Opfico Standards for the full group list, Endpoints & transforms for schemas, Authentication for bind/scopes, FIX venues when the dealer speaks FIX, and CLOB / CLOB+CTF / AMM guides when your custom adapter fronts one of those engines.',
      },
    ],
  },

  {
    slug: 'manager/integrate-fix',
    title: 'FIX venues',
    description:
      'Connect institutional FIX 4.2 / 4.4 / FIXT gateways to Opfico Standards without rewriting to REST.',
    section: 'Liquidity Manager',
    body: [
      {
        type: 'p',
        text: 'FIX is a first-class Interface protocol in Router Configuration → Stack. Use it when your exchange or prime/liquidity gateway already provides FIX market data and order entry. Opfico keeps the same capability groups and result schemas; you map session targets and MsgTypes instead of HTTP paths.',
      },
      {
        type: 'callout',
        title: 'Stack vs exchange type',
        text: 'FIX is a transport (Stack). Your Exchange type remains CLOB, CLOB + CTF, FPMM, CPMM, RFQ, or Custom. Example: a CLOB + CTF venue can still choose FIX for books/orders and REST or Custom for CTF split/redeem.',
      },
      { type: 'h2', text: 'When to choose FIX' },
      {
        type: 'ul',
        items: [
          'You already run a FIX acceptor/initiator for makers or institutions.',
          'Drop-copy ExecutionReports are the system of record for fills.',
          'Market data is distributed as MsgType W/X rather than JSON websockets.',
          'You need session-level recoverability (sequence numbers, resend) for production routing.',
        ],
      },
      { type: 'h2', text: 'Router Configuration path' },
      {
        type: 'steps',
        items: [
          {
            title: 'Exchange',
            text: 'Select the matching venue type (usually CLOB or CLOB + CTF; RFQ if quote-driven over FIX).',
          },
          {
            title: 'Stack',
            text: 'Set Interface protocol to FIX. Language can be whatever hosts your FIX engine (Java, C++, Go, etc.).',
          },
          {
            title: 'Auth',
            text: 'Map Logon credentials (Username/Password, SSL, CompIDs) via API Key or Custom signed/session auth. CompIDs are part of the session identity.',
          },
          {
            title: 'Interface',
            text: 'Map each capability target as fix:// or fixs:// URLs with BeginString and MsgType. Decode tags to JSON; transform to Opfico fields if tag names differ.',
          },
          {
            title: 'Funded tests',
            text: 'Money-moving groups still require a dedicated funded sandbox test account authenticated separately before NewOrderSingle probes run.',
          },
        ],
      },
      { type: 'h2', text: 'Target format' },
      {
        type: 'code',
        title: 'Interface target pattern',
        text: `fix://<host>:<port>?BeginString=FIX.4.4&SenderCompID=<OPFICO>&TargetCompID=<EXCHANGE>&MsgType=<type>
fixs://<host>:<port>?BeginString=FIXT.1.1&MsgType=A   (TLS session / health)`,
      },
      {
        type: 'p',
        text: 'Full MsgType matrix and tag mapping live in Capabilities & stack exposure → FIX. Use that page as the wire-level checklist while mapping Interface.',
      },
      { type: 'h2', text: 'Hybrid FIX deployments' },
      {
        type: 'table',
        headers: ['Plane', 'Typical stack', 'Examples'],
        rows: [
          ['Session / health', 'FIX', 'Logon, Heartbeat, Logout'],
          ['Books & quotes', 'FIX', 'MarketDataRequest, Snapshot, Incremental'],
          ['Orders & fills', 'FIX', 'NewOrderSingle, Cancel/Replace, ExecutionReport'],
          ['Catalog / outcomes', 'REST or FIX SecurityList', 'If SecurityList lacks outcome tokens, map Outcomes over REST'],
          ['CTF / funding / incentives', 'REST, gRPC, or Custom', 'Not covered by classic FIX — companion surface required'],
          ['Webhooks to Opfico', 'HTTPS callbacks', 'Register beside FIX drop copy if you also push HTTP events'],
        ],
      },
      { type: 'h2', text: 'Transforms for FIX dictionaries' },
      {
        type: 'p',
        text: 'After the engine decodes a message to JSON (tag names or symbolic names), use Interface transforms exactly like any other frozen API: map OrderID→orderId, Symbol→marketId, LastPx→price, etc. OrdStatus enumerations may need an adapter enum map (0→open, 1→partial, 2→filled) if you cannot return Opfico status strings natively.',
      },
      { type: 'h2', text: 'Integration checklist' },
      {
        type: 'ol',
        items: [
          'Stack protocol = FIX; sandbox CompIDs and ports documented.',
          'Prove Logon + Heartbeat before mapping trading MsgTypes.',
          'Map MarketData snapshot + incremental to Books & quotes.',
          'Map NewOrderSingle / cancel / status with ClOrdID idempotency.',
          'Wire ExecutionReport drop copy into Fills and Realtime events.',
          'Map OrderMassCancelRequest to Kill switch.',
          'Attach REST/Custom companions for CTF, funding, and incentives if needed.',
          'Authenticate funded test account before execution tests; then Establish connection.',
        ],
      },
      {
        type: 'callout',
        title: 'Related',
        text: 'Capabilities & stack exposure for the full FIX MsgType table; Opfico Standards for funded test accounts; CLOB / CLOB + CTF guides for venue behavior on top of FIX.',
      },
    ],
  },
];
