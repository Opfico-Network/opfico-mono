import { useEffect, useMemo, useState } from 'react';
import type { PortAuthMethodId, PortConnectInput, VenuePort } from '@opfico/liquidity-domain';
import {
  Cable,
  Check,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';
import {
  FlowChoiceCard,
  FlowFooterStatus,
  FlowLegend,
  FlowOverlay,
  FlowProfileCard,
  FlowSectionHead,
  FlowVerifyStrip,
  type FlowStepDef,
} from '../components/desk/FlowStudio';
import { BusyLabel } from '../components/desk/LoadingPrimitives';
import { StatusProgress } from '../components/desk/StatusPrimitives';
import { useBusyAction } from '../hooks/useBusyAction';

type Step = 'requirements' | 'auth' | 'capabilities' | 'handshake' | 'done';

const FLOW_STEPS: FlowStepDef[] = [
  { id: 'requirements', label: 'Requirements', hint: 'Exchange gates', icon: ShieldCheck },
  { id: 'auth', label: 'Authentication', hint: 'Verify credentials', icon: KeyRound },
  { id: 'capabilities', label: 'Capabilities', hint: 'Grant scopes', icon: Workflow },
  { id: 'handshake', label: 'Handshake', hint: 'API verify', icon: Cable },
  { id: 'done', label: 'Attach', hint: 'Bind to desk', icon: Sparkles },
];

const STEP_IDS: Step[] = ['requirements', 'auth', 'capabilities', 'handshake', 'done'];

type Props = {
  port: VenuePort;
  onClose: () => void;
  onConnect: (input: PortConnectInput) => void;
};

function demoPrefill(port: VenuePort, methodId: PortAuthMethodId): Record<string, string> {
  const out: Record<string, string> = {};
  const method = port.connectionSpec.authMethods.find((m) => m.id === methodId);
  for (const f of method?.fields ?? []) {
    if (f.id === 'apiKey') out[f.id] = `pk_demo_${port.shortName.toLowerCase()}_8f3a`;
    else if (f.id === 'apiSecret' || f.id === 'clientSecret' || f.id === 'webhookSecret')
      out[f.id] = `sk_demo_${port.shortName.toLowerCase()}_secret`;
    else if (f.id === 'egressIp') out[f.id] = '203.0.113.42';
    else if (f.id === 'deskCode') out[f.id] = `HRB-DESK-${port.shortName.toUpperCase()}`;
    else if (f.id === 'regionPin') out[f.id] = f.options?.[0] ?? 'SG';
    else if (f.id === 'webhookUrl') out[f.id] = `https://hooks.example.maker/${port.shortName.toLowerCase()}`;
    else if (f.id === 'memberId') out[f.id] = 'KALSHI-MEM-DEMO01';
    else if (f.id === 'kycAttest') out[f.id] = f.options?.[0] ?? '';
    else if (f.id === 'walletAddress' || f.id === 'proxyWallet')
      out[f.id] = '0xAbC1234567890dEf9876543210AbCdEf12345678';
    else if (f.id === 'signature')
      out[f.id] = '0xdeadbeefcafebabe0123456789abcdef0123456789abcdef';
    else if (f.id === 'authCode') out[f.id] = `nl_code_demo_${port.shortName}`;
    else if (f.id === 'clientId') out[f.id] = `oauth_${port.shortName.toLowerCase()}`;
    else if (f.id === 'tenant') out[f.id] = 'desk-eu-01';
    else if (f.id === 'accessToken') out[f.id] = 'oauth_access_demo_token';
    else if (f.required) out[f.id] = `demo_${f.id}`;
  }
  return out;
}

export function PortConnectWizard({ port, onClose, onConnect }: Props) {
  const spec = port.connectionSpec;
  const [step, setStep] = useState<Step>('requirements');
  const [authMethod, setAuthMethod] = useState<PortAuthMethodId>(spec.defaultAuthMethod);
  const [fields, setFields] = useState<Record<string, string>>(() =>
    demoPrefill(port, spec.defaultAuthMethod),
  );
  const [scopes, setScopes] = useState<string[]>(() =>
    spec.capabilities.filter((c) => c.required).map((c) => c.scope),
  );
  const [authVerified, setAuthVerified] = useState(false);
  const [handshakePct, setHandshakePct] = useState(0);
  const [handshakeLog, setHandshakeLog] = useState<string[]>([]);
  const [latencyMs, setLatencyMs] = useState(port.latencyMs);
  const handshakeBusy = useBusyAction(Math.max(900, spec.handshakeSteps.length * 380));
  const verifyBusy = useBusyAction(640);

  const method = useMemo(
    () => spec.authMethods.find((m) => m.id === authMethod) ?? spec.authMethods[0],
    [spec.authMethods, authMethod],
  );

  const stepIndex = STEP_IDS.indexOf(step);

  useEffect(() => {
    setFields(demoPrefill(port, authMethod));
    setAuthVerified(false);
  }, [authMethod, port]);

  const authValid = useMemo(() => {
    if (!method) return false;
    return method.fields
      .filter((f) => f.required)
      .every((f) => {
        const v = fields[f.id]?.trim();
        if (!v) return false;
        if (f.id === 'kycAttest' && /pending/i.test(v)) return false;
        if (f.kind === 'wallet' && v.length < 8) return false;
        if (f.id === 'signature' && v.length < 12) return false;
        return true;
      });
  }, [method, fields]);

  const requiredScopesOk = spec.capabilities
    .filter((c) => c.required)
    .every((c) => scopes.includes(c.scope));

  const workProgress =
    step === 'handshake'
      ? handshakePct
      : step === 'done'
        ? 100
        : Math.round(((stepIndex + (authVerified && step === 'auth' ? 0.5 : 0)) / FLOW_STEPS.length) * 100);

  const runHandshake = () => {
    setHandshakePct(0);
    setHandshakeLog([]);
    const steps = spec.handshakeSteps;
    const duration = Math.max(900, steps.length * 380);
    void handshakeBusy.run(() => undefined, duration);

    let i = 0;
    const tick = () => {
      if (i >= steps.length) {
        setHandshakePct(100);
        setLatencyMs(Math.round(port.latencyMs * (0.85 + Math.random() * 0.3)));
        setStep('done');
        return;
      }
      setHandshakeLog((prev) => [...prev, steps[i]]);
      setHandshakePct(Math.round(((i + 1) / steps.length) * 100));
      i += 1;
      window.setTimeout(tick, 360);
    };
    window.setTimeout(tick, 200);
  };

  const finish = () => {
    onConnect({
      venueId: port.id,
      authMethod,
      fields,
      scopes,
      handshakeLatencyMs: latencyMs,
    });
    onClose();
  };

  const canContinue =
    step === 'requirements' ||
    (step === 'auth' && authValid && authVerified) ||
    (step === 'capabilities' && requiredScopesOk) ||
    step === 'done';

  const blockedText =
    step === 'auth' && !authValid
      ? 'Complete required credential fields'
      : step === 'auth' && !authVerified
        ? 'Verify credentials before continuing'
        : step === 'capabilities' && !requiredScopesOk
          ? 'Grant all required API scopes'
          : step === 'handshake'
            ? 'Handshake in progress…'
            : 'Complete this step to continue';

  const primaryAction = () => {
    if (step === 'requirements') setStep('auth');
    else if (step === 'auth') setStep('capabilities');
    else if (step === 'capabilities') {
      setStep('handshake');
      runHandshake();
    } else if (step === 'done') finish();
  };

  const primaryLabel =
    step === 'requirements'
      ? 'Continue to authentication'
      : step === 'auth'
        ? 'Continue to capabilities'
        : step === 'capabilities'
          ? 'Run API handshake'
          : step === 'done'
            ? 'Attach port to desk'
            : 'Working…';

  return (
    <FlowOverlay
      open
      onClose={onClose}
      backEyebrow="Go back to"
      backLabel="Ports"
      onBack={
        stepIndex > 0 && step !== 'handshake'
          ? () => setStep(STEP_IDS[Math.max(0, stepIndex - 1)])
          : onClose
      }
      steps={FLOW_STEPS}
      stepIndex={stepIndex}
      onStepSelect={(index) => {
        if (index < stepIndex && STEP_IDS[index] !== 'handshake') setStep(STEP_IDS[index]);
      }}
      workProgress={workProgress}
      size="xl"
      profile={
        <FlowProfileCard
          mark={port.shortName.slice(0, 2)}
          title={port.name}
          subtitle={`${port.exchangeType} · ${port.region}`}
          badge={port.status}
          facts={[
            { label: 'API', value: spec.apiBaseUrl.replace(/^https?:\/\//, '') },
            { label: 'Rate', value: `${spec.rateLimitRpm} rpm` },
            { label: 'Latency', value: `${latencyMs}ms` },
            { label: 'Demand', value: String(port.openDemand) },
          ]}
        >
          {port.notes ? <p className="pp-muted">{port.notes}</p> : null}
        </FlowProfileCard>
      }
      footerStatus={
        <FlowFooterStatus
          ready={canContinue}
          readyText={
            step === 'done'
              ? 'Handshake verified — attach to desk'
              : step === 'auth' && authVerified
                ? 'Credentials verified — continue'
                : 'Step ready — continue'
          }
          blockedText={blockedText}
        />
      }
      footerActions={
        <>
          {step === 'auth' ? (
            <button
              type="button"
              className="lm-btn lm-btn--ghost lm-btn--compact"
              onClick={() => setFields(demoPrefill(port, authMethod))}
            >
              Quick-fill
            </button>
          ) : null}
          {step === 'handshake' ? (
            <button type="button" className="lm-btn lm-btn--primary" disabled>
              <BusyLabel
                busy
                idle="Handshaking"
                busyText="Verifying"
                progress={handshakePct || handshakeBusy.progress}
                remainingMs={handshakeBusy.remainingMs}
              />
            </button>
          ) : (
            <button
              type="button"
              className="lm-btn lm-btn--primary"
              disabled={!canContinue}
              onClick={primaryAction}
            >
              {primaryLabel}
            </button>
          )}
        </>
      }
    >
      {step === 'requirements' ? (
        <>
          <FlowSectionHead
            icon={ShieldCheck}
            title="Review exchange requirements"
            lede={`${port.shortName} gates makers before demand is visible. Confirm KYC, IP, and auth posture before credentials.`}
          />
          <FlowLegend count={spec.requirements.length}>Exchange gates</FlowLegend>
          <ul className="lm-flow__status-list">
            {spec.requirements.map((r) => (
              <li key={r}>
                <Check size={14} strokeWidth={2} aria-hidden="true" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
          <div className="pp-stat-grid">
            <div>
              <span>KYC</span>
              <strong>{spec.kycRequired ? 'Required' : 'Not required'}</strong>
            </div>
            <div>
              <span>IP allowlist</span>
              <strong>{spec.ipAllowlistRequired ? 'Required' : 'Optional'}</strong>
            </div>
            <div>
              <span>Auth methods</span>
              <strong data-numeric>{spec.authMethods.length}</strong>
            </div>
            <div>
              <span>API capabilities</span>
              <strong data-numeric>{spec.capabilities.length}</strong>
            </div>
          </div>
        </>
      ) : null}

      {step === 'auth' && method ? (
        <>
          <FlowSectionHead
            icon={KeyRound}
            title="Select authentication type"
            lede="Choose the method this venue accepts, enter credentials, then verify before granting scopes."
            meta={
              method.docsUrl ? (
                <a className="lm-text-link" href={method.docsUrl} target="_blank" rel="noreferrer">
                  Docs →
                </a>
              ) : null
            }
          />
          <FlowLegend count={spec.authMethods.length}>Authentication method</FlowLegend>
          <div className="lm-flow__choice-grid">
            {spec.authMethods.map((m) => (
              <FlowChoiceCard
                key={m.id}
                selected={authMethod === m.id}
                onSelect={() => setAuthMethod(m.id)}
                title={m.label}
                detail={m.description}
                meta={m.id}
              />
            ))}
          </div>
          <FlowLegend>Credentials</FlowLegend>
          <div className="pp-form-grid">
            {method.fields.map((f) => (
              <label key={f.id} className="pp-field">
                <span>
                  {f.label}
                  {f.required ? ' *' : ''}
                </span>
                {f.kind === 'select' ? (
                  <select
                    value={fields[f.id] ?? ''}
                    onChange={(e) => {
                      setAuthVerified(false);
                      setFields((prev) => ({ ...prev, [f.id]: e.target.value }));
                    }}
                  >
                    <option value="">Select…</option>
                    {(f.options ?? []).map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={f.kind === 'password' ? 'password' : 'text'}
                    value={fields[f.id] ?? ''}
                    placeholder={f.placeholder}
                    onChange={(e) => {
                      setAuthVerified(false);
                      setFields((prev) => ({ ...prev, [f.id]: e.target.value }));
                    }}
                    autoComplete="off"
                  />
                )}
                {f.help ? <small className="lm-row-meta">{f.help}</small> : null}
              </label>
            ))}
          </div>
          <FlowVerifyStrip
            tone={authVerified ? 'success' : authValid ? 'info' : 'warn'}
            label={
              authVerified
                ? 'Credentials verified'
                : authValid
                  ? 'Ready to verify'
                  : 'Credentials incomplete'
            }
            detail={
              authVerified
                ? `${method.label} accepted · demo session`
                : 'Fill required fields, then verify against the exchange.'
            }
            action={
              <button
                type="button"
                className="lm-btn lm-btn--primary lm-btn--compact"
                disabled={!authValid || verifyBusy.busy || authVerified}
                onClick={() => {
                  void verifyBusy.run(() => setAuthVerified(true), 640);
                }}
              >
                <BusyLabel
                  busy={verifyBusy.busy}
                  idle={authVerified ? 'Verified' : 'Verify credentials'}
                  busyText="Verifying"
                  progress={verifyBusy.progress}
                  remainingMs={verifyBusy.remainingMs}
                />
              </button>
            }
          />
        </>
      ) : null}

      {step === 'capabilities' ? (
        <>
          <FlowSectionHead
            icon={Workflow}
            title="Grant API capabilities"
            lede={`Select scopes ${port.shortName} exposes to makers. Required scopes stay locked on.`}
          />
          <FlowLegend count={`${scopes.length}/${spec.capabilities.length}`}>Scopes</FlowLegend>
          <ul className="pp-cap-check">
            {spec.capabilities.map((c) => {
              const on = scopes.includes(c.scope);
              return (
                <li key={c.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={c.required}
                      onChange={() => {
                        if (c.required) return;
                        setScopes((prev) =>
                          on ? prev.filter((s) => s !== c.scope) : [...prev, c.scope],
                        );
                      }}
                    />
                    <span>
                      <strong>
                        {c.required ? <Lock size={11} strokeWidth={2} aria-hidden="true" /> : null}{' '}
                        {c.label}
                      </strong>
                      <em>{c.scope}</em>
                      <span className="pp-muted">{c.description}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <FlowVerifyStrip
            tone={requiredScopesOk ? 'success' : 'warn'}
            label={requiredScopesOk ? 'Required scopes granted' : 'Required scopes missing'}
            detail={`${scopes.length} scopes selected for the handshake.`}
          />
        </>
      ) : null}

      {step === 'handshake' || step === 'done' ? (
        <>
          <FlowSectionHead
            icon={Cable}
            title={step === 'done' ? 'Handshake verified' : 'Running API handshake'}
            lede={
              step === 'done'
                ? 'Exchange accepted the session. Attach this port so demand routes to your desk.'
                : 'Validating credentials, scopes, and channel health with the venue.'
            }
          />
          <StatusProgress
            value={handshakePct}
            label={step === 'done' ? `Verified · ${latencyMs}ms` : 'Verifying with exchange'}
            tone={step === 'done' ? 'success' : 'progress'}
          />
          <FlowLegend count={`${handshakeLog.length}/${spec.handshakeSteps.length}`}>
            Handshake tape
          </FlowLegend>
          <ul className="pp-handshake-log">
            {handshakeLog.map((line) => (
              <li key={line}>
                <Check size={14} strokeWidth={2} aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
            {step === 'handshake' && handshakeLog.length < spec.handshakeSteps.length ? (
              <li className="is-pending">Running next check…</li>
            ) : null}
          </ul>
          {step === 'done' ? (
            <div className="pp-stat-grid">
              <div>
                <span>Auth</span>
                <strong>{method?.label}</strong>
              </div>
              <div>
                <span>Scopes</span>
                <strong data-numeric>{scopes.length}</strong>
              </div>
              <div>
                <span>Latency</span>
                <strong data-numeric>{latencyMs}ms</strong>
              </div>
              <div>
                <span>Endpoint</span>
                <strong>{spec.apiBaseUrl.replace(/^https?:\/\//, '')}</strong>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </FlowOverlay>
  );
}
