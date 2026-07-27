import {
  AlertTriangle,
  CheckCircle2,
  Info,
  LoaderCircle,
  X,
  XCircle,
} from 'lucide-react';
import { useStatus } from '../../status/StatusContext';
import type { StatusTone } from '../../status/types';
import { formatEta, formatWaitMeta } from '../../hooks/useBusyAction';
import { StatusProgress } from './StatusPrimitives';

function toneIcon(tone: StatusTone) {
  switch (tone) {
    case 'success':
      return CheckCircle2;
    case 'warn':
      return AlertTriangle;
    case 'danger':
      return XCircle;
    case 'progress':
      return LoaderCircle;
    default:
      return Info;
  }
}

export function StatusToasts() {
  const { toasts, dismiss } = useStatus();
  if (toasts.length === 0) return null;

  return (
    <div className="lm-status-toasts" aria-live="polite" aria-relevant="additions">
      {toasts.map((toast) => {
        const Icon = toneIcon(toast.tone);
        const etaMeta =
          toast.tone === 'progress' &&
          toast.progress != null &&
          toast.remainingMs != null
            ? formatWaitMeta(toast.progress, toast.remainingMs)
            : toast.tone === 'progress' && toast.remainingMs != null
              ? formatEta(toast.remainingMs)
              : null;
        return (
          <article
            key={toast.id}
            className={`lm-status-toast is-${toast.tone}`}
            role="status"
          >
            <span className="lm-status-toast__icon" aria-hidden="true">
              <Icon
                size={15}
                strokeWidth={1.75}
                className={toast.tone === 'progress' ? 'lm-status-spin' : undefined}
              />
            </span>
            <div className="lm-status-toast__copy">
              <strong>{toast.title}</strong>
              {toast.detail ? <p>{toast.detail}</p> : null}
              {etaMeta ? <p className="lm-status-toast__eta">{etaMeta}</p> : null}
              {toast.items && toast.items.length > 0 ? (
                <ul className="lm-status-toast__items">
                  {toast.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
              {toast.progress != null ? (
                <StatusProgress value={toast.progress} tone={toast.tone} compact />
              ) : null}
              {toast.actionLabel && toast.onAction ? (
                <button
                  type="button"
                  className="lm-status-toast__action"
                  onClick={() => {
                    toast.onAction?.();
                    dismiss(toast.id);
                  }}
                >
                  {toast.actionLabel}
                </button>
              ) : null}
            </div>
            <button
              type="button"
              className="lm-status-toast__close"
              aria-label="Dismiss"
              onClick={() => dismiss(toast.id)}
            >
              <X size={13} strokeWidth={1.9} />
            </button>
          </article>
        );
      })}
    </div>
  );
}
