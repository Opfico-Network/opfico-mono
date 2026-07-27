import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, MessageCircle, Minimize2, Radio, X } from 'lucide-react';
import type { DeskNavId } from '../domain/DeskContext';

export type ProtocolBeat = {
  id: string;
  say: string;
  tip?: string;
  target?: string;
  primaryLabel: string;
  action?: 'next' | 'click' | 'dismiss' | 'open-connect' | 'navigate';
  /** When action is navigate — open this desk module */
  nav?: DeskNavId;
};

type ProtocolInstructorProps = {
  open: boolean;
  beats: ProtocolBeat[];
  onOpenConnect?: () => void;
  onNavigate?: (id: DeskNavId) => void;
  onDismiss: () => void;
  /** Optional resume FAB after dismiss (self-drive) */
  showResumeFab?: boolean;
  onResume?: () => void;
};

function useTyped(text: string, key: string) {
  const [typed, setTyped] = useState('');
  const [done, setDone] = useState(false);
  useEffect(() => {
    setTyped('');
    setDone(false);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTyped(text);
      setDone(true);
      return;
    }
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setTyped(text.slice(0, i));
      if (i >= text.length) {
        window.clearInterval(id);
        setDone(true);
      }
    }, 18);
    return () => window.clearInterval(id);
  }, [text, key]);
  return { typed, done };
}

function Spotlight({ selector }: { selector?: string }) {
  const [box, setBox] = useState<DOMRect | null>(null);
  useEffect(() => {
    if (!selector) {
      setBox(null);
      return;
    }
    const measure = () => {
      const el = document.querySelector(selector);
      if (!el) {
        setBox(null);
        return;
      }
      setBox(el.getBoundingClientRect());
    };
    const el = document.querySelector(selector);
    if (el instanceof HTMLElement) {
      el.classList.add('protocol-instructor-target');
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    measure();
    const id = window.setInterval(measure, 250);
    window.addEventListener('resize', measure);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('resize', measure);
      document.querySelectorAll('.protocol-instructor-target').forEach((node) => {
        node.classList.remove('protocol-instructor-target');
      });
    };
  }, [selector]);

  if (!box) return <div className="protocol-instructor__dim" aria-hidden="true" />;
  const pad = 10;
  const style = {
    top: Math.max(8, box.top - pad),
    left: Math.max(8, box.left - pad),
    width: box.width + pad * 2,
    height: box.height + pad * 2,
  };
  return (
    <>
      <div className="protocol-instructor__spotlight" style={style} aria-hidden="true" />
      <div className="protocol-instructor__pulse" style={style} aria-hidden="true" />
    </>
  );
}

export function ProtocolInstructor({
  open,
  beats,
  onOpenConnect,
  onNavigate,
  onDismiss,
  showResumeFab = false,
  onResume,
}: ProtocolInstructorProps) {
  const [index, setIndex] = useState(0);
  const [minimized, setMinimized] = useState(false);
  const beat = beats[Math.min(index, beats.length - 1)];
  const { typed, done } = useTyped(beat?.say ?? '', beat?.id ?? 'x');

  useEffect(() => {
    setIndex(0);
    setMinimized(false);
  }, [beats]);

  if (typeof document === 'undefined') return null;

  if (!open) {
    if (!showResumeFab || !onResume) return null;
    return createPortal(
      <button
        type="button"
        className="protocol-instructor__fab"
        onClick={onResume}
        aria-label="Resume guided sandbox"
      >
        <MessageCircle size={18} strokeWidth={1.75} />
        <span>Guide</span>
      </button>,
      document.body,
    );
  }

  if (!beat) return null;

  function runPrimary() {
    const action = beat.action ?? 'next';
    if (action === 'dismiss') {
      onDismiss();
      return;
    }
    if (action === 'open-connect') {
      onOpenConnect?.();
      setIndex((n) => Math.min(n + 1, beats.length - 1));
      return;
    }
    if (action === 'navigate' && beat.nav) {
      onNavigate?.(beat.nav);
      setIndex((n) => Math.min(n + 1, beats.length - 1));
      return;
    }
    if (action === 'click' && beat.target) {
      const el = document.querySelector(beat.target);
      if (el instanceof HTMLElement) el.click();
      setIndex((n) => Math.min(n + 1, beats.length - 1));
      return;
    }
    setIndex((n) => Math.min(n + 1, beats.length - 1));
  }

  const body = minimized ? (
    <button
      type="button"
      className="protocol-instructor__fab"
      onClick={() => setMinimized(false)}
      aria-label="Open live instructor"
    >
      <MessageCircle size={18} strokeWidth={1.75} />
      <span>Live</span>
    </button>
  ) : (
    <div className="protocol-instructor" role="dialog" aria-label="Live instructor">
      <Spotlight selector={beat.target} />
      <div className="protocol-instructor__dialog">
        <header className="protocol-instructor__head">
          <div className="protocol-instructor__avatar" aria-hidden="true">
            <MessageCircle size={16} strokeWidth={1.75} />
            <span>
              <i />
              Live
            </span>
          </div>
          <div className="protocol-instructor__who">
            <strong>Opfico instructor</strong>
            <em>
              <Radio size={11} strokeWidth={2.2} />
              {done ? 'Waiting for you' : 'Speaking…'}
            </em>
          </div>
          <div className="protocol-instructor__tools">
            <button type="button" aria-label="Minimize" onClick={() => setMinimized(true)}>
              <Minimize2 size={14} />
            </button>
            <button type="button" aria-label="Dismiss" onClick={onDismiss}>
              <X size={14} />
            </button>
          </div>
        </header>
        <div className="protocol-instructor__body">
          <p className="protocol-instructor__say">
            {typed}
            {!done ? <span className="protocol-instructor__caret" aria-hidden="true" /> : null}
          </p>
          {done && beat.tip ? <p className="protocol-instructor__tip">{beat.tip}</p> : null}
        </div>
        <footer className="protocol-instructor__foot">
          <span className="protocol-instructor__step">
            {index + 1} / {beats.length}
          </span>
          <button
            type="button"
            className="protocol-instructor__primary"
            onClick={runPrimary}
            disabled={!done}
          >
            {beat.primaryLabel}
            <ArrowRight size={14} strokeWidth={2} />
          </button>
        </footer>
      </div>
    </div>
  );

  return createPortal(body, document.body);
}

