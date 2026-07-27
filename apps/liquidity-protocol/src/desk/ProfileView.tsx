import { useMemo, useState, type ReactNode } from 'react';
import {
  LOCKED_FEATURES,
  MAKER_ARCHETYPES,
  MAKER_RANKS,
  formatUsd,
  nextRank,
} from '@opfico/liquidity-domain';
import {
  Award,
  BadgeCheck,
  Factory,
  Layers3,
  Lock,
  Save,
  ShieldCheck,
  Sparkles,
  Trophy,
  Wallet,
  Zap,
} from 'lucide-react';
import { ColHead, KpiStrip } from '../components/desk/BoardPrimitives';
import { RingMeter } from '../components/desk/LiquidityCharts';
import {
  DirectionCue,
  StatusProgress,
} from '../components/desk/StatusPrimitives';
import { useDesk, type ProfileSection } from '../domain/DeskContext';

const TABS: { id: ProfileSection; label: string }[] = [
  { id: 'personal', label: 'Personal' },
  { id: 'standing', label: 'Standing' },
  { id: 'kyc', label: 'KYC' },
  { id: 'agency', label: 'Agency' },
  { id: 'preferences', label: 'Preferences' },
  { id: 'security', label: 'Security' },
  { id: 'upgrade', label: 'Factory upgrade' },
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

const DESK_ROLES = [
  'Solo maker',
  'Desk lead',
  'Risk / compliance',
  'Quant / strategy',
  'Ops / settlement',
  'Agency admin',
];

const KYC_STEPS = [
  { id: 'identity', label: 'Government ID', status: 'complete' as const },
  { id: 'selfie', label: 'Liveness / selfie', status: 'complete' as const },
  { id: 'address', label: 'Address proof', status: 'in_review' as const },
  { id: 'source', label: 'Source of funds', status: 'action' as const },
  { id: 'screening', label: 'Sanctions screening', status: 'pending' as const },
];

const AGENCY_STEPS = [
  { id: 'entity', label: 'Legal entity', status: 'action' as const },
  { id: 'ownership', label: 'Beneficial ownership', status: 'pending' as const },
  { id: 'seats', label: 'Seat plan', status: 'pending' as const },
  { id: 'capital', label: 'Shared capital pool', status: 'pending' as const },
  { id: 'routers', label: 'Private router request', status: 'pending' as const },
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

function stepPill(status: 'complete' | 'in_review' | 'action' | 'pending') {
  if (status === 'complete') return 'lm-pill lm-pill--live';
  if (status === 'in_review') return 'lm-pill lm-pill--watch';
  if (status === 'action') return 'lm-pill lm-pill--accent';
  return 'lm-pill lm-pill--draft';
}

function stepLabel(status: 'complete' | 'in_review' | 'action' | 'pending') {
  if (status === 'complete') return 'Complete';
  if (status === 'in_review') return 'In review';
  if (status === 'action') return 'Action needed';
  return 'Pending';
}

type Props = {
  accountName: string;
  walletAddress?: string;
  walletName?: string;
  onDisconnect: () => void;
};

/** Maker profile — identity, standing, KYC, agency / Factory upgrade, preferences, security. */
export function ProfileView({
  accountName,
  walletAddress,
  walletName,
  onDisconnect,
}: Props) {
  const { state, setActiveNav, setProfileSection, profileSection, execution } = useDesk();
  const tab = profileSection;
  const setTab = setProfileSection;
  const [toast, setToast] = useState<string | null>(null);

  const { progress } = state;
  const rankMeta = MAKER_RANKS.find((r) => r.id === progress.rankId);
  const next = nextRank(progress);
  const archetype = MAKER_ARCHETYPES.find((a) => a.id === progress.archetypeId);
  const xpFloor = rankMeta?.xpRequired ?? 0;
  const xpCeil = next?.xpRequired ?? progress.xp + 100;
  const xpPct = Math.min(
    100,
    ((progress.xp - xpFloor) / Math.max(1, xpCeil - xpFloor)) * 100,
  );
  const earnedBadges = progress.badges.filter((b) => b.earnedAt);
  const lockedBadges = progress.badges.filter((b) => !b.earnedAt);
  const initials =
    accountName
      .split(/[\s.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'LP';

  const [personal, setPersonal] = useState({
    displayName: accountName,
    email: `${accountName.toLowerCase().replace(/\s+/g, '.')}@makers.opfico.demo`,
    phone: '+1 (415) 555-0192',
    deskRole: 'Solo maker',
    desk: state.provider.desk,
    country: state.provider.region.includes('EU')
      ? 'Germany'
      : state.provider.region.includes('APAC')
        ? 'Singapore'
        : 'United States',
    timezone: 'America/New_York',
    bio: 'Provisioner on Opfico Liquidity Protocol.',
  });

  const [kyc, setKyc] = useState({
    legalName: accountName,
    dateOfBirth: '1990-04-12',
    nationality: 'United States',
    taxId: 'XX-XXXXXXX',
    addressLine: '120 Broadway, Suite 900',
    city: 'New York',
    postal: '10005',
    country: 'United States',
    sourceOfFunds: 'Trading capital / proprietary desk',
    attestAccurate: true,
    attestSanctions: true,
    status: 'In review' as string,
  });

  const [agency, setAgency] = useState({
    legalName: '',
    tradeName: '',
    entityType: 'Limited Liability Company',
    registrationNumber: '',
    taxId: '',
    website: '',
    hqCountry: 'United States',
    hqCity: '',
    seatCount: '5',
    capitalPoolUsd: '250000',
    complianceContact: '',
    wantPrivateRouters: true,
    wantBotFleets: true,
    wantSharedClearance: true,
  });

  const [prefs, setPrefs] = useState({
    notifyFills: true,
    notifyClearance: true,
    notifyRisk: true,
    notifyNetwork: false,
    notifyEmail: true,
    defaultNav: 'overview',
    compactTape: false,
    confirmCommits: true,
    locale: 'en-US',
    currencyDisplay: 'USD',
  });

  const [security, setSecurity] = useState({
    mfaEnabled: false,
    loginAlerts: true,
    reauthWithdraw: true,
    sessionHours: '8',
    exportAllowed: true,
  });

  const kycProgress = useMemo(() => {
    const done = KYC_STEPS.filter((s) => s.status === 'complete').length;
    return Math.round((done / KYC_STEPS.length) * 100);
  }, []);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2200);
  }

  function save() {
    flash('Profile changes saved for this provisioner session');
  }

  function submitKyc() {
    setKyc((c) => ({ ...c, status: 'Submitted · under review' }));
    flash('KYC packet submitted — Factory upgrade review starts after screening');
    setTab('upgrade');
  }

  function requestFactory() {
    flash('Liquidity Factory upgrade request queued (demo)');
  }

  return (
    <div className="pp-view lm-profile" data-protocol-tour="dash-profile">
      <div className="lm-board__toolbar">
        <div className="lm-profile__hero lm-profile__hero--compact">
          <div className="lm-profile__identity">
            <span className="lm-profile__avatar" aria-hidden="true">
              {initials}
            </span>
            <div>
              <strong>{personal.displayName}</strong>
              <p>
                {personal.deskRole} · {rankMeta?.label ?? 'Apprentice'} · {state.provider.desk}
              </p>
              <small>
                {formatUsd(state.wallet.availableUsd)} free ·{' '}
                <button
                  type="button"
                  className="lm-profile__inline-link"
                  onClick={() => setTab('standing')}
                >
                  {progress.xp} XP · {rankMeta?.label ?? 'Apprentice'}
                </button>
                {walletName ? ` · ${walletName}` : ''}
              </small>
            </div>
          </div>
          <div className="lm-profile__kyb">
            <span className="lm-profile__kyb-label">KYC / Factory</span>
            <strong>{kyc.status}</strong>
            <span className="lm-pill lm-pill--watch">{kycProgress}% identity</span>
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
                  <h2>Personal profile</h2>
                  <p>How you appear as a provisioner on the Opfico desk</p>
                </div>
              </div>
              <div className="lm-profile__grid">
                <Field label="Display name">
                  <input
                    value={personal.displayName}
                    onChange={(e) =>
                      setPersonal((c) => ({ ...c, displayName: e.target.value }))
                    }
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    value={personal.email}
                    onChange={(e) => setPersonal((c) => ({ ...c, email: e.target.value }))}
                  />
                </Field>
                <Field label="Phone">
                  <input
                    value={personal.phone}
                    onChange={(e) => setPersonal((c) => ({ ...c, phone: e.target.value }))}
                  />
                </Field>
                <Field label="Desk role">
                  <select
                    value={personal.deskRole}
                    onChange={(e) => setPersonal((c) => ({ ...c, deskRole: e.target.value }))}
                  >
                    {DESK_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Desk / team label">
                  <input
                    value={personal.desk}
                    onChange={(e) => setPersonal((c) => ({ ...c, desk: e.target.value }))}
                  />
                </Field>
                <Field label="Country">
                  <select
                    value={personal.country}
                    onChange={(e) => setPersonal((c) => ({ ...c, country: e.target.value }))}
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
                    onChange={(e) => setPersonal((c) => ({ ...c, timezone: e.target.value }))}
                  >
                    {TIMEZONE_OPTIONS.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Linked wallet" hint="Read-only from session">
                  <input
                    value={walletAddress ?? '—'}
                    readOnly
                    className="is-readonly"
                  />
                </Field>
              </div>
              <Field label="Short bio">
                <textarea
                  rows={3}
                  value={personal.bio}
                  onChange={(e) => setPersonal((c) => ({ ...c, bio: e.target.value }))}
                />
              </Field>
              <p className="pp-muted" style={{ marginTop: '0.75rem' }}>
                Provider id <strong>{state.provider.id}</strong> · risk score{' '}
                <strong data-numeric>{state.provider.riskScore}</strong> · status{' '}
                <strong>{state.provider.status}</strong>
              </p>
            </section>
          ) : null}

          {tab === 'standing' ? (
            <div className="lm-profile__standing">
              {next?.upcoming ? (
                <DirectionCue
                  tone="progress"
                  title={`${next.label} needs Liquidity Factory`}
                  detail="Complete Profile KYC and agency setup to unlock the next rank band."
                  actionLabel="Open KYC"
                  onAction={() => setTab('kyc')}
                />
              ) : null}

              <div className="lm-board__toolbar">
                <KpiStrip
                  label="Maker standing"
                  columns={5}
                  items={[
                    { id: 'rank', label: 'Rank', value: rankMeta?.label ?? '—', icon: Trophy },
                    { id: 'xp', label: 'XP', value: String(progress.xp), icon: Sparkles },
                    {
                      id: 'badges',
                      label: 'Badges',
                      value: String(earnedBadges.length),
                      icon: Award,
                    },
                    {
                      id: 'commits',
                      label: 'Commits',
                      value: String(progress.commitsCount),
                      icon: Layers3,
                    },
                    {
                      id: 'fills',
                      label: 'Fills',
                      value: String(progress.fillsCount),
                      icon: Zap,
                    },
                  ]}
                />
              </div>

              <section className="pp-progress-hero">
                <RingMeter
                  value={xpPct}
                  label="Rank progress"
                  detail={next ? `Next · ${next.label}` : 'Peak unlocked rank'}
                  tone="accent"
                />
                <div className="pp-progress-hero__copy">
                  <p className="pp-muted">{rankMeta?.blurb}</p>
                  <p className="pp-muted">{archetype?.blurb}</p>
                  <StatusProgress value={xpPct} label={`${progress.xp} XP`} tone="info" />
                  {next?.upcoming ? (
                    <p className="pp-locked-note">
                      <Lock size={12} strokeWidth={2} aria-hidden="true" /> {next.label} is
                      upcoming — requires account upgrade into Liquidity Factory.
                    </p>
                  ) : null}
                </div>
                <div className="pp-progress-hero__score">
                  <span className="lm-eyebrow">Session perf</span>
                  <strong data-numeric>{execution.performanceScore}</strong>
                  <span className="lm-row-meta">Router performance score</span>
                </div>
              </section>

              <section className="pp-plane">
                <ColHead title="Ranks" />
                <ol className="pp-rank-ladder">
                  {MAKER_RANKS.map((r) => {
                    const active = r.id === progress.rankId;
                    const reached = progress.xp >= r.xpRequired && !r.locked;
                    return (
                      <li
                        key={r.id}
                        className={[
                          'pp-rank-step',
                          active ? 'is-active' : '',
                          r.locked || r.upcoming ? 'is-locked' : '',
                          reached ? 'is-reached' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <strong>
                          {r.locked || r.upcoming ? (
                            <Lock size={12} strokeWidth={2} aria-hidden="true" />
                          ) : null}{' '}
                          {r.label}
                        </strong>
                        <span>{r.blurb}</span>
                        <em data-numeric>{r.xpRequired} XP</em>
                        {r.upcoming ? (
                          <span className="lm-pill lm-pill--watch">Upcoming</span>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              </section>

              <div className="pp-desk-grid">
                <section className="pp-plane">
                  <ColHead title="Archetypes" />
                  <ul className="pp-arch-list">
                    {MAKER_ARCHETYPES.map((a) => {
                      const active = a.id === progress.archetypeId;
                      return (
                        <li
                          key={a.id}
                          className={[
                            'pp-arch-card',
                            active ? 'is-active' : '',
                            a.locked || a.upcoming ? 'is-locked' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          <strong>
                            {a.locked || a.upcoming ? (
                              <Lock size={12} strokeWidth={2} aria-hidden="true" />
                            ) : null}{' '}
                            {a.label}
                          </strong>
                          <span>{a.blurb}</span>
                          {a.upcoming ? (
                            <span className="lm-pill lm-pill--watch">Upcoming</span>
                          ) : null}
                          {active ? <span className="lm-pill lm-pill--live">Active</span> : null}
                        </li>
                      );
                    })}
                  </ul>
                </section>

                <section className="pp-plane">
                  <ColHead
                    title="Privileges & badges"
                    meta={`${earnedBadges.length}/${progress.badges.length}`}
                  />
                  <ul className="pp-badge-grid">
                    {progress.badges.map((b) => (
                      <li
                        key={b.id}
                        className={[
                          'pp-badge-card',
                          b.earnedAt ? 'is-earned' : 'is-locked',
                          b.upcoming ? 'is-upcoming' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <Award size={16} strokeWidth={1.75} aria-hidden="true" />
                        <strong>{b.name}</strong>
                        <span>{b.description}</span>
                        {b.upcoming ? (
                          <em>Upcoming</em>
                        ) : b.earnedAt ? (
                          <em>Earned</em>
                        ) : (
                          <em>Locked</em>
                        )}
                      </li>
                    ))}
                  </ul>
                  <ColHead title="Privileges" />
                  <ul className="pp-priv-list">
                    {progress.privileges.map((p) => (
                      <li key={p.id} className={p.unlocked ? 'is-on' : 'is-locked'}>
                        <strong>
                          {!p.unlocked ? (
                            <Lock size={11} strokeWidth={2} aria-hidden="true" />
                          ) : null}{' '}
                          {p.label}
                        </strong>
                        <span>{p.description}</span>
                        {p.upcoming ? (
                          <span className="lm-pill lm-pill--watch">Upcoming</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                  {lockedBadges.length ? null : null}
                </section>
              </div>

              <section className="pp-plane">
                <ColHead
                  title="Locked capabilities"
                  meta="Account upgrade"
                  action={
                    <button
                      type="button"
                      className="lm-btn lm-btn--ghost lm-btn--compact"
                      onClick={() => setTab('upgrade')}
                    >
                      Factory upgrade →
                    </button>
                  }
                />
                <p className="pp-muted">
                  These features match how institutions, HFT, and quants provision liquidity. They
                  stay locked until account upgrade elevates Protocol into Liquidity Factory —
                  where individual makers become agencies.
                </p>
                <ul className="pp-locked-grid">
                  {LOCKED_FEATURES.map((f) => (
                    <li key={f.id} className="pp-locked-card">
                      <div className="pp-locked-card__top">
                        <Lock size={14} strokeWidth={1.9} aria-hidden="true" />
                        <span className="lm-pill lm-pill--watch">Upcoming</span>
                      </div>
                      <strong className="lm-row-title">{f.title}</strong>
                      <span className="lm-row-meta">{f.audience}</span>
                      <p className="pp-muted">{f.pitch}</p>
                      <em className="pp-locked-note">{f.requires}</em>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          ) : null}

          {tab === 'kyc' ? (
            <section className="lm-panel lm-profile__panel">
              <div className="lm-panel__head">
                <div>
                  <h2>KYC for Liquidity Factory</h2>
                  <p>
                    Identity verification is required before Agency seats, private routers, and
                    Factory capital pools unlock
                  </p>
                </div>
              </div>

              <div className="lm-profile__kyb-board">
                <div className="lm-profile__kyb-summary">
                  <BadgeCheck size={18} strokeWidth={1.75} />
                  <div>
                    <strong>KYC status · {kyc.status}</strong>
                    <p>
                      Finish source-of-funds attestation and wait for sanctions screening to clear
                      the Factory upgrade path.
                    </p>
                  </div>
                </div>
                <ul>
                  {KYC_STEPS.map((step) => (
                    <li key={step.id}>
                      <strong>{step.label}</strong>
                      <span className={stepPill(step.status)}>{stepLabel(step.status)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lm-profile__grid" style={{ marginTop: '1rem' }}>
                <Field label="Legal name">
                  <input
                    value={kyc.legalName}
                    onChange={(e) => setKyc((c) => ({ ...c, legalName: e.target.value }))}
                  />
                </Field>
                <Field label="Date of birth">
                  <input
                    type="date"
                    value={kyc.dateOfBirth}
                    onChange={(e) => setKyc((c) => ({ ...c, dateOfBirth: e.target.value }))}
                  />
                </Field>
                <Field label="Nationality">
                  <select
                    value={kyc.nationality}
                    onChange={(e) => setKyc((c) => ({ ...c, nationality: e.target.value }))}
                  >
                    {COUNTRY_OPTIONS.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Tax ID / SSN last-4 (demo)">
                  <input
                    value={kyc.taxId}
                    onChange={(e) => setKyc((c) => ({ ...c, taxId: e.target.value }))}
                  />
                </Field>
                <Field label="Address">
                  <input
                    value={kyc.addressLine}
                    onChange={(e) => setKyc((c) => ({ ...c, addressLine: e.target.value }))}
                  />
                </Field>
                <Field label="City">
                  <input
                    value={kyc.city}
                    onChange={(e) => setKyc((c) => ({ ...c, city: e.target.value }))}
                  />
                </Field>
                <Field label="Postal code">
                  <input
                    value={kyc.postal}
                    onChange={(e) => setKyc((c) => ({ ...c, postal: e.target.value }))}
                  />
                </Field>
                <Field label="Country of residence">
                  <select
                    value={kyc.country}
                    onChange={(e) => setKyc((c) => ({ ...c, country: e.target.value }))}
                  >
                    {COUNTRY_OPTIONS.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Source of funds" hint="Required for Factory capital pools">
                  <input
                    value={kyc.sourceOfFunds}
                    onChange={(e) => setKyc((c) => ({ ...c, sourceOfFunds: e.target.value }))}
                  />
                </Field>
              </div>

              <div className="pp-risk-toggles" style={{ marginTop: '0.85rem' }}>
                <label className="pp-field pp-field--row">
                  <span>I attest identity details are accurate</span>
                  <input
                    type="checkbox"
                    checked={kyc.attestAccurate}
                    onChange={(e) => setKyc((c) => ({ ...c, attestAccurate: e.target.checked }))}
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>I am not on a sanctions / PEP restricted list</span>
                  <input
                    type="checkbox"
                    checked={kyc.attestSanctions}
                    onChange={(e) => setKyc((c) => ({ ...c, attestSanctions: e.target.checked }))}
                  />
                </label>
              </div>

              <div className="pp-risk-controls__footer" style={{ marginTop: '1rem' }}>
                <button
                  type="button"
                  className="lm-btn lm-btn--primary"
                  disabled={!kyc.attestAccurate || !kyc.attestSanctions}
                  onClick={submitKyc}
                >
                  <ShieldCheck size={15} strokeWidth={1.75} />
                  Submit KYC packet
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost"
                  onClick={() => setTab('upgrade')}
                >
                  View Factory path
                </button>
              </div>
            </section>
          ) : null}

          {tab === 'agency' ? (
            <section className="lm-panel lm-profile__panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Agency setup</h2>
                  <p>
                    Prepare the Liquidity Factory org — multi-seat desks, shared capital, and
                    private router fleets
                  </p>
                </div>
              </div>

              <div className="lm-profile__kyb-board">
                <div className="lm-profile__kyb-summary">
                  <Factory size={18} strokeWidth={1.75} />
                  <div>
                    <strong>Agency readiness · Draft</strong>
                    <p>
                      Complete KYC first, then file entity details. Seats and private routers stay
                      locked until Opfico approves the Factory upgrade.
                    </p>
                  </div>
                </div>
                <ul>
                  {AGENCY_STEPS.map((step) => (
                    <li key={step.id}>
                      <strong>{step.label}</strong>
                      <span className={stepPill(step.status)}>{stepLabel(step.status)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lm-profile__grid" style={{ marginTop: '1rem' }}>
                <Field label="Legal entity name">
                  <input
                    value={agency.legalName}
                    onChange={(e) => setAgency((c) => ({ ...c, legalName: e.target.value }))}
                    placeholder="Acme Liquidity Agency LLC"
                  />
                </Field>
                <Field label="Trade name">
                  <input
                    value={agency.tradeName}
                    onChange={(e) => setAgency((c) => ({ ...c, tradeName: e.target.value }))}
                    placeholder="Acme Desk"
                  />
                </Field>
                <Field label="Entity type">
                  <select
                    value={agency.entityType}
                    onChange={(e) => setAgency((c) => ({ ...c, entityType: e.target.value }))}
                  >
                    <option>Limited Liability Company</option>
                    <option>Corporation</option>
                    <option>Partnership</option>
                    <option>Sole proprietor (upgrade later)</option>
                  </select>
                </Field>
                <Field label="Registration number">
                  <input
                    value={agency.registrationNumber}
                    onChange={(e) =>
                      setAgency((c) => ({ ...c, registrationNumber: e.target.value }))
                    }
                  />
                </Field>
                <Field label="Tax ID">
                  <input
                    value={agency.taxId}
                    onChange={(e) => setAgency((c) => ({ ...c, taxId: e.target.value }))}
                  />
                </Field>
                <Field label="Website">
                  <input
                    value={agency.website}
                    onChange={(e) => setAgency((c) => ({ ...c, website: e.target.value }))}
                    placeholder="https://"
                  />
                </Field>
                <Field label="HQ country">
                  <select
                    value={agency.hqCountry}
                    onChange={(e) => setAgency((c) => ({ ...c, hqCountry: e.target.value }))}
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
                    value={agency.hqCity}
                    onChange={(e) => setAgency((c) => ({ ...c, hqCity: e.target.value }))}
                  />
                </Field>
                <Field label="Planned seats" hint="Agency multi-trader capacity">
                  <input
                    type="number"
                    min={2}
                    value={agency.seatCount}
                    onChange={(e) => setAgency((c) => ({ ...c, seatCount: e.target.value }))}
                  />
                </Field>
                <Field label="Shared capital pool (USD)">
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={agency.capitalPoolUsd}
                    onChange={(e) => setAgency((c) => ({ ...c, capitalPoolUsd: e.target.value }))}
                  />
                </Field>
                <Field label="Compliance contact email">
                  <input
                    type="email"
                    value={agency.complianceContact}
                    onChange={(e) =>
                      setAgency((c) => ({ ...c, complianceContact: e.target.value }))
                    }
                  />
                </Field>
              </div>

              <div className="pp-risk-toggles" style={{ marginTop: '0.85rem' }}>
                <label className="pp-field pp-field--row">
                  <span>Request private router fleet</span>
                  <input
                    type="checkbox"
                    checked={agency.wantPrivateRouters}
                    onChange={(e) =>
                      setAgency((c) => ({ ...c, wantPrivateRouters: e.target.checked }))
                    }
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>Enable agency bot fleets</span>
                  <input
                    type="checkbox"
                    checked={agency.wantBotFleets}
                    onChange={(e) =>
                      setAgency((c) => ({ ...c, wantBotFleets: e.target.checked }))
                    }
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>Shared clearance / dual-control settlement</span>
                  <input
                    type="checkbox"
                    checked={agency.wantSharedClearance}
                    onChange={(e) =>
                      setAgency((c) => ({ ...c, wantSharedClearance: e.target.checked }))
                    }
                  />
                </label>
              </div>

              <div className="pp-risk-controls__footer" style={{ marginTop: '1rem' }}>
                <button type="button" className="lm-btn lm-btn--primary" onClick={save}>
                  <Save size={15} strokeWidth={1.75} />
                  Save agency draft
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost"
                  onClick={() => setTab('standing')}
                >
                  See locked ranks
                </button>
              </div>
            </section>
          ) : null}

          {tab === 'preferences' ? (
            <section className="lm-panel lm-profile__panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Desk preferences</h2>
                  <p>Notifications, defaults, and how the provisioner workspace behaves</p>
                </div>
              </div>
              <div className="lm-profile__grid">
                <Field label="Default landing view">
                  <select
                    value={prefs.defaultNav}
                    onChange={(e) => setPrefs((c) => ({ ...c, defaultNav: e.target.value }))}
                  >
                    <option value="overview">Workspace</option>
                    <option value="makerbook">Makerbook</option>
                    <option value="trading">Trading</option>
                    <option value="positions">Positions</option>
                  </select>
                </Field>
                <Field label="Locale">
                  <select
                    value={prefs.locale}
                    onChange={(e) => setPrefs((c) => ({ ...c, locale: e.target.value }))}
                  >
                    <option value="en-US">English (US)</option>
                    <option value="en-GB">English (UK)</option>
                    <option value="en-SG">English (SG)</option>
                  </select>
                </Field>
                <Field label="Currency display">
                  <select
                    value={prefs.currencyDisplay}
                    onChange={(e) => setPrefs((c) => ({ ...c, currencyDisplay: e.target.value }))}
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="SGD">SGD</option>
                  </select>
                </Field>
              </div>
              <div className="pp-risk-toggles" style={{ marginTop: '0.85rem' }}>
                <label className="pp-field pp-field--row">
                  <span>Notify on fills</span>
                  <input
                    type="checkbox"
                    checked={prefs.notifyFills}
                    onChange={(e) => setPrefs((c) => ({ ...c, notifyFills: e.target.checked }))}
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>Notify on clearance / claims</span>
                  <input
                    type="checkbox"
                    checked={prefs.notifyClearance}
                    onChange={(e) =>
                      setPrefs((c) => ({ ...c, notifyClearance: e.target.checked }))
                    }
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>Notify on risk gate / kill</span>
                  <input
                    type="checkbox"
                    checked={prefs.notifyRisk}
                    onChange={(e) => setPrefs((c) => ({ ...c, notifyRisk: e.target.checked }))}
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>Network plane pulse (ambient)</span>
                  <input
                    type="checkbox"
                    checked={prefs.notifyNetwork}
                    onChange={(e) => setPrefs((c) => ({ ...c, notifyNetwork: e.target.checked }))}
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>Email digests</span>
                  <input
                    type="checkbox"
                    checked={prefs.notifyEmail}
                    onChange={(e) => setPrefs((c) => ({ ...c, notifyEmail: e.target.checked }))}
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>Confirm before large commits</span>
                  <input
                    type="checkbox"
                    checked={prefs.confirmCommits}
                    onChange={(e) => setPrefs((c) => ({ ...c, confirmCommits: e.target.checked }))}
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>Compact network tape</span>
                  <input
                    type="checkbox"
                    checked={prefs.compactTape}
                    onChange={(e) => setPrefs((c) => ({ ...c, compactTape: e.target.checked }))}
                  />
                </label>
              </div>
            </section>
          ) : null}

          {tab === 'security' ? (
            <section className="lm-panel lm-profile__panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Security & session</h2>
                  <p>Wallet binding, MFA, and sensitive-action guards for this provisioner</p>
                </div>
              </div>
              <div className="lm-profile__grid">
                <Field label="Connected wallet">
                  <input value={walletAddress ?? '—'} readOnly />
                </Field>
                <Field label="Wallet provider">
                  <input value={walletName ?? 'Demo wallet'} readOnly />
                </Field>
                <Field label="Session length (hours)">
                  <select
                    value={security.sessionHours}
                    onChange={(e) =>
                      setSecurity((c) => ({ ...c, sessionHours: e.target.value }))
                    }
                  >
                    <option value="4">4</option>
                    <option value="8">8</option>
                    <option value="12">12</option>
                    <option value="24">24</option>
                  </select>
                </Field>
              </div>
              <div className="pp-risk-toggles" style={{ marginTop: '0.85rem' }}>
                <label className="pp-field pp-field--row">
                  <span>Enable MFA (email / authenticator)</span>
                  <input
                    type="checkbox"
                    checked={security.mfaEnabled}
                    onChange={(e) =>
                      setSecurity((c) => ({ ...c, mfaEnabled: e.target.checked }))
                    }
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>Login alerts</span>
                  <input
                    type="checkbox"
                    checked={security.loginAlerts}
                    onChange={(e) =>
                      setSecurity((c) => ({ ...c, loginAlerts: e.target.checked }))
                    }
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>Re-auth for withdraw &amp; kill switch</span>
                  <input
                    type="checkbox"
                    checked={security.reauthWithdraw}
                    onChange={(e) =>
                      setSecurity((c) => ({ ...c, reauthWithdraw: e.target.checked }))
                    }
                  />
                </label>
                <label className="pp-field pp-field--row">
                  <span>Allow activity export</span>
                  <input
                    type="checkbox"
                    checked={security.exportAllowed}
                    onChange={(e) =>
                      setSecurity((c) => ({ ...c, exportAllowed: e.target.checked }))
                    }
                  />
                </label>
              </div>
              <div className="pp-risk-controls__footer" style={{ marginTop: '1rem' }}>
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost"
                  onClick={() => setActiveNav('wallet')}
                >
                  <Wallet size={15} strokeWidth={1.75} />
                  Open wallet rails
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost"
                  onClick={() => {
                    flash('Session export queued (demo)');
                  }}
                >
                  Export session log
                </button>
                <button type="button" className="lm-btn lm-btn--danger" onClick={onDisconnect}>
                  Disconnect wallet
                </button>
              </div>
            </section>
          ) : null}

          {tab === 'upgrade' ? (
            <section className="lm-panel lm-profile__panel">
              <div className="lm-panel__head">
                <div>
                  <h2>Liquidity Factory upgrade</h2>
                  <p>
                    Progressive ranks unlock the path — KYC + agency setup turn solo makers into
                    multi-seat agencies
                  </p>
                </div>
              </div>

              <div className="lm-profile__kyb-board">
                <div className="lm-profile__kyb-summary">
                  <Lock size={18} strokeWidth={1.75} />
                  <div>
                    <strong>
                      Current · {rankMeta?.label ?? 'Apprentice'} · Factory locked
                    </strong>
                    <p>
                      Complete KYC, file agency details, then request upgrade. Private routers,
                      bot fleets, and institutional rails stay upcoming until approved.
                    </p>
                  </div>
                </div>
                <ul>
                  <li>
                    <strong>KYC packet</strong>
                    <span className="lm-pill lm-pill--watch">{kyc.status}</span>
                  </li>
                  <li>
                    <strong>Agency draft</strong>
                    <span className="lm-pill lm-pill--draft">
                      {agency.legalName ? 'Started' : 'Not started'}
                    </span>
                  </li>
                  <li>
                    <strong>Rank gate</strong>
                    <span className="lm-pill lm-pill--draft">Agency / Factory upcoming</span>
                  </li>
                </ul>
              </div>

              <ul className="pp-locked-grid" style={{ marginTop: '1rem' }}>
                {LOCKED_FEATURES.slice(0, 4).map((f) => (
                  <li key={f.id} className="pp-locked-card">
                    <div className="pp-locked-card__top">
                      <Lock size={14} strokeWidth={1.9} aria-hidden="true" />
                      <span className="lm-pill lm-pill--watch">Upcoming</span>
                    </div>
                    <strong className="lm-row-title">{f.title}</strong>
                    <span className="lm-row-meta">{f.audience}</span>
                    <p className="pp-muted">{f.pitch}</p>
                    <em className="pp-locked-note">{f.requires}</em>
                  </li>
                ))}
              </ul>

              <div className="pp-risk-controls__footer" style={{ marginTop: '1rem' }}>
                <button type="button" className="lm-btn lm-btn--primary" onClick={requestFactory}>
                  <Factory size={15} strokeWidth={1.75} />
                  Request Factory upgrade
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost"
                  onClick={() => setTab('kyc')}
                >
                  Continue KYC
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost"
                  onClick={() => setTab('standing')}
                >
                  Maker standing
                </button>
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
