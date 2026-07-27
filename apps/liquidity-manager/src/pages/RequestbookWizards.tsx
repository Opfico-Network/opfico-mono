import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import {
  ArrowRight,
  Check,
  CircleDollarSign,
  Crosshair,
  Gift,
  Layers3,
  Megaphone,
  Route,
  Scale,
  Sparkles,
  Target,
  Undo2,
  type LucideProps,
} from 'lucide-react';
import { EmptyGuide } from '../components/EmptyGuide';
import { BusyLabel, ViewStage, WaitMeter } from '../components/LoadingPrimitives';
import { bookImbalance, spreadCents } from '../liquidity/analytics';
import type { SyncedMarket } from '../markets/types';
import type { NetworkProvider } from '../providers/types';
import {
  OBJECTIVE_OPTIONS,
  PROCUREMENT_OPTIONS,
  formatUsd,
  objectiveLabel,
  procurementLabel,
} from '../requestbook/model';
import {
  INCENTIVE_SCHEDULE_OPTIONS,
  defaultCapacity,
  defaultEscrow,
  defaultIncentives,
  defaultKpi,
  defaultProcurementPlan,
  defaultRules,
  defaultSla,
  eligibleInviteProviders,
  equalAllocations,
  estimateEscrowUsd,
  marketGapScore,
  rankMarketsForProcurement,
  rebalanceAllocations,
  scheduleLabel,
  answerDepthTargets,
  sideDepthTargets,
  yesNoFromAnswerDepths,
} from '../requestbook/procurement';
import { formatContractType, inferContractType } from '@opfico/liquidity-domain';
import type {
  CapacityPlan,
  EscrowPlan,
  IncentiveProgram,
  KpiContract,
  LabLineage,
  LiquidityObjective,
  MarketAllocation,
  OutcomeDepthTarget,
  ProcurementMode,
  ProcurementPlan,
  QuotingRules,
  SideBias,
  SlaPlan,
} from '../requestbook/types';

export type CampaignSubmitPayload = {
  title: string;
  objective: LiquidityObjective;
  targetNotional: number;
  rewardPool: number;
  maxSpreadBps: number;
  procurement: ProcurementMode;
  marketIds: string[];
  notes: string;
  allocations: MarketAllocation[];
  kpi: KpiContract;
  rules: QuotingRules;
  incentives: IncentiveProgram;
  procurementPlan: ProcurementPlan;
  escrow: EscrowPlan;
  sla: SlaPlan;
  capacity: CapacityPlan;
  lineage?: LabLineage;
  spawnChildBroadcasts: boolean;
};

export type BroadcastSubmitPayload = {
  title: string;
  marketId: string;
  sideBias: SideBias;
  targetDepth: number;
  minYesDepthUsd: number;
  minNoDepthUsd: number;
  outcomeDepths: Array<{
    marketId: string;
    outcomeId: string;
    label: string;
    minDepthUsd: number;
  }>;
  maxSpreadBps: number;
  budget: number;
  procurement: ProcurementMode;
  notes: string;
  campaignId?: string;
  kpi: KpiContract;
  rules: QuotingRules;
  incentives: IncentiveProgram;
  procurementPlan: ProcurementPlan;
  escrow: EscrowPlan;
  sla: SlaPlan;
  capacity: CapacityPlan;
  lineage?: LabLineage;
};

type SeedCampaign = {
  title?: string;
  marketIds?: string[];
  notional?: number;
  procurement?: ProcurementMode;
  notes?: string;
  excludedProviderIds?: string[];
  lineage?: LabLineage;
};

type SeedBroadcast = {
  title?: string;
  marketId?: string;
  depth?: number;
  procurement?: ProcurementMode;
  notes?: string;
  excludedProviderIds?: string[];
  lineage?: LabLineage;
};

type WizardStepDef = {
  label: string;
  hint: string;
  icon: ComponentType<LucideProps>;
};

