export type ClearingWalletId = 'ops' | 'esc' | 'pay';

export type ClearingWallet = {
  id: ClearingWalletId;
  label: string;
  bal: number;
  flow: 'in' | 'out' | 'hold';
};

export type ClearanceStatus = 'clear' | 'pending' | 'held' | 'blocked' | 'paid';

export type ClearingActivity = {
  id: string;
  at: string;
  kind: 'deposit' | 'withdraw' | 'escrow_release' | 'incentive_release' | 'provider_payout' | 'hold' | 'note';
  title: string;
  detail: string;
  providerId?: string;
  amount?: number;
};

export type ClearingLedger = {
  wallets: ClearingWallet[];
  lastAction?: string;
  /** Cumulative payouts posted per provider id */
  providerPaid: Record<string, number>;
  /** Escrow / incentive ids already released */
  releasedIds: string[];
  activity: ClearingActivity[];
};

export const CLEARING_STORAGE_KEY = 'opfico.lm.clearing.v2';

const DEFAULT_WALLETS: ClearingWallet[] = [
  { id: 'ops', label: 'Ops wallet', bal: 1_240_000, flow: 'in' },
  { id: 'esc', label: 'Escrow vault', bal: 695_000, flow: 'hold' },
  { id: 'pay', label: 'Payout rail', bal: 210_000, flow: 'out' },
];

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
}

function emptyLedger(): ClearingLedger {
  return {
    wallets: DEFAULT_WALLETS.map((w) => ({ ...w })),
    providerPaid: {},
    releasedIds: [],
    activity: [],
  };
}

function pushActivity(
  ledger: ClearingLedger,
  entry: Omit<ClearingActivity, 'id' | 'at'> & { at?: string },
): ClearingActivity[] {
  return [
    {
      id: uid('act'),
      at: entry.at ?? new Date().toISOString(),
      kind: entry.kind,
      title: entry.title,
      detail: entry.detail,
      providerId: entry.providerId,
      amount: entry.amount,
    },
    ...(ledger.activity ?? []),
  ].slice(0, 40);
}

export function loadClearing(): ClearingLedger {
  try {
    const raw = window.localStorage.getItem(CLEARING_STORAGE_KEY);
    if (!raw) {
      // migrate v1 if present
      const legacy = window.localStorage.getItem('opfico.lm.clearing.v1');
      if (legacy) {
        const parsed = JSON.parse(legacy) as { wallets?: ClearingWallet[]; lastAction?: string };
        return {
          wallets: Array.isArray(parsed.wallets) ? parsed.wallets : emptyLedger().wallets,
          lastAction: parsed.lastAction,
          providerPaid: {},
          releasedIds: [],
          activity: [],
        };
      }
      return emptyLedger();
    }
    const parsed = JSON.parse(raw) as ClearingLedger;
    if (!Array.isArray(parsed.wallets) || parsed.wallets.length === 0) return emptyLedger();
    return {
      wallets: parsed.wallets,
      lastAction: parsed.lastAction,
      providerPaid: parsed.providerPaid ?? {},
      releasedIds: Array.isArray(parsed.releasedIds) ? parsed.releasedIds : [],
      activity: Array.isArray(parsed.activity) ? parsed.activity : [],
    };
  } catch {
    return emptyLedger();
  }
}

export function persistClearing(ledger: ClearingLedger) {
  try {
    window.localStorage.setItem(CLEARING_STORAGE_KEY, JSON.stringify(ledger));
  } catch {
    // ignore
  }
}

