import { useState } from 'react';
import { formatUsd } from '@opfico/liquidity-domain';
import {
  ArrowUpFromLine,
  Coins,
  Hourglass,
  Scale,
  Wallet,
} from 'lucide-react';
import { ColHead, KpiStrip, TextLink } from '../components/desk/BoardPrimitives';
import { Dialog, Sheet } from '../components/desk/Sheet';
import { DirectionCue } from '../components/desk/StatusPrimitives';
import { useDesk } from '../domain/DeskContext';

export function WalletView() {
  const { state, withdraw, setActiveNav } = useDesk();
  const [amount, setAmount] = useState(5_000);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const canWithdraw = amount > 0 && amount <= state.wallet.availableUsd;

  function runWithdraw() {
    withdraw(amount);
    setConfirmOpen(false);
    setWithdrawOpen(false);
  }

  return (
    <div className="pp-view" data-protocol-tour="dash-wallet">
      {state.wallet.claimableUsd > 0 ? (
        <DirectionCue
          tone="success"
          title={`${formatUsd(state.wallet.claimableUsd)} ready to claim`}
          detail="Request payout from Clearance before withdrawing free capital."
          actionLabel="Open Clearance"
          onAction={() => setActiveNav('clearance')}
        />
      ) : null}

      <div className="lm-board__toolbar">
        <KpiStrip
          label="Wallet balances"
          columns={5}
          items={[
            {
              id: 'avail',
              label: 'Available',
              value: formatUsd(state.wallet.availableUsd),
              icon: Wallet,
            },
            {
              id: 'alloc',
              label: 'Allocated',
              value: formatUsd(state.wallet.allocatedUsd),
              icon: Coins,
            },
            {
              id: 'claim',
              label: 'Claimable',
              value: formatUsd(state.wallet.claimableUsd),
              icon: Scale,
            },
            {
              id: 'pend',
              label: 'Pending',
              value: formatUsd(state.wallet.pendingUsd),
              icon: Hourglass,
            },
            {
              id: 'out',
              label: 'Withdrawn',
              value: formatUsd(state.wallet.withdrawnUsd),
              icon: ArrowUpFromLine,
            },
          ]}
        />
        <div className="lm-board__toolbar-actions">
          <button
            type="button"
            className="lm-btn lm-btn--primary lm-btn--compact"
            disabled={state.wallet.availableUsd <= 0}
            onClick={() => setWithdrawOpen(true)}
          >
            <ArrowUpFromLine size={14} strokeWidth={1.85} />
            Withdraw
          </button>
        </div>
      </div>

      <section className="pp-plane">
        <ColHead title="Activity" meta={`${state.activity.length}`} />
        {!state.activity.length ? (
          <p className="lm-empty-inline">
            No wallet events yet.{' '}
            <TextLink onClick={() => setWithdrawOpen(true)}>Withdraw free capital →</TextLink>
          </p>
        ) : (
          <ul className="pp-tape">
            {state.activity.map((a) => (
              <li key={a.id}>
                <i aria-hidden="true" />
                <div>
                  <strong className="lm-row-title">{a.title}</strong>
                  <span className="lm-row-meta">{a.detail}</span>
                </div>
                {a.amountUsd != null ? <em data-numeric>{formatUsd(a.amountUsd)}</em> : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Sheet
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        title="Withdraw capital"
        eyebrow="From available balance"
        width="sm"
        footer={
          <>
            <button
              type="button"
              className="lm-btn lm-btn--ghost"
              onClick={() => setWithdrawOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="lm-btn lm-btn--primary"
              disabled={!canWithdraw}
              onClick={() => setConfirmOpen(true)}
            >
              Continue
            </button>
          </>
        }
      >
        <label className="pp-field">
          <span>Amount USD</span>
          <input
            type="number"
            min={100}
            max={state.wallet.availableUsd}
            step={100}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value) || 0)}
          />
          <small>Available {formatUsd(state.wallet.availableUsd)}</small>
        </label>
        <ul className="lm-sheet__facts pp-dialog-facts">
          <li>
            <span>After withdraw</span>
            <strong data-numeric>
              {formatUsd(Math.max(0, state.wallet.availableUsd - amount))}
            </strong>
          </li>
        </ul>
      </Sheet>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm withdrawal"
        eyebrow="Cannot undo in this demo"
        footer={
          <>
            <button
              type="button"
              className="lm-btn lm-btn--ghost"
              onClick={() => setConfirmOpen(false)}
            >
              Back
            </button>
            <button type="button" className="lm-btn lm-btn--primary" onClick={runWithdraw}>
              <ArrowUpFromLine size={15} strokeWidth={1.85} />
              Withdraw {formatUsd(amount)}
            </button>
          </>
        }
      >
        <p className="pp-muted" style={{ margin: 0 }}>
          Move {formatUsd(amount)} from available desk capital to withdrawn. Allocated and
          claimable balances stay untouched.
        </p>
      </Dialog>
    </div>
  );
}
