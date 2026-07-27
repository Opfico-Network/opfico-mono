import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  ExternalLink,
  Globe2,
  Grid2X2,
  Lock,
  Pencil,
  Plus,
  ShieldCheck,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { SANDBOX_DEMO_WALLET } from '../sandbox/demo';

export type ConnectedWallet = {
  walletId: string;
  walletName: string;
  accountName: string;
  address: string;
  balanceEth: string;
  balanceUsd: string;
};

type ConnectWalletModalProps = {
  open: boolean;
  onClose: () => void;
  onComplete: (wallet: ConnectedWallet) => void;
  /** Sandbox: skip the long wallet picker — MetaMask + LiquidityProvider.eth primed */
  express?: boolean;
};

type WalletOption = {
  id: string;
  name: string;
  color: string;
  popular?: boolean;
  subtitle?: string;
};

const WALLETS: WalletOption[] = [
  { id: 'metamask', name: 'MetaMask', color: '#f6851b', popular: true },
  { id: 'walletconnect', name: 'WalletConnect', color: '#3b99fc', subtitle: 'Scan with WalletConnect' },
  { id: 'coinbase', name: 'Coinbase Wallet', color: '#0052ff', popular: true },
  { id: 'okx', name: 'OKX Wallet', color: '#111827' },
  { id: 'rabby', name: 'Rabby Wallet', color: '#7084ff' },
  { id: 'trust', name: 'Trust Wallet', color: '#3375bb' },
];

const ACCOUNTS = [
  {
    name: 'LiquidityProvider.eth',
    address: '0x7Fa3...9b21',
    balanceEth: '12.45 ETH',
    balanceUsd: '$28,450.75',
  },
  {
    name: 'TradingAccount.eth',
    address: '0x3Bb1...4c88',
    balanceEth: '4.12 ETH',
    balanceUsd: '$9,420.10',
  },
  {
    name: 'LP Strategy Wallet',
    address: '0x91De...2a07',
    balanceEth: '21.08 ETH',
    balanceUsd: '$48,210.00',
  },
];

const TOTAL_STEPS = 8;

