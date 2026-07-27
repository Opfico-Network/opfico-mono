import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, MessageCircle, Minimize2, Radio, X } from 'lucide-react';
import type { DeskNavId } from '../domain/DeskContext';

export type ProtocolBeat = {
  id: string;
  /** Short label shown above the spoken line — what surface this is */
  where?: string;
  say: string;
  tip?: string;
  target?: string;
  primaryLabel: string;
  action?: 'next' | 'click' | 'dismiss' | 'open-connect' | 'navigate';
  /** Desk module to show while this beat is active */
  nav?: DeskNavId;
};

type ProtocolInstructorProps = {
  open: boolean;
  beats: ProtocolBeat[];
  onOpenConnect?: () => void;
  onNavigate?: (id: DeskNavId) => void;
  /** Current desk module — used so highlights wait until the page matches the beat */
  activeNav?: DeskNavId;
  onDismiss: () => void;
  onExploreFree?: () => void;
  onDoneProtocol?: () => void;
  showResumeFab?: boolean;
  onResume?: () => void;
  managerHref?: string;
  sandboxHref?: string;
};

function useTyped(text: string, key: string, enabled: boolean) {
  const [typed, setTyped] = useState('');
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!enabled) {
      setTyped('');
      setDone(false);
      return;
    }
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
    }, 16);
    return () => window.clearInterval(id);
  }, [text, key, enabled]);
  return { typed, done };
}

function intersectRect(a: DOMRect, b: DOMRect): DOMRect | null {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const right = Math.min(a.right, b.right);
  const bottom = Math.min(a.bottom, b.bottom);
  if (right <= left || bottom <= top) return null;
  return new DOMRect(left, top, right - left, bottom - top);
}

