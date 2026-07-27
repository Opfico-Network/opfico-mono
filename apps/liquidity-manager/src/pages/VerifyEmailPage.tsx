import { type FormEvent, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BadgeCheck, MailCheck } from 'lucide-react';
import {
  AuthSplitLayout,
  BackLink,
  Button,
  FormHeader,
  OtpInput,
} from '@opfico/ui';
import { AppAuthToolbar } from '../components/AppAuthToolbar';
import { BRAND_COPY } from '../constants';
import { useBusyAction } from '../hooks/useBusyAction';
import { WEBSITE_URL } from '../urls';

type LocationState = {
  email?: string;
};

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = (location.state as LocationState | null)?.email ?? 'hanson@kalshi.com';
  const [code, setCode] = useState('');
  const [seconds, setSeconds] = useState(45);
  const { busy, run, progress, remainingMs } = useBusyAction(380);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setInterval(() => {
      setSeconds((value) => value - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [seconds]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(() => {
      navigate('/profile-setup');
    });
  };

  const handleResend = () => {
    if (seconds > 0) return;
    setSeconds(45);
  };

  const formatted = `00:${String(Math.max(seconds, 0)).padStart(2, '0')}`;

  return (
    <AuthSplitLayout
      brand="manager"
      homeHref={WEBSITE_URL}
      headline={BRAND_COPY.headline}
      subheadline={BRAND_COPY.subheadline}
      toolbar={
        <AppAuthToolbar left={<BackLink to="/signup">Back to Signup</BackLink>} />
      }
    >
      <FormHeader
        icon={<MailCheck size={22} />}
        title={'Verify\nYour Email.'}
        subtitle={`We've sent a 6 digit verification code to ${email}`}
      />

      <form className="opfico-auth-form" onSubmit={handleSubmit}>
        <OtpInput value={code} onChange={setCode} />

        <p className="opfico-auth-form__hint">
          Didn&apos;t receive the code?{' '}
          {seconds > 0 ? (
            <span className="opfico-resend opfico-resend--wait">Resend in {formatted}</span>
          ) : (
            <button type="button" className="opfico-link-btn" onClick={handleResend}>
              Resend code
            </button>
          )}
        </p>

        <Button
          type="submit"
          fullWidth
          loading={busy}
          loadingLabel="Verifying…"
          progress={progress}
          remainingMs={remainingMs}
          icon={<BadgeCheck size={18} strokeWidth={1.5} />}
          disabled={code.length < 6}
        >
          Verify &amp; Continue
        </Button>
      </form>
    </AuthSplitLayout>
  );
}
