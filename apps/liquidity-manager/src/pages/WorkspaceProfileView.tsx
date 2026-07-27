import { useState, type ReactNode } from 'react';
import {
  BadgeCheck,
  Building2,
  Clock3,
  Download,
  FileWarning,
  Globe2,
  KeyRound,
  Landmark,
  Lock,
  MapPin,
  Save,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react';

type ProfileTab =
  | 'personal'
  | 'business'
  | 'legal'
  | 'preferences'
  | 'security'
  | 'backup'
  | 'danger';

const TABS: { id: ProfileTab; label: string }[] = [
  { id: 'personal', label: 'Personal' },
  { id: 'business', label: 'Business' },
  { id: 'legal', label: 'Legal & licenses' },
  { id: 'preferences', label: 'Preferences' },
  { id: 'security', label: 'Security' },
  { id: 'backup', label: 'Backup & export' },
  { id: 'danger', label: 'Delete account' },
];

const COUNTRY_OPTIONS = [
  'United States',
  'United Kingdom',
  'Singapore',
  'India',
  'United Arab Emirates',
  'Canada',
  'Australia',
  'Germany',
];

const TIMEZONE_OPTIONS = [
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
  'Asia/Kolkata',
  'Asia/Dubai',
  'UTC',
];

const ROLE_OPTIONS = [
  'Workspace Owner',
  'Treasury Lead',
  'Operations',
  'Trader / Desk',
  'Engineering',
  'Compliance',
  'Other',
];

const LICENSE_TYPES = [
  'CFTC (US)',
  'NFA membership',
  'State gambling board',
  'UK Gambling Commission',
  'MGA (Malta)',
  'Other regulated license',
  'Not applicable / exempt',
];

const KYB_STEPS = [
  { id: 'entity', label: 'Entity verification', status: 'complete' as const },
  { id: 'ownership', label: 'Beneficial ownership', status: 'complete' as const },
  { id: 'documents', label: 'Formation documents', status: 'in_review' as const },
  { id: 'license', label: 'License attestation', status: 'action' as const },
  { id: 'screening', label: 'Sanctions screening', status: 'pending' as const },
];

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="lm-profile__field">
      <span>{label}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function WorkspaceProfileView() {
  const [tab, setTab] = useState<ProfileTab>('personal');
  const [toast, setToast] = useState<string | null>(null);

  const [personal, setPersonal] = useState({
    fullName: 'Asha Menon',
    workEmail: 'asha@horizon-markets.com',
    phone: '+1 (415) 555-0148',
    jobTitle: 'Head of Liquidity Operations',
    role: 'Workspace Owner',
    desk: 'Procurement Lead',
    timezone: 'America/New_York',
    country: 'United States',
    locale: 'en-US',
    notifyEmail: true,
    notifySms: false,
    focusModeDefault: true,
  });

  const [business, setBusiness] = useState({
    legalName: 'Horizon Markets LLC',
    tradeName: 'Horizon',
    entityType: 'Limited Liability Company',
    registrationNumber: 'DE-8829104',
    taxId: 'XX-XXXXXXX',
    website: 'https://horizon-markets.com',
    industry: 'Prediction markets / event contracts',
    hqCountry: 'United States',
    hqCity: 'New York',
    hqAddress: '120 Broadway, Suite 1800',
    timezone: 'America/New_York',
    primaryContact: 'Asha Menon',
    supportEmail: 'ops@horizon-markets.com',
    kybStatus: 'In review',
  });

  const [legal, setLegal] = useState({
    licenseType: 'CFTC (US)',
    licenseNumber: 'CFTC-EXCH-44192',
    licenseAuthority: 'Commodity Futures Trading Commission',
    licenseJurisdiction: 'United States',
    licenseExpiry: '2027-11-30',
    gamblingBoard: '',
    gamblingLicenseNumber: '',
    legalCounsel: 'counsel@horizon-markets.com',
    complianceOfficer: 'Priya Shah',
    termsAccepted: true,
    amlPolicyUrl: 'https://horizon-markets.com/aml',
    privacyPolicyUrl: 'https://horizon-markets.com/privacy',
  });

  const [security, setSecurity] = useState({
    mfaEnabled: true,
    sessionHours: '8',
    loginAlerts: true,
    requireReauthSensitive: true,
    backupCodesRemaining: 8,
  });

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2200);
  }

  function save() {
    flash('Profile changes saved for this workspace');
  }

  return (
    <div className="lm-board lm-board--nested lm-profile">
      <div className="lm-board__toolbar">
        <div className="lm-profile__hero lm-profile__hero--compact">
          <div className="lm-profile__identity">
            <span className="lm-profile__avatar" aria-hidden="true">
              AM
            </span>
            <div>
              <strong>{personal.fullName}</strong>
              <p>
                {personal.jobTitle} · {personal.role}
              </p>
            </div>
          </div>
          <div className="lm-profile__kyb">
            <span className="lm-profile__kyb-label">Business KYB</span>
            <strong>{business.kybStatus}</strong>
            <span className="lm-pill lm-pill--watch">License attestation</span>
          </div>
        </div>
        <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" onClick={save}>
          <Save size={15} strokeWidth={1.75} />
          Save
        </button>
      </div>

      {toast ? (
        <div className="lm-profile__toast" role="status">
          {toast}
        </div>
      ) : null}

      <div className="lm-profile__layout">
        <nav className="lm-profile__nav" aria-label="Profile sections">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={tab === item.id ? 'is-active' : undefined}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="lm-profile__main">
          {tab === 'personal' ? (
            <section className="lm-panel lm-profile__panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Personal / worker profile</h2>
                  <p>How you appear as an operator inside this business workspace</p>
                </div>
                <UserRound size={16} color="#9ca3af" strokeWidth={1.75} />
              </div>
              <div className="lm-profile__grid">
                <Field label="Full name">
                  <input
                    value={personal.fullName}
                    onChange={(event) =>
                      setPersonal((current) => ({ ...current, fullName: event.target.value }))
                    }
                    placeholder="Your full legal name"
                  />
                </Field>
                <Field label="Work email">
                  <input
                    type="email"
                    value={personal.workEmail}
                    onChange={(event) =>
                      setPersonal((current) => ({ ...current, workEmail: event.target.value }))
                    }
                    placeholder="you@company.com"
                  />
                </Field>
                <Field label="Phone">
                  <input
                    value={personal.phone}
                    onChange={(event) =>
                      setPersonal((current) => ({ ...current, phone: event.target.value }))
                    }
                    placeholder="+1 (555) 000-0000"
                  />
                </Field>
                <Field label="Job title">
                  <input
                    value={personal.jobTitle}
                    onChange={(event) =>
                      setPersonal((current) => ({ ...current, jobTitle: event.target.value }))
                    }
                    placeholder="Head of Liquidity Operations"
                  />
                </Field>
                <Field label="Workspace role">
                  <select
                    value={personal.role}
                    onChange={(event) =>
                      setPersonal((current) => ({ ...current, role: event.target.value }))
                    }
                  >
                    {ROLE_OPTIONS.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Desk / team">
                  <input
                    value={personal.desk}
                    onChange={(event) =>
                      setPersonal((current) => ({ ...current, desk: event.target.value }))
                    }
                    placeholder="Procurement Lead"
                  />
                </Field>
                <Field label="Country">
                  <select
                    value={personal.country}
                    onChange={(event) =>
                      setPersonal((current) => ({ ...current, country: event.target.value }))
                    }
                  >
                    {COUNTRY_OPTIONS.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Timezone">
                  <select
                    value={personal.timezone}
                    onChange={(event) =>
                      setPersonal((current) => ({ ...current, timezone: event.target.value }))
                    }
                  >
                    {TIMEZONE_OPTIONS.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </section>
          ) : null}

          {tab === 'business' ? (
            <section className="lm-panel lm-profile__panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Business profile</h2>
                  <p>Legal entity details used for KYB, settlement, and network eligibility</p>
                </div>
                <Building2 size={16} color="#9ca3af" strokeWidth={1.75} />
              </div>

              <div className="lm-profile__kyb-board">
                <div className="lm-profile__kyb-summary">
                  <BadgeCheck size={18} strokeWidth={1.75} />
                  <div>
                    <strong>KYB status · {business.kybStatus}</strong>
                    <p>
                      Complete license attestation and pending sanctions screening to unlock full
                      publish rights.
                    </p>
                  </div>
                </div>
                <ul>
                  {KYB_STEPS.map((step) => (
                    <li key={step.id} className={`is-${step.status}`}>
                      <strong>{step.label}</strong>
                      <span>
                        {step.status === 'complete'
                          ? 'Complete'
                          : step.status === 'in_review'
                            ? 'In review'
                            : step.status === 'action'
                              ? 'Action needed'
                              : 'Pending'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lm-profile__grid">
                <Field label="Legal business name">
                  <input
                    value={business.legalName}
                    onChange={(event) =>
                      setBusiness((current) => ({ ...current, legalName: event.target.value }))
                    }
                    placeholder="Registered legal entity name"
                  />
                </Field>
                <Field label="Trade / brand name">
                  <input
                    value={business.tradeName}
                    onChange={(event) =>
                      setBusiness((current) => ({ ...current, tradeName: event.target.value }))
                    }
                    placeholder="Public brand name"
                  />
                </Field>
                <Field label="Entity type">
                  <input
                    value={business.entityType}
                    onChange={(event) =>
                      setBusiness((current) => ({ ...current, entityType: event.target.value }))
                    }
                    placeholder="LLC, Corporation, Ltd…"
                  />
                </Field>
                <Field label="Registration number">
                  <input
                    value={business.registrationNumber}
                    onChange={(event) =>
                      setBusiness((current) => ({
                        ...current,
                        registrationNumber: event.target.value,
                      }))
                    }
                    placeholder="Company registration ID"
                  />
                </Field>
                <Field label="Tax ID / EIN">
                  <input
                    value={business.taxId}
                    onChange={(event) =>
                      setBusiness((current) => ({ ...current, taxId: event.target.value }))
                    }
                    placeholder="Tax identifier"
                  />
                </Field>
                <Field label="Website">
                  <input
                    value={business.website}
                    onChange={(event) =>
                      setBusiness((current) => ({ ...current, website: event.target.value }))
                    }
                    placeholder="https://company.com"
                  />
                </Field>
                <Field label="Industry">
                  <input
                    value={business.industry}
                    onChange={(event) =>
                      setBusiness((current) => ({ ...current, industry: event.target.value }))
                    }
                    placeholder="Prediction markets / event contracts"
                  />
                </Field>
                <Field label="HQ country">
                  <select
                    value={business.hqCountry}
                    onChange={(event) =>
                      setBusiness((current) => ({ ...current, hqCountry: event.target.value }))
                    }
                  >
                    {COUNTRY_OPTIONS.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="HQ city">
                  <input
                    value={business.hqCity}
                    onChange={(event) =>
                      setBusiness((current) => ({ ...current, hqCity: event.target.value }))
                    }
                    placeholder="City"
                  />
                </Field>
                <Field label="HQ address" hint="Used for invoices and compliance correspondence">
                  <input
                    value={business.hqAddress}
                    onChange={(event) =>
                      setBusiness((current) => ({ ...current, hqAddress: event.target.value }))
                    }
                    placeholder="Street address"
                  />
                </Field>
                <Field label="Business timezone">
                  <select
                    value={business.timezone}
                    onChange={(event) =>
                      setBusiness((current) => ({ ...current, timezone: event.target.value }))
                    }
                  >
                    {TIMEZONE_OPTIONS.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Ops / support email">
                  <input
                    type="email"
                    value={business.supportEmail}
                    onChange={(event) =>
                      setBusiness((current) => ({ ...current, supportEmail: event.target.value }))
                    }
                    placeholder="ops@company.com"
                  />
                </Field>
              </div>
            </section>
          ) : null}

          {tab === 'legal' ? (
            <section className="lm-panel lm-profile__panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Legal information & licenses</h2>
                  <p>CFTC, gambling board, and compliance contacts for network participation</p>
                </div>
                <Scale size={16} color="#9ca3af" strokeWidth={1.75} />
              </div>
              <div className="lm-profile__grid">
                <Field label="Primary license type">
                  <select
                    value={legal.licenseType}
                    onChange={(event) =>
                      setLegal((current) => ({ ...current, licenseType: event.target.value }))
                    }
                  >
                    {LICENSE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="License / registration number">
                  <input
                    value={legal.licenseNumber}
                    onChange={(event) =>
                      setLegal((current) => ({ ...current, licenseNumber: event.target.value }))
                    }
                    placeholder="License ID"
                  />
                </Field>
                <Field label="Issuing authority">
                  <input
                    value={legal.licenseAuthority}
                    onChange={(event) =>
                      setLegal((current) => ({ ...current, licenseAuthority: event.target.value }))
                    }
                    placeholder="CFTC, state board, commission…"
                  />
                </Field>
                <Field label="Jurisdiction">
                  <input
                    value={legal.licenseJurisdiction}
                    onChange={(event) =>
                      setLegal((current) => ({
                        ...current,
                        licenseJurisdiction: event.target.value,
                      }))
                    }
                    placeholder="United States"
                  />
                </Field>
                <Field label="License expiry">
                  <input
                    type="date"
                    value={legal.licenseExpiry}
                    onChange={(event) =>
                      setLegal((current) => ({ ...current, licenseExpiry: event.target.value }))
                    }
                  />
                </Field>
                <Field label="Gambling board (if applicable)">
                  <input
                    value={legal.gamblingBoard}
                    onChange={(event) =>
                      setLegal((current) => ({ ...current, gamblingBoard: event.target.value }))
                    }
                    placeholder="e.g. Nevada Gaming Control Board"
                  />
                </Field>
                <Field label="Gambling license number">
                  <input
                    value={legal.gamblingLicenseNumber}
                    onChange={(event) =>
                      setLegal((current) => ({
                        ...current,
                        gamblingLicenseNumber: event.target.value,
                      }))
                    }
                    placeholder="Optional"
                  />
                </Field>
                <Field label="Compliance officer">
                  <input
                    value={legal.complianceOfficer}
                    onChange={(event) =>
                      setLegal((current) => ({
                        ...current,
                        complianceOfficer: event.target.value,
                      }))
                    }
                    placeholder="Named compliance contact"
                  />
                </Field>
                <Field label="Legal counsel email">
                  <input
                    type="email"
                    value={legal.legalCounsel}
                    onChange={(event) =>
                      setLegal((current) => ({ ...current, legalCounsel: event.target.value }))
                    }
                    placeholder="counsel@company.com"
                  />
                </Field>
                <Field label="AML policy URL">
                  <input
                    value={legal.amlPolicyUrl}
                    onChange={(event) =>
                      setLegal((current) => ({ ...current, amlPolicyUrl: event.target.value }))
                    }
                    placeholder="https://"
                  />
                </Field>
                <Field label="Privacy policy URL">
                  <input
                    value={legal.privacyPolicyUrl}
                    onChange={(event) =>
                      setLegal((current) => ({
                        ...current,
                        privacyPolicyUrl: event.target.value,
                      }))
                    }
                    placeholder="https://"
                  />
                </Field>
              </div>
              <label className="lm-profile__check">
                <input
                  type="checkbox"
                  checked={legal.termsAccepted}
                  onChange={(event) =>
                    setLegal((current) => ({
                      ...current,
                      termsAccepted: event.target.checked,
                    }))
                  }
                />
                <span>
                  I confirm the license and legal information above is accurate for{' '}
                  {business.legalName}.
                </span>
              </label>
            </section>
          ) : null}

          {tab === 'preferences' ? (
            <section className="lm-panel lm-profile__panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Account preferences</h2>
                  <p>Locale, notifications, and desk defaults for this worker</p>
                </div>
                <Globe2 size={16} color="#9ca3af" strokeWidth={1.75} />
              </div>
              <div className="lm-profile__grid">
                <Field label="Locale">
                  <select
                    value={personal.locale}
                    onChange={(event) =>
                      setPersonal((current) => ({ ...current, locale: event.target.value }))
                    }
                  >
                    <option value="en-US">English (US)</option>
                    <option value="en-GB">English (UK)</option>
                    <option value="en-SG">English (Singapore)</option>
                  </select>
                </Field>
                <Field label="Personal timezone">
                  <select
                    value={personal.timezone}
                    onChange={(event) =>
                      setPersonal((current) => ({ ...current, timezone: event.target.value }))
                    }
                  >
                    {TIMEZONE_OPTIONS.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Working country">
                  <select
                    value={personal.country}
                    onChange={(event) =>
                      setPersonal((current) => ({ ...current, country: event.target.value }))
                    }
                  >
                    {COUNTRY_OPTIONS.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="lm-profile__toggles">
                <label className="lm-profile__check">
                  <input
                    type="checkbox"
                    checked={personal.notifyEmail}
                    onChange={(event) =>
                      setPersonal((current) => ({
                        ...current,
                        notifyEmail: event.target.checked,
                      }))
                    }
                  />
                  <span>Email me critical capital, provider offline, and settlement failures</span>
                </label>
                <label className="lm-profile__check">
                  <input
                    type="checkbox"
                    checked={personal.notifySms}
                    onChange={(event) =>
                      setPersonal((current) => ({
                        ...current,
                        notifySms: event.target.checked,
                      }))
                    }
                  />
                  <span>SMS for critical control-room alerts during market hours</span>
                </label>
                <label className="lm-profile__check">
                  <input
                    type="checkbox"
                    checked={personal.focusModeDefault}
                    onChange={(event) =>
                      setPersonal((current) => ({
                        ...current,
                        focusModeDefault: event.target.checked,
                      }))
                    }
                  />
                  <span>Open notifications control room in Focus mode by default</span>
                </label>
              </div>
            </section>
          ) : null}

          {tab === 'security' ? (
            <section className="lm-panel lm-profile__panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Security</h2>
                  <p>Authentication, sessions, and sensitive-action protection</p>
                </div>
                <Lock size={16} color="#9ca3af" strokeWidth={1.75} />
              </div>
              <div className="lm-profile__security-cards">
                <article>
                  <ShieldCheck size={18} strokeWidth={1.75} />
                  <div>
                    <strong>Multi-factor authentication</strong>
                    <p>{security.mfaEnabled ? 'Enabled · authenticator app' : 'Not enabled'}</p>
                  </div>
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={() => {
                      setSecurity((current) => ({
                        ...current,
                        mfaEnabled: !current.mfaEnabled,
                      }));
                      flash(security.mfaEnabled ? 'MFA disabled' : 'MFA enabled');
                    }}
                  >
                    {security.mfaEnabled ? 'Manage' : 'Enable'}
                  </button>
                </article>
                <article>
                  <KeyRound size={18} strokeWidth={1.75} />
                  <div>
                    <strong>Backup codes</strong>
                    <p>{security.backupCodesRemaining} codes remaining</p>
                  </div>
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={() => flash('Backup codes regenerated')}
                  >
                    Regenerate
                  </button>
                </article>
                <article>
                  <Clock3 size={18} strokeWidth={1.75} />
                  <div>
                    <strong>Session length</strong>
                    <p>Auto sign-out after inactivity</p>
                  </div>
                  <select
                    value={security.sessionHours}
                    onChange={(event) =>
                      setSecurity((current) => ({
                        ...current,
                        sessionHours: event.target.value,
                      }))
                    }
                  >
                    <option value="4">4 hours</option>
                    <option value="8">8 hours</option>
                    <option value="12">12 hours</option>
                    <option value="24">24 hours</option>
                  </select>
                </article>
              </div>
              <div className="lm-profile__toggles">
                <label className="lm-profile__check">
                  <input
                    type="checkbox"
                    checked={security.loginAlerts}
                    onChange={(event) =>
                      setSecurity((current) => ({
                        ...current,
                        loginAlerts: event.target.checked,
                      }))
                    }
                  />
                  <span>Email alerts for new device or unusual location sign-ins</span>
                </label>
                <label className="lm-profile__check">
                  <input
                    type="checkbox"
                    checked={security.requireReauthSensitive}
                    onChange={(event) =>
                      setSecurity((current) => ({
                        ...current,
                        requireReauthSensitive: event.target.checked,
                      }))
                    }
                  />
                  <span>
                    Require re-authentication for publish request and billing changes
                  </span>
                </label>
              </div>
              <button
                type="button"
                className="lm-btn lm-btn--ghost"
                onClick={() => flash('Password reset email sent')}
              >
                Change password
              </button>
            </section>
          ) : null}

          {tab === 'backup' ? (
            <section className="lm-panel lm-profile__panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Backup & export</h2>
                  <p>Workspace data exports for operators and compliance archives</p>
                </div>
                <Download size={16} color="#9ca3af" strokeWidth={1.75} />
              </div>
              <ul className="lm-profile__export-list">
                <li>
                  <div>
                    <strong>Personal activity export</strong>
                    <p>Your audit actions, notes, and preference history (JSON)</p>
                  </div>
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={() => flash('Personal export queued')}
                  >
                    Export
                  </button>
                </li>
                <li>
                  <div>
                    <strong>Business profile & KYB pack</strong>
                    <p>Entity details, license attestations, and KYB checklist snapshot</p>
                  </div>
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={() => flash('KYB pack export queued')}
                  >
                    Export
                  </button>
                </li>
                <li>
                  <div>
                    <strong>Workspace configuration backup</strong>
                    <p>Router summary, settlement defaults, and notification thresholds</p>
                  </div>
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={() => flash('Workspace backup queued')}
                  >
                    Backup
                  </button>
                </li>
              </ul>
              <p className="lm-profile__hint">
                <Landmark size={14} strokeWidth={1.75} />
                Exports are available to Workspace Owners and Compliance roles. Large archives may
                take a few minutes.
              </p>
            </section>
          ) : null}

          {tab === 'danger' ? (
            <section className="lm-panel lm-profile__panel lm-profile__panel--danger">
              <div className="lm-panel__head">
                <div>
                  <h2>Delete & irreversible actions</h2>
                  <p>Use only when offboarding a worker or retiring this business workspace</p>
                </div>
                <ShieldAlert size={16} color="#b91c1c" strokeWidth={1.75} />
              </div>
              <div className="lm-profile__danger-grid">
                <article>
                  <FileWarning size={18} strokeWidth={1.75} />
                  <div>
                    <strong>Deactivate my worker access</strong>
                    <p>
                      Removes your login from this workspace but keeps audit history for the
                      business.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact"
                    onClick={() => flash('Deactivation requires owner confirmation')}
                  >
                    Deactivate
                  </button>
                </article>
                <article>
                  <Trash2 size={18} strokeWidth={1.75} />
                  <div>
                    <strong>Delete business workspace</strong>
                    <p>
                      Permanently deletes routers, requests, members, and billing links for{' '}
                      {business.legalName}. Requires owner + compliance confirmation.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="lm-btn lm-btn--ghost lm-btn--compact lm-profile__danger-btn"
                    onClick={() => flash('Workspace deletion is locked without dual approval')}
                  >
                    Delete workspace
                  </button>
                </article>
              </div>
              <p className="lm-profile__hint">
                <MapPin size={14} strokeWidth={1.75} />
                Regulatory retention may keep KYB and settlement records even after workspace
                deletion.
              </p>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
