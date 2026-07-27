const SANDBOX_KEY = 'opfico-protocol-sandbox';
const WELCOME_KEY = 'opfico-protocol-sandbox-welcome';
const DISMISSED_KEY = 'opfico-protocol-instructor-dismissed';

/** Primed sandbox maker identity — one-tap connect. */
export const SANDBOX_DEMO_WALLET = {
  walletId: 'metamask',
  walletName: 'MetaMask',
  accountName: 'LiquidityProvider.eth',
  address: '0x7Fa3...9b21',
  balanceEth: '12.45 ETH',
  balanceUsd: '$28,450.75',
} as const;

export function isSandboxSearch(search: string) {
  const params = new URLSearchParams(search);
  return params.get('sandbox') === '1' || params.get('demo') === '1';
}

export function markSandboxSession() {
  sessionStorage.setItem(SANDBOX_KEY, '1');
  sessionStorage.setItem(WELCOME_KEY, '1');
  sessionStorage.removeItem(DISMISSED_KEY);
}

export function isSandboxSession() {
  return sessionStorage.getItem(SANDBOX_KEY) === '1';
}

export function hasSandboxWelcome() {
  return sessionStorage.getItem(WELCOME_KEY) === '1';
}

export function clearSandboxWelcome() {
  sessionStorage.removeItem(WELCOME_KEY);
}

export function markInstructorDismissed() {
  sessionStorage.setItem(DISMISSED_KEY, '1');
}

export function isInstructorDismissed() {
  return sessionStorage.getItem(DISMISSED_KEY) === '1';
}

export function clearInstructorDismissed() {
  sessionStorage.removeItem(DISMISSED_KEY);
}