export function formatClearingUsd(value: number) {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${Math.round(value)}`;
}

export function depositFunds(ledger: ClearingLedger, amount: number): ClearingLedger {
  const opsShare = Math.round(amount * 0.65);
  const escShare = amount - opsShare;
  const next: ClearingLedger = {
    ...ledger,
    lastAction: `Deposited ${formatClearingUsd(amount)} · ${formatClearingUsd(escShare)} locked to escrow`,
    wallets: ledger.wallets.map((wallet) => {
      if (wallet.id === 'ops') return { ...wallet, bal: wallet.bal + opsShare };
      if (wallet.id === 'esc') return { ...wallet, bal: wallet.bal + escShare };
      return wallet;
    }),
  };
  return {
    ...next,
    activity: pushActivity(next, {
      kind: 'deposit',
      title: 'External deposit',
      detail: next.lastAction!,
      amount,
    }),
  };
}

export function withdrawFunds(ledger: ClearingLedger, amount: number): ClearingLedger {
  const ops = ledger.wallets.find((w) => w.id === 'ops');
  const take = Math.min(amount, ops?.bal ?? 0);
  if (take <= 0) {
    return { ...ledger, lastAction: 'Withdraw blocked — ops wallet empty' };
  }
  const next: ClearingLedger = {
    ...ledger,
    lastAction: `Withdrew ${formatClearingUsd(take)} to payout rail`,
    wallets: ledger.wallets.map((wallet) => {
      if (wallet.id === 'ops') return { ...wallet, bal: wallet.bal - take };
      if (wallet.id === 'pay') return { ...wallet, bal: wallet.bal + take };
      return wallet;
    }),
  };
  return {
    ...next,
    activity: pushActivity(next, {
      kind: 'withdraw',
      title: 'Ops withdraw',
      detail: next.lastAction!,
      amount: take,
    }),
  };
}

export function releaseEscrow(
  ledger: ClearingLedger,
  amount: number,
  meta?: { id?: string; market?: string },
): ClearingLedger {
  if (meta?.id && ledger.releasedIds.includes(meta.id)) {
    return { ...ledger, lastAction: `Escrow ${meta.id} already released` };
  }
  const esc = ledger.wallets.find((w) => w.id === 'esc');
  const take = Math.min(amount, esc?.bal ?? 0);
  if (take <= 0) {
    return { ...ledger, lastAction: 'Escrow release blocked — vault empty or amount zero' };
  }
  const next: ClearingLedger = {
    ...ledger,
    lastAction: `Released ${formatClearingUsd(take)} escrow → payout${meta?.market ? ` · ${meta.market}` : ''}`,
    releasedIds: meta?.id ? [...ledger.releasedIds, meta.id] : ledger.releasedIds,
    wallets: ledger.wallets.map((wallet) => {
      if (wallet.id === 'esc') return { ...wallet, bal: wallet.bal - take };
      if (wallet.id === 'pay') return { ...wallet, bal: wallet.bal + take };
      return wallet;
    }),
  };
  return {
    ...next,
    activity: pushActivity(next, {
      kind: 'escrow_release',
      title: meta?.market ? `Escrow released · ${meta.market}` : 'Escrow released',
      detail: next.lastAction!,
      amount: take,
    }),
  };
}

export function releaseIncentive(
  ledger: ClearingLedger,
  amount: number,
  meta?: { id?: string; label?: string },
): ClearingLedger {
  if (meta?.id && ledger.releasedIds.includes(meta.id)) {
    return { ...ledger, lastAction: `Incentive ${meta.id} already released` };
  }
  const esc = ledger.wallets.find((w) => w.id === 'esc');
  const take = Math.min(amount, Math.round((esc?.bal ?? 0) * 0.35), amount);
  if (take <= 0) {
    return { ...ledger, lastAction: 'Incentive release blocked — insufficient escrow' };
  }
  const next: ClearingLedger = {
    ...ledger,
    lastAction: `Released ${formatClearingUsd(take)} incentive${meta?.label ? ` · ${meta.label}` : ''}`,
    releasedIds: meta?.id ? [...ledger.releasedIds, meta.id] : ledger.releasedIds,
    wallets: ledger.wallets.map((wallet) => {
      if (wallet.id === 'esc') return { ...wallet, bal: wallet.bal - take };
      if (wallet.id === 'pay') return { ...wallet, bal: wallet.bal + take };
      return wallet;
    }),
  };
  return {
    ...next,
    activity: pushActivity(next, {
      kind: 'incentive_release',
      title: meta?.label ? `Incentive · ${meta.label}` : 'Incentive released',
      detail: next.lastAction!,
      amount: take,
    }),
  };
}

/** Pay a specific provider from payout rail (or escrow if rail thin). */
export function payProvider(
  ledger: ClearingLedger,
  providerId: string,
  providerName: string,
  amount: number,
): ClearingLedger {
  const pay = ledger.wallets.find((w) => w.id === 'pay');
  const esc = ledger.wallets.find((w) => w.id === 'esc');
  let remaining = amount;
  let payTake = Math.min(remaining, pay?.bal ?? 0);
  remaining -= payTake;
  let escTake = remaining > 0 ? Math.min(remaining, esc?.bal ?? 0) : 0;
  const take = payTake + escTake;
  if (take <= 0) {
    return { ...ledger, lastAction: `Payout blocked for ${providerName} — rails empty` };
  }
  const next: ClearingLedger = {
    ...ledger,
    lastAction: `Paid ${formatClearingUsd(take)} to ${providerName}`,
    providerPaid: {
      ...ledger.providerPaid,
      [providerId]: (ledger.providerPaid[providerId] ?? 0) + take,
    },
    wallets: ledger.wallets.map((wallet) => {
      if (wallet.id === 'pay') return { ...wallet, bal: wallet.bal - payTake };
      if (wallet.id === 'esc') return { ...wallet, bal: wallet.bal - escTake };
      return wallet;
    }),
  };
  return {
    ...next,
    activity: pushActivity(next, {
      kind: 'provider_payout',
      title: `Payout · ${providerName}`,
      detail: next.lastAction!,
      providerId,
      amount: take,
    }),
  };
}

export function holdProviderSettlement(
  ledger: ClearingLedger,
  providerId: string,
  providerName: string,
  reason: string,
): ClearingLedger {
  const next: ClearingLedger = {
    ...ledger,
    lastAction: `Hold on ${providerName}: ${reason}`,
  };
  return {
    ...next,
    activity: pushActivity(next, {
      kind: 'hold',
      title: `Settlement held · ${providerName}`,
      detail: reason,
      providerId,
    }),
  };
}
