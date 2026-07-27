import { useState } from 'react';
import { ShieldAlert, ShieldBan, ShieldOff, ShieldCheck, Eye } from 'lucide-react';
import { Dialog, Sheet } from './OverlayPrimitives';
import {
  actionLabel,
  formatProviderUsd,
  signalLabel,
  statusPill,
} from '../providers/model';
import type { NetworkProvider, ProviderAction } from '../providers/types';

type ProviderRiskSheetProps = {
  provider: NetworkProvider | null;
  open: boolean;
  onClose: () => void;
  onAction: (providerId: string, action: ProviderAction, note?: string) => void;
  onOpenLab?: () => void;
  onOpenForce?: () => void;
};

function relativeTime(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 60_000) return 'just now';
  if (ms < 3_600_000) return `${Math.max(1, Math.round(ms / 60_000))}m ago`;
  if (ms < 86_400_000) return `${Math.round(ms / 3_600_000)}h ago`;
  return `${Math.round(ms / 86_400_000)}d ago`;
}

export function ProviderRiskSheet({
  provider,
  open,
  onClose,
  onAction,
  onOpenLab,
  onOpenForce,
}: ProviderRiskSheetProps) {
  const [pending, setPending] = useState<ProviderAction | null>(null);

  if (!provider) return null;

  const actions: { action: ProviderAction; primary?: boolean; icon: typeof Eye }[] = [];
  if (provider.status === 'active') {
    actions.push({ action: 'watch', icon: Eye });
    actions.push({ action: 'flag', icon: ShieldAlert });
  } else if (provider.status === 'watch') {
    actions.push({ action: 'flag', primary: true, icon: ShieldAlert });
    actions.push({ action: 'pause', icon: ShieldOff });
  } else if (provider.status === 'flagged') {
    actions.push({ action: 'pause', primary: true, icon: ShieldOff });
    actions.push({ action: 'ban', icon: ShieldBan });
    actions.push({ action: 'reinstate', icon: ShieldCheck });
  } else if (provider.status === 'paused') {
    actions.push({ action: 'ban', icon: ShieldBan });
    actions.push({ action: 'reinstate', primary: true, icon: ShieldCheck });
  } else if (provider.status === 'banned') {
    actions.push({ action: 'reinstate', primary: true, icon: ShieldCheck });
  }

  if (
    provider.status === 'watch' &&
    !actions.some((a) => a.action === 'reinstate')
  ) {
    actions.push({ action: 'reinstate', icon: ShieldCheck });
  }

  function requestAction(action: ProviderAction) {
    if (action === 'pause' || action === 'ban') {
      setPending(action);
      return;
    }
    onAction(provider!.id, action);
  }

  function confirmPending() {
    if (!pending || !provider) return;
    onAction(provider.id, pending);
    setPending(null);
  }

  return (
    <>
      <Sheet
        open={open}
        onClose={() => {
          setPending(null);
          onClose();
        }}
        eyebrow="Provider risk"
        title={provider.name}
        width="md"
        footer={
          <>
            {onOpenForce ? (
              <button
                type="button"
                className="lm-btn lm-btn--ghost lm-btn--compact"
                onClick={onOpenForce}
              >
                Force capacity
              </button>
            ) : null}
            {onOpenLab ? (
              <button
                type="button"
                className="lm-btn lm-btn--ghost lm-btn--compact"
                onClick={onOpenLab}
              >
                Lab review
              </button>
            ) : null}
            {actions.map(({ action, primary, icon: Icon }) => (
              <button
                key={action}
                type="button"
                data-lm-tour={
                  action === 'pause'
                    ? 'prov-risk-pause'
                    : action === 'ban'
                      ? 'prov-risk-ban'
                      : action === 'flag'
                        ? 'prov-risk-flag'
                        : undefined
                }
                className={[
                  'lm-btn',
                  'lm-btn--compact',
                  primary ? 'lm-btn--primary' : 'lm-btn--ghost',
                  action === 'ban' ? 'lm-btn--danger' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => requestAction(action)}
              >
                <Icon size={14} strokeWidth={1.85} />
                {actionLabel(action)}
              </button>
            ))}
          </>
        }
      >
        <div className="lm-prov-sheet__meta" data-lm-tour="prov-risk-sheet">
          <span className={['lm-pill', statusPill(provider.status)].join(' ')}>
            {provider.status}
          </span>
          <span className="lm-chip">
            Risk <strong data-numeric>{provider.riskScore}</strong>
          </span>
          <span className="lm-chip">
            {provider.region} · {provider.desk}
          </span>
        </div>

        <ul className="lm-sheet__facts">
          <li>
            <span>Fill share</span>
            <strong data-numeric>{provider.fillSharePct}%</strong>
          </li>
          <li>
            <span>24h volume</span>
            <strong data-numeric>{formatProviderUsd(provider.volume24hUsd)}</strong>
          </li>
          <li>
            <span>Last seen</span>
            <strong>{relativeTime(provider.lastSeenAt)}</strong>
          </li>
          <li>
            <span>Enforcement</span>
            <strong>{provider.enforcement}</strong>
          </li>
        </ul>

        {provider.note ? <p className="lm-prov-sheet__note">{provider.note}</p> : null}

        <h3 className="lm-prov-sheet__section">Activity trail</h3>
        <ul className="lm-prov-sheet__signals">
          {provider.signals.map((signal) => (
            <li key={signal.id} className={`is-${signal.severity}`}>
              <header>
                <strong>{signal.title}</strong>
                <em>{signalLabel(signal.kind)}</em>
              </header>
              <p>{signal.detail}</p>
              <small>
                {relativeTime(signal.at)}
                {signal.marketTitle ? ` · ${signal.marketTitle}` : ''}
              </small>
            </li>
          ))}
        </ul>

        <p className="lm-settings__hint" style={{ marginTop: '0.85rem' }}>
          Pause and ban cut Force slots and slow Requestbook fill velocity immediately. Ban blocks
          new interest. Confirm destructive actions before they land.
        </p>
      </Sheet>

      <Dialog
        open={pending != null}
        onClose={() => setPending(null)}
        eyebrow="Confirm enforcement"
        title={
          pending === 'ban'
            ? `Ban ${provider.name}?`
            : `Pause fills from ${provider.name}?`
        }
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="lm-btn lm-btn--ghost lm-btn--compact"
              onClick={() => setPending(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={[
                'lm-btn',
                'lm-btn--compact',
                pending === 'ban' ? 'lm-btn--danger' : 'lm-btn--primary',
              ].join(' ')}
              onClick={confirmPending}
            >
              {pending === 'ban' ? 'Confirm ban' : 'Confirm pause'}
            </button>
          </>
        }
      >
        <p className="lm-settings__hint">
          {pending === 'ban'
            ? 'Hard ban removes Force capacity, freezes fill contribution, and blocks Requestbook interest. Venue books stay open.'
            : 'Pause removes this provider from Force assignments and slows network fill until reinstate.'}
        </p>
      </Dialog>
    </>
  );
}
