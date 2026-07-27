import { useState } from 'react';
import {
  CalendarClock,
  CreditCard,
  Download,
  Gauge,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { KpiStrip } from '../components/BoardPrimitives';
import { Dialog } from '../components/OverlayPrimitives';
import { useOptionalStatus } from '../status/StatusContext';

const INVOICES = [
  { id: 'INV-2408', period: 'Aug 2026', amount: '$4,820', status: 'Due' },
  { id: 'INV-2407', period: 'Jul 2026', amount: '$4,210', status: 'Paid' },
  { id: 'INV-2406', period: 'Jun 2026', amount: '$3,980', status: 'Paid' },
];

export function BillingsView() {
  const status = useOptionalStatus();
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [cardLast4, setCardLast4] = useState('4242');
  const [methodLabel, setMethodLabel] = useState('Visa ····4242');

  function savePayment() {
    const last4 = cardLast4.replace(/\D/g, '').slice(-4) || '4242';
    setCardLast4(last4);
    setMethodLabel(`Visa ····${last4}`);
    setPaymentOpen(false);
    status?.push({
      tone: 'success',
      title: 'Payment method updated',
      detail: `Invoices for Liquidity Pro will charge Visa ····${last4}.`,
    });
  }

  function downloadPdf(invoiceId: string) {
    const blob = new Blob(
      [
        `Opfico Liquidity Manager\nInvoice ${invoiceId}\nHorizon Markets\nGenerated ${new Date().toISOString()}\n\nThis is a workspace billing stub for desk operations.`,
      ],
      { type: 'text/plain' },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoiceId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    status?.push({
      tone: 'info',
      title: `${invoiceId} downloaded`,
      detail: 'Invoice artifact saved for finance reconciliation.',
    });
  }

  return (
    <div className="lm-board lm-board--nested lm-billings">
      <div className="lm-board__toolbar">
        <KpiStrip
          label="Billing summary"
          columns={3}
          items={[
            { id: 'plan', label: 'Plan', value: 'Liquidity Pro', icon: Sparkles },
            { id: 'mtd', label: 'Month-to-date', value: '$1,240', icon: Gauge },
            { id: 'next', label: 'Next invoice', value: 'Sep 1', icon: CalendarClock },
          ]}
        />
        <button
          type="button"
          className="lm-btn lm-btn--primary lm-btn--compact"
          onClick={() => setPaymentOpen(true)}
        >
          <CreditCard size={15} strokeWidth={1.75} />
          Payment method
        </button>
      </div>

      <Dialog
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        eyebrow="Billing"
        title="Payment method"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="lm-btn lm-btn--ghost lm-btn--compact"
              onClick={() => setPaymentOpen(false)}
            >
              Cancel
            </button>
            <button type="button" className="lm-btn lm-btn--primary lm-btn--compact" onClick={savePayment}>
              Save payment method
            </button>
          </>
        }
      >
        <p className="lm-settings__hint">
          Used for Requestbook network fees and Clearing House settlement premiums.
        </p>
        <div className="lm-overlay-form">
          <p className="lm-settings__hint">Current: {methodLabel}</p>
          <label>
            <span>Card last 4</span>
            <input
              value={cardLast4}
              onChange={(e) => setCardLast4(e.target.value)}
              maxLength={4}
              inputMode="numeric"
              autoFocus
            />
          </label>
        </div>
      </Dialog>

      <div className="lm-billings__layout">
        <section className="lm-panel lm-panel--fill">
          <div className="lm-panel__head">
            <div>
              <h2>Invoices</h2>
              <p>Recent billing history · {methodLabel}</p>
            </div>
            <Receipt size={16} color="#9ca3af" strokeWidth={1.75} />
          </div>
          <div className="lm-table-wrap lm-table-wrap--fill">
            <table className="lm-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Period</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {INVOICES.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>
                      <strong>{invoice.id}</strong>
                    </td>
                    <td>{invoice.period}</td>
                    <td>{invoice.amount}</td>
                    <td>
                      <span
                        className={[
                          'lm-pill',
                          invoice.status === 'Paid' ? 'lm-pill--live' : 'lm-pill--watch',
                        ].join(' ')}
                      >
                        {invoice.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="lm-btn lm-btn--ghost lm-btn--compact"
                        onClick={() => downloadPdf(invoice.id)}
                      >
                        <Download size={13} strokeWidth={1.75} />
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
