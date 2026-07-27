import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Fingerprint,
  LayoutGrid,
  Lock,
  Mail,
  Sparkles,
} from 'lucide-react';
import {
  AuthSplitLayout,
  Button,
  Checkbox,
  FormHeader,
  Input,
  TrustBadge,
} from '@opfico/ui';
import { AppAuthToolbar } from '../components/AppAuthToolbar';
import { BRAND_COPY } from '../constants';
import { useBusyAction } from '../hooks/useBusyAction';
import {
  isSandboxSearch,
  markSandboxSession,
  SANDBOX_DEMO,
} from '../sandbox/demo';
import { DOCS_APP_URL, PROTOCOL_SANDBOX_URL, PROTOCOL_DESK_URL, WEBSITE_URL } from '../urls';

type LocationState = {
  resetComplete?: boolean;
};

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const resetComplete = Boolean((location.state as LocationState | null)?.resetComplete);
  const sandbox = useMemo(
    () => isSandboxSearch(location.search) || searchParams.get('sandbox') === '1',
    [location.search, searchParams],
  );
  const { busy, run, progress, remainingMs } = useBusyAction(420);

  const [email, setEmail] = useState(sandbox ? SANDBOX_DEMO.email : '');
  const [password, setPassword] = useState(sandbox ? SANDBOX_DEMO.password : '');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'email' | 'password' | null>(null);
  const [guideOpen, setGuideOpen] = useState(sandbox);

  useEffect(() => {
    if (!sandbox) return;
    setEmail(SANDBOX_DEMO.email);
    setPassword(SANDBOX_DEMO.password);
    setGuideOpen(true);
  }, [sandbox]);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(null), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  function fillDemo() {
    setEmail(SANDBOX_DEMO.email);
    setPassword(SANDBOX_DEMO.password);
    setError(null);
    setGuideOpen(true);
  }

  async function copyField(kind: 'email' | 'password') {
    const value = kind === 'email' ? SANDBOX_DEMO.email : SANDBOX_DEMO.password;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
    } catch {
      /* ignore */
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (sandbox) {
      const emailOk = email.trim().toLowerCase() === SANDBOX_DEMO.email;
      const passwordOk = password === SANDBOX_DEMO.password;
      if (!emailOk || !passwordOk) {
        setError('Use the sandbox demo credentials shown above, then authenticate.');
        setGuideOpen(true);
        return;
      }
    }

    void run(() => {
      if (sandbox) markSandboxSession();
      navigate('/dashboard');
    });
  };

  return (
    <AuthSplitLayout
      brand="manager"
      homeHref={WEBSITE_URL}
      headline={BRAND_COPY.headline}
      subheadline={BRAND_COPY.subheadline}
      toolbar={<AppAuthToolbar />}
      footer={<TrustBadge />}
    >
      <FormHeader
        icon={<LayoutGrid size={22} />}
        title={'Secure\nAuthentication.'}
        subtitle={
          sandbox
            ? 'Guided sandbox — sign in with demo credentials to enter the workspace.'
            : 'Signin to access your business account.'
        }
      />

      {sandbox && guideOpen ? (
        <aside className="lm-sandbox-guide" aria-label="Sandbox demo credentials">
          <div className="lm-sandbox-guide__head">
            <span className="lm-sandbox-guide__mark" aria-hidden="true">
              <Sparkles size={15} strokeWidth={1.75} />
            </span>
            <div>
              <strong>Sandbox demo access</strong>
              <p>
                Step 1 of the guided tour. Authenticate as {SANDBOX_DEMO.name} (
                {SANDBOX_DEMO.org}) to open the operator workspace.
              </p>
            </div>
          </div>

          <dl className="lm-sandbox-guide__creds">
            <div>
              <dt>Workmail</dt>
              <dd>
                <code>{SANDBOX_DEMO.email}</code>
                <button
                  type="button"
                  className="lm-sandbox-guide__copy"
                  onClick={() => void copyField('email')}
                  aria-label="Copy workmail"
                >
                  {copied === 'email' ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </dd>
            </div>
            <div>
              <dt>Password</dt>
              <dd>
                <code>{SANDBOX_DEMO.password}</code>
                <button
                  type="button"
                  className="lm-sandbox-guide__copy"
                  onClick={() => void copyField('password')}
                  aria-label="Copy password"
                >
                  {copied === 'password' ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </dd>
            </div>
          </dl>

          <div className="lm-sandbox-guide__actions">
            <button type="button" className="lm-sandbox-guide__fill" onClick={fillDemo}>
              Use demo credentials
            </button>
            <span>Then click Authenticate</span>
          </div>
        </aside>
      ) : null}

      {resetComplete ? (
        <p className="opfico-auth-form__hint" style={{ marginBottom: '1rem' }}>
          Password updated. Sign in with your new credentials.
        </p>
      ) : null}

      <form className="opfico-auth-form" onSubmit={handleSubmit}>
        <Input
          label="Workmail"
          type="email"
          name="email"
          placeholder="hanson@kalshi.com"
          leftIcon={<Mail size={18} strokeWidth={1.5} />}
          autoComplete="email"
          required
          disabled={busy}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <Input
          label="Password"
          type="password"
          name="password"
          placeholder="Enter your password"
          leftIcon={<Lock size={18} strokeWidth={1.5} />}
          autoComplete="current-password"
          required
          disabled={busy}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        {error ? <p className="lm-sandbox-guide__error">{error}</p> : null}

        <div className="opfico-auth-form__row">
          <Checkbox label="Remember me" name="remember" defaultChecked />
          {sandbox ? (
            <button type="button" className="opfico-link-btn" onClick={fillDemo}>
              Fill demo login
            </button>
          ) : (
            <Link to="/recovery" className="opfico-link-btn">
              Forgot Password ?
            </Link>
          )}
        </div>

        <Button
          type="submit"
          fullWidth
          loading={busy}
          loadingLabel={sandbox ? 'Entering workspace…' : 'Authenticating…'}
          progress={progress}
          remainingMs={remainingMs}
          icon={<Fingerprint size={18} strokeWidth={1.5} />}
        >
          {sandbox ? 'Enter workspace' : 'Authenticate'}
        </Button>

        <div className="opfico-auth-form__links">
          {sandbox ? (
            <p>
              Back to guide?{' '}
              <a href={`${WEBSITE_URL}/sandbox`}>Open sandbox on website</a>
            </p>
          ) : (
            <p>
              New to Opfico ? <Link to="/signup">Create New Account</Link>
            </p>
          )}
          <p>
            Maker side?{' '}
            <a href={sandbox ? PROTOCOL_SANDBOX_URL : PROTOCOL_DESK_URL}>Open Liquidity Protocol</a>
          </p>
          <p>
            Need Help ? <a href={`${DOCS_APP_URL}/help/accounts`}>Visit Help Center</a>
          </p>
        </div>
      </form>
    </AuthSplitLayout>
  );
}
