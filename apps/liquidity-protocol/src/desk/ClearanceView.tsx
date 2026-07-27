import { useState } from 'react';
import { formatUsd } from '@opfico/liquidity-domain';
import {
  AlertTriangle,
  CircleDollarSign,
  Hourglass,
  Scale,
  Wallet,
  X,
} from 'lucide-react';
import { ColHead, Eyebrow, TextLink } from '../components/desk/BoardPrimitives';
import { EmptyGuide } from '../components/desk/EmptyGuide';
import { InspectSplit } from '../components/desk/InspectSplit';
import { Dialog } from '../components/desk/Sheet';
import { DirectionCue, StatusProgress } from '../components/desk/StatusPrimitives';
import { useDesk } from '../domain/DeskContext';

export function ClearanceView() {
  const { state, claim, setActiveNav } = useDesk();
  const clearance = state.clearance;
  const blocked = clearance?.status === 'held' || clearance?.status === 'blocked';
  const canClaim = !blocked && (clearance?.status === 'clear' || clearance?.status === 'pending');
  const openClaims = state.claims.filter((c) => c.status === 'open');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const selected = state.claims.find((c) => c.id === selectedId) ?? null;
  const confirming = state.claims.find((c) => c.id === confirmId) ?? null;

  return (
    <div className="pp-view" data-protocol-tour="dash-rewards">
      {blocked ? (
        <DirectionCue
          tone="danger"
          title={`Clearance ${clearance?.status} — claims blocked`}
          detail={clearance?.reason ?? 'Resolve holds in Manager Clearing / Lab enforcement.'}
        />
      ) : openClaims.length > 0 ? (
        <DirectionCue
          tone="success"
          title={`${openClaims.length} claim${openClaims.length === 1 ? '' : 's'} ready to request`}
          detail="Manager will honor claim.request via payProvider when both apps are open."
          actionLabel={canClaim ? undefined : 'Check Trading'}
          onAction={canClaim ? undefined : () => setActiveNav('trading')}
        />
      ) : null}

      <section className="pp-plane">
        <ColHead
          title="Readiness"
          action={
            <span className={['lm-pill', blocked ? 'lm-pill--danger' : 'lm-pill--live'].join(' ')}>
              {clearance?.status ?? 'unknown'}
            </span>
          }
        />
        <div className="pp-stat-grid pp-stat-grid--icons">
          <div>
            <span>
              <CircleDollarSign size={12} strokeWidth={2} aria-hidden="true" />
              Owed
            </span>
            <strong data-numeric>{formatUsd(clearance?.owedUsd ?? 0)}</strong>
          </div>
          <div>
            <span>
              <Wallet size={12} strokeWidth={2} aria-hidden="true" />
              Claimable
            </span>
            <strong data-numeric>{formatUsd(state.wallet.claimableUsd)}</strong>
          </div>
          <div>
            <span>
              <Hourglass size={12} strokeWidth={2} aria-hidden="true" />
              Pending
            </span>
            <strong data-numeric>{formatUsd(state.wallet.pendingUsd)}</strong>
          </div>
          <div>
            <span>
              <AlertTriangle size={12} strokeWidth={2} aria-hidden="true" />
              Hold flagged
            </span>
            <strong>{clearance?.holdOnFlagged ? 'Yes' : 'No'}</strong>
          </div>
        </div>
        {clearance?.reason ? <p className="pp-muted">{clearance.reason}</p> : null}
      </section>

      {!state.claims.length ? (
        <section className="pp-plane">
          <ColHead title="Open claims" meta="0" />
          <EmptyGuide
            icon={Scale}
            title="No accrued claims"
            description="Simulate fills in Trading to accrue incentive claims, then request payout here."
            compact
            actions={[
              {
                label: 'Open Trading',
                primary: true,
                onClick: () => setActiveNav('trading'),
              },
            ]}
          />
        </section>
      ) : (
        <InspectSplit
          open={Boolean(selected)}
          className="pp-clearance__split"
          main={
            <section className="pp-plane">
              <ColHead title="Open claims" meta={`${state.claims.length}`} />
              <div className="lm-table-wrap">
                <table className="lm-table">
                  <thead>
                    <tr>
                      <th>Claim</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.claims.map((c) => {
                      const active = selectedId === c.id;
                      return (
                        <tr
                          key={c.id}
                          className={active ? 'is-active' : undefined}
                          style={{ cursor: 'pointer' }}
                          onClick={() => setSelectedId((cur) => (cur === c.id ? null : c.id))}
                        >
                          <td>
                            <strong>
                              {c.kind === 'incentive' ? 'Incentive' : 'Escrow share'}
                            </strong>
                            <small className="lm-row-meta">
                              {c.offerId} · {c.clearance}
                            </small>
                          </td>
                          <td data-numeric>{formatUsd(c.amountUsd)}</td>
                          <td>
                            <span
                              className={[
                                'lm-pill',
                                c.status === 'paid'
                                  ? 'lm-pill--live'
                                  : c.status === 'open'
                                    ? 'lm-pill--accent'
                                    : 'lm-pill--draft',
                              ].join(' ')}
                            >
                              {c.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {openClaims.length ? (
                <div className="pp-clearance__meter">
                  <StatusProgress
                    value={Math.min(
                      100,
                      (state.wallet.claimableUsd / Math.max(1, clearance?.owedUsd ?? 1)) * 100,
                    )}
                    label="Claimable vs owed"
                    tone={canClaim ? 'success' : 'warn'}
                  />
                </div>
              ) : null}
            </section>
          }
          inspect={
            selected ? (
              <article className="pp-inspect">
                <header className="pp-inspect__head">
                  <div className="pp-inspect__head-row">
                    <Eyebrow>{selected.clearance}</Eyebrow>
                    <button
                      type="button"
                      className="lm-btn lm-btn--ghost lm-btn--compact"
                      onClick={() => setSelectedId(null)}
                      aria-label="Close"
                    >
                      <X size={14} strokeWidth={2} />
                    </button>
                  </div>
                  <h2 className="lm-row-title">
                    {selected.kind === 'incentive' ? 'Incentive claim' : 'Escrow share'}
                  </h2>
                  <p className="pp-muted">{selected.offerId}</p>
                </header>
                <ul className="lm-sheet__facts">
                  <li>
                    <span>Amount</span>
                    <strong data-numeric>{formatUsd(selected.amountUsd)}</strong>
                  </li>
                  <li>
                    <span>Status</span>
                    <strong>{selected.status}</strong>
                  </li>
                  <li>
                    <span>Clearance</span>
                    <strong>{selected.clearance}</strong>
                  </li>
                </ul>
                {selected.status === 'open' ? (
                  <button
                    type="button"
                    className="lm-btn lm-btn--primary"
                    disabled={!canClaim}
                    onClick={() => setConfirmId(selected.id)}
                  >
                    Request payout
                  </button>
                ) : null}
                <TextLink onClick={() => setActiveNav('wallet')}>Open Wallet →</TextLink>
              </article>
            ) : null
          }
        />
      )}

      <Dialog
        open={Boolean(confirming)}
        onClose={() => setConfirmId(null)}
        title="Request payout?"
        eyebrow="Clearance claim"
        footer={
          <>
            <button
              type="button"
              className="lm-btn lm-btn--ghost"
              onClick={() => setConfirmId(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="lm-btn lm-btn--primary"
              disabled={!canClaim || !confirming}
              onClick={() => {
                if (!confirming) return;
                claim(confirming.id);
                setConfirmId(null);
              }}
            >
              Request {confirming ? formatUsd(confirming.amountUsd) : ''}
            </button>
          </>
        }
      >
        <p className="pp-muted" style={{ margin: 0 }}>
          Submit this claim to Manager Clearing. When both apps are open, payProvider can settle
          the request.
        </p>
      </Dialog>
    </div>
  );
}
