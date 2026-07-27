import { type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Clock3,
  KeyRound,
  LayoutDashboard,
  MapPin,
  Megaphone,
  UserCog,
  UserRound,
} from 'lucide-react';
import {
  AuthSplitLayout,
  Button,
  FormHeader,
  InfoBanner,
  Input,
  Select,
} from '@opfico/ui';
import { AppAuthToolbar } from '../components/AppAuthToolbar';
import { BRAND_COPY } from '../constants';
import { useBusyAction } from '../hooks/useBusyAction';
import { WEBSITE_URL } from '../urls';

const ROLE_OPTIONS = [
  { value: 'treasury', label: 'Treasury Lead' },
  { value: 'trader', label: 'Trader' },
  { value: 'ops', label: 'Operations' },
  { value: 'eng', label: 'Engineering' },
  { value: 'other', label: 'Other' },
];

const COUNTRY_OPTIONS = [
  { value: 'us', label: 'United States' },
  { value: 'uk', label: 'United Kingdom' },
  { value: 'sg', label: 'Singapore' },
  { value: 'in', label: 'India' },
  { value: 'ae', label: 'United Arab Emirates' },
];

const TIMEZONE_OPTIONS = [
  { value: 'utc', label: 'UTC' },
  { value: 'est', label: 'Eastern Time (ET)' },
  { value: 'pst', label: 'Pacific Time (PT)' },
  { value: 'gmt', label: 'GMT / London' },
  { value: 'ist', label: 'India Standard Time' },
  { value: 'sgt', label: 'Singapore Time' },
];

const SOURCE_OPTIONS = [
  { value: 'referral', label: 'Referral' },
  { value: 'search', label: 'Search Engine' },
  { value: 'social', label: 'Social Media' },
  { value: 'event', label: 'Event / Conference' },
  { value: 'press', label: 'Press / News' },
  { value: 'other', label: 'Other' },
];

export function ProfileSetupPage() {
  const navigate = useNavigate();
  const { busy, run, progress, remainingMs } = useBusyAction(480);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(() => {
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
      formClassName="opfico-profile-form"
    >
      <FormHeader
        icon={<UserRound size={22} />}
        title={'Profile\nSetup.'}
        subtitle="Welcome to Opfico Liquidity Network. Let's set up your account and get started."
      />

      <form className="opfico-auth-form" onSubmit={handleSubmit}>
        <Input
          label="Organization Name"
          name="organization"
          placeholder="Enter your organization name"
          leftIcon={<Building2 size={18} strokeWidth={1.5} />}
          required
        />

        <div className="opfico-auth-form__row-2">
          <Select
            label="Your Role"
            name="role"
            placeholder="Select Your Role"
            leftIcon={<UserCog size={18} strokeWidth={1.5} />}
            options={ROLE_OPTIONS}
            required
          />
          <Select
            label="Country/Region"
            name="country"
            placeholder="Select Country"
            leftIcon={<MapPin size={18} strokeWidth={1.5} />}
            options={COUNTRY_OPTIONS}
            required
          />
        </div>

        <Select
          label="Timezone"
          name="timezone"
          placeholder="Select your timezone"
          leftIcon={<Clock3 size={18} strokeWidth={1.5} />}
          options={TIMEZONE_OPTIONS}
          required
        />

        <Select
          label="How did you hear about us?"
          name="source"
          placeholder="Select an option"
          leftIcon={<Megaphone size={18} strokeWidth={1.5} />}
          options={SOURCE_OPTIONS}
          required
        />

        <InfoBanner
          icon={<KeyRound size={18} strokeWidth={1.5} />}
          action={
            <Button type="button" variant="secondary" onClick={() => navigate('/dashboard')}>
              Enable 2FA Later
            </Button>
          }
        >
          One more step for extra-security. You can enable Two-Factor Authentication (2FA) after you
          complete your profile setup.
        </InfoBanner>

        <Button
          type="submit"
          fullWidth
          loading={busy}
          loadingLabel="Opening desk…"
          progress={progress}
          remainingMs={remainingMs}
          icon={<LayoutDashboard size={18} strokeWidth={1.5} />}
        >
          Continue to Dashboard
        </Button>
      </form>
    </AuthSplitLayout>
  );
}
