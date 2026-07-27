import { useMemo, useState } from 'react';
import {
  formatContractType,
  formatUsd,
  inferPathway,
  marketContractType,
  pathwayMeta,
} from '@opfico/liquidity-domain';
import {
  Check,
  CircleDollarSign,
  ClipboardCheck,
  Layers3,
  Scale,
  Sparkles,
} from 'lucide-react';
import {
  FlowFooterStatus,
  FlowLegend,
  FlowOverlay,
  FlowProfileCard,
  FlowSectionHead,
  FlowVerifyStrip,
  type FlowStepDef,
} from '../components/desk/FlowStudio';
import { BusyLabel } from '../components/desk/LoadingPrimitives';
import { useDesk } from '../domain/DeskContext';
import { evaluateRiskGate } from '../domain/store';
import { useBusyAction } from '../hooks/useBusyAction';
import { estimateEarnUsd } from '../live/makerAwareness';
import { PathwayThumb } from '../visuals/thumbs';

const FLOW_STEPS: FlowStepDef[] = [
  { id: 'capacity', label: 'Capacity', hint: 'Size the clip', icon: CircleDollarSign },
  { id: 'legs', label: 'Legs', hint: 'Answer weights', icon: Layers3 },
  { id: 'terms', label: 'Terms', hint: 'Escrow & SLA', icon: ClipboardCheck },
  { id: 'confirm', label: 'Confirm', hint: 'Accept & execute', icon: Scale },
];

type StepId = 'capacity' | 'legs' | 'terms' | 'confirm';

function venueInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'VX'
  );
}

