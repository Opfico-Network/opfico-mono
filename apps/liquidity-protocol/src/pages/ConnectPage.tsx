import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, Globe2, LayoutDashboard, ShieldCheck, Wallet, Zap } from 'lucide-react';
import {
  AuthSplitLayout,
  AuthToolbar,
  Button,
  FormHeader,
  TrustBadge,
  type BrandFeature,
} from '@opfico/ui';
import {
  ConnectWalletModal,
  type ConnectedWallet,
} from '../components/ConnectWalletModal';
import {
  CONNECT_BEATS,
  ProtocolInstructor,
} from '../components/ProtocolInstructor';
import {
  clearSandboxWelcome,
  hasSandboxWelcome,
  isInstructorDismissed,
  isSandboxSearch,
  isSandboxSession,
  markSandboxSession,
} from '../sandbox/demo';
import { DOCS_APP_URL, WEBSITE_SANDBOX_URL, WEBSITE_URL } from '../urls';

const PROTOCOL_PAGE_URL = `${WEBSITE_URL}/liquidity-protocol`;

const BRAND_COPY = {
  headline: 'Provide Liquidity. Earn Real Rewards.',
  subheadline:
    'Connect your wallet to discover Makerbook demand and earn across global prediction markets.',
} as const;

const FEATURES: BrandFeature[] = [
  {
    icon: ShieldCheck,
    title: 'Secure & Non-Custodial',
    description: 'Your keys stay in your wallet — Opfico never takes custody',
  },
  {
    icon: Globe2,
    title: 'Permissionless Access',
    description: 'Open Makerbook across supported markets and chains',
  },
  {
    icon: BarChart3,
    title: 'Transparent Rewards',
    description: 'On-chain activity and payouts you can verify',
  },
  {
    icon: Zap,
    title: 'Instant Payouts',
    description: 'Claim rewards as soon as market cycles complete',
  },
];

export function ConnectPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [modalOpen, setModalOpen] = useState(false);
  const [instructorOpen, setInstructorOpen] = useState(false);
  const [wallet, setWallet] = useState<ConnectedWallet | null>(() => {
    try {
      const raw = sessionStorage.getItem('opfico.protocol.wallet');
      return raw ? (JSON.parse(raw) as ConnectedWallet) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (isSandboxSearch(location.search)) {
      markSandboxSession();
      // Drop sandbox query after capture so refresh stays clean.
      if (location.search) {
        navigate('/', { replace: true });
      }
    }
    if (
      (isSandboxSession() || hasSandboxWelcome()) &&
      !isInstructorDismissed() &&
      !wallet
    ) {
      setInstructorOpen(true);
    }
  }, [location.search, navigate, wallet]);

  const openConnect = () => setModalOpen(true);

  const handleComplete = (next: ConnectedWallet) => {
    setWallet(next);
    sessionStorage.setItem('opfico.protocol.wallet', JSON.stringify(next));
    setModalOpen(false);
    clearSandboxWelcome();
    setInstructorOpen(false);
    navigate(isSandboxSession() ? '/dashboard?sandbox=1' : '/dashboard');
  };

  return (
    <>
      <AuthSplitLayout
        brand="protocol"
        homeHref={WEBSITE_URL}
        headline={BRAND_COPY.headline}
        subheadline={BRAND_COPY.subheadline}
        features={FEATURES}
        toolbar={<AuthToolbar networkHref={WEBSITE_URL} networkLabel="Network home" />}
        footer={<TrustBadge text="Non-custodial wallet connection · you stay in control" />}
      >
        <FormHeader
          icon={<Wallet size={22} />}
          title={'Connect\nWallet.'}
          subtitle="Link a supported wallet to browse Makerbook, allocate capital, and track rewards."
        />

        <div className="opfico-auth-form">
          {wallet ? (
            <>
              <p className="opfico-auth-form__hint" style={{ marginBottom: '1rem' }}>
                Connected as <strong>{wallet.accountName}</strong> ({wallet.address}).
              </p>
              <Button
                type="button"
                fullWidth
                icon={<LayoutDashboard size={18} strokeWidth={1.5} />}
                onClick={() => navigate('/dashboard')}
              >
                Open dashboard
              </Button>
              <Button
                type="button"
                variant="secondary"
                fullWidth
                icon={<Wallet size={18} strokeWidth={1.5} />}
                onClick={openConnect}
                style={{ marginTop: '0.75rem' }}
              >
                Switch wallet
              </Button>
            </>
          ) : (
            <div data-protocol-tour="connect-wallet">
              <Button
                type="button"
                fullWidth
                icon={<Wallet size={18} strokeWidth={1.5} />}
                onClick={openConnect}
              >
                Connect Wallet
              </Button>
            </div>
          )}

          <div className="opfico-auth-form__links">
            <p>
              New to Protocol? <a href={PROTOCOL_PAGE_URL}>Learn how it works</a>
            </p>
            <p>
              Need Help? <a href={`${DOCS_APP_URL}/protocol/getting-started`}>Visit Protocol Docs</a>
            </p>
            {isSandboxSession() ? (
              <p>
                <a href={WEBSITE_SANDBOX_URL}>Back to guided sandbox</a>
              </p>
            ) : null}
            {wallet ? (
              <p>
                <Link to="/dashboard">Go to dashboard</Link>
              </p>
            ) : null}
          </div>
        </div>
      </AuthSplitLayout>

      <ConnectWalletModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onComplete={handleComplete}
      />

      <ProtocolInstructor
        open={instructorOpen}
        beats={CONNECT_BEATS}
        onOpenConnect={openConnect}
        onDismiss={() => {
          clearSandboxWelcome();
          setInstructorOpen(false);
        }}
      />
    </>
  );
}
