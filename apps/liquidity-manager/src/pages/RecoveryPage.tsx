import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, RefreshCw } from 'lucide-react';
import {
  AuthSplitLayout,
  BackLink,
  Button,
  FormHeader,
  Input,
  SupportCard,
} from '@opfico/ui';
import { AppAuthToolbar } from '../components/AppAuthToolbar';
import { BRAND_COPY } from '../constants';
import { useBusyAction } from '../hooks/useBusyAction';
import { DOCS_APP_URL, WEBSITE_URL } from '../urls';

export function RecoveryPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, run, progress, remainingMs } = useBusyAction(450);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const nextEmail = String(data.get('email') ?? email);
    void run(() => {
      setEmail(nextEmail);
      setSent(true);
    });
  };

  return (
    <AuthSplitLayout
      brand="manager"
      homeHref={WEBSITE_URL}
      headline={BRAND_COPY.headline}
      subheadline={BRAND_COPY.subheadline}
      toolbar={
        <AppAuthToolbar left={<BackLink to="/login">Back to Authentication</BackLink>} />
      }
    >
      <FormHeader
        icon={<RefreshCw size={22} />}
        title={'Account\nRecovery.'}
        subtitle="Enter your work email and we'll send you instructions to reset your password."
      />

      <form className="opfico-auth-form" onSubmit={handleSubmit}>
        <Input
          label="Workmail"
          type="email"
          name="email"
          placeholder="hanson@kalshi.com"
          leftIcon={<Mail size={18} strokeWidth={1.5} />}
          autoComplete="email"
          required
          defaultValue={email}
        />

        {!sent ? (
          <Button
            type="submit"
            fullWidth
            loading={busy}
            loadingLabel="Sending link…"
            progress={progress}
            remainingMs={remainingMs}
            icon={<Mail size={18} strokeWidth={1.5} />}
          >
            Send Recovery Link
          </Button>
        ) : (
          <>
            <p className="opfico-auth-form__hint">
              Check your inbox for a secure reset link. For this UI preview, continue below to reset
              your password.
            </p>
            <Button
              type="button"
              fullWidth
              icon={<RefreshCw size={18} strokeWidth={1.5} />}
              onClick={() => navigate('/reset-password', { state: { email } })}
            >
              Continue to Reset Password
            </Button>
            <div className="opfico-auth-form__links">
              <p>
                Back to <Link to="/login">Signin</Link>
              </p>
            </div>
          </>
        )}

        <SupportCard href={`${DOCS_APP_URL}/help/recovery`} />
      </form>
    </AuthSplitLayout>
  );
}
