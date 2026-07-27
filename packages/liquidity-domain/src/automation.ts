import type { AutomataWorkflow, MakerBot } from './types';

/** Demo bots makers can integrate — custom webhook/SDK plus locked agent seats. */
export function seedMakerBots(): MakerBot[] {
  return [
    {
      id: 'bot-webhook-starter',
      name: 'Webhook Relay',
      kind: 'webhook',
      status: 'draft',
      endpoint: 'https://hooks.example.maker/opfico',
      language: 'Any',
      scopes: ['offers.read', 'quotes.write', 'fills.read'],
      runs: 0,
      notes: 'POST signed events from your stack into Protocol execution.',
    },
    {
      id: 'bot-sdk-node',
      name: 'Node SDK Bot',
      kind: 'sdk',
      status: 'draft',
      language: 'TypeScript',
      scopes: ['ports', 'commit', 'quote', 'risk'],
      runs: 0,
      notes: 'Official @opfico/protocol-sdk skeleton — wire your strategy loop.',
    },
    {
      id: 'bot-python-mm',
      name: 'Python MM Loop',
      kind: 'strategy',
      status: 'draft',
      language: 'Python',
      scopes: ['quote', 'inventory', 'telemetry'],
      runs: 0,
      notes: 'Bring your own quoting loop; Protocol hosts the router path.',
    },
    {
      id: 'bot-agent-fleet',
      name: 'Agency Agent Fleet',
      kind: 'agent',
      status: 'locked',
      language: 'Multi',
      scopes: ['multi-seat', 'shared-capital', 'private-router'],
      runs: 0,
      locked: true,
      upcoming: true,
      notes: 'Multi-bot fleet under Liquidity Factory — upcoming with account upgrade.',
    },
  ];
}