export function ConnectWalletModal({
  open,
  onClose,
  onComplete,
  express = false,
}: ConnectWalletModalProps) {
  const [step, setStep] = useState(1);
  const [selectedWallet, setSelectedWallet] = useState<WalletOption>(WALLETS[0]);
  const [selectedAccount, setSelectedAccount] = useState(0);
  const [walletLabel, setWalletLabel] = useState('My Liquidity Wallet');
  const [showMore, setShowMore] = useState(false);
  const [expressPhase, setExpressPhase] = useState<'ready' | 'signing' | 'done'>('ready');

  const account = ACCOUNTS[selectedAccount];
  const progressWidth = useMemo(() => `${((step - 1) / (TOTAL_STEPS - 1)) * 100}%`, [step]);

  useEffect(() => {
    if (!open) {
      setExpressPhase('ready');
      return;
    }
    if (express) {
      setSelectedWallet(WALLETS[0]);
      setSelectedAccount(0);
      setWalletLabel(SANDBOX_DEMO_WALLET.accountName);
      setExpressPhase('ready');
    }
  }, [open, express]);

  if (!open) return null;

  const resetAndClose = () => {
    setStep(1);
    setShowMore(false);
    setExpressPhase('ready');
    onClose();
  };

  const goNext = () => setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  const goBack = () => {
    if (step <= 1) {
      resetAndClose();
      return;
    }
    setStep((s) => s - 1);
  };

  const finish = (override?: Partial<ConnectedWallet>) => {
    onComplete({
      walletId: selectedWallet.id,
      walletName: selectedWallet.name,
      accountName: walletLabel || account.name,
      address: account.address,
      balanceEth: account.balanceEth,
      balanceUsd: account.balanceUsd,
      ...override,
    });
    setStep(1);
    setExpressPhase('ready');
  };

  const runExpressConnect = () => {
    if (expressPhase !== 'ready') return;
    setExpressPhase('signing');
    window.setTimeout(() => {
      setExpressPhase('done');
      window.setTimeout(() => {
        finish({
          walletId: SANDBOX_DEMO_WALLET.walletId,
          walletName: SANDBOX_DEMO_WALLET.walletName,
          accountName: SANDBOX_DEMO_WALLET.accountName,
          address: SANDBOX_DEMO_WALLET.address,
          balanceEth: SANDBOX_DEMO_WALLET.balanceEth,
          balanceUsd: SANDBOX_DEMO_WALLET.balanceUsd,
        });
      }, 420);
    }, 720);
  };

  const visibleWallets = showMore ? WALLETS : WALLETS.slice(0, 6);

  if (express) {
    return (
      <div className="cw-overlay" role="dialog" aria-modal="true" aria-labelledby="cw-title">
        <div className="cw-modal cw-modal--express">
          <div className="cw-modal__top">
            <span />
            <h2 id="cw-title">Plug in &amp; earn</h2>
            <button type="button" className="cw-close" onClick={resetAndClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>

          <p className="cw-express__lede">
            Sandbox maker seat — MetaMask · <strong>{SANDBOX_DEMO_WALLET.accountName}</strong> is
            primed. One tap and you&apos;re on Makerbook.
          </p>

          <div className="cw-express__card">
            <span
              className="cw-wallet__icon"
              style={{ background: WALLETS[0].color, width: '2.5rem', height: '2.5rem' }}
            >
              MM
            </span>
            <div className="cw-express__copy">
              <strong>MetaMask</strong>
              <span>{SANDBOX_DEMO_WALLET.accountName}</span>
              <em>{SANDBOX_DEMO_WALLET.address}</em>
            </div>
            <div className="cw-account__bal">
              {SANDBOX_DEMO_WALLET.balanceEth}
              <small>{SANDBOX_DEMO_WALLET.balanceUsd}</small>
            </div>
          </div>

          <ul className="cw-express__bullets">
            <li>Live Makerbook demand from Manager Requestbook</li>
            <li>Commit capital · quote · fill prediction markets</li>
            <li>Claim clearance when Manager settles</li>
          </ul>

          <div className="cw-actions">
            <button
              type="button"
              className="protocol-btn protocol-btn--full"
              data-protocol-tour="sandbox-express-connect"
              onClick={runExpressConnect}
              disabled={expressPhase !== 'ready'}
            >
              {expressPhase === 'ready'
                ? 'Connect & enter Makerbook'
                : expressPhase === 'signing'
                  ? 'Signing in MetaMask…'
                  : "You're in — loading desk…"}
              {expressPhase === 'ready' ? <ArrowRight size={16} /> : null}
            </button>
          </div>
          <p className="cw-footnote">
            <Zap size={13} /> Simulated connect — no real chain. Feels like the real plug-in.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="cw-overlay" role="dialog" aria-modal="true" aria-labelledby="cw-title">
      <div className="cw-modal">
        <div className="cw-modal__top">
          {step === 1 ? (
            <span />
          ) : (
            <button type="button" className="cw-back" onClick={goBack}>
              <ArrowLeft size={16} />
              Back
            </button>
          )}
          <h2 id="cw-title">{step === 1 ? 'Connect your wallet' : 'Connect Wallet'}</h2>
          <div className="cw-modal__step">
            {step === 1 ? (
              <button type="button" className="cw-close" onClick={resetAndClose} aria-label="Close">
                <X size={18} />
              </button>
            ) : (
              `Step ${step} of ${TOTAL_STEPS}`
            )}
          </div>
        </div>

        {step > 1 ? (
          <div className="cw-progress" aria-hidden="true">
            <div className="cw-progress__fill" style={{ width: progressWidth }} />
            {Array.from({ length: TOTAL_STEPS }, (_, i) => {
              const n = i + 1;
              const done = n < step;
              const active = n === step;
              return (
                <span
                  key={n}
                  className={['cw-progress__dot', done ? 'is-done' : '', active ? 'is-active' : '']
                    .filter(Boolean)
                    .join(' ')}
                >
                  {done ? <Check size={10} strokeWidth={3} /> : active ? n : null}
                </span>
              );
            })}
          </div>
        ) : null}

        {step === 1 ? (
          <>
            <p className="cw-intro" style={{ textAlign: 'left', marginBottom: '0.35rem' }}>
              <span style={{ color: '#6b7280', fontSize: '0.9rem', fontWeight: 500 }}>
                Choose a wallet to continue to{' '}
                <strong style={{ color: 'var(--opfico-red)' }}>OpFiCo</strong> Liquidity Protocol
              </span>
            </p>
            <div className="cw-list">
              {visibleWallets.map((wallet) => (
                <button
                  key={wallet.id}
                  type="button"
                  className="cw-wallet"
                  onClick={() => {
                    setSelectedWallet(wallet);
                    setStep(2);
                  }}
                >
                  <span className="cw-wallet__icon" style={{ background: wallet.color }}>
                    {wallet.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="cw-wallet__copy">
                    <strong>
                      {wallet.name}
                      {wallet.popular ? <span className="cw-badge">Popular</span> : null}
                    </strong>
                    {wallet.subtitle ? <span>{wallet.subtitle}</span> : null}
                  </span>
                  <ChevronRight size={16} color="#9ca3af" />
                </button>
              ))}
              <button type="button" className="cw-wallet" onClick={() => setShowMore((v) => !v)}>
                <span className="cw-wallet__icon" style={{ background: '#111827' }}>
                  <Grid2X2 size={16} />
                </span>
                <span className="cw-wallet__copy">
                  <strong>More wallets</strong>
                  <span>View all supported wallets</span>
                </span>
                <ChevronDown size={16} color="#9ca3af" />
              </button>
            </div>
            <p className="cw-footnote" style={{ justifyContent: 'flex-start' }}>
              New to crypto wallets?{' '}
              <a
                href="https://ethereum.org/en/wallets/"
                target="_blank"
                rel="noreferrer"
                className="cw-link"
                style={{ marginTop: 0 }}
              >
                Learn more about wallets <ExternalLink size={12} />
              </a>
            </p>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="cw-intro">
              <span
                className="cw-wallet__icon"
                style={{
                  width: '3.5rem',
                  height: '3.5rem',
                  margin: '0 auto',
                  background: selectedWallet.color,
                  fontSize: '1rem',
                }}
              >
                {selectedWallet.name.slice(0, 2).toUpperCase()}
              </span>
              <h3>{selectedWallet.name}</h3>
              <p style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Lock size={13} color="var(--opfico-red)" />
                Secure connection via {selectedWallet.name}
              </p>
            </div>
            <div className="cw-panel cw-panel--soft">
              <div className="cw-perm">
                <span className="cw-perm__icon">
                  <ShieldCheck size={16} />
                </span>
                <div>
                  <strong>Secure &amp; Non-Custodial</strong>
                  <span>You remain in full control of your funds and keys.</span>
                </div>
              </div>
              <div className="cw-perm">
                <span className="cw-perm__icon">
                  <Eye size={16} />
                </span>
                <div>
                  <strong>View-Only Access</strong>
                  <span>We can only view your public address.</span>
                </div>
              </div>
              <div className="cw-perm">
                <span className="cw-perm__icon">
                  <Pencil size={16} />
                </span>
                <div>
                  <strong>No Signing Without Approval</strong>
                  <span>You&apos;ll be asked to approve any transaction.</span>
                </div>
              </div>
            </div>
            <p style={{ margin: '1rem 0 0.45rem', fontSize: '0.8rem', fontWeight: 600, color: '#6b7280' }}>
              Connecting to
            </p>
            <div className="cw-panel">
              <div className="cw-connect-card">
                <span className="cw-connect-card__brand">
                  OP
                  <br />
                  FICO
                </span>
                <div className="cw-connect-card__copy">
                  <strong>OpFiCo Liquidity Protocol</strong>
                  <span>app.opfico.io</span>
                </div>
                <span className="cw-verified">
                  <Check size={12} color="var(--opfico-red)" strokeWidth={3} />
                  Verified
                </span>
              </div>
            </div>
            <div className="cw-actions">
              <button type="button" className="protocol-btn protocol-btn--full" onClick={goNext}>
                <span
                  className="cw-wallet__icon"
                  style={{ width: '1.4rem', height: '1.4rem', background: selectedWallet.color, fontSize: '0.55rem' }}
                >
                  {selectedWallet.name.slice(0, 1)}
                </span>
                Connect with {selectedWallet.name}
              </button>
            </div>
            <p className="cw-footnote">
              <ShieldCheck size={13} /> Trusted by 10,000+ liquidity providers
            </p>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <div className="cw-intro">
              <span
                className="cw-wallet__icon"
                style={{
                  width: '3.5rem',
                  height: '3.5rem',
                  margin: '0 auto',
                  background: `${selectedWallet.color}22`,
                  color: selectedWallet.color,
                  fontSize: '1rem',
                }}
              >
                {selectedWallet.name.slice(0, 2).toUpperCase()}
              </span>
              <h3>Select Account</h3>
              <p>Choose the account you want to connect with OpFiCo Liquidity Protocol.</p>
            </div>
            <div className="cw-accounts">
              {ACCOUNTS.map((item, index) => (
                <button
                  key={item.address}
                  type="button"
                  className={['cw-account', selectedAccount === index ? 'is-selected' : ''].join(' ')}
                  onClick={() => setSelectedAccount(index)}
                >
                  <span className="cw-account__radio">
                    {selectedAccount === index ? <Check size={10} strokeWidth={3} /> : null}
                  </span>
                  <span className="cw-avatar" aria-hidden="true" />
                  <span className="cw-account__copy">
                    <strong>{item.name}</strong>
                    <span>{item.address}</span>
                  </span>
                  <span className="cw-account__bal">
                    {item.balanceEth}
                    <small>{item.balanceUsd}</small>
                  </span>
                </button>
              ))}
            </div>
            <button type="button" className="cw-link">
              <Plus size={14} /> Connect a different account
            </button>
            <div className="cw-actions">
              <button type="button" className="protocol-btn protocol-btn--full" onClick={goNext}>
                Next
              </button>
              <button type="button" className="protocol-btn protocol-btn--ghost protocol-btn--full" onClick={resetAndClose}>
                Cancel
              </button>
            </div>
            <p className="cw-footnote">
              <Lock size={13} /> Your keys stay in your wallet. We never see them.
            </p>
          </>
        ) : null}

        {step === 4 ? (
          <>
            <div className="cw-bridge">
              <span className="cw-bridge__node">
                <span className="cw-connect-card__brand" style={{ width: '2rem', height: '2rem', fontSize: '0.45rem' }}>
                  OP
                  <br />
                  FICO
                </span>
              </span>
              <span className="cw-bridge__line" />
              <span className="cw-bridge__node">
                <span
                  className="cw-wallet__icon"
                  style={{ width: '2rem', height: '2rem', background: selectedWallet.color, fontSize: '0.65rem' }}
                >
                  {selectedWallet.name.slice(0, 2).toUpperCase()}
                </span>
              </span>
            </div>
            <div className="cw-intro">
              <h3>Connection Request</h3>
              <p>app.opfico.io would like to connect to your {selectedWallet.name}.</p>
              <span className="cw-verified" style={{ marginTop: '0.65rem' }}>
                <Lock size={12} color="var(--opfico-red)" />
                app.opfico.io
              </span>
            </div>
            <div className="cw-panel">
              <p style={{ margin: '0 0 0.35rem', fontWeight: 700, fontSize: '0.88rem' }}>
                This will allow this site to:
              </p>
              <div className="cw-perm">
                <span className="cw-perm__icon">
                  <Eye size={15} />
                </span>
                <div>
                  <strong>See your wallet address</strong>
                  <span>View your public account information</span>
                </div>
              </div>
              <div className="cw-perm">
                <span className="cw-perm__icon">
                  <BarChart3 size={15} />
                </span>
                <div>
                  <strong>View your activity</strong>
                  <span>View your transactions and balances</span>
                </div>
              </div>
              <div className="cw-perm">
                <span className="cw-perm__icon">
                  <Pencil size={15} />
                </span>
                <div>
                  <strong>Request transactions</strong>
                  <span>Request you to sign transactions</span>
                </div>
              </div>
              <div className="cw-perm">
                <span className="cw-perm__icon">
                  <Target size={15} />
                </span>
                <div>
                  <strong>Connect to the network</strong>
                  <span>View your network and chain ID</span>
                </div>
              </div>
            </div>
            <p className="cw-footnote">You can always disconnect in your wallet settings.</p>
            <div className="cw-actions cw-actions--row">
              <button type="button" className="protocol-btn protocol-btn--ghost" onClick={resetAndClose}>
                Cancel
              </button>
              <button type="button" className="protocol-btn" onClick={goNext}>
                Connect
              </button>
            </div>
          </>
        ) : null}

        {step === 5 ? (
          <>
            <div className="cw-intro">
              <div className="cw-success-icon">
                <Check size={28} strokeWidth={3} />
              </div>
              <h3>Connected Successfully!</h3>
              <p>Your wallet has been connected to OpFiCo Liquidity Protocol.</p>
            </div>
            <div className="cw-panel">
              <p style={{ margin: '0 0 0.55rem', fontSize: '0.75rem', color: '#9ca3af', fontWeight: 600 }}>
                Connected Wallet
              </p>
              <div className="cw-connect-card">
                <span className="cw-avatar" />
                <div className="cw-connect-card__copy">
                  <strong>{account.name}</strong>
                  <span>{account.address}</span>
                </div>
                <div className="cw-account__bal">
                  {account.balanceEth}
                  <small>{account.balanceUsd}</small>
                </div>
              </div>
            </div>
            <div className="cw-features">
              <article>
                <ShieldCheck size={16} color="var(--opfico-red)" />
                <strong>Secure</strong>
                <span>Non-custodial &amp; safe</span>
              </article>
              <article>
                <Globe2 size={16} color="var(--opfico-red)" />
                <strong>Permissionless</strong>
                <span>Open for all LPs</span>
              </article>
              <article>
                <Zap size={16} color="var(--opfico-red)" />
                <strong>Earn Rewards</strong>
                <span>Real yield on markets</span>
              </article>
              <article>
                <BarChart3 size={16} color="var(--opfico-red)" />
                <strong>On-Chain</strong>
                <span>Transparent activity</span>
              </article>
            </div>
            <div className="cw-actions">
              <button type="button" className="protocol-btn protocol-btn--full" onClick={goNext}>
                Continue to Protocol <ArrowRight size={16} />
              </button>
              <button type="button" className="cw-link" style={{ justifyContent: 'center', width: '100%' }} onClick={() => finish()}>
                Go to Dashboard
              </button>
            </div>
            <p className="cw-footnote">
              <Lock size={13} /> You can manage your connection anytime in settings.
            </p>
          </>
        ) : null}

        {step === 6 ? (
          <>
            <div className="cw-intro">
              <div className="cw-success-icon">
                <Lock size={24} />
              </div>
              <h3>Secure Your Wallet</h3>
              <p>For your security, we recommend setting up additional protection for your wallet connection.</p>
            </div>
            <button type="button" className="cw-option" onClick={goNext}>
              <span className="cw-perm__icon">
                <Lock size={16} />
              </span>
              <span className="cw-wallet__copy">
                <strong>
                  Set Up Transaction Confirmation <span className="cw-badge">Recommended</span>
                </strong>
                <span>Add an extra layer of protection for transaction signing</span>
              </span>
              <ChevronRight size={16} color="#9ca3af" />
            </button>
            <button type="button" className="cw-option" onClick={goNext}>
              <span className="cw-perm__icon">
                <ShieldCheck size={16} />
              </span>
              <span className="cw-wallet__copy">
                <strong>Enable Spending Limits</strong>
                <span>Set daily or per-transaction spending limits</span>
              </span>
              <ChevronRight size={16} color="#9ca3af" />
            </button>
            <p className="cw-footnote">
              You can always update these settings later in{' '}
              <strong style={{ color: 'var(--opfico-red)' }}>Security Center</strong>.
            </p>
            <div className="cw-actions">
              <button type="button" className="protocol-btn protocol-btn--full" onClick={goNext}>
                Continue
              </button>
              <button type="button" className="protocol-btn protocol-btn--ghost protocol-btn--full" onClick={goNext}>
                Skip for Now
              </button>
            </div>
            <p className="cw-footnote">
              <Lock size={13} /> Your security is our priority. We never store your private keys.
            </p>
          </>
        ) : null}

        {step === 7 ? (
          <>
            <div className="cw-intro">
              <div className="cw-success-icon cw-success-icon--green">
                <ShieldCheck size={26} />
              </div>
              <h3>Almost There!</h3>
              <p>Let&apos;s create a name for your wallet so you can easily identify it across the platform.</p>
            </div>
            <div className="cw-panel">
              <div className="cw-field">
                <label htmlFor="wallet-name">Wallet Name</label>
                <div className={['cw-field__control', walletLabel.trim() ? 'is-valid' : ''].join(' ')}>
                  <input
                    id="wallet-name"
                    value={walletLabel}
                    onChange={(e) => setWalletLabel(e.target.value)}
                    placeholder="My Liquidity Wallet"
                  />
                  {walletLabel.trim() ? <Check size={16} color="#22c55e" strokeWidth={3} /> : null}
                </div>
                <small>This name is only visible to you.</small>
              </div>
            </div>
            <div className="cw-panel cw-panel--success" style={{ marginTop: '0.85rem' }}>
              <div className="cw-perm">
                <span className="cw-perm__icon" style={{ background: 'rgba(34,197,94,0.15)', color: '#16a34a' }}>
                  <Lock size={15} />
                </span>
                <div>
                  <strong>Why create a wallet name?</strong>
                  <span>Helps you manage multiple wallets and track performance easily.</span>
                </div>
              </div>
            </div>
            <div className="cw-actions">
              <button type="button" className="protocol-btn protocol-btn--full" onClick={goNext}>
                Continue
              </button>
              <button type="button" className="protocol-btn protocol-btn--ghost protocol-btn--full" onClick={goNext}>
                Skip for Now
              </button>
            </div>
            <p className="cw-footnote">
              <Lock size={13} /> Your keys are encrypted and stored only in your wallet.
            </p>
          </>
        ) : null}

        {step === 8 ? (
          <>
            <div className="cw-intro">
              <div className="cw-success-icon cw-success-icon--green">
                <Check size={28} strokeWidth={3} />
              </div>
              <h3>You&apos;re All Set!</h3>
              <p>Your wallet is connected and ready to go. Start exploring markets and earning rewards.</p>
            </div>
            <div className="cw-panel">
              <div className="cw-connect-card">
                <span className="cw-avatar" />
                <div className="cw-connect-card__copy">
                  <strong>{walletLabel || account.name}</strong>
                  <span>{account.address}</span>
                </div>
                <div className="cw-account__bal">
                  {account.balanceEth}
                  <small>{account.balanceUsd} USD</small>
                </div>
              </div>
            </div>
            <div className="cw-status-row">
              <div>
                <Check size={14} color="#22c55e" strokeWidth={3} /> Wallet Connected
              </div>
              <div>
                <Check size={14} color="#22c55e" strokeWidth={3} /> Network Connected
              </div>
              <div>
                <BarChart3 size={14} color="var(--opfico-red)" /> Ready to Explore
              </div>
            </div>
            <div className="cw-panel cw-panel--success" style={{ marginTop: '0.85rem' }}>
              <div className="cw-perm">
                <span className="cw-perm__icon" style={{ background: 'rgba(34,197,94,0.15)', color: '#16a34a' }}>
                  <Lock size={15} />
                </span>
                <div>
                  <strong>Your wallet is secure.</strong>
                  <span>You can disconnect anytime from settings.</span>
                </div>
              </div>
            </div>
            <div className="cw-actions">
              <button type="button" className="protocol-btn protocol-btn--full" onClick={() => finish()}>
                Go to Dashboard <ArrowRight size={16} />
              </button>
              <button type="button" className="cw-link" style={{ justifyContent: 'center', width: '100%' }} onClick={() => finish()}>
                Explore Markets <ArrowRight size={14} />
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