export function CommitWizard() {
  const { commitWizardOfferId, closeCommitWizard, offers, state, commit } = useDesk();
  const offer = offers.find((o) => o.requestId === commitWizardOfferId) ?? null;
  const [step, setStep] = useState<StepId>('capacity');
  const [capacity, setCapacity] = useState(25_000);
  const [legWeights, setLegWeights] = useState<Record<string, number>>({});
  const [acceptEscrow, setAcceptEscrow] = useState(false);
  const [acceptSla, setAcceptSla] = useState(false);
  const [acceptRisk, setAcceptRisk] = useState(false);
  const submitBusy = useBusyAction(720);

  const defaults = useMemo(() => {
    if (!offer) return {};
    if (offer.allocations?.length) {
      return Object.fromEntries(offer.allocations.map((a) => [a.marketId, a.weightPct]));
    }
    const even = Math.round(100 / Math.max(offer.markets.length, 1));
    return Object.fromEntries(offer.markets.map((m) => [m.id, even]));
  }, [offer]);

  if (!offer) return null;

  const path = inferPathway(offer);
  const pathMeta = pathwayMeta(path);
  const weights = { ...defaults, ...legWeights };
  const isCampaign = offer.kind === 'campaign' || path === 'campaign_basket' || offer.kind === 'mandate';
  const isFund = path === 'managed_fund' || offer.kind === 'fund';
  const isRfq = path === 'competitive_rfq' || path === 'private_rfq';
  const marketIds = isCampaign
    ? offer.markets.filter((m) => (weights[m.id] ?? 0) > 0).map((m) => m.id)
    : offer.markets.map((m) => m.id);

  const weightSum = isCampaign
    ? offer.markets.reduce((s, m) => s + (weights[m.id] ?? 0), 0)
    : 100;
  const maxCommit = state.risk.controls.maxCommitUsd;
  const commitGate = evaluateRiskGate(state, 'commit', {
    capacityUsd: capacity,
    marketIds,
  });
  const capacityOk =
    capacity > 0 &&
    capacity <= state.wallet.availableUsd &&
    capacity <= maxCommit &&
    commitGate.ok;
  const legsOk = !isCampaign || (marketIds.length > 0 && weightSum > 0);
  const termsOk = acceptEscrow && acceptSla && acceptRisk;
  const canSubmit = capacityOk && legsOk && termsOk && marketIds.length > 0;
  const earnEst = estimateEarnUsd(offer, capacity);
  const incentivePool =
    offer.rewardPoolUsd > 0 ? offer.rewardPoolUsd : (offer.incentives?.poolUsd ?? 0);

  const evenWeights = () => {
    const even = Math.round(100 / Math.max(offer.markets.length, 1));
    setLegWeights(Object.fromEntries(offer.markets.map((m) => [m.id, even])));
  };

  const visibleSteps = isCampaign
    ? FLOW_STEPS
    : FLOW_STEPS.filter((s) => s.id !== 'legs');
  const visibleIndex = Math.max(
    0,
    visibleSteps.findIndex((s) => s.id === step),
  );

  const readyForStep =
    step === 'capacity'
      ? capacityOk
      : step === 'legs'
        ? legsOk
        : step === 'terms'
          ? termsOk
          : canSubmit;

  const blockedText =
    step === 'capacity' && !capacityOk
      ? state.risk.controls.killSwitch
        ? 'Kill switch armed — clear it under Self Risk'
        : !commitGate.ok
          ? commitGate.reason ?? 'Blocked by desk risk controls'
          : capacity > maxCommit
            ? `Exceeds desk max commit ${formatUsd(maxCommit)}`
            : capacity > state.wallet.availableUsd
              ? `Capacity exceeds available ${formatUsd(state.wallet.availableUsd)}`
              : 'Enter a capacity above zero'
      : step === 'legs' && !legsOk
        ? 'Assign weight to at least one market leg'
        : step === 'terms' && !termsOk
          ? 'Accept escrow, SLA, and risk attestation to continue'
          : 'Complete this step to continue';

  const goNext = () => {
    if (step === 'capacity') setStep(isCampaign ? 'legs' : 'terms');
    else if (step === 'legs') setStep('terms');
    else if (step === 'terms') setStep('confirm');
    else {
      void submitBusy.run(() => {
        commit({
          offerId: offer.requestId,
          capacityUsd: capacity,
          marketIds,
          weights: isCampaign
            ? Object.fromEntries(marketIds.map((id) => [id, weights[id] ?? 0]))
            : undefined,
        });
      });
    }
  };

  const goBack = () => {
    if (step === 'confirm') setStep('terms');
    else if (step === 'terms') setStep(isCampaign ? 'legs' : 'capacity');
    else if (step === 'legs') setStep('capacity');
    else closeCommitWizard();
  };

  const profileFacts = isFund
    ? [
        { label: 'Pathway', value: pathMeta.label },
        { label: 'Fund AUM', value: formatUsd(offer.capitalUsd) },
        { label: 'Incentive', value: formatUsd(incentivePool) },
        { label: 'Est. earn', value: `~${formatUsd(earnEst)}` },
        { label: 'Escrow', value: formatUsd(offer.escrow.requiredUsd) },
        { label: 'Your free', value: formatUsd(state.wallet.availableUsd) },
      ]
    : [
        { label: 'Pathway', value: pathMeta.label },
        { label: 'Demand', value: formatUsd(offer.capitalUsd) },
        { label: 'Est. earn', value: `~${formatUsd(earnEst)}` },
        ...(incentivePool > 0 ? [{ label: 'Reward pool', value: formatUsd(incentivePool) }] : []),
        { label: 'Max spread', value: `${offer.maxSpreadBps} bps` },
        { label: 'Your free', value: formatUsd(state.wallet.availableUsd) },
      ];

  const confirmIdle = isFund
    ? `Subscribe · ${formatUsd(capacity)}`
    : isRfq
      ? `Accept RFQ · ${formatUsd(capacity)}`
      : `${pathMeta.cta} · ${formatUsd(capacity)}`;

  return (
    <FlowOverlay
      open
      onClose={closeCommitWizard}
      backEyebrow="Go back to"
      backLabel={step === 'capacity' ? 'Makerbook' : 'Previous step'}
      onBack={goBack}
      steps={visibleSteps}
      stepIndex={visibleIndex}
      onStepSelect={(index) => {
        const ids = visibleSteps.map((s) => s.id as StepId);
        if (index <= visibleIndex) setStep(ids[index]);
      }}
      workProgress={
        step === 'capacity'
          ? 22
          : step === 'legs'
            ? 48
            : step === 'terms'
              ? 72
              : canSubmit
                ? 100
                : 88
      }
      size="xl"
      profile={
        <FlowProfileCard
          cover={<PathwayThumb id={path} size="hero" />}
          mark={venueInitials(offer.venueName)}
          title={offer.title}
          subtitle={`${pathMeta.shortLabel} · ${offer.venueName}`}
          badge={`${offer.fillPct}% ${isFund ? 'subscribed' : 'fill'}`}
          facts={profileFacts}
        />
      }
      footerStatus={
        <FlowFooterStatus
          ready={readyForStep && !offer.pathwayLocked}
          readyText={
            step === 'confirm'
              ? `${confirmIdle} → execution desk`
              : step === 'terms'
                ? 'Terms ready — review confirm'
                : 'Step ready — continue'
          }
          blockedText={offer.pathwayLocked ? 'This pathway is upcoming' : blockedText}
        />
      }
      footerActions={
        <>
          {step === 'legs' ? (
            <button type="button" className="lm-btn lm-btn--ghost lm-btn--compact" onClick={evenWeights}>
              Quick-fill even
            </button>
          ) : null}
          {step === 'capacity' ? (
            <button
              type="button"
              className="lm-btn lm-btn--ghost lm-btn--compact"
              onClick={() =>
                setCapacity(
                  Math.min(25_000, Math.max(1_000, Math.floor(state.wallet.availableUsd * 0.2))),
                )
              }
            >
              Quick-fill 20%
            </button>
          ) : null}
          <button
            type="button"
            className="lm-btn lm-btn--primary"
            disabled={!readyForStep || submitBusy.busy || Boolean(offer.pathwayLocked)}
            onClick={goNext}
          >
            <BusyLabel
              busy={submitBusy.busy}
              idle={step === 'confirm' ? confirmIdle : 'Continue'}
              busyText="Committing"
              progress={submitBusy.progress}
              remainingMs={submitBusy.remainingMs}
            />
          </button>
        </>
      }
    >
      {step === 'capacity' ? (
        <>
          <FlowSectionHead
            icon={CircleDollarSign}
            title={isFund ? 'Subscribe capital' : 'Size the commitment'}
            lede={
              isFund
                ? 'Choose how much to subscribe into this managed MM fund. No quoting required — you take passive exposure to the desk’s making P&L.'
                : `${pathMeta.blurb} Capacity posts to Force and unlocks consecutive execution on your router.`
            }
          />
          <FlowLegend>Capacity</FlowLegend>
          <label className="pp-field">
            <span>{isFund ? 'Subscription (USD)' : 'Capacity (USD)'}</span>
            <input
              type="number"
              min={1000}
              step={1000}
              max={Math.min(state.wallet.availableUsd, maxCommit)}
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value) || 0)}
            />
            <small>
              Available {formatUsd(state.wallet.availableUsd)} · desk max {formatUsd(maxCommit)} ·
              est. earn ~{formatUsd(earnEst)}
            </small>
          </label>
          <ul className="pp-commit-meter" aria-label="Clip preview">
            <li>
              <span>Escrow hold</span>
              <strong data-numeric>{formatUsd(offer.escrow.requiredUsd)}</strong>
            </li>
            <li>
              <span>Rebate stack</span>
              <strong data-numeric>
                {offer.incentives.depthRebateBps + offer.incentives.spreadRebateBps} bps
              </strong>
            </li>
            <li>
              <span>Max spread</span>
              <strong data-numeric>{offer.maxSpreadBps} bps</strong>
            </li>
            <li>
              <span>Markets</span>
              <strong data-numeric>{offer.markets.length}</strong>
            </li>
          </ul>
          <FlowVerifyStrip
            tone={capacityOk ? 'success' : 'warn'}
            label={capacityOk ? 'Within wallet & risk bands' : 'Capacity out of band'}
            detail={
              capacityOk
                ? `${formatUsd(capacity)} of ${formatUsd(state.wallet.availableUsd)} available`
                : blockedText
            }
          />
        </>
      ) : null}

      {step === 'legs' ? (
        <>
          <FlowSectionHead
            icon={Layers3}
            title="Weight basket legs"
            lede="Campaign capital can sit across markets. Zero-weight legs are dropped from the Force slot. Weights carry into your open position."
          />
          <FlowLegend count={`${marketIds.length}/${offer.markets.length}`}>Basket legs</FlowLegend>
          <div className="pp-legs">
            {offer.markets.map((m) => (
              <label key={m.id} className="pp-field pp-field--row">
                <span>
                  <strong className="lm-row-title">{m.title}</strong>
                  <em className="lm-row-meta">
                    {formatContractType(marketContractType(m))}
                    {(m.outcomes ?? []).length
                      ? ` · ${(m.outcomes ?? []).map((o) => o.label).join('/')}`
                      : ''}
                    {m.liquidityUsd != null ? ` · book ${formatUsd(m.liquidityUsd)}` : ''}
                  </em>
                </span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={weights[m.id] ?? 0}
                  onChange={(e) =>
                    setLegWeights((w) => ({ ...w, [m.id]: Number(e.target.value) || 0 }))
                  }
                />
                <em>% weight</em>
              </label>
            ))}
          </div>
          <FlowVerifyStrip
            tone={legsOk ? 'success' : 'warn'}
            label={legsOk ? `${marketIds.length} legs active` : 'No active legs'}
            detail={`Weight sum ${weightSum}% · ${marketIds.length} markets in commit`}
          />
        </>
      ) : null}

      {step === 'terms' ? (
        <>
          <FlowSectionHead
            icon={ClipboardCheck}
            title="Accept escrow & SLA"
            lede="Serious commits bind capital under Clearing rules. Review hold, KPI, and risk before Force mirrors the slot."
          />
          <FlowLegend>Terms</FlowLegend>
          <ul className="pp-commit-terms">
            <li>
              <strong>Escrow</strong>
              <span>
                {formatUsd(offer.escrow.requiredUsd)} required · release at{' '}
                {offer.escrow.releaseAtFillPct}% fill
                {offer.escrow.holdOnFlaggedProvider ? ' · hold if provider flagged' : ''}
              </span>
            </li>
            <li>
              <strong>SLA / KPI</strong>
              <span>
                Partial fill target {offer.kpi.partialFillPct}% · max spread {offer.maxSpreadBps}{' '}
                bps
                {offer.procurementPlan.rfqDeadlineHours
                  ? ` · RFQ window ${offer.procurementPlan.rfqDeadlineHours}h`
                  : ''}
              </span>
            </li>
            <li>
              <strong>Risk gate</strong>
              <span>
                {commitGate.ok
                  ? 'Desk risk allows this commit'
                  : commitGate.reason ?? 'Blocked by risk'}
                {state.risk.controls.killSwitch ? ' · kill switch armed' : ''}
              </span>
            </li>
          </ul>
          <div className="pp-commit-attest">
            <label className="pp-field pp-field--row">
              <span>I accept escrow hold and release schedule</span>
              <input
                type="checkbox"
                checked={acceptEscrow}
                onChange={(e) => setAcceptEscrow(e.target.checked)}
              />
            </label>
            <label className="pp-field pp-field--row">
              <span>I accept pathway SLA / KPI and spread band</span>
              <input
                type="checkbox"
                checked={acceptSla}
                onChange={(e) => setAcceptSla(e.target.checked)}
              />
            </label>
            <label className="pp-field pp-field--row">
              <span>I attest capacity is within desk risk policy</span>
              <input
                type="checkbox"
                checked={acceptRisk}
                onChange={(e) => setAcceptRisk(e.target.checked)}
              />
            </label>
          </div>
          <FlowVerifyStrip
            tone={termsOk ? 'success' : 'warn'}
            label={termsOk ? 'Terms accepted' : 'Attestations required'}
            detail={
              termsOk
                ? 'Next: confirm allocation and open consecutive execution'
                : blockedText
            }
          />
        </>
      ) : null}

      {step === 'confirm' ? (
        <>
          <FlowSectionHead
            icon={Sparkles}
            title={isFund ? 'Confirm subscription' : 'Confirm allocation'}
            lede={
              isFund
                ? 'Accept to subscribe capacity into the fund sleeve. Manager Force mirrors the LP slot when Clearing is live.'
                : isRfq
                  ? 'Accept to lock RFQ capacity. Execution terminal opens next so you can post a competitive quote immediately.'
                  : 'Accept to post capacity on Manager Force. Execution terminal opens for consecutive quoting and fills.'
            }
          />
          <FlowLegend>Summary</FlowLegend>
          <ul className="lm-flow__status-list">
            <li>
              <Check size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                <strong>{formatUsd(capacity)}</strong> {isFund ? 'subscription' : 'capacity'} ·{' '}
                {offer.title}
              </span>
            </li>
            <li>
              <Check size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                {offer.venueName} · {pathMeta.label} · est. earn ~{formatUsd(earnEst)}
              </span>
            </li>
            <li>
              <Check size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                {marketIds.length} market{marketIds.length === 1 ? '' : 's'} · escrow{' '}
                {formatUsd(offer.escrow.requiredUsd)} · release @ {offer.escrow.releaseAtFillPct}%
              </span>
            </li>
            {isCampaign ? (
              <li>
                <Check size={14} strokeWidth={2} aria-hidden="true" />
                <span>
                  Basket weights ·{' '}
                  {marketIds
                    .map((id) => {
                      const m = offer.markets.find((x) => x.id === id);
                      return `${m?.title ?? id} ${weights[id] ?? 0}%`;
                    })
                    .slice(0, 3)
                    .join(' · ')}
                  {marketIds.length > 3 ? '…' : ''}
                </span>
              </li>
            ) : null}
            {isRfq ? (
              <li>
                <Check size={14} strokeWidth={2} aria-hidden="true" />
                <span>
                  RFQ — post quote in execution terminal
                  {offer.procurementPlan.rfqDeadlineHours
                    ? ` within ${offer.procurementPlan.rfqDeadlineHours}h`
                    : ''}
                  .
                </span>
              </li>
            ) : null}
            {isFund ? (
              <li>
                <Check size={14} strokeWidth={2} aria-hidden="true" />
                <span>Passive sleeve — no two-sided quoting required from your desk.</span>
              </li>
            ) : (
              <li>
                <Check size={14} strokeWidth={2} aria-hidden="true" />
                <span>Next step · consecutive trade execution opens on confirm.</span>
              </li>
            )}
          </ul>
          <FlowVerifyStrip
            tone={canSubmit ? 'success' : 'warn'}
            label={
              canSubmit
                ? isFund
                  ? 'Ready to subscribe'
                  : isRfq
                    ? 'Ready to accept RFQ'
                    : 'Ready to accept & execute'
                : 'Blocked'
            }
            detail={
              canSubmit
                ? isFund
                  ? 'Fund share accrues with the managing desk’s making P&L.'
                  : 'Force mirrors this slot · terminal opens for quotes and fills.'
                : blockedText
            }
          />
        </>
      ) : null}
    </FlowOverlay>
  );
}