/** Prebuilt Automata — workflow maps + rules engine for maker automation. */
export function seedAutomata(): AutomataWorkflow[] {
  return [
    {
      id: 'auto-commit-scout',
      name: 'Offer Commit Scout',
      shortName: 'Commit Scout',
      category: 'commit',
      status: 'available',
      blurb: 'When eligible demand appears and free capital is above threshold, auto-commit a sized clip.',
      steps: [
        { id: 's1', label: 'Scan offers', action: 'commit_offer', description: 'Filter live eligible demand on connected ports.' },
        { id: 's2', label: 'Size clip', action: 'commit_offer', description: 'Allocate within available wallet and risk caps.' },
        { id: 's3', label: 'Bind router', action: 'raise_alert', description: 'Confirm Standard Router path before commit.' },
      ],
      rules: [
        { id: 'r1', field: 'available_usd', op: 'gte', value: 10_000, label: 'Free capital ≥ $10k' },
        { id: 'r2', field: 'open_offers', op: 'gte', value: 1, label: '≥1 eligible offer' },
        { id: 'r3', field: 'utilization_pct', op: 'lt', value: 85, label: 'Utilization < 85%' },
      ],
      runs: 0,
    },
    {
      id: 'auto-quote-keeper',
      name: 'Quote Keeper',
      shortName: 'Quote Keeper',
      category: 'trade',
      status: 'available',
      blurb: 'Keep two-sided quotes live within max spread; refresh when books go quiet.',
      steps: [
        { id: 's1', label: 'Check book', action: 'post_quote', description: 'Require an open position on the router.' },
        { id: 's2', label: 'Post/refresh', action: 'post_quote', description: 'Post within contract max spread and min size.' },
        { id: 's3', label: 'Optional fill', action: 'execute_fill', description: 'Advance fill % when liquidity crosses.' },
      ],
      rules: [
        { id: 'r1', field: 'live_quotes', op: 'lt', value: 2, label: 'Live quotes < 2' },
        { id: 'r2', field: 'spread_bps', op: 'lte', value: 40, label: 'Spread ≤ contract max' },
        { id: 'r3', field: 'fill_pct', op: 'lt', value: 90, label: 'Position fill < 90%' },
      ],
      runs: 0,
    },
    {
      id: 'auto-risk-guard',
      name: 'Risk Guard',
      shortName: 'Risk Guard',
      category: 'risk',
      status: 'available',
      blurb: 'Pause aggressive quoting when utilization or breaches breach your desk rules.',
      steps: [
        { id: 's1', label: 'Read exposure', action: 'raise_alert', description: 'Pull utilization, concentration, breach count.' },
        { id: 's2', label: 'Enforce', action: 'pause_quotes', description: 'Pause live quotes if rules fire.' },
        { id: 's3', label: 'Notify', action: 'raise_alert', description: 'Write desk activity for human review.' },
      ],
      rules: [
        { id: 'r1', field: 'utilization_pct', op: 'gte', value: 80, label: 'Utilization ≥ 80%' },
        { id: 'r2', field: 'breach_count', op: 'gte', value: 1, label: '≥1 quote breach' },
      ],
      runs: 0,
    },
    {
      id: 'auto-clearance-pulse',
      name: 'Clearance Pulse',
      shortName: 'Clearance',
      category: 'clearance',
      status: 'available',
      blurb: 'Nudge claim-ready incentives when Clearing status allows release.',
      steps: [
        { id: 's1', label: 'Check claimable', action: 'claim_ready', description: 'Detect open incentive claims.' },
        { id: 's2', label: 'Signal', action: 'raise_alert', description: 'Surface Clearance CTA on the desk.' },
      ],
      rules: [
        { id: 'r1', field: 'available_usd', op: 'gte', value: 0, label: 'Desk online' },
      ],
      runs: 0,
    },
    {
      id: 'auto-multi-venue',
      name: 'Multi-Venue Rebalancer',
      shortName: 'Rebalancer',
      category: 'multi',
      status: 'available',
      blurb: 'Spread commits across connected venues when concentration spikes.',
      steps: [
        { id: 's1', label: 'Map venues', action: 'rebalance', description: 'Read connected ports and open demand.' },
        { id: 's2', label: 'Suggest clip', action: 'commit_offer', description: 'Point capital at underweight venues.' },
      ],
      rules: [
        { id: 'r1', field: 'venue_connected', op: 'gte', value: 2, label: '≥2 ports connected' },
        { id: 'r2', field: 'open_offers', op: 'gte', value: 2, label: '≥2 open offers' },
      ],
      runs: 0,
    },
    {
      id: 'auto-hft-burst',
      name: 'HFT Burst Automata',
      shortName: 'HFT Burst',
      category: 'trade',
      status: 'locked',
      blurb: 'Micro-batch cancel/replace on private router lanes — agency / Factory only.',
      steps: [
        { id: 's1', label: 'Burst quote', action: 'post_quote', description: 'Sub-20ms quote cycles.' },
        { id: 's2', label: 'Cancel cascade', action: 'pause_quotes', description: 'Atomic cancel on signal flip.' },
      ],
      rules: [
        { id: 'r1', field: 'spread_bps', op: 'lte', value: 8, label: 'Ultra-tight spread' },
      ],
      runs: 0,
      locked: true,
      upcoming: true,
    },
    {
      id: 'auto-quant-skew',
      name: 'Quant Skew Engine',
      shortName: 'Quant Skew',
      category: 'trade',
      status: 'locked',
      blurb: 'Signal-driven inventory skew and batch RFQ — upcoming with Private Quant Router.',
      steps: [
        { id: 's1', label: 'Ingest signal', action: 'raise_alert', description: 'Fair-value pack.' },
        { id: 's2', label: 'Skew book', action: 'post_quote', description: 'Auto inventory skew.' },
      ],
      rules: [
        { id: 'r1', field: 'fill_pct', op: 'lt', value: 70, label: 'Inventory room' },
      ],
      runs: 0,
      locked: true,
      upcoming: true,
    },
  ];
}
