import { type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, Lock } from 'lucide-react';
import {
  AuthSplitLayout,
  BackLink,
  Button,
  FormHeader,
  Input,
} from '@opfico/ui';
import { AppAuthToolbar } from '../components/AppAuthToolbar';
import { BRAND_COPY } from '../constants';
import { useBusyAction } from '../hooks/useBusyAction';
import { WEBSITE_URL } from '../urls';

type LocationState = {
  email?: string;
};

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = (location.state as LocationState | null)?.email ?? 'your account';
  const { busy, run, progress, remainingMs } = useBusyAction(400);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(() => {
      navigate('/login', { state: { resetComplete: true } });
    });
  };

  return (
    <AuthSplitLayout
      brand="manager"
      homeHref={WEBSITE_URL}
      headline={BRAND_COPY.headline}
      subheadline={BRAND_COPY.subheadline}
      toolbar={
        <AppAuthToolbar left={<BackLink to="/recovery">Back to Recovery</BackLink>} />
      }
    >
      <FormHeader
        icon={<KeyRound size={22} />}
        title={'Reset\nPassword.'}
        subtitle={`Create a new password for ${email}.`}
      />

      <form className="opfico-auth-form" onSubmit={handleSubmit}>
        <Input
          label="New Password"
          type="password"
          name="password"
          placeholder="Enter a new password"
          leftIcon={<Lock size={18} strokeWidth={1.5} />}
          autoComplete="new-password"
          required
        />

        <Input
          label="Confirm Password"
          type="password"
          name="confirmPassword"
          placeholder="Confirm your new password"
          leftIcon={<Lock size={18} strokeWidth={1.5} />}
          autoComplete="new-password"
          required
        />

        <Button
          type="submit"
          fullWidth
          loading={busy}
          loadingLabel="Updating…"
          progress={progress}
          remainingMs={remainingMs}
          icon={<KeyRound size={18} strokeWidth={1.5} />}
        >
          Update Password
        </Button>

        <div className="opfico-auth-form__links">
          <p>
            Remembered your password? <Link to="/login">Back to Signin</Link>
          </p>
        </div>
      </form>
    </AuthSplitLayout>
  );
}