function WizardShell({
  title,
  subtitle,
  step,
  steps,
  stepDefs,
  stepIntent,
  onBack,
  onStepSelect,
  footerStatus,
  children,
  footer,
  busy = false,
  busyProgress,
  busyRemainingMs,
}: {
  title: string;
  subtitle: string;
  step: number;
  steps: string[];
  stepDefs?: WizardStepDef[];
  /** One-line "what you're deciding now" — shown under the active step. */
  stepIntent?: string;
  onBack: () => void;
  onStepSelect?: (index: number) => void;
  footerStatus?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
  busy?: boolean;
  busyProgress?: number;
  busyRemainingMs?: number;
}) {
  const progressPct = Math.round(((step + 1) / steps.length) * 100);
  const defs: WizardStepDef[] =
    stepDefs ??
    steps.map((label) => ({
      label,
      hint: 'Configure',
      icon: Layers3,
    }));

  return (
    <div
      className={[
        'lm-board',
        'lm-board--nested',
        'lm-rb',
        'lm-rb--wizard',
        'lm-rb--studio',
        busy ? 'is-busy' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      data-lm-tour="rb-wizard"
      aria-busy={busy || undefined}
    >
      <nav className="lm-router__stepper" aria-label="Requestbook steps">
        <button type="button" className="lm-router__stepper-back" onClick={onBack} disabled={busy}>
          <Undo2 size={16} strokeWidth={1.9} aria-hidden="true" />
          <span className="lm-router__stepper-back-copy">
            <small>Go back to</small>
            <strong>Requestbook</strong>
          </span>
        </button>
        <ol className="lm-router__stepper-list">
          {defs.map((item, index) => {
            const Icon = item.icon;
            const done = index < step;
            const active = index === step;
            return (
              <li
                key={item.label}
                className={[active ? 'is-active' : '', done ? 'is-done' : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                <button
                  type="button"
                  aria-current={active ? 'step' : undefined}
                  disabled={busy || index > step}
                  onClick={() => {
                    if (onStepSelect && index <= step) onStepSelect(index);
                  }}
                >
                  <span className="lm-router__stepper-icon" aria-hidden="true">
                    {done ? <Check size={14} strokeWidth={2.4} /> : <Icon size={14} strokeWidth={1.9} />}
                  </span>
                  <span className="lm-router__stepper-copy">
                    <strong>{item.label}</strong>
                    <small>{item.hint}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="lm-rb__wizard-brand" aria-hidden="true">
          <strong>{title}</strong>
          <span>{subtitle}</span>
        </div>
      </nav>

      <div
        className="lm-rb__wizard-progress-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressPct}
      >
        <i style={{ width: `${progressPct}%` }} />
      </div>

      {stepIntent ? (
        <p className="lm-rb__wizard-intent" role="status">
          <span>Now deciding</span>
          <strong>{stepIntent}</strong>
        </p>
      ) : null}

      <div className="lm-rb__wizard-body">
        <ViewStage stageKey={`step-${step}`} variant="slide">
          {children}
        </ViewStage>
      </div>

      {busy && busyProgress != null && busyRemainingMs != null ? (
        <div className="lm-rb__wizard-wait">
          <WaitMeter
            progress={busyProgress}
            remainingMs={busyRemainingMs}
            label="Publishing contract"
            compact
          />
        </div>
      ) : null}

      <footer className="lm-router__footer lm-rb__wizard-studio-foot">
        <div className="lm-router__footer-status">
          {footerStatus ?? (
            <p className="lm-router__footer-status">
              Step {step + 1} of {steps.length}
            </p>
          )}
        </div>
        <div className="lm-router__footer-actions">{footer}</div>
      </footer>
    </div>
  );
}

function DecisionSegment({
  eyebrow,
  title,
  detail,
  icon: Icon,
  children,
  tone,
}: {
  eyebrow?: string;
  title: string;
  detail?: string;
  icon?: ComponentType<LucideProps>;
  children: ReactNode;
  tone?: 'default' | 'policy' | 'warn';
}) {
  return (
    <section
      className={['lm-rb__segment', 'lm-rb__segment--studio', tone && tone !== 'default' ? `is-${tone}` : '']
        .filter(Boolean)
        .join(' ')}
    >
      <header className="lm-router__section-head lm-rb__segment-studio-head">
        {Icon ? (
          <span className="lm-router__section-icon" aria-hidden="true">
            <Icon size={18} strokeWidth={1.75} />
          </span>
        ) : null}
        <div>
          {eyebrow ? <p className="lm-rb__segment-eyebrow">{eyebrow}</p> : null}
          <h2>{title}</h2>
          {detail ? <p>{detail}</p> : null}
        </div>
      </header>
      <div className="lm-rb__segment-body">{children}</div>
    </section>
  );
}

function ImpactStrip({
  items,
}: {
  items: { id: string; label: string; value: string; hint?: string; tone?: 'ok' | 'warn' | 'critical' }[];
}) {
  return (
    <aside className="lm-rb__impact" aria-label="Live commercial impact">
      {items.map((item) => (
        <div
          key={item.id}
          className={item.tone ? `is-${item.tone}` : undefined}
        >
          <span>{item.label}</span>
          <strong data-numeric>{item.value}</strong>
          {item.hint ? <small>{item.hint}</small> : null}
        </div>
      ))}
    </aside>
  );
}

function PolicyToggle({
  checked,
  onChange,
  title,
  consequence,
  warnWhenOff = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  title: string;
  consequence: string;
  warnWhenOff?: boolean;
}) {
  const warn = warnWhenOff && !checked;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={[
        'lm-rb__policy',
        checked ? 'is-on' : 'is-off',
        warn ? 'is-warn' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={() => onChange(!checked)}
    >
      <span className="lm-rb__policy-copy">
        <strong>{title}</strong>
        <small>{consequence}</small>
        {warn ? <em>Off — provisioners keep accrued rebates even after breach.</em> : null}
      </span>
      <span className="lm-rb__policy-switch" aria-hidden="true">
        <i />
      </span>
    </button>
  );
}

function ProcurementPicker({
  value,
  onChange,
}: {
  value: ProcurementMode;
  onChange: (v: ProcurementMode) => void;
}) {
  return (
    <fieldset className="lm-rb__choices">
      <legend>Procurement path</legend>
      <div className="lm-rb__choice-grid lm-rb__choice-grid--2">
        {PROCUREMENT_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className={value === opt.id ? 'is-selected' : undefined}
            onClick={() => onChange(opt.id)}
          >
            <strong>{opt.label}</strong>
            <small>{opt.hint}</small>
            <em>{opt.bestFor}</em>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function PathExtras({
  plan,
  setPlan,
  providers,
}: {
  plan: ProcurementPlan;
  setPlan: (p: ProcurementPlan) => void;
  providers: NetworkProvider[];
}) {
  const eligible = eligibleInviteProviders(providers, plan);
  function toggleInvite(id: string) {
    const on = plan.inviteProviderIds.includes(id);
    setPlan({
      ...plan,
      inviteProviderIds: on
        ? plan.inviteProviderIds.filter((x) => x !== id)
        : [...plan.inviteProviderIds, id],
    });
  }
  return (
    <div className="lm-rb__form lm-rb__form--desk">
      <DecisionSegment
        eyebrow="Path"
        title="How demand reaches provisioners"
        detail="Pick the route first — RFQ windows, directed reserves, and risk ceilings follow from it."
      >
        <ProcurementPicker
          value={plan.mode}
          onChange={(mode) =>
            setPlan({
              ...plan,
              mode,
              directedReservePct:
                mode === 'hybrid' ? 40 : mode === 'directed' ? 100 : 0,
              rfqDeadlineHours: mode === 'rfq' ? 12 : plan.rfqDeadlineHours,
            })
          }
        />
      </DecisionSegment>

      {(plan.mode === 'rfq' || plan.mode === 'hybrid' || plan.mode === 'directed') ? (
        <DecisionSegment
          eyebrow="Gates"
          title="Route parameters"
          detail="Tighten only what this path needs — leave the rest alone."
        >
          <div className="lm-rb__field-row lm-rb__field-row--auto">
            {(plan.mode === 'rfq' || plan.mode === 'hybrid') && (
              <label className="lm-rb__field">
                <span>RFQ / quote window (hours)</span>
                <input
                  type="number"
                  min={1}
                  value={plan.rfqDeadlineHours}
                  onChange={(e) =>
                    setPlan({ ...plan, rfqDeadlineHours: Number(e.target.value) || 1 })
                  }
                />
              </label>
            )}
            {(plan.mode === 'hybrid' || plan.mode === 'directed') && (
              <label className="lm-rb__field">
                <span>Directed reserve (%)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={plan.directedReservePct}
                  onChange={(e) =>
                    setPlan({
                      ...plan,
                      directedReservePct: Math.min(100, Number(e.target.value) || 0),
                    })
                  }
                />
              </label>
            )}
            <label className="lm-rb__field">
              <span>Max provider risk score</span>
              <input
                type="number"
                min={1}
                max={100}
                value={plan.maxRiskScore}
                onChange={(e) =>
                  setPlan({ ...plan, maxRiskScore: Number(e.target.value) || 70 })
                }
              />
            </label>
            <label className="lm-rb__field">
              <span>Min providers</span>
              <input
                type="number"
                min={1}
                value={plan.minProviders}
                onChange={(e) =>
                  setPlan({ ...plan, minProviders: Number(e.target.value) || 1 })
                }
              />
            </label>
          </div>
          {plan.excludedProviderIds.length > 0 ? (
            <p className="lm-rb__meta-hint">
              Lab exclusions locked:{' '}
              {plan.excludedProviderIds.map((id) => (
                <span key={id} className="lm-chip">
                  {providers.find((p) => p.id === id)?.name ?? id}
                </span>
              ))}
            </p>
          ) : null}
        </DecisionSegment>
      ) : (
        <DecisionSegment
          eyebrow="Gates"
          title="Open discovery floor"
          detail="Risk ceiling and minimum desk count for open broadcast."
        >
          <div className="lm-rb__field-row lm-rb__field-row--auto">
            <label className="lm-rb__field">
              <span>Max provider risk score</span>
              <input
                type="number"
                min={1}
                max={100}
                value={plan.maxRiskScore}
                onChange={(e) =>
                  setPlan({ ...plan, maxRiskScore: Number(e.target.value) || 70 })
                }
              />
            </label>
            <label className="lm-rb__field">
              <span>Min providers</span>
              <input
                type="number"
                min={1}
                value={plan.minProviders}
                onChange={(e) =>
                  setPlan({ ...plan, minProviders: Number(e.target.value) || 1 })
                }
              />
            </label>
          </div>
        </DecisionSegment>
      )}

      {(plan.mode === 'directed' || plan.mode === 'hybrid' || plan.mode === 'rfq') && (
        <DecisionSegment
          eyebrow="Shortlist"
          title="Invite / award desks"
          detail="Eligible provisioners under the risk ceiling — Force seeds from this list on launch."
        >
          <ul className="lm-rb__market-pick">
            {eligible.map((p) => {
              const on = plan.inviteProviderIds.includes(p.id);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className={on ? 'is-selected' : undefined}
                    onClick={() => toggleInvite(p.id)}
                  >
                    <span className="lm-rb__pick-mark" aria-hidden="true">
                      {on ? <Check size={12} strokeWidth={2.5} /> : null}
                    </span>
                    <span>
                      <strong>{p.name}</strong>
                      <small>
                        {p.region} · {p.desk} · risk {p.riskScore}
                      </small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {eligible.length === 0 ? (
            <p className="lm-desk__empty">
              No eligible providers — raise risk ceiling or clear exclusions.
            </p>
          ) : null}
        </DecisionSegment>
      )}
    </div>
  );
}

function IncentivesRulesForm({
  poolLabel,
  incentives,
  setIncentives,
  rules,
  setRules,
  sizeUsd,
  mode,
}: {
  poolLabel: string;
  incentives: IncentiveProgram;
  setIncentives: (v: IncentiveProgram) => void;
  rules: QuotingRules;
  setRules: (v: QuotingRules) => void;
  sizeUsd: number;
  mode: ProcurementMode;
}) {
  const allInBps =
    incentives.depthRebateBps + incentives.spreadRebateBps + incentives.fillQualityBps;
  const escrowPreview = estimateEscrowUsd({
    notionalOrDepth: sizeUsd,
    incentivePool: incentives.poolUsd,
    mode,
  });
  const rebateVsSpread =
    rules.maxSpreadBps > 0 ? allInBps / rules.maxSpreadBps : 0;
  const rebateTone =
    rebateVsSpread > 1 ? 'critical' : rebateVsSpread > 0.7 ? 'warn' : 'ok';

  return (
    <div className="lm-rb__form lm-rb__form--desk">
      <ImpactStrip
        items={[
          {
            id: 'pool',
            label: 'Incentive pool',
            value: formatUsd(incentives.poolUsd),
            hint: scheduleLabel(incentives.schedule),
          },
          {
            id: 'allin',
            label: 'All-in rebates',
            value: `${allInBps} bps`,
            hint: `vs max spread ${rules.maxSpreadBps} bps`,
            tone: rebateTone,
          },
          {
            id: 'escrow',
            label: 'Implied escrow',
            value: formatUsd(escrowPreview),
            hint: 'Updates Capacity step',
          },
          {
            id: 'claw',
            label: 'Clawback',
            value: incentives.clawbackOnBreach ? 'On' : 'Off',
            hint: incentives.clawbackOnBreach ? 'Breach forfeits accruals' : 'Keep on breach',
            tone: incentives.clawbackOnBreach ? 'ok' : 'warn',
          },
        ]}
      />

      <DecisionSegment
        eyebrow="Earn"
        title="Commercial incentives"
        detail="Budget and accrual shape — what provisioners get paid to keep the book tight."
      >
        <label className="lm-rb__field lm-rb__field--hero">
          <span>{poolLabel}</span>
          <input
            type="number"
            min={0}
            step={500}
            value={incentives.poolUsd}
            onChange={(e) =>
              setIncentives({ ...incentives, poolUsd: Number(e.target.value) || 0 })
            }
          />
        </label>
        <fieldset className="lm-rb__choices">
          <legend>Accrual schedule</legend>
          <div className="lm-rb__choice-grid">
            {INCENTIVE_SCHEDULE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={incentives.schedule === opt.id ? 'is-selected' : undefined}
                onClick={() => setIncentives({ ...incentives, schedule: opt.id })}
              >
                <strong>{opt.label}</strong>
                <small>{opt.hint}</small>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="lm-rb__rebate-block">
          <header>
            <strong>Rebate stack</strong>
            <span data-numeric>{allInBps} bps all-in</span>
          </header>
          <div className="lm-rb__field-row lm-rb__field-row--auto">
            <label className="lm-rb__field">
              <span>Depth rebate</span>
              <div className="lm-rb__field-unit">
                <input
                  type="number"
                  min={0}
                  value={incentives.depthRebateBps}
                  onChange={(e) =>
                    setIncentives({
                      ...incentives,
                      depthRebateBps: Number(e.target.value) || 0,
                    })
                  }
                />
                <em>bps</em>
              </div>
            </label>
            <label className="lm-rb__field">
              <span>Spread rebate</span>
              <div className="lm-rb__field-unit">
                <input
                  type="number"
                  min={0}
                  value={incentives.spreadRebateBps}
                  onChange={(e) =>
                    setIncentives({
                      ...incentives,
                      spreadRebateBps: Number(e.target.value) || 0,
                    })
                  }
                />
                <em>bps</em>
              </div>
            </label>
            <label className="lm-rb__field">
              <span>Fill quality</span>
              <div className="lm-rb__field-unit">
                <input
                  type="number"
                  min={0}
                  value={incentives.fillQualityBps}
                  onChange={(e) =>
                    setIncentives({
                      ...incentives,
                      fillQualityBps: Number(e.target.value) || 0,
                    })
                  }
                />
                <em>bps</em>
              </div>
            </label>
          </div>
        </div>
      </DecisionSegment>

      <DecisionSegment
        eyebrow="Breach policy"
        title="Clawback on SLA / quoting breach"
        detail="Separate from rebate rates — this decides whether accrued incentives survive a breach."
        tone="policy"
      >
        <PolicyToggle
          checked={incentives.clawbackOnBreach}
          onChange={(next) =>
            setIncentives({ ...incentives, clawbackOnBreach: next })
          }
          title="Clawback incentives on breach"
          consequence="Provisioners forfeit accrued rebates for the breach window when SLA or quoting rules fail."
          warnWhenOff
        />
      </DecisionSegment>

      <DecisionSegment
        eyebrow="Limits"
        title="Quoting & inventory rules"
        detail="Hard ceilings provisioners must respect on the prediction-market book."
      >
        <div className="lm-rb__field-row lm-rb__field-row--auto">
          <label className="lm-rb__field">
            <span>Max spread</span>
            <div className="lm-rb__field-unit">
              <input
                type="number"
                min={1}
                value={rules.maxSpreadBps}
                onChange={(e) =>
                  setRules({ ...rules, maxSpreadBps: Number(e.target.value) || 1 })
                }
              />
              <em>bps</em>
            </div>
          </label>
          <label className="lm-rb__field">
            <span>Min quote size</span>
            <input
              type="number"
              min={1}
              value={rules.minQuoteSize}
              onChange={(e) =>
                setRules({ ...rules, minQuoteSize: Number(e.target.value) || 1 })
              }
            />
          </label>
          <label className="lm-rb__field">
            <span>Max cancel rate</span>
            <div className="lm-rb__field-unit">
              <input
                type="number"
                min={1}
                max={100}
                value={rules.maxCancelRatePct}
                onChange={(e) =>
                  setRules({
                    ...rules,
                    maxCancelRatePct: Number(e.target.value) || 1,
                  })
                }
              />
              <em>%</em>
            </div>
          </label>
          <label className="lm-rb__field">
            <span>Inventory skew cap</span>
            <div className="lm-rb__field-unit">
              <input
                type="number"
                min={0}
                max={100}
                value={rules.inventorySkewPct}
                onChange={(e) =>
                  setRules({
                    ...rules,
                    inventorySkewPct: Number(e.target.value) || 0,
                  })
                }
              />
              <em>%</em>
            </div>
          </label>
        </div>
        {rebateTone !== 'ok' ? (
          <p className="lm-rb__hint">
            All-in rebates ({allInBps} bps) are{' '}
            {rebateTone === 'critical' ? 'above' : 'near'} the max spread ceiling (
            {rules.maxSpreadBps} bps). Tighten rebates or widen the spread gate.
          </p>
        ) : null}
      </DecisionSegment>
    </div>
  );
}

function CapacityForm({
  sizeUsd,
  poolUsd,
  mode,
  capacity,
  setCapacity,
  escrow,
  setEscrow,
  sla,
  setSla,
}: {
  sizeUsd: number;
  poolUsd: number;
  mode: ProcurementMode;
  capacity: CapacityPlan;
  setCapacity: (v: CapacityPlan) => void;
  escrow: EscrowPlan;
  setEscrow: (v: EscrowPlan) => void;
  sla: SlaPlan;
  setSla: (v: SlaPlan) => void;
}) {
  const suggested = estimateEscrowUsd({
    notionalOrDepth: sizeUsd,
    incentivePool: poolUsd,
    mode,
  });
  const forceUsd = Math.round(sizeUsd * (capacity.targetCoveragePct / 100));
  return (
    <div className="lm-rb__form lm-rb__form--desk">
      <ImpactStrip
        items={[
          {
            id: 'force',
            label: 'Force target',
            value: formatUsd(forceUsd),
            hint: `${capacity.targetCoveragePct}% of contract size`,
          },
          {
            id: 'escrow',
            label: 'Escrow lock',
            value: formatUsd(escrow.requiredUsd),
            hint: `Suggested ${formatUsd(suggested)}`,
            tone: escrow.requiredUsd < suggested * 0.9 ? 'warn' : 'ok',
          },
          {
            id: 'release',
            label: 'Clearing release',
            value: `${escrow.releaseAtFillPct}% fill`,
            hint: 'Pay gate in Clearing House',
          },
          {
            id: 'seed',
            label: 'Auto-seed Force',
            value: capacity.autoSeedForce ? 'On' : 'Off',
            tone: capacity.autoSeedForce ? 'ok' : 'warn',
          },
        ]}
      />

      <DecisionSegment
        eyebrow="Capacity"
        title="Force coverage plan"
        detail="Who must show up — launch can auto-seed Force slots from the invite shortlist."
      >
        <div className="lm-rb__field-row lm-rb__field-row--auto">
          <label className="lm-rb__field">
            <span>Target Force coverage</span>
            <div className="lm-rb__field-unit">
              <input
                type="number"
                min={10}
                max={100}
                value={capacity.targetCoveragePct}
                onChange={(e) =>
                  setCapacity({
                    ...capacity,
                    targetCoveragePct: Number(e.target.value) || 10,
                  })
                }
              />
              <em>%</em>
            </div>
          </label>
          <label className="lm-rb__field">
            <span>Preferred regions</span>
            <input
              value={capacity.preferredRegions.join(', ')}
              onChange={(e) =>
                setCapacity({
                  ...capacity,
                  preferredRegions: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="US-East, EU-West"
            />
          </label>
        </div>
        <PolicyToggle
          checked={capacity.autoSeedForce}
          onChange={(next) => setCapacity({ ...capacity, autoSeedForce: next })}
          title="Auto-seed Force slots on launch"
          consequence="Assign invite shortlist into Force capacity when this contract goes live."
        />
      </DecisionSegment>

      <DecisionSegment
        eyebrow="Clearing"
        title="Escrow & release gates"
        detail={`Suggested lock ${formatUsd(suggested)} — Clearing releases capital at the fill threshold.`}
      >
        <div className="lm-rb__field-row lm-rb__field-row--auto">
          <label className="lm-rb__field">
            <span>Escrow required</span>
            <div className="lm-rb__field-unit">
              <input
                type="number"
                min={0}
                step={500}
                value={escrow.requiredUsd}
                onChange={(e) =>
                  setEscrow({ ...escrow, requiredUsd: Number(e.target.value) || 0 })
                }
              />
              <em>USD</em>
            </div>
          </label>
          <label className="lm-rb__field">
            <span>Release at fill</span>
            <div className="lm-rb__field-unit">
              <input
                type="number"
                min={1}
                max={100}
                value={escrow.releaseAtFillPct}
                onChange={(e) =>
                  setEscrow({
                    ...escrow,
                    releaseAtFillPct: Number(e.target.value) || 1,
                  })
                }
              />
              <em>%</em>
            </div>
          </label>
        </div>
        <PolicyToggle
          checked={escrow.holdOnFlaggedProvider}
          onChange={(next) =>
            setEscrow({ ...escrow, holdOnFlaggedProvider: next })
          }
          title="Hold settlement for flagged / paused providers"
          consequence="Clearing keeps escrow locked when a provisioner is flagged or paused mid-contract."
        />
      </DecisionSegment>

      <DecisionSegment
        eyebrow="SLA"
        title="Service levels"
        detail="Uptime and response floors measured across the contract window."
      >
        <div className="lm-rb__field-row lm-rb__field-row--auto">
          <label className="lm-rb__field">
            <span>Quote uptime</span>
            <div className="lm-rb__field-unit">
              <input
                type="number"
                min={50}
                max={100}
                value={sla.quoteUptimePct}
                onChange={(e) =>
                  setSla({ ...sla, quoteUptimePct: Number(e.target.value) || 50 })
                }
              />
              <em>%</em>
            </div>
          </label>
          <label className="lm-rb__field">
            <span>Max response</span>
            <div className="lm-rb__field-unit">
              <input
                type="number"
                min={1}
                value={sla.maxResponseMins}
                onChange={(e) =>
                  setSla({ ...sla, maxResponseMins: Number(e.target.value) || 1 })
                }
              />
              <em>min</em>
            </div>
          </label>
          <label className="lm-rb__field">
            <span>Window</span>
            <div className="lm-rb__field-unit">
              <input
                type="number"
                min={1}
                value={sla.windowDays}
                onChange={(e) =>
                  setSla({ ...sla, windowDays: Number(e.target.value) || 1 })
                }
              />
              <em>days</em>
            </div>
          </label>
        </div>
      </DecisionSegment>
    </div>
  );
}

export function CampaignWizard({
  markets,
  providers,
  seed,
  submitting = false,
  submitProgress,
  submitRemainingMs,
  onCancel,
  onOpenMarkets,
  onConfigureRouter,
  onStepChange,
  onSubmit,
}: {
  markets: SyncedMarket[];
  providers: NetworkProvider[];
  seed?: SeedCampaign;
  submitting?: boolean;
  submitProgress?: number;
  submitRemainingMs?: number;
  onCancel: () => void;
  onOpenMarkets: () => void;
  onConfigureRouter: () => void;
  onStepChange?: (step: number) => void;
  onSubmit: (payload: CampaignSubmitPayload, launch: boolean) => void;
}) {
  const steps = ['KPI', 'Basket', 'Incentives', 'Path', 'Capacity', 'Launch'];
  const stepDefs: WizardStepDef[] = [
    { label: 'KPI', hint: 'Objective & fill', icon: Target },
    { label: 'Basket', hint: 'Market weights', icon: Layers3 },
    { label: 'Incentives', hint: 'Pool & rebates', icon: Gift },
    { label: 'Path', hint: 'Procurement', icon: Route },
    { label: 'Capacity', hint: 'Force & escrow', icon: Scale },
    { label: 'Launch', hint: 'Publish desk', icon: Sparkles },
  ];
  const ranked = useMemo(() => rankMarketsForProcurement(markets), [markets]);
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState(seed?.title ?? '');
  const [objective, setObjective] = useState<LiquidityObjective>('depth');
  const [notional, setNotional] = useState(seed?.notional ?? 250_000);
  const [kpi, setKpi] = useState(() => defaultKpi('depth'));
  const [marketIds, setMarketIds] = useState<string[]>(() => {
    if (seed?.marketIds?.length) return seed.marketIds;
    return ranked.slice(0, 3).map((m) => m.id);
  });
  const [allocations, setAllocations] = useState<MarketAllocation[]>(() =>
    equalAllocations(
      seed?.marketIds?.length ? seed.marketIds : ranked.slice(0, 3).map((m) => m.id),
    ),
  );
  const [spawnChildBroadcasts, setSpawnChildBroadcasts] = useState(true);
  const [rules, setRules] = useState(() => defaultRules(35));
  const [incentives, setIncentives] = useState(() => defaultIncentives(12_000));
  const [plan, setPlan] = useState(() =>
    defaultProcurementPlan(seed?.procurement ?? 'hybrid', seed?.excludedProviderIds ?? []),
  );
  const [capacity, setCapacity] = useState(() =>
    defaultCapacity(seed?.procurement ?? 'hybrid'),
  );
  const [escrow, setEscrow] = useState(() =>
    defaultEscrow(seed?.notional ?? 250_000, 12_000, seed?.procurement ?? 'hybrid'),
  );
  const [sla, setSla] = useState(() => defaultSla());
  const [notes, setNotes] = useState(seed?.notes ?? '');

  useEffect(() => {
    setAllocations((prev) => rebalanceAllocations(prev, marketIds));
  }, [marketIds]);

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  useEffect(() => {
    setEscrow((prev) => ({
      ...prev,
      requiredUsd: estimateEscrowUsd({
        notionalOrDepth: notional,
        incentivePool: incentives.poolUsd,
        mode: plan.mode,
      }),
    }));
  }, [notional, incentives.poolUsd, plan.mode]);

  function goStep(next: number) {
    setStep(next);
  }

  function setObjectiveAndKpi(next: LiquidityObjective) {
    setObjective(next);
    setKpi(defaultKpi(next));
  }

  function toggleMarket(id: string) {
    setMarketIds((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    );
  }

  function setWeight(marketId: string, weightPct: number) {
    setAllocations((cur) =>
      cur.map((a) => (a.marketId === marketId ? { ...a, weightPct } : a)),
    );
  }

  const canNext =
    step === 0 ||
    (step === 1 && marketIds.length >= 2) ||
    step === 2 ||
    step === 3 ||
    step === 4 ||
    step === 5;

  function buildPayload(): CampaignSubmitPayload {
    return {
      title: title || `${objectiveLabel(objective)} campaign`,
      objective,
      targetNotional: notional,
      rewardPool: incentives.poolUsd,
      maxSpreadBps: rules.maxSpreadBps,
      procurement: plan.mode,
      marketIds,
      notes,
      allocations,
      kpi: { ...kpi, objective },
      rules,
      incentives,
      procurementPlan: plan,
      escrow,
      sla,
      capacity,
      lineage: seed?.lineage,
      spawnChildBroadcasts,
    };
  }

  return (
    <WizardShell
      title="Liquidity campaign"
      subtitle="Basket procurement · progressive desk contract"
      step={step}
      steps={steps}
      stepIntent={
        [
          'Objective, notional, and fill KPIs for the program',
          'Which markets get capital — and at what weight',
          'Incentive budget, rebate stack, clawback, and quoting limits',
          'How demand reaches provisioners on the network',
          'Force coverage, escrow lock, and SLA floors',
          'Review terms and publish to the desk',
        ][step]
      }
      onBack={onCancel}
      onStepSelect={(index) => goStep(index)}
      stepDefs={stepDefs}
      footerStatus={
        <p>
          {canNext || (step === steps.length - 1 && marketIds.length >= 2) ? (
            <>
              <Check size={14} strokeWidth={2.25} aria-hidden="true" />{' '}
              {step === steps.length - 1 ? 'Ready to publish' : 'Step ready — continue'}
            </>
          ) : step === steps.length - 1 ? (
            'Add at least 2 markets to launch'
          ) : (
            'Complete required fields to continue'
          )}
        </p>
      }
      busy={submitting}
      busyProgress={submitProgress}
      busyRemainingMs={submitRemainingMs}
      footer={
        <>
          <div className="lm-rb__wizard-foot-actions">
            {step > 0 ? (
              <button
                type="button"
                className="lm-btn lm-btn--ghost lm-btn--compact"
                onClick={() => goStep(step - 1)}
                disabled={submitting}
              >
                Back
              </button>
            ) : null}
            {step < steps.length - 1 ? (
              <button
                type="button"
                className="lm-btn lm-btn--primary lm-btn--compact"
                data-lm-tour="rb-wizard-continue"
                disabled={!canNext || submitting}
                onClick={() => goStep(step + 1)}
              >
                Continue
                <ArrowRight size={14} strokeWidth={1.75} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  disabled={marketIds.length < 2 || submitting}
                  onClick={() => onSubmit(buildPayload(), false)}
                >
                  <BusyLabel
                    busy={submitting}
                    idle="Save draft"
                    busyText="Saving…"
                    progress={submitProgress}
                    remainingMs={submitRemainingMs}
                  />
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--primary lm-btn--compact"
                  data-lm-tour="rb-wizard-launch"
                  disabled={marketIds.length < 2 || submitting}
                  onClick={() => onSubmit(buildPayload(), true)}
                >
                  <BusyLabel
                    busy={submitting}
                    idle={
                      <>
                        Launch campaign
                        <ArrowRight size={14} strokeWidth={1.75} />
                      </>
                    }
                    busyText="Launching…"
                    progress={submitProgress}
                    remainingMs={submitRemainingMs}
                  />
                </button>
              </>
            )}
          </div>
        </>
      }
    >
      {step === 0 ? (
        <div className="lm-rb__form lm-rb__form--desk">
          <DecisionSegment
            eyebrow="KPI"
            title="Objective & KPI contract"
            detail="Define what “filled” means before you spend network capital."
          >
          <label className="lm-rb__field lm-rb__field--hero">
            <span>Campaign name</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Macro depth week"
            />
          </label>
          <fieldset className="lm-rb__choices">
            <legend>Liquidity objective</legend>
            <div className="lm-rb__choice-grid">
              {OBJECTIVE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={objective === opt.id ? 'is-selected' : undefined}
                  onClick={() => setObjectiveAndKpi(opt.id)}
                >
                  <strong>{opt.label}</strong>
                  <small>{opt.hint}</small>
                </button>
              ))}
            </div>
          </fieldset>
          <p className="lm-rb__meta-hint">
            Primary metric: <strong>{kpi.primaryMetric}</strong>
          </p>
          <div className="lm-rb__field-row lm-rb__field-row--auto">
            <label className="lm-rb__field">
              <span>Target notional</span>
              <div className="lm-rb__field-unit">
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={notional}
                  onChange={(e) => setNotional(Number(e.target.value) || 0)}
                />
                <em>USD</em>
              </div>
            </label>
            <label className="lm-rb__field">
              <span>Measurement</span>
              <div className="lm-rb__field-unit">
                <input
                  type="number"
                  min={1}
                  value={kpi.measurementHours}
                  onChange={(e) =>
                    setKpi({ ...kpi, measurementHours: Number(e.target.value) || 1 })
                  }
                />
                <em>hrs</em>
              </div>
            </label>
            <label className="lm-rb__field">
              <span>Success fill</span>
              <div className="lm-rb__field-unit">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={kpi.successFillPct}
                  onChange={(e) =>
                    setKpi({ ...kpi, successFillPct: Number(e.target.value) || 1 })
                  }
                />
                <em>%</em>
              </div>
            </label>
            <label className="lm-rb__field">
              <span>Partial fill</span>
              <div className="lm-rb__field-unit">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={kpi.partialFillPct}
                  onChange={(e) =>
                    setKpi({ ...kpi, partialFillPct: Number(e.target.value) || 1 })
                  }
                />
                <em>%</em>
              </div>
            </label>
          </div>
          </DecisionSegment>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="lm-rb__form lm-rb__form--desk">
          <DecisionSegment
            eyebrow="Basket"
            title="Basket construction"
            detail="Ranked by book gap — weight capital across markets; optional child broadcasts per leg."
          >
          <span className="lm-chip">
            Selected <strong>{marketIds.length}</strong>
          </span>
          <ul className="lm-rb__market-pick">
            {ranked.map((market) => {
              const on = marketIds.includes(market.id);
              const alloc = allocations.find((a) => a.marketId === market.id);
              const spread = spreadCents(market);
              return (
                <li key={market.id}>
                  <button
                    type="button"
                    className={on ? 'is-selected' : undefined}
                    onClick={() => toggleMarket(market.id)}
                  >
                    <span className="lm-rb__pick-mark" aria-hidden="true">
                      {on ? <Check size={12} strokeWidth={2.5} /> : null}
                    </span>
                    <span>
                      <strong>{market.title}</strong>
                      <small>
                        {market.category} · L{formatUsd(market.liquidityUsd)} ·{' '}
                        {spread != null ? `${spread}¢` : '—'} spread · gap{' '}
                        {marketGapScore(market)}
                      </small>
                    </span>
                  </button>
                  {on && alloc ? (
                    <label className="lm-rb__field lm-rb__weight">
                      <span>Weight %</span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={alloc.weightPct}
                        onChange={(e) =>
                          setWeight(market.id, Number(e.target.value) || 1)
                        }
                        onClick={(e) => e.stopPropagation()}
                      />
                    </label>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <PolicyToggle
            checked={spawnChildBroadcasts}
            onChange={setSpawnChildBroadcasts}
            title="Spawn per-market child broadcasts on launch"
            consequence="Creates Force + Clearing legs for each basket market when the campaign goes live."
          />
          {markets.length === 0 ? (
            <EmptyGuide
              compact
              tone="warn"
              icon={Layers3}
              title="No open markets"
              actions={[
                { label: 'Open Markets', onClick: onOpenMarkets, primary: true },
                { label: 'Check router', onClick: onConfigureRouter },
              ]}
            />
          ) : null}
          </DecisionSegment>
        </div>
      ) : null}

      {step === 2 ? (
        <IncentivesRulesForm
          poolLabel="Reward pool (USD)"
          incentives={incentives}
          setIncentives={setIncentives}
          rules={rules}
          setRules={setRules}
          sizeUsd={notional}
          mode={plan.mode}
        />
      ) : null}

      {step === 3 ? (
        <PathExtras plan={plan} setPlan={setPlan} providers={providers} />
      ) : null}

      {step === 4 ? (
        <CapacityForm
          sizeUsd={notional}
          poolUsd={incentives.poolUsd}
          mode={plan.mode}
          capacity={capacity}
          setCapacity={setCapacity}
          escrow={escrow}
          setEscrow={setEscrow}
          sla={sla}
          setSla={setSla}
        />
      ) : null}

      {step === 5 ? (
        <div className="lm-rb__review">
          <article>
            <h3>{title || `${objectiveLabel(objective)} campaign`}</h3>
            <dl>
              <div>
                <dt>KPI</dt>
                <dd>
                  {kpi.primaryMetric} · success {kpi.successFillPct}% /{' '}
                  {kpi.measurementHours}h
                </dd>
              </div>
              <div>
                <dt>Basket</dt>
                <dd>
                  {marketIds.length} markets ·{' '}
                  {allocations.map((a) => `${a.weightPct}%`).join(' / ')}
                </dd>
              </div>
              <div>
                <dt>Notional / pool</dt>
                <dd>
                  {formatUsd(notional)} · {formatUsd(incentives.poolUsd)} (
                  {scheduleLabel(incentives.schedule)})
                </dd>
              </div>
              <div>
                <dt>Rules</dt>
                <dd>
                  ≤{rules.maxSpreadBps} bps · min size {rules.minQuoteSize} · cancel ≤
                  {rules.maxCancelRatePct}%
                </dd>
              </div>
              <div>
                <dt>Path</dt>
                <dd>
                  {procurementLabel(plan.mode)} · ≥{plan.minProviders} providers ·{' '}
                  {plan.inviteProviderIds.length} invited
                </dd>
              </div>
              <div>
                <dt>Escrow / Force</dt>
                <dd>
                  {formatUsd(escrow.requiredUsd)} · release @{escrow.releaseAtFillPct}% ·
                  cover {capacity.targetCoveragePct}%
                  {capacity.autoSeedForce ? ' · auto-seed' : ''}
                </dd>
              </div>
              <div>
                <dt>SLA</dt>
                <dd>
                  {sla.quoteUptimePct}% uptime · {sla.maxResponseMins}m · {sla.windowDays}d
                </dd>
              </div>
            </dl>
            <label className="lm-rb__field">
              <span>Desk notes (optional)</span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Settlement windows, desk contacts, waiver context…"
              />
            </label>
          </article>
        </div>
      ) : null}
    </WizardShell>
  );
}

export function BroadcastWizard({
  markets,
  providers,
  seed,
  submitting = false,
  submitProgress,
  submitRemainingMs,
  onCancel,
  onBrowseMarkets,
  onStepChange,
  onSubmit,
}: {
  markets: SyncedMarket[];
  providers: NetworkProvider[];
  seed?: SeedBroadcast;
  submitting?: boolean;
  submitProgress?: number;
  submitRemainingMs?: number;
  onCancel: () => void;
  onBrowseMarkets: () => void;
  onStepChange?: (step: number) => void;
  onSubmit: (payload: BroadcastSubmitPayload, launch: boolean) => void;
}) {
  const steps = ['Market', 'Contract', 'Incentives', 'Path', 'Capacity', 'Launch'];
  const stepDefs: WizardStepDef[] = [
    { label: 'Market', hint: 'Pick the book', icon: Crosshair },
    { label: 'Contract', hint: 'Answer depths', icon: CircleDollarSign },
    { label: 'Incentives', hint: 'Pool & rebates', icon: Gift },
    { label: 'Path', hint: 'Procurement', icon: Route },
    { label: 'Capacity', hint: 'Force & escrow', icon: Scale },
    { label: 'Launch', hint: 'Publish desk', icon: Sparkles },
  ];
  const [step, setStep] = useState(0);
  const [marketId, setMarketId] = useState(
    seed?.marketId ?? markets[0]?.id ?? '',
  );
  const market = markets.find((m) => m.id === marketId);
  const contractType =
    market?.contractType ??
    inferContractType({
      outcomes: market?.outcomes,
      tags: market?.tags,
      title: market?.title,
    });
  const isBinaryYesNo =
    !market ||
    ((contractType === 'binary' || contractType === 'scalar') &&
      market.outcomes.length === 2 &&
      market.outcomes.some((o) => o.id === 'yes') &&
      market.outcomes.some((o) => o.id === 'no'));
  const [title, setTitle] = useState(seed?.title ?? market?.title ?? '');
  const [bias, setBias] = useState<SideBias>('balanced');
  const [depth, setDepth] = useState(seed?.depth ?? 50_000);
  const depths0 = sideDepthTargets('balanced', seed?.depth ?? 50_000);
  const [minYes, setMinYes] = useState(depths0.minYesDepthUsd);
  const [minNo, setMinNo] = useState(depths0.minNoDepthUsd);
  const [answerDepths, setAnswerDepths] = useState<OutcomeDepthTarget[]>(() =>
    market
      ? answerDepthTargets(market, seed?.depth ?? 50_000, 'balanced')
      : [
          { marketId: '', outcomeId: 'yes', label: 'Yes', minDepthUsd: depths0.minYesDepthUsd },
          { marketId: '', outcomeId: 'no', label: 'No', minDepthUsd: depths0.minNoDepthUsd },
        ],
  );
  const [rules, setRules] = useState(() => defaultRules(40));
  const [incentives, setIncentives] = useState(() => defaultIncentives(4_000));
  const [plan, setPlan] = useState(() =>
    defaultProcurementPlan(
      seed?.procurement ?? 'open-broadcast',
      seed?.excludedProviderIds ?? [],
    ),
  );
  const [capacity, setCapacity] = useState(() =>
    defaultCapacity(seed?.procurement ?? 'open-broadcast'),
  );
  const [escrow, setEscrow] = useState(() =>
    defaultEscrow(
      seed?.depth ?? 50_000,
      4_000,
      seed?.procurement ?? 'open-broadcast',
    ),
  );
  const [sla, setSla] = useState(() => defaultSla(3));
  const [kpi] = useState(() => defaultKpi('depth'));
  const [notes, setNotes] = useState(seed?.notes ?? '');

  useEffect(() => {
    if (!market) return;
    const floors = answerDepthTargets(market, depth, bias);
    setAnswerDepths(floors);
    const legacy = yesNoFromAnswerDepths(floors);
    setMinYes(legacy.minYesDepthUsd);
    setMinNo(legacy.minNoDepthUsd);
  }, [bias, depth, market]);

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  useEffect(() => {
    setEscrow((prev) => ({
      ...prev,
      requiredUsd: estimateEscrowUsd({
        notionalOrDepth: depth,
        incentivePool: incentives.poolUsd,
        mode: plan.mode,
      }),
    }));
  }, [depth, incentives.poolUsd, plan.mode]);

  function goStep(next: number) {
    setStep(next);
  }

  const canNext =
    (step === 0 && Boolean(marketId)) ||
    step === 1 ||
    step === 2 ||
    step === 3 ||
    step === 4 ||
    step === 5;

  function buildPayload(): BroadcastSubmitPayload {
    return {
      title: title || market?.title || 'Broadcast',
      marketId,
      sideBias: bias,
      targetDepth: depth,
      minYesDepthUsd: minYes,
      minNoDepthUsd: minNo,
      outcomeDepths: answerDepths,
      maxSpreadBps: rules.maxSpreadBps,
      budget: incentives.poolUsd,
      procurement: plan.mode,
      notes,
      kpi,
      rules,
      incentives,
      procurementPlan: plan,
      escrow,
      sla,
      capacity,
      lineage: seed?.lineage,
    };
  }

  return (
    <WizardShell
      title="Broadcast contract"
      subtitle="Single-market demand · progressive desk contract"
      step={step}
      steps={steps}
      stepIntent={
        [
          'Which live market this contract buys depth into',
          'Side bias, answer depth floors, and spread ceiling',
          'Incentive budget, rebate stack, clawback, and quoting limits',
          'How demand reaches provisioners on the network',
          'Force coverage, escrow lock, and SLA floors',
          'Review terms and publish to the desk',
        ][step]
      }
      onBack={onCancel}
      onStepSelect={(index) => goStep(index)}
      stepDefs={stepDefs}
      footerStatus={
        <p>
          {canNext || (step === steps.length - 1 && Boolean(marketId)) ? (
            <>
              <Check size={14} strokeWidth={2.25} aria-hidden="true" />{' '}
              {step === steps.length - 1 ? 'Ready to publish' : 'Step ready — continue'}
            </>
          ) : (
            'Complete required fields to continue'
          )}
        </p>
      }
      busy={submitting}
      busyProgress={submitProgress}
      busyRemainingMs={submitRemainingMs}
      footer={
        <>
          <div className="lm-rb__wizard-foot-actions">
            {step > 0 ? (
              <button
                type="button"
                className="lm-btn lm-btn--ghost lm-btn--compact"
                onClick={() => goStep(step - 1)}
                disabled={submitting}
              >
                Back
              </button>
            ) : null}
            {step < steps.length - 1 ? (
              <button
                type="button"
                className="lm-btn lm-btn--primary lm-btn--compact"
                data-lm-tour="rb-wizard-continue"
                disabled={!canNext || submitting}
                onClick={() => goStep(step + 1)}
              >
                Continue
                <ArrowRight size={14} strokeWidth={1.75} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  disabled={!marketId || submitting}
                  onClick={() => onSubmit(buildPayload(), false)}
                >
                  <BusyLabel
                    busy={submitting}
                    idle="Save draft"
                    busyText="Saving…"
                    progress={submitProgress}
                    remainingMs={submitRemainingMs}
                  />
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--primary lm-btn--compact"
                  data-lm-tour="rb-wizard-launch"
                  disabled={!marketId || submitting}
                  onClick={() => onSubmit(buildPayload(), true)}
                >
                  <BusyLabel
                    busy={submitting}
                    idle={
                      <>
                        Broadcast
                        <ArrowRight size={14} strokeWidth={1.75} />
                      </>
                    }
                    busyText="Publishing…"
                    progress={submitProgress}
                    remainingMs={submitRemainingMs}
                  />
                </button>
              </>
            )}
          </div>
        </>
      }
    >
      {step === 0 ? (
        <div className="lm-rb__form lm-rb__form--desk">
          <DecisionSegment
            eyebrow="Venue"
            title="Pick the live market"
            detail="Ground the contract in book math — depth, spread, imbalance, fees."
          >
          <ul className="lm-rb__market-pick">
            {markets.map((m) => {
              const on = m.id === marketId;
              const spread = spreadCents(m);
              const imb = Math.round(Math.abs(bookImbalance(m)) * 100);
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    className={on ? 'is-selected' : undefined}
                    onClick={() => {
                      setMarketId(m.id);
                      if (!title || title === market?.title) setTitle(m.title);
                    }}
                  >
                    <span className="lm-rb__pick-mark" aria-hidden="true">
                      {on ? <Check size={12} strokeWidth={2.5} /> : null}
                    </span>
                    <span>
                      <strong>{m.title}</strong>
                      <small>
                        {m.category} · {formatUsd(m.liquidityUsd)} depth ·{' '}
                        {spread != null ? `${spread}¢` : '—'} · imb {imb}% · fee{' '}
                        {m.feeBps}bps
                      </small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {markets.length === 0 ? (
            <EmptyGuide
              compact
              icon={Megaphone}
              title="No open markets"
              actions={[{ label: 'Browse Markets', onClick: onBrowseMarkets, primary: true }]}
            />
          ) : null}
          </DecisionSegment>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="lm-rb__form lm-rb__form--desk">
          <ImpactStrip
            items={[
              {
                id: 'depth',
                label: 'Target depth',
                value: formatUsd(depth),
                hint: bias.replace('-', ' '),
              },
              {
                id: 'yes',
                label: 'Min Yes',
                value: formatUsd(minYes),
              },
              {
                id: 'no',
                label: 'Min No',
                value: formatUsd(minNo),
              },
              {
                id: 'spread',
                label: 'Max spread',
                value: `${rules.maxSpreadBps} bps`,
              },
            ]}
          />
          <DecisionSegment
            eyebrow="Spec"
            title="Contract specification"
            detail="Exact LP ask — side bias, depth floors, and spread band."
          >
          <label className="lm-rb__field lm-rb__field--hero">
            <span>Broadcast title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <fieldset className="lm-rb__choices">
            <legend>Side bias</legend>
            <div className="lm-rb__choice-grid">
              {(
                [
                  ['balanced', 'Balanced both sides'],
                  ['yes-heavy', 'Yes-heavy depth'],
                  ['no-heavy', 'No-heavy depth'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={bias === id ? 'is-selected' : undefined}
                  onClick={() => setBias(id)}
                >
                  <strong>{label}</strong>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="lm-rb__field-row lm-rb__field-row--auto">
            <label className="lm-rb__field">
              <span>Target depth</span>
              <div className="lm-rb__field-unit">
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={depth}
                  onChange={(e) => setDepth(Number(e.target.value) || 0)}
                />
                <em>USD</em>
              </div>
            </label>
            {isBinaryYesNo ? (
              <>
                <label className="lm-rb__field">
                  <span>Min Yes depth</span>
                  <div className="lm-rb__field-unit">
                    <input
                      type="number"
                      min={0}
                      value={minYes}
                      onChange={(e) => setMinYes(Number(e.target.value) || 0)}
                    />
                    <em>USD</em>
                  </div>
                </label>
                <label className="lm-rb__field">
                  <span>Min No depth</span>
                  <div className="lm-rb__field-unit">
                    <input
                      type="number"
                      min={0}
                      value={minNo}
                      onChange={(e) => setMinNo(Number(e.target.value) || 0)}
                    />
                    <em>USD</em>
                  </div>
                </label>
              </>
            ) : (
              answerDepths.map((floor) => (
                <label key={floor.outcomeId} className="lm-rb__field">
                  <span>Min {floor.label} depth</span>
                  <div className="lm-rb__field-unit">
                    <input
                      type="number"
                      min={0}
                      value={floor.minDepthUsd}
                      onChange={(e) => {
                        const value = Number(e.target.value) || 0;
                        setAnswerDepths((current) =>
                          current.map((row) =>
                            row.outcomeId === floor.outcomeId
                              ? { ...row, minDepthUsd: value }
                              : row,
                          ),
                        );
                      }}
                    />
                    <em>USD</em>
                  </div>
                </label>
              ))
            )}
            <label className="lm-rb__field">
              <span>Max spread</span>
              <div className="lm-rb__field-unit">
                <input
                  type="number"
                  min={1}
                  value={rules.maxSpreadBps}
                  onChange={(e) =>
                    setRules({ ...rules, maxSpreadBps: Number(e.target.value) || 1 })
                  }
                />
                <em>bps</em>
              </div>
            </label>
          </div>
          {market ? (
            <p className="lm-rb__hint">
              {formatContractType(contractType)} contract ·{' '}
              {market.outcomes.map((o) => o.label).join(' / ')} — liquidity floors are
              answer-specific.
            </p>
          ) : null}
          </DecisionSegment>
        </div>
      ) : null}

      {step === 2 ? (
        <IncentivesRulesForm
          poolLabel="Incentive budget (USD)"
          incentives={incentives}
          setIncentives={setIncentives}
          rules={rules}
          setRules={setRules}
          sizeUsd={depth}
          mode={plan.mode}
        />
      ) : null}

      {step === 3 ? (
        <PathExtras plan={plan} setPlan={setPlan} providers={providers} />
      ) : null}

      {step === 4 ? (
        <CapacityForm
          sizeUsd={depth}
          poolUsd={incentives.poolUsd}
          mode={plan.mode}
          capacity={capacity}
          setCapacity={setCapacity}
          escrow={escrow}
          setEscrow={setEscrow}
          sla={sla}
          setSla={setSla}
        />
      ) : null}

      {step === 5 ? (
        <div className="lm-rb__review">
          <article>
            <h3>{title || market?.title}</h3>
            <dl>
              <div>
                <dt>Market</dt>
                <dd>{market?.title}</dd>
              </div>
              <div>
                <dt>Depth</dt>
                <dd>
                  {formatUsd(depth)} · Yes {formatUsd(minYes)} / No {formatUsd(minNo)}
                </dd>
              </div>
              <div>
                <dt>Budget / schedule</dt>
                <dd>
                  {formatUsd(incentives.poolUsd)} · {scheduleLabel(incentives.schedule)}
                </dd>
              </div>
              <div>
                <dt>Path</dt>
                <dd>
                  {procurementLabel(plan.mode)} · {plan.inviteProviderIds.length} invited
                </dd>
              </div>
              <div>
                <dt>Escrow / Force</dt>
                <dd>
                  {formatUsd(escrow.requiredUsd)} · cover {capacity.targetCoveragePct}%
                </dd>
              </div>
              <div>
                <dt>SLA</dt>
                <dd>
                  {sla.quoteUptimePct}% · {sla.maxResponseMins}m · {sla.windowDays}d
                </dd>
              </div>
            </dl>
            <label className="lm-rb__field">
              <span>Desk notes</span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
          </article>
        </div>
      ) : null}
    </WizardShell>
  );
}