export const CONNECT_BEATS: ProtocolBeat[] = [
  {
    id: 'c0',
    say: 'Maker side — connect a wallet, then I’ll hop you through the desk.',
    tip: 'Simulated MetaMask. Pick LiquidityProvider.eth.',
    primaryLabel: 'Connect wallet',
    target: '[data-protocol-tour="connect-wallet"]',
    action: 'open-connect',
  },
  {
    id: 'c1',
    say: 'Finish connect — I’ll meet you on the provider dashboard.',
    tip: 'Approve → name → dashboard.',
    primaryLabel: 'Got it',
    action: 'dismiss',
  },
];

/** Short feature hop → self-drive. */
export const DASHBOARD_BEATS: ProtocolBeat[] = [
  {
    id: 'd0',
    say: 'Workspace — maker command. Wallet is live.',
    tip: 'Quick hop through the desk, then you’re free.',
    target: '[data-protocol-tour="dash-hero"]',
    primaryLabel: 'Makerbook',
    action: 'navigate',
    nav: 'makerbook',
  },
  {
    id: 'd1',
    say: 'Makerbook — live demand from Manager Requestbook. Inspect, then Commit.',
    tip: 'Supply meets operator demand here.',
    target: '[data-protocol-tour="dash-makerbook"]',
    primaryLabel: 'Positions',
    action: 'navigate',
    nav: 'positions',
  },
  {
    id: 'd2',
    say: 'Positions — capital you’ve committed. Force on Manager mirrors your slot.',
    tip: 'Fund → fill → earn.',
    target: '[data-protocol-tour="dash-allocate"]',
    primaryLabel: 'Trading',
    action: 'navigate',
    nav: 'trading',
  },
  {
    id: 'd3',
    say: 'Trading — quotes and fills against open commitments.',
    tip: 'Execution surface for live maker work.',
    target: '[data-protocol-tour="dash-trading"]',
    primaryLabel: 'Risk',
    action: 'navigate',
    nav: 'risk',
  },
  {
    id: 'd4',
    say: 'Risk — limits, kill switch, exposure gates.',
    tip: 'Protect capital before you scale.',
    target: '[data-protocol-tour="dash-risk"]',
    primaryLabel: 'Clearance',
    action: 'navigate',
    nav: 'clearance',
  },
  {
    id: 'd5',
    say: 'Clearance — claim when Manager Clearing marks you clear.',
    tip: 'Sandbox complete. Explore freely — Forum, Ports, Adapters, Wallet.',
    target: '[data-protocol-tour="dash-rewards"]',
    primaryLabel: 'You’re free — explore',
    action: 'dismiss',
  },
];