function Spotlight({
  selector,
  armed,
}: {
  selector?: string;
  /** Only highlight once the desk has navigated to the beat’s module */
  armed: boolean;
}) {
  const [box, setBox] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!selector || !armed) {
      setBox(null);
      return;
    }

    const resolve = () => {
      const board = document.querySelector(`.lm-board ${selector}`);
      if (board) return board;
      const head = document.querySelector('[data-protocol-tour="page-head"]');
      const byTour = document.querySelector(selector);
      // Prefer board content; fall back to page head so highlight always matches the open module.
      return board ?? byTour ?? head;
    };

    const measure = () => {
      const el = resolve();
      if (!el) {
        setBox(null);
        return;
      }
      const raw = el.getBoundingClientRect();
      const canvas = document
        .querySelector('.lm-canvas-scroll__viewport')
        ?.getBoundingClientRect();
      const clipped = canvas ? intersectRect(raw, canvas) ?? raw : raw;
      // Prefer highlighting the page head when the board target is huge / mostly off-screen.
      if (clipped.height < 48 || clipped.width < 48) {
        const head = document.querySelector('[data-protocol-tour="page-head"]');
        if (head) {
          setBox(head.getBoundingClientRect());
          return;
        }
      }
      setBox(clipped);
    };

    let tries = 0;
    const boot = window.setInterval(() => {
      tries += 1;
      const el = resolve();
      if (el instanceof HTMLElement) {
        el.classList.add('protocol-instructor-target');
        if (tries <= 2) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        measure();
        if (el.getBoundingClientRect().height > 0) {
          window.clearInterval(boot);
        }
      }
      if (tries > 20) window.clearInterval(boot);
    }, 50);

    const id = window.setInterval(measure, 180);
    window.addEventListener('resize', measure);
    return () => {
      window.clearInterval(boot);
      window.clearInterval(id);
      window.removeEventListener('resize', measure);
      document.querySelectorAll('.protocol-instructor-target').forEach((node) => {
        node.classList.remove('protocol-instructor-target');
      });
    };
  }, [selector, armed]);

  if (!armed) return <div className="protocol-instructor__dim" aria-hidden="true" />;
  if (!box) return <div className="protocol-instructor__dim" aria-hidden="true" />;

  const pad = 8;
  const maxH = Math.min(box.height + pad * 2, Math.round(window.innerHeight * 0.42));
  const style = {
    top: Math.max(8, box.top - pad),
    left: Math.max(8, box.left - pad),
    width: Math.min(box.width + pad * 2, window.innerWidth - 16),
    height: Math.max(40, maxH),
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
  activeNav,
  onDismiss,
  onExploreFree,
  onDoneProtocol,
  showResumeFab = false,
  onResume,
  managerHref,
  sandboxHref,
}: ProtocolInstructorProps) {
  const [index, setIndex] = useState(0);
  const [minimized, setMinimized] = useState(false);
  const beat = beats[Math.min(index, beats.length - 1)];
  const navReady = !beat?.nav || !activeNav || activeNav === beat.nav;
  const { typed, done } = useTyped(beat?.say ?? '', `${beat?.id ?? 'x'}-${activeNav ?? ''}`, open && navReady && !minimized);

  useEffect(() => {
    setIndex(0);
    setMinimized(false);
  }, [beats]);

  useEffect(() => {
    if (!open || !beat?.nav) return;
    onNavigate?.(beat.nav);
  }, [open, beat?.id, beat?.nav, onNavigate]);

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

  const isFarewell = beat.action === 'dismiss';
  const showSkips = Boolean(onExploreFree || onDoneProtocol);

  function softClose() {
    if (onExploreFree) {
      onExploreFree();
      return;
    }
    if (isFarewell || index >= beats.length - 1) {
      onDismiss();
      return;
    }
    setIndex(beats.length - 1);
    setMinimized(false);
  }

  function runPrimary() {
    if (!navReady) return;
    const action = beat.action ?? 'next';
    if (action === 'dismiss') {
      onDismiss();
      return;
    }
    if (action === 'open-connect') {
      onOpenConnect?.();
      if (index >= beats.length - 1) {
        setMinimized(true);
      } else {
        setIndex((n) => Math.min(n + 1, beats.length - 1));
      }
      return;
    }
    if (action === 'click' && beat.target) {
      const el =
        document.querySelector(`.lm-board ${beat.target}`) ?? document.querySelector(beat.target);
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
      <Spotlight
        key={`${beat.id}-${activeNav ?? ''}`}
        selector={isFarewell ? undefined : beat.target}
        armed={navReady && !isFarewell}
      />
      <div
        className={['protocol-instructor__dialog', isFarewell ? 'is-farewell' : '']
          .filter(Boolean)
          .join(' ')}
      >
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
              {!navReady
                ? 'Opening module…'
                : isFarewell
                  ? 'Self-drive'
                  : done
                    ? 'Waiting for you'
                    : 'Speaking…'}
            </em>
          </div>
          <div className="protocol-instructor__tools">
            <button type="button" aria-label="Minimize" onClick={() => setMinimized(true)}>
              <Minimize2 size={14} />
            </button>
            <button type="button" aria-label="Dismiss" onClick={softClose}>
              <X size={14} />
            </button>
          </div>
        </header>
        <div className="protocol-instructor__body">
          {beat.where ? (
            <p className="protocol-instructor__where">{beat.where}</p>
          ) : null}
          <p className="protocol-instructor__say">
            {!navReady ? 'Opening this module…' : typed}
            {navReady && !done ? (
              <span className="protocol-instructor__caret" aria-hidden="true" />
            ) : null}
          </p>
          {navReady && done && beat.tip ? (
            <p className="protocol-instructor__tip">{beat.tip}</p>
          ) : null}
          {navReady && done && isFarewell && (managerHref || sandboxHref) ? (
            <div className="protocol-instructor__links">
              {managerHref ? (
                <a href={managerHref} className="protocol-instructor__link">
                  Open Manager
                </a>
              ) : null}
              {sandboxHref ? (
                <a href={sandboxHref} className="protocol-instructor__link">
                  Sandbox hub
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
        <footer className="protocol-instructor__foot">
          <div className="protocol-instructor__foot-left">
            <span className="protocol-instructor__step">
              {isFarewell ? 'Farewell' : `${index + 1} / ${beats.length}`}
            </span>
            {showSkips ? (
              <div className="protocol-instructor__skips">
                {onExploreFree ? (
                  <button
                    type="button"
                    className="protocol-instructor__skip"
                    onClick={onExploreFree}
                  >
                    Explore on my own
                  </button>
                ) : null}
                {onDoneProtocol ? (
                  <button
                    type="button"
                    className="protocol-instructor__skip protocol-instructor__skip--strong"
                    onClick={onDoneProtocol}
                  >
                    Done with Protocol
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            className="protocol-instructor__primary"
            onClick={runPrimary}
            disabled={!done || !navReady}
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
    say: 'You’re LiquidityProvider.eth — plug MetaMask and hit Makerbook. Real degen energy, simulated chain.',
    tip: 'One tap. Already primed.',
    primaryLabel: 'Plug in',
    target: '[data-protocol-tour="connect-wallet"]',
    action: 'open-connect',
  },
];

/** Full desk hop — every maker surface, short lines, then self-drive. */
export const DASHBOARD_BEATS: ProtocolBeat[] = [
  {
    id: 'd0',
    where: 'Workspace · home',
    say: 'Maker home — PnL, awareness, and app shortcuts into the desk.',
    tip: 'Start of the supply loop.',
    target: '[data-protocol-tour="dash-hero"]',
    primaryLabel: 'Makerbook →',
    action: 'navigate',
    nav: 'overview',
  },
  {
    id: 'd1',
    where: 'Makerbook · demand',
    say: 'Live demand from Manager Requestbook. Inspect, then Commit capital.',
    tip: 'Pick what to supply.',
    target: '[data-protocol-tour="dash-makerbook"]',
    primaryLabel: 'Positions →',
    action: 'navigate',
    nav: 'makerbook',
  },
  {
    id: 'd2',
    where: 'Positions · capital',
    say: 'Committed slots. Manager Force mirrors what you’ve funded.',
    tip: 'Fund → fill → earn.',
    target: '[data-protocol-tour="dash-allocate"]',
    primaryLabel: 'Trading →',
    action: 'navigate',
    nav: 'positions',
  },
  {
    id: 'd3',
    where: 'Trading · execution',
    say: 'Quotes and fills against open commitments. Trade terminal opens from here.',
    tip: 'Live maker execution.',
    target: '[data-protocol-tour="dash-trading"]',
    primaryLabel: 'Risk →',
    action: 'navigate',
    nav: 'trading',
  },
  {
    id: 'd4',
    where: 'Risk · guards',
    say: 'Limits, kill switch, exposure gates — protect capital before you scale.',
    tip: 'Guards first.',
    target: '[data-protocol-tour="dash-risk"]',
    primaryLabel: 'Clearance →',
    action: 'navigate',
    nav: 'risk',
  },
  {
    id: 'd5',
    where: 'Clearance · settle',
    say: 'Claim rewards when Manager Clearing marks you clear.',
    tip: 'Settle the loop.',
    target: '[data-protocol-tour="dash-rewards"]',
    primaryLabel: 'Forum →',
    action: 'navigate',
    nav: 'clearance',
  },
  {
    id: 'd6',
    where: 'Forum · makers',
    say: 'Maker chatter and edge signals — optional social layer for the desk.',
    tip: 'Read the room.',
    target: '[data-protocol-tour="dash-forum"]',
    primaryLabel: 'Wallet →',
    action: 'navigate',
    nav: 'forum',
  },
  {
    id: 'd7',
    where: 'Wallet · funds',
    say: 'Balances, deposits, and withdrawals for this maker seat.',
    tip: 'Capital rail.',
    target: '[data-protocol-tour="dash-wallet"]',
    primaryLabel: 'Ports →',
    action: 'navigate',
    nav: 'wallet',
  },
  {
    id: 'd8',
    where: 'Ports · venues',
    say: 'Connect venue ports so demand can reach your books.',
    tip: 'Right rail · Ports.',
    target: '[data-protocol-tour="dash-ports"]',
    primaryLabel: 'Routers →',
    action: 'navigate',
    nav: 'ports',
  },
  {
    id: 'd9',
    where: 'Routers · paths',
    say: 'Attach standard or private routers for how fills path.',
    tip: 'Right rail · Routers.',
    target: '[data-protocol-tour="dash-routers"]',
    primaryLabel: 'Adapters →',
    action: 'navigate',
    nav: 'routers',
  },
  {
    id: 'd10',
    where: 'Adapters · bots',
    say: 'Automata and bots that quote or react on your behalf.',
    tip: 'Right rail · Adapters.',
    target: '[data-protocol-tour="dash-integrations"]',
    primaryLabel: 'Wrap up →',
    action: 'navigate',
    nav: 'integrations',
  },
  {
    id: 'd11',
    where: 'You’re free',
    say: 'Full desk hop done. Guide, Sandbox, and Manager↔Protocol stay in the float anytime.',
    tip: 'Self-drive — reopen Guide to hop again.',
    primaryLabel: 'Explore freely',
    action: 'dismiss',
  },
];
