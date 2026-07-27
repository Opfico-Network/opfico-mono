import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Gift,
  Landmark,
  Lock,
  Radar,
  Scale,
  Search,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { ColHead, Eyebrow, KpiStrip, TextLink } from '../components/BoardPrimitives';
import { EmptyGuide } from '../components/EmptyGuide';
import { Dialog, InspectSplit } from '../components/OverlayPrimitives';
import { ProviderRiskSheet } from '../components/ProviderRiskSheet';
import { ScrollHint } from '../components/ScrollHint';
import {
  DirectionCue,
  StatusIndicator,
  StatusProgress,
} from '../components/StatusPrimitives';
import {
  depositFunds,
  formatClearingUsd,
  holdProviderSettlement,
  loadClearing,
  payProvider,
  persistClearing,
  releaseEscrow,
  releaseIncentive,
  withdrawFunds,
  type ClearingLedger,
} from '../clearing/model';
import {
  buildEscrowCases,
  buildIncentiveCases,
  buildProviderClearance,
  buildSettlementCases,
  clearancePill,
  type EscrowCase,
  type ProviderClearanceProfile,
} from '../clearing/provision';
import { formatLiveClock, liveJitter, useLivePulse } from '../live/useLivePulse';
import {
  formatProviderUsd,
  riskTone,
  signalLabel,
  statusPill,
} from '../providers/model';
import type { ProviderAction, ProviderMonitorState } from '../providers/types';
import { formatUsd } from '../requestbook/model';
import type { RequestbookState } from '../requestbook/types';
import { useOptionalStatus } from '../status/StatusContext';
import { publishClearance } from '../demo/liquidityBus';

type ClearingMode = 'pipeline' | 'providers' | 'surveillance' | 'activity';

type ClearingHouseViewProps = {
  requestbook: RequestbookState;
  providerMonitor: ProviderMonitorState;
  onProviderAction: (providerId: string, action: ProviderAction) => void;
  onOpenRequestbook?: () => void;
  onFocusRequest?: (id: string) => void;
  onOpenForce?: () => void;
  onOpenLab?: () => void;
  onCoachChange?: (info: { mode: ClearingMode }) => void;
};

