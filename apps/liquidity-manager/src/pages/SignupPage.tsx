import { type FormEvent } from 'react';

import { Link, useNavigate } from 'react-router-dom';
import { IdCard, Lock, Mail, User, UserPlus } from 'lucide-react';
import {
  AuthSplitLayout,
  Button,
  Checkbox,
  FormHeader,
  Input,
} from '@opfico/ui';
import { AppAuthToolbar } from '../components/AppAuthToolbar';
import { BRAND_COPY } from '../constants';
import { useBusyAction } from '../hooks/useBusyAction';
import { WEBSITE_URL } from '../urls';

export function SignupPage() {
  const navigate = useNavigate();
  const { busy, run, progress, remainingMs } = useBusyAction(400);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? 'hanson@kalshi.com');
    void run(() => {
      navigate('/verify-email', { state: { email } });
    });
  };

  return (
    <AuthSplitLayout
      brand="manager"
      homeHref={WEBSITE_URL}
      headline={BRAND_COPY.headline}
      subheadline={BRAND_COPY.subheadline}
      toolbar={<AppAuthToolbar />}
    >
      <FormHeader
        icon={<IdCard size={22} />}
        title={'Create\nAccount.'}
        subtitle="Join Opfico Liquidity Network and start procuring liquidity today."
      />

      <form className="opfico-auth-form" onSubmit={handleSubmit}>
        <Input
          label="Fullname"
          name="fullname"
          placeholder="Enter your full name"
          leftIcon={<User size={18} strokeWidth={1.5} />}
          autoComplete="name"
          required
        />

        <Input
          label="Workmail"
          type="email"
          name="email"
          placeholder="name@company.com"
          leftIcon={<Mail size={18} strokeWidth={1.5} />}
          autoComplete="email"
          required
        />

        <Input
          label="Password"
          type="password"
          name="password"
          placeholder="Create a strong password"
          leftIcon={<Lock size={18} strokeWidth={1.5} />}
          autoComplete="new-password"
          required
        />

        <Input
          label="Confirm Password"
          type="password"
          name="confirmPassword"
          placeholder="Confirm your password"
          leftIcon={<Lock size={18} strokeWidth={1.5} />}
          autoComplete="new-password"
          required
        />

        <Checkbox
          name="terms"
          required
          defaultChecked
          label={
            <>
              I agree to the <Link to="/terms">Terms of Service</Link> and{' '}
              <Link to="/privacy">Privacy Policy</Link>
            </>
          }
        />

        <Button
          type="submit"
          fullWidth
          loading={busy}
          loadingLabel="Creating account…"
          progress={progress}
          remainingMs={remainingMs}
          icon={<UserPlus size={18} strokeWidth={1.5} />}
        >
          Create Account
        </Button>

        <div className="opfico-auth-form__links">
          <p>
            Already have an account? <Link to="/login">Signin</Link>
          </p>
        </div>
      </form>
    </AuthSplitLayout>
  );
}
