import type { DocPage } from './types';

/**
 * Capabilities every venue must possess, how to expose them per stack,
 * canonical result shapes, and Router Config transforms for immutable APIs.
 */
export const STACK_CONTRACT_PAGE: DocPage = {
  slug: 'manager/stack-contract',
  title: 'Capabilities & stack exposure',
  description:
    'What your exchange must be able to do, how to expose each endpoint per stack, what results must look like, and how to use Router transforms when your API cannot change.',
  section: 'Liquidity Manager',
  body: [
    {
      type: 'p',
      text: 'Opfico is stack-agnostic: REST, GraphQL, gRPC, FIX, WebSocket, JSON-RPC, smart contracts, SDKs, message queues, and proprietary protocols all connect through the same semantic contract. This guide lists every capability your exchange must possess, how each capability is exposed on every supported stack, the exact result shapes Opfico validates, and how Router Configuration → Interface transforms let you comply without rewriting a frozen backend.',
    },
    {
      type: 'callout',
      title: 'Semantic contract vs transport',
      text: 'Stack choice only changes how you address operations (URL, GraphQL field, gRPC method, socket channel, FIX MsgType/session, JSON-RPC method, contract call, SDK entrypoint, queue topic, adapter path). It does not change required arguments, required result fields, or capability groups. If two venues speak different transports but return the same semantic JSON after transforms, Opfico treats them equivalently.',
    },
    {
      type: 'table',
      headers: ['Stack', 'Typical target shape', 'Best fit'],
      rows: [
        ['REST API', 'https://api…/v1/…', 'Most HTTP JSON venues'],
        ['GraphQL', 'https://api…/graphql#Operation', 'Single schema with queries/mutations'],
        ['gRPC', 'host:443/package.Service/Method', 'Low-latency typed services'],
        ['FIX Protocol', 'fix://host:port?MsgType=D', 'Institutional order entry / drop copy'],
        ['WebSocket', 'wss://api…/stream', 'Realtime quotes and events'],
        ['JSON-RPC', 'https://api…/rpc', 'method + params envelopes'],
        ['Smart Contract', 'chain://network/0x…#fn', 'On-chain CLOB / CTF / AMM'],
        ['SDK / Library', 'sdk://@pkg#orders.create', 'Official client wraps signing & transport'],
        ['Message Queue', 'kafka://topic or nats://…', 'Async fills, blotter, risk fan-out'],
        ['Custom Protocol', 'adapter://…', 'Proprietary binary/text bridges'],
      ],
    },

    { type: 'h2', text: '1. Capabilities your exchange must possess' },
    {
      type: 'p',
      text: 'Capabilities are behavioral requirements — what the venue can do — not merely “an HTTP route exists.” Every capability below maps to one Interface group and one or more endpoints. Your Health & capabilities response should declare the subset you support; missing critical capabilities block Establish connection.',
    },
    {
      type: 'table',
      headers: ['Capability', 'Exchange must be able to…', 'Interface group', 'Endpoints'],
      rows: [
        [
          'Identify',
          'Publish venue id, name, fees, product types, and environment',
          'Venue identity',
          'Venue profile',
        ],
        [
          'Announce health',
          'Report uptime/maintenance and declare supported Opfico capabilities',
          'Venue identity',
          'Health & capabilities',
        ],
        [
          'Bind provisioners',
          'Link Liquidity Protocol provisioner identities to venue API keys/accounts',
          'Provisioner auth',
          'Provisioner key bind',
        ],
        [
          'Publish scopes',
          'Return granted permissions and expiry for a bound provisioner',
          'Provisioner auth',
          'Auth scopes',
        ],
        [
          'Refresh sessions',
          'Rotate short-lived access tokens without re-collecting secrets',
          'Provisioner auth',
          'Session refresh',
        ],
        [
          'List markets',
          'Enumerate tradeable prediction markets with stable ids and status',
          'Market catalog',
          'Markets catalog',
        ],
        [
          'Describe outcomes',
          'Return outcome legs, token/share ids, and condition metadata',
          'Market catalog',
          'Outcomes & conditions',
        ],
        [
          'Snapshot books',
          'Return depth (or synthetic AMM depth) for routing decisions',
          'Books & quotes',
          'Order book snapshot',
        ],
        [
          'Stream quotes',
          'Push live bid/ask (or top-of-book) updates continuously',
          'Books & quotes',
          'Live quotes stream',
        ],
        [
          'Deliver events',
          'Push fills, cancels, risk, and market-state changes to Opfico',
          'Realtime events',
          'Event webhooks · State event stream',
        ],
        [
          'Execute orders',
          'Accept place/amend/cancel intents from Opfico with idempotency',
          'Order execution',
          'Order lifecycle',
        ],
        [
          'Report order state',
          'Return working/filled/rejected status and filled size',
          'Order execution',
          'Order status',
        ],
        [
          'Report fills',
          'Provide execution reports for trades done through Opfico',
          'Fills & positions',
          'Fills / executions',
        ],
        [
          'Report positions',
          'Expose open exposure by market/outcome for each provisioner',
          'Fills & positions',
          'Open positions',
        ],
        [
          'Show collateral',
          'Expose available vs locked balances in settlement currency',
          'Capital & collateral',
          'Balances & collateral',
        ],
        [
          'Move capital',
          'Deposit and withdraw (or custody transfer) with idempotency',
          'Capital & collateral',
          'Deposit & withdraw',
        ],
        [
          'Commit liquidity',
          'Accept maker/LP commitments Opfico can route demand against',
          'Liquidity & demand',
          'Liquidity commitments',
        ],
        [
          'Answer demand / RFQ',
          'Quote or accept Manager-routed demand requests',
          'Liquidity & demand',
          'Demand / RFQ accept',
        ],
        [
          'Operate inventory tokens',
          'Split/merge complete sets and redeem winners (or equivalent adapter)',
          'Conditional tokens',
          'Token split / merge · Token redeem',
        ],
        [
          'Resolve markets',
          'Publish outcome, dispute, and finalization state',
          'Resolution & settle',
          'Market resolution',
        ],
        [
          'Settle trades',
          'Report clearing/settlement status for executed trades',
          'Resolution & settle',
          'Trade settlement',
        ],
        [
          'Accrue rewards',
          'Track escrow credits and revenue-share balances',
          'Incentives',
          'Rewards accrual',
        ],
        [
          'Pull revenue share',
          'Instruct scheduled non-custodial pulls from operator revenue rails',
          'Incentives',
          'Revenue share pull',
        ],
        [
          'Pay incentives',
          'Instruct provisioner payouts (Opfico never custodians)',
          'Incentives',
          'Provisioner payout',
        ],
        [
          'Enforce risk',
          'Publish notional/position/rate limits Opfico must honor',
          'Risk controls',
          'Risk limits',
        ],
        [
          'Halt safely',
          'Cancel-all / freeze routing for provisioner, market, or venue',
          'Risk controls',
          'Kill switch',
        ],
        [
          'Sync blotter',
          'Provide cursorized canonical trade history for reconciliation',
          'Reconciliation',
          'Trade blotter sync',
        ],
        [
          'Checkpoint ledger',
          'Provide as-of balances and positions as source of truth',
          'Reconciliation',
          'Ledger checkpoint',
        ],
      ],
    },
    {
      type: 'callout',
      title: 'Declared capabilities array',
      text: 'Health & capabilities should return a capabilities string array such as: orders, books, quotes, stream, webhooks, funding, liquidity, rfq, ctf, rewards, risk, blotter, ledger. Opfico uses this to soft-warn when a mapped endpoint is absent from the declaration.',
    },
    {
      type: 'callout',
      title: 'Funded test account for money-moving capabilities',
      text: 'Execute orders, fills/positions, capital, liquidity/RFQ, CTF, and incentives require a dedicated sandbox test account authenticated separately in Interface with at least 100 USDC deposited. Operator Auth alone does not unlock those Tests. See Opfico Standards → Funded test account.',
    },

    { type: 'h2', text: '2. Stack-agnostic exposure rules' },
    {
      type: 'p',
      text: 'In Router Configuration → Stack you declare a primary interface technology. Interface mapping still accepts mixed targets (for example FIX for orders + REST for catalog, or smart-contract CTF + WebSocket quotes) because prediction-market venues commonly split control and streaming planes. Follow these rules for every mapped target:',
    },
    {
      type: 'ul',
      items: [
        'One semantic operation per mapped endpoint id (do not overload Markets catalog to also place orders).',
        'Arguments keep the same names (marketId, clientOrderId, …) regardless of stack; only where they appear changes (query vs GraphQL variable vs protobuf field vs FIX tag).',
        'Results are always evaluated as a JSON object (or JSON-equivalent) after transport decoding — including FIX tag dictionaries decoded to JSON before schema checks / transforms.',
        'Timestamps are ISO-8601 UTC strings; monetary/size fields are decimal strings when precision matters.',
        'Errors must be distinguishable as auth_failed, rate_limited, insufficient_collateral, order_rejected, market_closed, or idempotency_conflict when applicable.',
        'Idempotency: orders use clientOrderId (FIX ClOrdID); funding uses Idempotency-Key (header or equivalent metadata).',
      ],
    },

    { type: 'h2', text: '3. How to expose endpoints per stack' },
    {
      type: 'p',
      text: 'Below, “target” is what you paste into the Interface URL/target field. Arguments listed in Endpoints & transforms still apply; this section shows transport packaging.',
    },

    { type: 'h3', text: 'REST (HTTP JSON)' },
    {
      type: 'p',
      text: 'Canonical stack for most venues. Use HTTPS in production. Path placeholders use {arg} (for example /v1/orders/{orderId}).',
    },
    {
      type: 'table',
      headers: ['Concern', 'How to expose'],
      rows: [
        ['Target', 'Full URL, e.g. https://api.exchange.com/v1/markets'],
        ['Method', 'GET / POST / PUT / PATCH / DELETE as declared per endpoint'],
        ['Path args', 'Substitute into URL template before call'],
        ['Query args', 'Append as ?marketId=…&depth=20'],
        ['Body args', 'JSON object for POST/PUT/PATCH'],
        ['Header args', 'HTTP headers (Idempotency-Key, signing headers)'],
        ['Success result', 'HTTP 2xx + JSON body containing required fields'],
        ['Stream endpoints', 'Prefer WSS URLs even if primary stack is REST'],
      ],
    },
    {
      type: 'code',
      title: 'REST — Order lifecycle',
      text: `POST https://api.exchange.com/v1/orders
Content-Type: application/json
Idempotency-Key: cli_ord_01

{
  "marketId": "mkt_elec",
  "outcomeId": "yes",
  "side": "buy",
  "price": "0.55",
  "size": "100",
  "type": "limit",
  "clientOrderId": "cli_ord_01"
}`,
    },

    { type: 'h3', text: 'GraphQL' },
    {
      type: 'p',
      text: 'Map each Opfico endpoint to one query or mutation. The Interface target is usually the single GraphQL HTTP endpoint; document the operation name in the target or as a convention in your adapter notes (for example https://api.exchange.com/graphql#Markets).',
    },
    {
      type: 'table',
      headers: ['Concern', 'How to expose'],
      rows: [
        ['Target', 'https://api.exchange.com/graphql (optionally #OperationName)'],
        ['Reads', 'query — markets, orderbook, balances, blotter, …'],
        ['Writes', 'mutation — placeOrder, bindProvisioner, splitTokens, …'],
        ['Args', 'GraphQL variables mirroring Opfico argument keys'],
        ['Result', 'data.<field> object must contain required Opfico fields (or transform from it)'],
        ['Streams', 'Use subscriptions over WebSocket; map Live quotes / State stream separately'],
      ],
    },
    {
      type: 'code',
      title: 'GraphQL — Markets catalog',
      text: `query Markets($status: String, $limit: Int) {
  markets(status: $status, limit: $limit) {
    markets { id title status }
    updatedAt
  }
}

# After decode, Opfico expects the selected field to yield:
# { "markets": [...], "updatedAt": "..." }
# If your field is named exchangeMarkets, use a transform:
# markets → exchangeMarkets.items
# updatedAt → exchangeMarkets.syncedAt`,
    },

    { type: 'h3', text: 'gRPC (Protobuf)' },
    {
      type: 'p',
      text: 'Expose a service per domain or a unified Opfico-facing service. Interface targets look like host:port/package.Service/Method.',
    },
    {
      type: 'table',
      headers: ['Concern', 'How to expose'],
      rows: [
        ['Target', 'api.exchange.com:443/opfico.v1.Markets/List'],
        ['Args', 'Protobuf request message fields named like Opfico args (snake_case ok → transform)'],
        ['Result', 'Response message JSON-mapped (proto3 JSON mapping) must include required fields'],
        ['Streaming', 'Server-streaming RPCs for quotes/events; map those endpoints to stream methods'],
        ['Errors', 'gRPC status codes + rich error details carrying Opfico error codes'],
      ],
    },
    {
      type: 'code',
      title: 'gRPC — illustrative service map',
      text: `opfico.v1.Venue/GetProfile          → Venue profile
opfico.v1.Venue/Health              → Health & capabilities
opfico.v1.Auth/BindProvisioner      → Provisioner key bind
opfico.v1.Markets/List              → Markets catalog
opfico.v1.Markets/GetOutcomes       → Outcomes & conditions
opfico.v1.Books/GetSnapshot         → Order book snapshot
opfico.v1.Books/SubscribeQuotes     → Live quotes stream (server stream)
opfico.v1.Orders/Submit             → Order lifecycle
opfico.v1.Orders/Get                → Order status
opfico.v1.Risk/Kill                 → Kill switch
opfico.v1.Reconcile/GetBlotter      → Trade blotter sync
opfico.v1.Reconcile/GetLedger       → Ledger checkpoint`,
    },

    { type: 'h3', text: 'WebSocket' },
    {
      type: 'p',
      text: 'Use WebSocket as primary stack only if most operations are message-oriented. More commonly, WebSocket is the streaming plane while REST/gRPC handle control. Opfico still needs request/response semantics for non-stream endpoints — either via request-id correlated messages or by mapping those endpoints to HTTP/gRPC targets.',
    },
    {
      type: 'table',
      headers: ['Concern', 'How to expose'],
      rows: [
        ['Target', 'wss://api.exchange.com/v1/stream or channel-specific WSS URL'],
        ['Subscribe args', 'Sent in subscribe payload (channels, marketIds, provisionerId)'],
        ['Quotes result', 'Each tick JSON must include marketId, bid, ask, ts (or transform)'],
        ['State stream', 'Envelope with type + payload; register topics on subscribe ack'],
        ['Auth', 'Connection-time token or first-message auth; align with Provisioner sessions'],
      ],
    },
    {
      type: 'code',
      title: 'WebSocket — subscribe quotes',
      text: `→ { "op": "subscribe", "channel": "quotes", "marketIds": ["mkt_elec"] }
← { "marketId": "mkt_elec", "bid": "0.54", "ask": "0.56", "ts": "2026-07-25T08:00:00Z" }`,
    },

    { type: 'h3', text: 'FIX (Financial Information eXchange)' },
    {
      type: 'p',
      text: 'Choose FIX when your venue (or institutional gateway) already speaks FIX 4.2, 4.4, or FIXT 1.1 for market data and order entry. Opfico maps each Interface endpoint to a session target + MsgType (and optional routing tags). Decoded FIX messages are normalized to JSON for schema tests and transforms — you do not need to rewrite the venue in REST.',
    },
    {
      type: 'table',
      headers: ['Concern', 'How to expose'],
      rows: [
        [
          'Target',
          'fix://host:port?BeginString=FIX.4.4&SenderCompID=OPFICO&TargetCompID=EXCHANGE&MsgType=D',
        ],
        [
          'Session',
          'Logon (A) / Logout (5) / Heartbeat (0) managed by the Opfico FIX engine or your adapter; map Health to session state',
        ],
        [
          'Args',
          'Opfico argument keys map to FIX tags (marketId→Symbol/SecurityID, clientOrderId→ClOrdID, side→Side, price→Price, size→OrderQty)',
        ],
        [
          'Result',
          'ExecutionReport / MarketDataSnapshot / etc. decoded to JSON; transform tags or nested dict keys to Opfico fields if needed',
        ],
        [
          'Streams',
          'Market data incremental refresh and ExecutionReport drops map to Live quotes and Realtime events',
        ],
        [
          'Auth',
          'Username/Password on Logon, SSL/TLS, or session-level certificates — align with Router → Auth Custom or API Key as documented by the venue',
        ],
      ],
    },
    {
      type: 'code',
      title: 'FIX target examples (Interface mapping)',
      text: `fix://fix.exchange.com:9876?BeginString=FIX.4.4&MsgType=V     → Order book / MD request
fix://fix.exchange.com:9876?BeginString=FIX.4.4&MsgType=D     → Order lifecycle (NewOrderSingle)
fix://fix.exchange.com:9876?BeginString=FIX.4.4&MsgType=F     → Order cancel
fix://fix.exchange.com:9876?BeginString=FIX.4.4&MsgType=H     → Order status (OrderStatusRequest)
fix://fix.exchange.com:9876?BeginString=FIX.4.4&MsgType=8     → Fills stream (ExecutionReport drop copy)
fixs://fix.exchange.com:9878?BeginString=FIXT.1.1&MsgType=A   → Session / health (Logon probe)`,
    },
    {
      type: 'table',
      headers: ['Opfico endpoint', 'Typical FIX MsgType', 'Key tags (illustrative)'],
      rows: [
        ['Health & capabilities', 'Logon (A) / Heartbeat (0)', 'HeartBtInt, Username, Password'],
        ['Markets catalog', 'SecurityListRequest (x) / SecurityList (y)', 'SecurityReqID, Symbol, SecurityType'],
        ['Outcomes & conditions', 'SecurityDefinitionRequest (c)', 'SecurityID, NoLegs / custom tags'],
        [
          'Order book snapshot',
          'MarketDataRequest (V) → MarketDataSnapshotFullRefresh (W)',
          'MDReqID, Symbol, NoMDEntries',
        ],
        [
          'Live quotes stream',
          'MarketDataIncrementalRefresh (X)',
          'MDEntryType, MDEntryPx, MDEntrySize',
        ],
        ['Order lifecycle', 'NewOrderSingle (D) / OrderCancelReplace (G)', 'ClOrdID, Symbol, Side, Price, OrderQty'],
        ['Order status', 'OrderStatusRequest (H) → ExecutionReport (8)', 'OrdStatus, CumQty, LeavesQty'],
        ['Fills / executions', 'ExecutionReport (8) drop copy', 'ExecID, LastPx, LastQty, ExecType'],
        ['Open positions', 'RequestForPositions (AN) / custom', 'PosMaintRptID, venue custom tags'],
        ['Balances & collateral', 'CollateralInquiry (BB) / custom', 'Account, Currency, Quantity'],
        ['Kill switch', 'OrderMassCancelRequest (q)', 'MassCancelRequestType, Account'],
        ['Trade blotter sync', 'TradeCaptureReportRequest (ad)', 'TradeRequestID, TrdMatchID'],
      ],
    },
    {
      type: 'callout',
      title: 'FIX + prediction-market extensions',
      text: 'Standard FIX does not define CTF split/merge/redeem. Map Conditional tokens, Demand/RFQ, and some capital rails to venue-specific MsgTypes, a companion REST/gRPC surface, or a Custom adapter beside the FIX session. Books, orders, fills, and risk cancel-all usually stay pure FIX.',
    },
    {
      type: 'code',
      title: 'Decoded ExecutionReport → Opfico order result (after transform)',
      text: `FIX 8 (JSON-decoded):
{
  "MsgType": "8",
  "ClOrdID": "cli_ord_01",
  "OrderID": "ord_01",
  "OrdStatus": "0",
  "Side": "1",
  "OrderQty": "100",
  "Symbol": "mkt_elec"
}

Transform example:
orderId  → OrderID
status   → OrdStatus   (map 0→open in adapter if needed)
side     → Side
size     → OrderQty
marketId → Symbol`,
    },

    { type: 'h3', text: 'JSON-RPC' },
    {
      type: 'p',
      text: 'Use JSON-RPC 2.0 when your venue exposes method/params/id envelopes over HTTP or WebSocket. Map each Opfico endpoint to a method name; arguments become params; the result object must contain Opfico required fields (or transform from it).',
    },
    {
      type: 'code',
      title: 'JSON-RPC — order lifecycle',
      text: `POST https://api.exchange.com/rpc
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "orders.place",
  "params": {
    "marketId": "mkt_elec",
    "outcomeId": "yes",
    "side": "buy",
    "price": "0.55",
    "size": "100",
    "type": "limit",
    "clientOrderId": "cli_ord_01"
  }
}`,
    },

    { type: 'h3', text: 'Smart Contract (on-chain)' },
    {
      type: 'p',
      text: 'Use when primary execution or inventory lives in on-chain contracts (CTF, exchange, AMM pool). Interface targets point at chain + address + function. A relayer or wallet signer usually sits behind the mapping; Opfico still expects standards-shaped JSON receipts after the call.',
    },
    {
      type: 'table',
      headers: ['Concern', 'How to expose'],
      rows: [
        ['Target', 'chain://polygon/0xExchange…#placeOrder or chain://…/ConditionalTokens#splitPosition'],
        ['Args', 'ABI-aligned params named like Opfico args where possible'],
        ['Result', 'tx hash + decoded status/fields → orderId/txId/status schemas'],
        ['Companion', 'Often pair with REST/Indexer for catalog, books, and blotter'],
      ],
    },

    { type: 'h3', text: 'SDK / Library' },
    {
      type: 'p',
      text: 'Use when the exchange ships an official client that already handles signing, retries, and transport. Map Interface targets to SDK entrypoints; your adapter process loads the library and returns Opfico-shaped results.',
    },
    {
      type: 'code',
      title: 'SDK target examples',
      text: `sdk://@acme/clob-client#markets.list
sdk://@acme/clob-client#orders.create
sdk://@acme/clob-client#ctf.split
sdk://@acme/python-sdk#risk.kill`,
    },

    { type: 'h3', text: 'Message Queue' },
    {
      type: 'p',
      text: 'Use queues for async planes (fills, blotter, risk, market events). Control-plane endpoints (place order, bind provisioner) usually still need REST/gRPC/FIX/SDK. Map Live quotes, State stream, Fills, and Blotter to topics/subjects with standards-shaped message bodies.',
    },
    {
      type: 'table',
      headers: ['Concern', 'How to expose'],
      rows: [
        ['Target', 'kafka://fills.v1?group=opfico or nats://opfico.events.fills'],
        ['Args', 'Filter headers / partition keys (provisionerId, marketId, since)'],
        ['Result', 'Each message JSON must satisfy the endpoint schema (or transform)'],
        ['Ordering', 'Prefer key-by marketId or provisionerId for reconciliation'],
      ],
    },

    { type: 'h3', text: 'Custom Protocol' },
    {
      type: 'p',
      text: 'Use for proprietary binary/text protocols or multi-service facades that are not covered above. Targets use an adapter URI scheme or private base path.',
    },
    {
      type: 'table',
      headers: ['Concern', 'How to expose'],
      rows: [
        ['Target', 'adapter://exchange/markets or https://bridge.internal/opfico/markets'],
        ['Args', 'Pass-through JSON matching Opfico argument keys whenever possible'],
        ['Result', 'Prefer returning standards-shaped JSON so transforms stay empty'],
        ['Duty of adapter', 'Signing, CTF chain calls, AMM→book synthesis, error normalization'],
      ],
    },
    {
      type: 'code',
      title: 'Custom target examples',
      text: `adapter://acme/venue/profile
adapter://acme/orders/submit
adapter://acme/ctf/split
adapter://acme/stream/quotes`,
    },

    { type: 'h2', text: '4. Per-endpoint exposure matrix (all stacks)' },
    {
      type: 'p',
      text: 'Use this as the checklist while mapping Interface. “Primary verb” is the semantic action; stack columns show the typical packaging.',
    },
    {
      type: 'table',
      headers: ['Endpoint', 'REST', 'GraphQL', 'gRPC', 'WebSocket / stream'],
      rows: [
        [
          'Venue profile',
          'GET /venue',
          'query venue',
          'Venue/GetProfile',
          'req/res message venue.profile',
        ],
        [
          'Health & capabilities',
          'GET /health',
          'query health',
          'Venue/Health',
          'req/res health',
        ],
        [
          'Provisioner key bind',
          'POST /auth/bind',
          'mutation bindProvisioner',
          'Auth/BindProvisioner',
          'req/res auth.bind',
        ],
        [
          'Auth scopes',
          'GET /auth/scopes',
          'query authScopes',
          'Auth/GetScopes',
          'req/res auth.scopes',
        ],
        [
          'Session refresh',
          'POST /auth/refresh',
          'mutation refreshSession',
          'Auth/Refresh',
          'req/res auth.refresh',
        ],
        [
          'Markets catalog',
          'GET /markets',
          'query markets',
          'Markets/List',
          'req/res markets.list',
        ],
        [
          'Outcomes & conditions',
          'GET /markets/{marketId}/outcomes',
          'query outcomes',
          'Markets/GetOutcomes',
          'req/res markets.outcomes',
        ],
        [
          'Order book snapshot',
          'GET /book?marketId=',
          'query orderBook',
          'Books/GetSnapshot',
          'req/res books.snapshot',
        ],
        [
          'Live quotes stream',
          'WSS /quotes',
          'subscription quotes',
          'Books/SubscribeQuotes',
          'channel quotes',
        ],
        [
          'Event webhooks',
          'POST /webhooks',
          'mutation registerWebhook',
          'Events/RegisterWebhook',
          'n/a (HTTP callback out)',
        ],
        [
          'State event stream',
          'WSS /events',
          'subscription events',
          'Events/Subscribe',
          'channel events',
        ],
        [
          'Order lifecycle',
          'POST /orders',
          'mutation placeOrder',
          'Orders/Submit',
          'req/res orders.submit',
        ],
        [
          'Order status',
          'GET /orders/{orderId}',
          'query order',
          'Orders/Get',
          'req/res orders.get',
        ],
        [
          'Fills / executions',
          'GET /fills',
          'query fills',
          'Orders/ListFills',
          'req/res fills.list',
        ],
        [
          'Open positions',
          'GET /positions',
          'query positions',
          'Positions/List',
          'req/res positions.list',
        ],
        [
          'Balances & collateral',
          'GET /balances',
          'query balances',
          'Capital/GetBalances',
          'req/res capital.balances',
        ],
        [
          'Deposit & withdraw',
          'POST /funding',
          'mutation fund',
          'Capital/Transfer',
          'req/res capital.transfer',
        ],
        [
          'Liquidity commitments',
          'POST /liquidity',
          'mutation commitLiquidity',
          'Liquidity/Commit',
          'req/res liquidity.commit',
        ],
        [
          'Demand / RFQ accept',
          'POST /rfq',
          'mutation answerRfq',
          'Liquidity/AnswerRfq',
          'req/res rfq.answer',
        ],
        [
          'Token split / merge',
          'POST /ctf/split',
          'mutation splitTokens',
          'Ctf/Split',
          'req/res ctf.split',
        ],
        [
          'Token redeem',
          'POST /ctf/redeem',
          'mutation redeemTokens',
          'Ctf/Redeem',
          'req/res ctf.redeem',
        ],
        [
          'Market resolution',
          'GET /resolutions',
          'query resolution',
          'Lifecycle/GetResolution',
          'req/res resolution.get',
        ],
        [
          'Trade settlement',
          'GET /settlements',
          'query settlement',
          'Lifecycle/GetSettlement',
          'req/res settlement.get',
        ],
        [
          'Rewards accrual',
          'GET /rewards',
          'query rewards',
          'Incentives/GetRewards',
          'req/res rewards.get',
        ],
        [
          'Revenue share pull',
          'POST /revenue/pull',
          'mutation pullRevenueShare',
          'Incentives/PullRevenueShare',
          'req/res revenue.pull',
        ],
        [
          'Provisioner payout',
          'POST /incentives/payout',
          'mutation payoutProvisioner',
          'Incentives/Payout',
          'req/res incentives.payout',
        ],
        [
          'Risk limits',
          'GET /risk/limits',
          'query riskLimits',
          'Risk/GetLimits',
          'req/res risk.limits',
        ],
        [
          'Kill switch',
          'POST /risk/kill',
          'mutation killSwitch',
          'Risk/Kill',
          'req/res risk.kill',
        ],
        [
          'Trade blotter sync',
          'GET /blotter',
          'query blotter',
          'Reconcile/GetBlotter',
          'req/res blotter.sync',
        ],
        [
          'Ledger checkpoint',
          'GET /ledger/checkpoint',
          'query ledgerCheckpoint',
          'Reconcile/GetLedger',
          'req/res ledger.checkpoint',
        ],
      ],
    },

    { type: 'h2', text: '5. How results must look (canonical shapes)' },
    {
      type: 'p',
      text: 'After transport decoding — and after any Interface transform — Opfico requires these JSON shapes. Extra fields are allowed. Missing required fields fail Test.',
    },
    {
      type: 'code',
      title: 'Identity & auth results',
      text: `// Venue profile
{ "venueId": "ex_acme", "name": "Acme", "fees": { "makerBps": 0, "takerBps": 10 }, "products": ["binary"] }

// Health & capabilities
{ "status": "healthy", "capabilities": ["orders","books","ctf","rfq"], "ts": "2026-07-25T08:00:00Z" }

// Provisioner key bind
{ "provisionerId": "prov_01", "venueAccountId": "acct_88", "scopes": ["read","trade"], "status": "bound" }

// Auth scopes
{ "scopes": ["markets:read","orders:write"], "expiresAt": "2026-07-26T08:00:00Z" }

// Session refresh
{ "accessToken": "tok_…", "expiresAt": "2026-07-25T09:00:00Z", "status": "active" }`,
    },
    {
      type: 'code',
      title: 'Catalog, books, streams',
      text: `// Markets catalog
{ "markets": [{ "id": "mkt_elec", "title": "US election", "status": "open" }], "updatedAt": "…" }

// Outcomes & conditions
{ "marketId": "mkt_elec", "conditionId": "cond_01", "outcomes": [{ "id": "yes", "tokenId": "tok_yes" }] }

// Order book snapshot
{ "marketId": "mkt_elec", "bids": [["0.54","1200"]], "asks": [["0.56","900"]], "ts": "…" }

// Live quote tick
{ "marketId": "mkt_elec", "bid": "0.54", "ask": "0.56", "ts": "…" }

// Webhook registration
{ "subscriptionId": "wh_01", "events": ["fill","cancel","risk"], "status": "active" }

// State stream ack
{ "streamId": "st_01", "topics": ["orders","fills"], "status": "active" }`,
    },
    {
      type: 'code',
      title: 'Execution, capital, liquidity, CTF',
      text: `// Order lifecycle
{ "orderId": "ord_01", "status": "open", "side": "buy", "size": "100", "marketId": "mkt_elec" }

// Order status
{ "orderId": "ord_01", "status": "partial", "filledSize": "40", "ts": "…" }

// Fills
{ "fills": [{ "fillId": "f_01", "orderId": "ord_01", "price": "0.55", "size": "40" }], "ts": "…" }

// Positions
{ "positions": [{ "marketId": "mkt_elec", "outcomeId": "yes", "size": "40" }], "ts": "…" }

// Balances
{ "currency": "USDC", "balances": { "available": "250000", "locked": "12000" } }

// Funding
{ "transferId": "tr_01", "direction": "deposit", "amount": "10000", "status": "confirmed" }

// Liquidity commitment
{ "commitmentId": "liq_01", "marketId": "mkt_elec", "status": "active", "notional": "50000" }

// RFQ
{ "rfqId": "rfq_01", "marketId": "mkt_elec", "status": "quoted", "quote": { "bid": 0.53, "ask": 0.57, "size": "5000" } }

// CTF split / redeem
{ "txId": "ctf_01", "conditionId": "cond_01", "amount": "1000", "status": "confirmed" }
{ "txId": "red_01", "conditionId": "cond_01", "payout": "1000", "status": "confirmed" }`,
    },
    {
      type: 'code',
      title: 'Lifecycle, incentives, risk, truth',
      text: `// Resolution
{ "marketId": "mkt_elec", "outcome": "yes", "resolvedAt": "…", "status": "final" }

// Settlement
{ "settlementId": "set_01", "tradeIds": ["f_01"], "status": "settled", "settledAt": "…" }

// Rewards / revenue share (non-custodial instruct-only)
{ "accrued": "25.5", "currency": "USDC", "ts": "…" }
{ "pullId": "pull_01", "cadence": "weekly", "rail": "smart-contract", "status": "instructed", "custodial": false }
{ "payoutId": "inc_01", "amount": "25", "rail": "stablecoin", "status": "instructed", "custodial": false }

// Risk
{ "limits": { "maxNotional": "500000", "maxPosition": "50000", "maxOrdersPerSec": 20 }, "ts": "…" }
{ "actionId": "kill_01", "scope": "provisioner", "status": "executed" }

// Reconciliation
{ "trades": [{ "tradeId": "f_01", "marketId": "mkt_elec", "price": "0.55", "size": "40" }], "cursor": "c_2", "ts": "…" }
{ "checkpointId": "cp_01", "balances": { "USDC": "238000" }, "positions": [], "ts": "…" }`,
    },
    {
      type: 'callout',
      title: 'Result evaluation rule',
      text: 'Opfico checks for required top-level keys after transforms. Nested objects (fees, balances, quote, limits) must exist as objects/arrays — empty placeholders that omit required inner meaning may pass a shallow key check in demos but will fail live routing. Prefer decimal strings for prices and sizes.',
    },

    { type: 'h2', text: '6. When your stack is already built and cannot change' },
    {
      type: 'p',
      text: 'Most production venues cannot rename fields or rebuild APIs for Opfico. That is expected. Router Configuration → Interface is designed so you keep your native stack and teach Opfico how to read it.',
    },
    {
      type: 'steps',
      items: [
        {
          title: 'Map the real target',
          text: 'Paste your existing REST URL, GraphQL endpoint, gRPC method, WSS channel, FIX session target, or adapter path — not a fictional Opfico URL.',
        },
        {
          title: 'Fill real arguments',
          text: 'Use your venue’s ids in path/query/body fields. Argument keys in the form are Opfico names; values are yours (mkt_elec, etc.).',
        },
        {
          title: 'Run Test against native JSON',
          text: 'If required fields are missing, status becomes Needs transform and Transform opens with suggested source paths.',
        },
        {
          title: 'Map fields (dot-paths)',
          text: 'For each Opfico required field, enter the venue source path (for example markets ← data.items). Nested paths use dots.',
        },
        {
          title: 'Suggest / Clear / Apply & re-test',
          text: 'Use Suggest to load the demo-recommended map, edit as needed, Apply & re-test until status is Transformed or Passed.',
        },
        {
          title: 'Keep transforms on the connection',
          text: 'Transforms persist with the router connection. Production traffic uses the same maps — you do not change the venue for go-live.',
        },
      ],
    },
    { type: 'h3', text: 'What transforms can and cannot do' },
    {
      type: 'table',
      headers: ['Supported in Router transforms', 'Needs adapter (Custom stack) instead'],
      rows: [
        ['Rename fields (data → markets)', 'Fan-in multiple venue APIs into one Opfico endpoint'],
        ['Lift nested objects (wallet → balances)', 'Synthesize bids/asks ladders from AMM pool math'],
        ['Select alternate roots (result.payload → …)', 'EIP-712 / HMAC signing wrappers'],
        ['Keep extra unused venue fields', 'Flatten arbitrary arrays of pairs into [price,size] levels'],
        ['Per-endpoint maps', 'On-chain CTF calls, relayers, multi-step workflows'],
      ],
    },
    {
      type: 'code',
      title: 'Frozen REST API → transform example (order book)',
      text: `Venue returns (cannot change):
{
  "market": "mkt_elec",
  "levels": {
    "bids": [["0.54","1200"]],
    "asks": [["0.56","900"]]
  },
  "timestamp": "2026-07-25T08:00:00Z"
}

In Interface → Transform:
marketId → market
bids     → levels.bids
asks     → levels.asks
ts       → timestamp

After Apply & re-test, Opfico evaluates:
{
  "marketId": "mkt_elec",
  "bids": [["0.54","1200"]],
  "asks": [["0.56","900"]],
  "ts": "2026-07-25T08:00:00Z"
}
Status: Transformed`,
    },
    {
      type: 'code',
      title: 'Frozen GraphQL → transform example (markets)',
      text: `GraphQL data:
{
  "exchangeMarkets": {
    "items": [{ "market_id": "mkt_elec", "name": "US election", "state": "open" }],
    "syncedAt": "2026-07-25T08:00:00Z"
  }
}

Transform:
markets   → exchangeMarkets.items
updatedAt → exchangeMarkets.syncedAt

Note: if items use market_id instead of id, either
(1) add an adapter reshape for array element keys, or
(2) keep id inside items if your venue can add it without a breaking change.
Top-level transforms do not rewrite every array element field name.`,
    },
    { type: 'h3', text: 'Operator playbook for immutable stacks' },
    {
      type: 'ol',
      items: [
        'Prefer Interface transforms for renames and nesting differences — zero backend work.',
        'Add a thin Custom adapter only when you need synthesis, signing, or multi-call orchestration.',
        'Never require a venue rewrite to camelCase solely for Opfico; map snake_case with transforms.',
        'Document each transform in your runbook so rotations of staff can re-map sandbox → production.',
        'Re-run Test after any venue schema drift; failed groups invalidate Establish connection until fixed.',
        'Sandbox and production should share the same transform maps if schemas match; fork maps only when environments diverge.',
      ],
    },
    {
      type: 'callout',
      title: 'Demo tip inside Liquidity Manager',
      text: 'Targets containing “opfico” return standards-shaped JSON (no transform needed). Other targets return venue-native JSON so you can practice Suggest → map → Apply & re-test before pointing at a real exchange.',
    },

    { type: 'h2', text: '7. End-to-end compliance path' },
    {
      type: 'steps',
      items: [
        {
          title: 'Declare stack',
          text: 'Router → Stack: pick REST, GraphQL, gRPC, FIX, WebSocket, JSON-RPC, Smart Contract, SDK, Message Queue, or Custom — plus your language.',
        },
        {
          title: 'Authenticate',
          text: 'Router → Auth, then map Provisioner auth endpoints with real bind/scopes/refresh.',
        },
        {
          title: 'Map every capability',
          text: 'For each group: target + args + Test + transform if needed + performance suite + Mark passed.',
        },
        {
          title: 'Establish connection',
          text: 'Only after all fourteen groups pass. Opfico then routes using your targets, args, and transforms as the live contract.',
        },
      ],
    },
    { type: 'h3', text: 'Related' },
    {
      type: 'ul',
      items: [
        'Opfico Standards — overview and exchange-type matrix.',
        'Endpoints & transforms — full argument and required-field tables.',
        'Authentication — operator vs provisioner credential layers.',
        'CLOB / CLOB + CTF / AMM / FIX / RFQ guides — venue-type and FIX transport behavior on top of this contract.',
      ],
    },
  ],
};