export function ClearingHouseView({
  requestbook,
  providerMonitor,
  onProviderAction,
  onOpenRequestbook,
  onFocusRequest,
  onOpenForce,
  onOpenLab,
  onCoachChange,
}: ClearingHouseViewProps) {
  const status = useOptionalStatus();
  const { tick, now } = useLivePulse(1600);
  const [ledger, setLedger] = useState<ClearingLedger>(() => loadClearing());
  const [mode, setMode] = useState<ClearingMode>('pipeline');

  useEffect(() => {
    onCoachChange?.({ mode });
  }, [mode, onCoachChange]);
  const [fundMode, setFundMode] = useState<'deposit' | 'withdraw' | null>(null);
  const [fundAmount, setFundAmount] = useState('125000');
  const [focusEscrowId, setFocusEscrowId] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [riskInspectId, setRiskInspectId] = useState<string | null>(null);
  const [providerQuery, setProviderQuery] = useState('');
  const [clearanceFilter, setClearanceFilter] = useState<
    'all' | 'pending' | 'held' | 'blocked' | 'paid'
  >('all');

  useEffect(() => {
    persistClearing(ledger);
  }, [ledger]);

  const providers = providerMonitor.providers;
  const escrows = useMemo(
    () => buildEscrowCases(requestbook, providers, ledger),
    [requestbook, providers, ledger],
  );
  const settlements = useMemo(
    () => buildSettlementCases(requestbook, providers),
    [requestbook, providers],
  );
  const incentives = useMemo(
    () => buildIncentiveCases(requestbook, providers, ledger),
    [requestbook, providers, ledger],
  );

  const liveEscrows = escrows.map((row, index) => ({
    ...row,
    ready:
      row.ready <= 0
        ? 0
        : Math.min(
            100,
            Math.max(
              8,
              row.ready +
                (row.tone === 'watch'
                  ? liveJitter(tick, index + 2, 1) * 3
                  : liveJitter(tick, index + 2, 1) * 1.2),
            ),
          ),
  }));

  const clearance = useMemo(
    () => buildProviderClearance(providers, liveEscrows, settlements, ledger),
    [providers, liveEscrows, settlements, ledger],
  );

  /** Mirror clearance profiles to Protocol over demo bus. */
  useEffect(() => {
    for (const row of clearance) {
      publishClearance({
        providerId: row.provider.id,
        status: row.clearance,
        owedUsd: Math.max(0, row.owedUsd - row.paidUsd),
        reason: row.provider.note || undefined,
        holdOnFlagged: row.clearance === 'held' || row.clearance === 'blocked',
        updatedAt: new Date().toISOString(),
      });
    }
  }, [clearance]);

  /** Apply Protocol-driven ledger mutations (dispatched from Dashboard bus). */
  useEffect(() => {
    function onLedgerRefresh() {
      setLedger(loadClearing());
    }
    window.addEventListener('opfico.lm.clearing.refresh', onLedgerRefresh);
    return () => window.removeEventListener('opfico.lm.clearing.refresh', onLedgerRefresh);
  }, []);

  const focusEscrow =
    liveEscrows.find((e) => e.id === focusEscrowId) ?? liveEscrows[0] ?? null;
  const profile =
    clearance.find((c) => c.provider.id === profileId) ?? null;
  const riskProvider =
    providers.find((p) => p.id === riskInspectId) ?? null;

  const escrowWallet = ledger.wallets.find((w) => w.id === 'esc');
  const pendingSettle = settlements
    .filter((s) => s.status !== 'Settled')
    .reduce((sum, s) => sum + s.amount, 0);
  const incentivesReady = incentives
    .filter((i) => i.state === 'Ready')
    .reduce((sum, i) => sum + i.amount, 0);
  const watchEscrow = liveEscrows.find((e) => !e.released && (e.tone === 'watch' || e.ready < 45));
  const releasableEscrow = liveEscrows.find((e) => !e.released && e.ready >= 90 && e.amount > 0);
  const readyIncentive = incentives.find((i) => i.state === 'Ready' && i.amount > 0);
  const blockedProviders = clearance.filter((c) => c.clearance === 'blocked' || c.clearance === 'held');
  const pendingPayouts = clearance.filter((c) => c.clearance === 'pending' && c.owedUsd > 0);

  const filteredProviders = useMemo(() => {
    const q = providerQuery.trim().toLowerCase();
    return clearance.filter((row) => {
      if (clearanceFilter !== 'all' && row.clearance !== clearanceFilter) return false;
      if (!q) return true;
      return (
        row.provider.name.toLowerCase().includes(q) ||
        row.provider.region.toLowerCase().includes(q) ||
        row.provider.desk.toLowerCase().includes(q) ||
        row.clearance.includes(q) ||
        row.markets.some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [clearance, providerQuery, clearanceFilter]);

  function openFund(modeNext: 'deposit' | 'withdraw') {
    setFundMode(modeNext);
    setFundAmount(modeNext === 'deposit' ? '125000' : '50000');
  }

  function confirmFund() {
    const amount = Math.max(0, Math.round(Number(fundAmount.replace(/[^\d.]/g, '')) || 0));
    if (!amount) {
      status?.push({
        tone: 'warn',
        title: 'Amount required',
        detail: 'Enter a USD amount to move through clearing wallets.',
      });
      return;
    }
    if (fundMode === 'deposit') {
      setLedger((current) => depositFunds(current, amount));
      status?.push({
        tone: 'success',
        title: 'Deposit posted',
        detail: `${formatClearingUsd(amount)} split to ops + escrow vault.`,
      });
    } else if (fundMode === 'withdraw') {
      setLedger((current) => {
        const next = withdrawFunds(current, amount);
        status?.push({
          tone: next.lastAction?.includes('blocked') ? 'warn' : 'info',
          title: next.lastAction?.includes('blocked') ? 'Withdraw blocked' : 'Withdraw staged',
          detail: next.lastAction,
        });
        return next;
      });
    }
    setFundMode(null);
  }

  function handleReleaseEscrow(row: EscrowCase & { ready: number }) {
    if (row.released) {
      status?.push({ tone: 'info', title: 'Already released', detail: row.id });
      return;
    }
    if (row.ready < 90 || row.amount <= 0) {
      status?.push({
        tone: 'warn',
        title: 'Escrow not ready',
        detail: `${row.market} needs ≥90% delivery readiness before release.`,
      });
      return;
    }
    const blocked = row.providerIds.some((id) => {
      const p = providers.find((x) => x.id === id);
      return p && (p.status === 'banned' || p.status === 'paused' || p.status === 'flagged');
    });
    if (blocked) {
      status?.push({
        tone: 'warn',
        title: 'Providers under enforcement',
        detail: 'Review flagged/paused parties on this escrow before full release — or pay clear providers individually.',
        actionLabel: 'Open providers',
        onAction: () => setMode('providers'),
      });
    }
    setLedger((current) =>
      releaseEscrow(current, row.amount, { id: row.id, market: row.market }),
    );
    status?.push({
      tone: 'success',
      title: 'Escrow released',
      detail: `${formatClearingUsd(row.amount)} → payout rail · ${row.providerIds.length} provisioners on case.`,
    });
  }

  function handleReleaseIncentive(id: string, amount: number, label: string) {
    setLedger((current) => releaseIncentive(current, amount, { id, label }));
    status?.push({
      tone: 'success',
      title: 'Incentive released',
      detail: `${formatClearingUsd(amount)} · ${label}`,
    });
  }

  function handlePayProvider(row: ProviderClearanceProfile) {
    const amount = Math.max(0, row.owedUsd - row.paidUsd);
    if (amount <= 0) {
      status?.push({
        tone: 'info',
        title: 'Nothing owed',
        detail: `${row.provider.name} has no outstanding clearance balance.`,
      });
      return;
    }
    if (row.clearance === 'blocked' || row.clearance === 'held') {
      status?.push({
        tone: 'warn',
        title: 'Clearance held',
        detail: `${row.provider.name} is ${row.clearance} — resolve surveillance before payout.`,
        actionLabel: 'Inspect risk',
        onAction: () => setRiskInspectId(row.provider.id),
      });
      return;
    }
    setLedger((current) => payProvider(current, row.provider.id, row.provider.name, amount));
    status?.push({
      tone: 'success',
      title: 'Provider paid',
      detail: `${formatClearingUsd(amount)} posted to ${row.provider.name}.`,
    });
  }

  function handleHoldProvider(row: ProviderClearanceProfile) {
    setLedger((current) =>
      holdProviderSettlement(
        current,
        row.provider.id,
        row.provider.name,
        row.provider.note ||
          `Desk hold — risk ${row.provider.riskScore}, status ${row.provider.status}`,
      ),
    );
    status?.push({
      tone: 'warn',
      title: 'Settlement held',
      detail: `${row.provider.name} payouts paused pending review.`,
    });
  }

  const hasDemand = liveEscrows.some((e) => e.amount > 0);

  return (
    <div className="lm-board lm-board--nested lm-ch" data-live>
      <header className="lm-command lm-ch__command" data-lm-tour="ch-command">
        <div className="lm-ch__who">
          <span className="lm-ch__mark" aria-hidden="true">
            <Landmark size={20} strokeWidth={1.7} />
          </span>
          <div>
            <Eyebrow>Post-fulfillment</Eyebrow>
            <p className="lm-ch__ticker">
              Escrows · clearance · settlement · wallets
              <span aria-hidden="true"> · </span>
              <span data-numeric>{formatLiveClock(now)}</span>
              {ledger.lastAction ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{ledger.lastAction}</span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <KpiStrip
          label="Clearing KPIs"
          columns={4}
          className="lm-ch__kpis"
          items={[
            {
              id: 'escrow',
              label: 'In escrow',
              value: formatClearingUsd(escrowWallet?.bal ?? 0),
              icon: Lock,
              onClick: () => setMode('pipeline'),
            },
            {
              id: 'clearing',
              label: 'Clearing',
              value: formatClearingUsd(pendingSettle),
              icon: Scale,
              onClick: () => {
                setMode('providers');
                setClearanceFilter('pending');
              },
            },
            {
              id: 'inc',
              label: 'Incentives',
              value: formatClearingUsd(incentivesReady),
              icon: Gift,
              onClick: () => {
                setMode('pipeline');
                window.requestAnimationFrame(() => {
                  document
                    .getElementById('lm-ch-incentives')
                    ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                });
              },
            },
            {
              id: 'prov',
              label: 'Provisioners',
              value: `${providers.length}`,
              icon: Users,
              onClick: () => {
                setMode('providers');
                setClearanceFilter('all');
              },
            },
          ]}
        />
      </header>

      <nav className="lm-ch__modes" aria-label="Clearing modes" data-lm-tour="ch-modes">
        {(
          [
            ['pipeline', 'Pipeline', Landmark],
            ['providers', 'Providers', Users],
            ['surveillance', 'Surveillance', Radar],
            ['activity', 'Activity', Banknote],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            data-lm-tour={`ch-mode-${id}`}
            className={mode === id ? 'is-active' : undefined}
            onClick={() => setMode(id)}
          >
            <Icon size={14} strokeWidth={1.85} />
            {label}
            {id === 'surveillance' && blockedProviders.length > 0 ? (
              <em>{blockedProviders.length}</em>
            ) : null}
            {id === 'providers' && pendingPayouts.length > 0 ? (
              <em>{pendingPayouts.length}</em>
            ) : null}
          </button>
        ))}
      </nav>

      <DirectionCue
        tone={
          blockedProviders.length
            ? 'danger'
            : watchEscrow
              ? 'warn'
              : releasableEscrow || readyIncentive || pendingPayouts.length
                ? 'success'
                : 'info'
        }
        title={
          blockedProviders.length
            ? `${blockedProviders.length} provisioner${blockedProviders.length === 1 ? '' : 's'} blocked or held on clearance`
            : watchEscrow
              ? 'Fund escrow to unblock settlement'
              : releasableEscrow
                ? 'Escrow ready — release to payout rail'
                : pendingPayouts.length
                  ? `${pendingPayouts.length} providers awaiting clearance payout`
                  : readyIncentive
                    ? 'Incentives ready — release rebates'
                    : hasDemand
                      ? 'Clearance tracking live Requestbook fulfillment'
                      : 'Clearing waits on live Requestbook demand'
        }
        detail={
          blockedProviders.length
            ? 'Inspect profiles, hold or escalate — do not pay until surveillance clears.'
            : watchEscrow
              ? `${watchEscrow.market} — deposit to advance delivery.`
              : releasableEscrow
                ? `${releasableEscrow.market} · ${releasableEscrow.providerIds.length} provisioners on escrow.`
                : pendingPayouts.length
                  ? 'Open Providers to explore profiles and post individual payouts.'
                  : hasDemand
                    ? 'Explore provisioners, release escrow when ready, settle per-provider.'
                    : 'Publish demand so escrows and provider clearance attach automatically.'
        }
        actionLabel={
          blockedProviders.length
            ? 'Open surveillance'
            : watchEscrow
              ? 'Deposit funds'
              : releasableEscrow
                ? 'Release escrow'
                : pendingPayouts.length
                  ? 'Explore providers'
                  : readyIncentive
                    ? 'Release incentive'
                    : hasDemand
                      ? 'Deposit funds'
                      : 'Open Requestbook'
        }
        onAction={() => {
          if (blockedProviders.length) {
            setMode('surveillance');
            return;
          }
          if (watchEscrow) {
            openFund('deposit');
            return;
          }
          if (releasableEscrow) {
            handleReleaseEscrow(releasableEscrow);
            return;
          }
          if (pendingPayouts.length) {
            setMode('providers');
            setClearanceFilter('pending');
            return;
          }
          if (readyIncentive) {
            handleReleaseIncentive(
              readyIncentive.id,
              readyIncentive.amount,
              readyIncentive.campaign,
            );
            return;
          }
          if (hasDemand) {
            openFund('deposit');
            return;
          }
          onOpenRequestbook?.();
        }}
      />

      {mode === 'pipeline' ? (
        <PipelineMode
          liveEscrows={liveEscrows}
          settlements={settlements}
          incentives={incentives}
          ledger={ledger}
          focusEscrow={focusEscrow}
          clearance={clearance}
          onFocusEscrow={setFocusEscrowId}
          onReleaseEscrow={handleReleaseEscrow}
          onReleaseIncentive={handleReleaseIncentive}
          onPayProvider={handlePayProvider}
          onHoldProvider={handleHoldProvider}
          onOpenFund={openFund}
          onOpenProvider={(id) => {
            setProfileId(id);
            setMode('providers');
          }}
          onFocusRequest={onFocusRequest}
          onOpenRequestbook={onOpenRequestbook}
        />
      ) : null}

      {mode === 'providers' ? (
        <ProvidersMode
          rows={filteredProviders}
          query={providerQuery}
          onQuery={setProviderQuery}
          filter={clearanceFilter}
          onFilter={setClearanceFilter}
          selected={profile}
          onSelect={(id) => setProfileId(id)}
          onPay={handlePayProvider}
          onHold={handleHoldProvider}
          onRisk={(id) => setRiskInspectId(id)}
          onOpenForce={onOpenForce}
          onOpenLab={onOpenLab}
        />
      ) : null}

      {mode === 'surveillance' ? (
        <SurveillanceMode
          rows={clearance.filter(
            (c) =>
              c.clearance === 'held' ||
              c.clearance === 'blocked' ||
              c.provider.riskScore >= 55 ||
              c.provider.signals.some((s) => s.severity === 'high' || s.severity === 'critical'),
          )}
          onOpenProfile={(id) => {
            setProfileId(id);
            setMode('providers');
          }}
          onRisk={setRiskInspectId}
          onHold={handleHoldProvider}
          onOpenLab={onOpenLab}
        />
      ) : null}

      {mode === 'activity' ? (
        <ActivityMode
          ledger={ledger}
          providers={providers}
          onOpenProvider={(id) => {
            setProfileId(id);
            setMode('providers');
          }}
        />
      ) : null}

      <Dialog
        open={fundMode != null}
        onClose={() => setFundMode(null)}
        eyebrow="Clearing House"
        title={fundMode === 'withdraw' ? 'Withdraw funds' : 'Deposit funds'}
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="lm-btn lm-btn--ghost lm-btn--compact"
              onClick={() => setFundMode(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="lm-btn lm-btn--primary lm-btn--compact"
              onClick={confirmFund}
            >
              {fundMode === 'withdraw' ? 'Stage withdraw' : 'Post deposit'}
            </button>
          </>
        }
      >
        <p className="lm-settings__hint">
          {fundMode === 'withdraw'
            ? 'Moves ops balance toward exit rails. Escrow stays locked until delivery clears.'
            : 'Funds split to ops working capital and escrow vault for live Requestbook delivery.'}
        </p>
        <div className="lm-overlay-form">
          <label>
            <span>Amount (USD)</span>
            <input
              value={fundAmount}
              onChange={(e) => setFundAmount(e.target.value)}
              inputMode="decimal"
              autoFocus
            />
          </label>
          <p className="lm-settings__hint">
            Escrow vault · {formatClearingUsd(escrowWallet?.bal ?? 0)}
          </p>
        </div>
      </Dialog>

      <ProviderRiskSheet
        provider={riskProvider}
        open={riskInspectId != null}
        onClose={() => setRiskInspectId(null)}
        onAction={onProviderAction}
        onOpenLab={onOpenLab}
        onOpenForce={onOpenForce}
      />
    </div>
  );
}

function PipelineMode({
  liveEscrows,
  settlements,
  incentives,
  ledger,
  focusEscrow,
  clearance,
  onFocusEscrow,
  onReleaseEscrow,
  onReleaseIncentive,
  onPayProvider,
  onHoldProvider,
  onOpenFund,
  onOpenProvider,
  onFocusRequest,
  onOpenRequestbook,
}: {
  liveEscrows: (EscrowCase & { ready: number })[];
  settlements: ReturnType<typeof buildSettlementCases>;
  incentives: ReturnType<typeof buildIncentiveCases>;
  ledger: ClearingLedger;
  focusEscrow: (EscrowCase & { ready: number }) | null;
  clearance: ProviderClearanceProfile[];
  onFocusEscrow: (id: string) => void;
  onReleaseEscrow: (row: EscrowCase & { ready: number }) => void;
  onReleaseIncentive: (id: string, amount: number, label: string) => void;
  onPayProvider: (row: ProviderClearanceProfile) => void;
  onHoldProvider: (row: ProviderClearanceProfile) => void;
  onOpenFund: (mode: 'deposit' | 'withdraw') => void;
  onOpenProvider: (id: string) => void;
  onFocusRequest?: (id: string) => void;
  onOpenRequestbook?: () => void;
}) {
  if (liveEscrows.length === 0 || (liveEscrows.length === 1 && liveEscrows[0].amount === 0)) {
    return (
      <EmptyGuide
        tone="neutral"
        icon={Landmark}
        title="No clearance cases yet"
        description="Escrows and provider payouts attach when Requestbook demand is live and filling."
        actions={[
          {
            label: 'Open Requestbook',
            onClick: () => onOpenRequestbook?.(),
            primary: true,
          },
        ]}
      />
    );
  }

  const onFocusProviders = focusEscrow
    ? clearance.filter((c) => focusEscrow.providerIds.includes(c.provider.id))
    : [];

  return (
    <InspectSplit
      open={Boolean(focusEscrow)}
      className="lm-ch__split"
      main={
        <div className="lm-ch__pipeline" data-lm-tour="ch-pipeline">
          <section className="lm-ch__stream" aria-label="Escrows" data-lm-tour="ch-escrows">
            <ColHead index="01" title="Escrows" icon={Lock} meta="Select case" />
            <ScrollHint className="lm-ch__scroll" fadeColor="#ffffff" cue="More escrows">
            <ul className="lm-ch__case-list">
              {liveEscrows.map((row) => {
                const canRelease = !row.released && row.ready >= 90 && row.amount > 0;
                return (
                  <li key={row.id} className={focusEscrow?.id === row.id ? 'is-active' : undefined}>
                    <button type="button" onClick={() => onFocusEscrow(row.id)}>
                      <StatusIndicator
                        tone={row.tone === 'ok' ? 'live' : row.tone === 'info' ? 'muted' : row.tone}
                        pulse={row.tone === 'live' || row.tone === 'watch'}
                      />
                      <span>
                        <strong>{row.market}</strong>
                        <small>
                          {row.id} · {row.providerIds.length} provisioners · {row.stage}
                          {row.released ? ' · released' : ''}
                        </small>
                      </span>
                      <em data-numeric>{row.amount > 0 ? formatUsd(row.amount) : '—'}</em>
                      <StatusProgress
                        value={row.ready}
                        tone={row.tone === 'watch' ? 'warn' : 'success'}
                        compact
                        showValue
                      />
                    </button>
                    {canRelease ? (
                      <button
                        type="button"
                        className="lm-btn lm-btn--primary lm-btn--compact lm-ch__row-action"
                        onClick={(e) => {
                          e.stopPropagation();
                          onReleaseEscrow(row);
                        }}
                      >
                        Release
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            </ScrollHint>
          </section>

          <section className="lm-ch__stream" aria-label="Settlements" data-lm-tour="ch-settlements">
            <ColHead index="02" title="Settlements" icon={ShieldCheck} meta="Batches" />
            <ScrollHint className="lm-ch__scroll" fadeColor="#ffffff" cue="More batches">
            <ul className="lm-ch__mini-list">
              {settlements.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (row.providerIds[0]) onOpenProvider(row.providerIds[0]);
                    }}
                  >
                    <strong>{row.label}</strong>
                    <small>
                      {row.counterparty} · {row.providerIds.length} parties
                    </small>
                    <em data-numeric>{row.amount > 0 ? formatUsd(row.amount) : '—'}</em>
                    <span
                      className={[
                        'lm-pill',
                        row.status === 'Settled'
                          ? 'lm-pill--live'
                          : row.status === 'Clearing'
                            ? 'lm-pill--draft'
                            : 'lm-pill--watch',
                      ].join(' ')}
                    >
                      {row.status}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            </ScrollHint>
          </section>

          <section
            id="lm-ch-incentives"
            className="lm-ch__stream"
            aria-label="Incentives"
            data-lm-tour="ch-incentives"
          >
            <ColHead index="03" title="Incentives" icon={Gift} meta="Rebates" />
            <ScrollHint className="lm-ch__scroll" fadeColor="#ffffff" cue="More rebates">
            <ul className="lm-ch__mini-list">
              {incentives.map((row) => (
                <li key={row.id}>
                  <div className="lm-ch__mini-row">
                    <div>
                      <strong>{row.program}</strong>
                      <small>
                        {row.campaign} · {row.state}
                      </small>
                    </div>
                    <em data-numeric>{row.amount > 0 ? formatUsd(row.amount) : '—'}</em>
                    {row.state === 'Ready' ? (
                      <button
                        type="button"
                        className="lm-btn lm-btn--primary lm-btn--compact"
                        onClick={() =>
                          onReleaseIncentive(row.id, row.amount, row.campaign)
                        }
                      >
                        Release
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            </ScrollHint>
          </section>

          <section className="lm-ch__stream lm-ch__stream--wallets" aria-label="Wallets">
            <ColHead index="04" title="Wallets" icon={Wallet} meta="Rails" />
            <ul className="lm-ch__wallets">
              {ledger.wallets.map((wallet) => {
                const FlowIcon =
                  wallet.flow === 'in'
                    ? ArrowDownLeft
                    : wallet.flow === 'out'
                      ? ArrowUpRight
                      : Wallet;
                return (
                  <li key={wallet.id}>
                    <span className={`lm-ch__wallet-icon is-${wallet.flow}`} aria-hidden="true">
                      <FlowIcon size={15} strokeWidth={1.8} />
                    </span>
                    <div>
                      <strong>{wallet.label}</strong>
                      <small>
                        {wallet.flow === 'hold'
                          ? 'Locked'
                          : wallet.flow === 'in'
                            ? 'Receiving'
                            : 'Disbursing'}
                      </small>
                    </div>
                    <em data-numeric>{formatClearingUsd(wallet.bal)}</em>
                  </li>
                );
              })}
            </ul>
            <div className="lm-ch__actions" data-lm-tour="ch-wallets">
              <button
                type="button"
                className="lm-btn lm-btn--primary"
                data-lm-tour="ch-deposit"
                onClick={() => onOpenFund('deposit')}
              >
                Deposit funds
                <ArrowRight size={14} strokeWidth={2} />
              </button>
              <button
                type="button"
                className="lm-btn lm-btn--ghost"
                onClick={() => onOpenFund('withdraw')}
              >
                Withdraw
              </button>
            </div>
          </section>
        </div>
      }
      inspect={
        focusEscrow ? (
          <div className="lm-ch__inspect">
            <header>
              <Eyebrow>Escrow case</Eyebrow>
              <h3>{focusEscrow.market}</h3>
              <p>
                {focusEscrow.id} · {focusEscrow.stage}
                {focusEscrow.released ? ' · already released' : ''}
              </p>
            </header>

            <div className="lm-ch__inspect-actions lm-ch__inspect-actions--top">
              {!focusEscrow.released && focusEscrow.ready >= 90 ? (
                <button
                  type="button"
                  className="lm-btn lm-btn--primary lm-btn--compact"
                  data-lm-tour="ch-release-escrow"
                  onClick={() => onReleaseEscrow(focusEscrow)}
                >
                  Release escrow
                  <ArrowRight size={12} strokeWidth={2} />
                </button>
              ) : null}
              {focusEscrow.requestId ? (
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  onClick={() => onFocusRequest?.(focusEscrow.requestId)}
                >
                  Open request
                </button>
              ) : null}
            </div>

            <ul className="lm-sheet__facts">
              <li>
                <span>Held</span>
                <strong data-numeric>{formatUsd(focusEscrow.amount)}</strong>
              </li>
              <li>
                <span>Ready</span>
                <strong data-numeric>{Math.round(focusEscrow.ready)}%</strong>
              </li>
              <li>
                <span>Provisioners</span>
                <strong data-numeric>{focusEscrow.providerIds.length}</strong>
              </li>
              <li>
                <span>Status</span>
                <strong>{focusEscrow.released ? 'Released' : focusEscrow.tone}</strong>
              </li>
            </ul>

            <StatusProgress
              value={focusEscrow.ready}
              tone={focusEscrow.tone === 'watch' ? 'warn' : 'success'}
              showValue
              suffix="% ready"
            />

            <h4 className="lm-ch__inspect-label">Provisioners on this escrow</h4>
            {onFocusProviders.length === 0 ? (
              <p className="lm-desk__empty">No attributed providers yet.</p>
            ) : (
              <ul className="lm-ch__prov-mini">
                {onFocusProviders.map((row) => {
                  const clear =
                    row.clearance !== 'blocked' && row.clearance !== 'held';
                  const owed = Math.max(0, row.owedUsd - row.paidUsd);
                  return (
                    <li key={row.provider.id}>
                      <div className="lm-ch__prov-mini-row">
                        <StatusIndicator
                          tone={
                            row.clearance === 'blocked' || row.clearance === 'held'
                              ? 'critical'
                              : row.clearance === 'pending'
                                ? 'watch'
                                : 'live'
                          }
                          label={row.clearance}
                        />
                        <span>
                          <strong>{row.provider.name}</strong>
                          <small>
                            R{row.provider.riskScore} · owed {formatClearingUsd(row.owedUsd)}
                          </small>
                        </span>
                        <div className="lm-ch__prov-mini-actions">
                          {clear && owed > 0 && row.clearance === 'pending' ? (
                            <button
                              type="button"
                              className="lm-btn lm-btn--primary lm-btn--compact"
                              onClick={() => onPayProvider(row)}
                            >
                              Pay
                            </button>
                          ) : null}
                          {row.clearance !== 'held' && row.clearance !== 'blocked' ? (
                            <button
                              type="button"
                              className="lm-btn lm-btn--ghost lm-btn--compact"
                              onClick={() => onHoldProvider(row)}
                            >
                              Hold
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="lm-text-link"
                            onClick={() => onOpenProvider(row.provider.id)}
                          >
                            Profile
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : null
      }
    />
  );
}

function ProvidersMode({
  rows,
  query,
  onQuery,
  filter,
  onFilter,
  selected,
  onSelect,
  onPay,
  onHold,
  onRisk,
  onOpenForce,
  onOpenLab,
}: {
  rows: ProviderClearanceProfile[];
  query: string;
  onQuery: (q: string) => void;
  filter: 'all' | 'pending' | 'held' | 'blocked' | 'paid';
  onFilter: (f: 'all' | 'pending' | 'held' | 'blocked' | 'paid') => void;
  selected: ProviderClearanceProfile | null;
  onSelect: (id: string) => void;
  onPay: (row: ProviderClearanceProfile) => void;
  onHold: (row: ProviderClearanceProfile) => void;
  onRisk: (id: string) => void;
  onOpenForce?: () => void;
  onOpenLab?: () => void;
}) {
  return (
    <div className="lm-ch__providers">
      <div className="lm-ch__providers-toolbar">
        <label className="lm-inline-search">
          <Search size={14} strokeWidth={1.75} />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search provisioners, region, desk, market…"
            aria-label="Search provisioners"
          />
        </label>
        <div className="lm-ch__filter-pills" role="group" aria-label="Clearance filter">
          {(['all', 'pending', 'held', 'blocked', 'paid'] as const).map((id) => (
            <button
              key={id}
              type="button"
              className={filter === id ? 'is-active' : undefined}
              onClick={() => onFilter(id)}
            >
              {id}
            </button>
          ))}
        </div>
      </div>

      <InspectSplit
        open
        className="lm-ch__split"
        main={
          <section className="lm-panel lm-panel--fill" aria-label="Liquidity provisioners">
            <ColHead
              index="01"
              title="Liquidity provisioners"
              icon={Users}
              meta={`${rows.length} shown · explore clearance profiles`}
            />
            {rows.length === 0 ? (
              <EmptyGuide
                tone="neutral"
                icon={Users}
                title="No provisioners match"
                description="Clear filters or wait for Force/Requestbook interest to attribute providers."
              />
            ) : (
              <ul className="lm-ch__prov-grid">
                {rows.map((row) => {
                  const tone = riskTone(row.provider.riskScore);
                  return (
                    <li
                      key={row.provider.id}
                      className={selected?.provider.id === row.provider.id ? 'is-active' : undefined}
                    >
                      <button type="button" onClick={() => onSelect(row.provider.id)}>
                        <header>
                          <div>
                            <strong>{row.provider.name}</strong>
                            <small>
                              {row.provider.region} · {row.provider.desk}
                            </small>
                          </div>
                          <span className={['lm-pill', clearancePill(row.clearance)].join(' ')}>
                            {row.clearance}
                          </span>
                        </header>
                        <dl>
                          <div>
                            <dt>Owed</dt>
                            <dd data-numeric>{formatClearingUsd(row.owedUsd)}</dd>
                          </div>
                          <div>
                            <dt>Paid</dt>
                            <dd data-numeric>{formatClearingUsd(row.paidUsd)}</dd>
                          </div>
                          <div>
                            <dt>Risk</dt>
                            <dd data-numeric className={`is-${tone}`}>
                              {row.provider.riskScore}
                            </dd>
                          </div>
                          <div>
                            <dt>Quality</dt>
                            <dd data-numeric>{row.fillQuality}</dd>
                          </div>
                        </dl>
                        <footer>
                          <span className={['lm-pill', statusPill(row.provider.status)].join(' ')}>
                            {row.provider.status}
                          </span>
                          <small data-numeric>
                            {row.contributionPct}% vol · {row.escrowIds.length} escrows
                          </small>
                        </footer>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        }
        inspect={
          selected ? (
            <ProviderClearanceInspect
              row={selected}
              onPay={() => onPay(selected)}
              onHold={() => onHold(selected)}
              onRisk={() => onRisk(selected.provider.id)}
              onOpenForce={onOpenForce}
              onOpenLab={onOpenLab}
            />
          ) : (
            <p className="lm-desk__empty">Select a provisioner to open their clearance profile.</p>
          )
        }
      />
    </div>
  );
}

function ProviderClearanceInspect({
  row,
  onPay,
  onHold,
  onRisk,
  onOpenForce,
  onOpenLab,
}: {
  row: ProviderClearanceProfile;
  onPay: () => void;
  onHold: () => void;
  onRisk: () => void;
  onOpenForce?: () => void;
  onOpenLab?: () => void;
}) {
  return (
    <div className="lm-ch__inspect">
      <header>
        <Eyebrow>Clearance profile</Eyebrow>
        <h3>{row.provider.name}</h3>
        <p>
          {row.provider.region} · {row.provider.desk}
        </p>
      </header>
      <ProviderProfileBody row={row} onRisk={onRisk} compact />
      <div className="lm-ch__inspect-actions">
        <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" onClick={onPay}>
          Pay owed
        </button>
        <button type="button" className="lm-btn lm-btn--ghost lm-btn--compact" onClick={onHold}>
          Hold
        </button>
        <button type="button" className="lm-btn lm-btn--ghost lm-btn--compact" onClick={onRisk}>
          Risk
        </button>
        {onOpenForce ? (
          <TextLink onClick={onOpenForce}>
            Force
            <ArrowRight size={11} strokeWidth={2} />
          </TextLink>
        ) : null}
        {onOpenLab ? (
          <TextLink onClick={onOpenLab}>
            Lab
            <ArrowRight size={11} strokeWidth={2} />
          </TextLink>
        ) : null}
      </div>
    </div>
  );
}

function ProviderProfileBody({
  row,
  onRisk,
  compact,
}: {
  row: ProviderClearanceProfile;
  onRisk: () => void;
  compact?: boolean;
}) {
  return (
    <>
      <div className="lm-prov-sheet__meta">
        <span className={['lm-pill', clearancePill(row.clearance)].join(' ')}>
          {row.clearance}
        </span>
        <span className={['lm-pill', statusPill(row.provider.status)].join(' ')}>
          {row.provider.status}
        </span>
        <span className="lm-chip">
          Risk <strong data-numeric>{row.provider.riskScore}</strong>
        </span>
      </div>

      <ul className="lm-sheet__facts">
        <li>
          <span>Owed</span>
          <strong data-numeric>{formatClearingUsd(row.owedUsd)}</strong>
        </li>
        <li>
          <span>Held</span>
          <strong data-numeric>{formatClearingUsd(row.heldUsd)}</strong>
        </li>
        <li>
          <span>Paid</span>
          <strong data-numeric>{formatClearingUsd(row.paidUsd)}</strong>
        </li>
        <li>
          <span>Fill quality</span>
          <strong data-numeric>{row.fillQuality}</strong>
        </li>
        <li>
          <span>24h volume</span>
          <strong data-numeric>{formatProviderUsd(row.provider.volume24hUsd)}</strong>
        </li>
        <li>
          <span>Network share</span>
          <strong data-numeric>{row.contributionPct}%</strong>
        </li>
      </ul>

      {!compact && row.markets.length > 0 ? (
        <>
          <h4 className="lm-ch__inspect-label">Markets in clearance</h4>
          <ul className="lm-ch__market-tags">
            {row.markets.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </>
      ) : null}

      <h4 className="lm-ch__inspect-label">Recent signals</h4>
      <ul className="lm-prov-sheet__signals">
        {row.provider.signals.slice(0, compact ? 2 : 5).map((signal) => (
          <li key={signal.id} className={`is-${signal.severity}`}>
            <header>
              <strong>{signal.title}</strong>
              <em>{signalLabel(signal.kind)}</em>
            </header>
            <p>{signal.detail}</p>
          </li>
        ))}
      </ul>
      {row.provider.signals.length > 0 ? (
        <button type="button" className="lm-btn lm-btn--ghost lm-btn--compact" onClick={onRisk}>
          Full risk dossier
          <ArrowRight size={12} strokeWidth={2} />
        </button>
      ) : null}
    </>
  );
}

function SurveillanceMode({
  rows,
  onOpenProfile,
  onRisk,
  onHold,
  onOpenLab,
}: {
  rows: ProviderClearanceProfile[];
  onOpenProfile: (id: string) => void;
  onRisk: (id: string) => void;
  onHold: (row: ProviderClearanceProfile) => void;
  onOpenLab?: () => void;
}) {
  if (rows.length === 0) {
    return (
      <EmptyGuide
        tone="neutral"
        icon={Radar}
        title="No clearance surveillance alerts"
        description="Flagged, paused, or high-risk provisioners with open clearance will appear here."
        actions={
          onOpenLab
            ? [{ label: 'Open Lab surveillance', onClick: onOpenLab, primary: true }]
            : undefined
        }
      />
    );
  }

  return (
    <div className="lm-ch__surv" data-lm-tour="ch-surv">
      <ColHead
        index="01"
        title="Clearance surveillance"
        icon={Radar}
        meta="Adverse activity affecting settlement"
      />
      <ul className="lm-ch__surv-list" data-lm-tour="ch-surv-list">
        {rows.map((row) => {
          const top = row.provider.signals[0];
          return (
            <li key={row.provider.id} className={`is-${riskTone(row.provider.riskScore)}`}>
              <div className="lm-ch__surv-main">
                <StatusIndicator
                  tone={
                    row.clearance === 'blocked'
                      ? 'critical'
                      : row.clearance === 'held'
                        ? 'watch'
                        : 'info'
                  }
                  pulse={row.provider.riskScore >= 75}
                  label={row.clearance}
                />
                <div>
                  <strong>{row.provider.name}</strong>
                  <p>
                    {top
                      ? `${signalLabel(top.kind)} — ${top.title}`
                      : `${row.provider.region} · risk ${row.provider.riskScore}`}
                  </p>
                  <small>
                    Owed {formatClearingUsd(row.owedUsd)} · quality {row.fillQuality} ·{' '}
                    {row.provider.status}
                  </small>
                </div>
              </div>
              <div className="lm-ch__surv-actions">
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  onClick={() => onOpenProfile(row.provider.id)}
                >
                  Profile
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  data-lm-tour="ch-surv-dossier"
                  onClick={() => onRisk(row.provider.id)}
                >
                  Dossier
                </button>
                <button
                  type="button"
                  className="lm-btn lm-btn--primary lm-btn--compact"
                  data-lm-tour="ch-surv-hold"
                  onClick={() => onHold(row)}
                >
                  Hold payout
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ActivityMode({
  ledger,
  providers,
  onOpenProvider,
}: {
  ledger: ClearingLedger;
  providers: ProviderMonitorState['providers'];
  onOpenProvider: (id: string) => void;
}) {
  if (!ledger.activity.length) {
    return (
      <EmptyGuide
        tone="neutral"
        icon={Banknote}
        title="No clearance activity yet"
        description="Deposits, escrow releases, incentives, and provider payouts will stream here."
      />
    );
  }

  return (
    <section className="lm-ch__activity" aria-label="Clearance activity">
      <ColHead index="01" title="Clearance ledger activity" icon={Banknote} meta="Newest first" />
      <ul>
        {ledger.activity.map((item) => {
          const provider = item.providerId
            ? providers.find((p) => p.id === item.providerId)
            : null;
          return (
            <li key={item.id}>
              <div>
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
                <small>
                  {new Date(item.at).toLocaleString()}
                  {item.amount != null ? ` · ${formatClearingUsd(item.amount)}` : ''}
                </small>
              </div>
              {provider ? (
                <button
                  type="button"
                  className="lm-btn lm-btn--ghost lm-btn--compact"
                  onClick={() => onOpenProvider(provider.id)}
                >
                  {provider.name}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
