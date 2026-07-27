'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronRight,
  Globe2,
  Layers3,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { MANAGER_SANDBOX_URL, PROTOCOL_SANDBOX_URL } from '@/lib/urls';

type BeatId =
  | 'hello'
  | 'map'
  | 'creds'
  | 'go'
  | 'manager-done'
  | 'protocol-why'
  | 'protocol-go';

type Beat = {
  id: BeatId;
  kicker: string;
  say: string;
  tip?: string;
  nextLabel?: string;
};

const MANAGER_BEATS: Beat[] = [
  {
    id: 'hello',
    kicker: 'Live instructor',
    say: "I'll walk you through Opfico live — Manager first (demand), then Protocol (supply). Short and hands-on.",
    tip: 'Start with Manager — or skip to Protocol anytime.',
    nextLabel: 'Show me the path',
  },
  {
    id: 'map',
    kicker: 'Two products',
    say: 'Liquidity Manager is for operators who need liquidity. Liquidity Protocol is for makers who supply it.',
    tip: 'Recommended: Manager first. You can jump to Protocol whenever you want.',
    nextLabel: 'How do I sign in?',
  },
  {
    id: 'creds',
    kicker: 'Demo credentials',
    say: "I'll pre-fill sandbox login. Authenticate as Asha / Horizon — then I meet you inside for a quick module hop.",
    tip: 'Workmail + password ready on the next screen.',
    nextLabel: 'Open Manager',
  },
  {
    id: 'go',
    kicker: 'Your move',
    say: 'Open Liquidity Manager, sign in, configure the Router if asked — then I’ll hop you through each module.',
    tip: 'Click the red button when ready.',
  },
];

const PROTOCOL_BEATS: Beat[] = [
  {
    id: 'manager-done',
    kicker: 'Step 1 complete',
    say: 'Manager pass done. Switch sides — Liquidity Protocol is the maker desk.',
    tip: 'Same network. Provider seat now.',
    nextLabel: 'What do I do there?',
  },
  {
    id: 'protocol-why',
    kicker: 'Step 2 of 2',
    say: 'Connect a wallet, hop Makerbook → Positions → Trading → Risk → Clearance — then explore free.',
    tip: 'Simulated MetaMask · LiquidityProvider.eth',
    nextLabel: 'Open Protocol',
  },
  {
    id: 'protocol-go',
    kicker: 'Your move',
    say: 'Open Liquidity Protocol now. Connect the demo wallet — I’ll guide the short feature hop, then you’re on self-drive.',
    tip: 'Click the red button when ready.',
  },
];

const DEMO = {
  email: 'asha@horizon-markets.com',
  password: 'sandbox',
};

const WALLET_DEMO = {
  wallet: 'MetaMask',
  account: 'LiquidityProvider.eth',
};

function readProtocolPhase() {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('next') === 'protocol' || params.get('from') === 'manager';
}

export function SandboxInstructor() {
  const [protocolPhase, setProtocolPhase] = useState(false);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [ctaPulse, setCtaPulse] = useState(false);

  useEffect(() => {
    setProtocolPhase(readProtocolPhase());
  }, []);

  const beats = protocolPhase ? PROTOCOL_BEATS : MANAGER_BEATS;
  const beat = beats[Math.min(index, beats.length - 1)];
  const progress = ((index + 1) / beats.length) * 100;
  const isLaunch = beat.id === 'go' || beat.id === 'protocol-go';
  const showCreds = beat.id === 'creds' || beat.id === 'go';
  const showWallet = beat.id === 'protocol-why' || beat.id === 'protocol-go';

  useEffect(() => {
    setIndex(0);
  }, [protocolPhase]);

  useEffect(() => {
    setTyped('');
    const full = beat.say;
    let i = 0;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setTyped(full);
      return;
    }
    const id = window.setInterval(() => {
      i += 1;
      setTyped(full.slice(0, i));
      if (i >= full.length) window.clearInterval(id);
    }, 16);
    return () => window.clearInterval(id);
  }, [beat.say, beat.id]);

  useEffect(() => {
    if (!isLaunch) {
      setCtaPulse(false);
      return;
    }
    const id = window.setTimeout(() => setCtaPulse(true), 400);
    return () => window.clearTimeout(id);
  }, [isLaunch]);

  const products = useMemo(
    () => [
      {
        key: 'manager',
        title: 'Liquidity Manager',
        audience: 'Operators',
        active: !protocolPhase || beat.id === 'manager-done',
        highlighted:
          !protocolPhase &&
          (beat.id === 'creds' || beat.id === 'go'),
        locked: false,
        done: protocolPhase,
        text: protocolPhase
          ? 'Demand desk complete — quick module hop done.'
          : 'Procure, route, and monitor liquidity.',
        icon: Layers3,
        selectable: !protocolPhase,
      },
      {
        key: 'protocol',
        title: 'Liquidity Protocol',
        audience: 'Providers',
        active: protocolPhase || beat.id === 'map',
        highlighted:
          protocolPhase &&
          (beat.id === 'protocol-why' || beat.id === 'protocol-go'),
        locked: false,
        done: false,
        text: protocolPhase
          ? 'Discover demand and earn as a maker.'
          : 'Skip ahead anytime — maker desk.',
        icon: Globe2,
        selectable: !protocolPhase,
      },
    ],
    [beat.id, protocolPhase],
  );

  function advance() {
    setIndex((current) => Math.min(current + 1, beats.length - 1));
  }

  function back() {
    setIndex((current) => Math.max(current - 1, 0));
  }

  function goToProtocolPhase() {
    setProtocolPhase(true);
    setIndex(0);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('next', 'protocol');
      url.searchParams.set('from', 'manager');
      window.history.replaceState({}, '', url.toString());
    }
  }

  function goToManagerPhase() {
    setProtocolPhase(false);
    setIndex(0);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('next');
      url.searchParams.delete('from');
      window.history.replaceState({}, '', url.pathname + (url.search || ''));
    }
  }

  return (
    <div className="sandbox-coach">
      <div className="sandbox-coach__stage">
        <header className="sandbox-coach__intro">
          <p className="sandbox-coach__eyebrow">
            <Sparkles size={13} strokeWidth={1.85} aria-hidden="true" />
            Guided sandbox · live instructor
            {protocolPhase ? ' · Protocol' : ' · Manager'}
          </p>
          <h1>
            {protocolPhase ? (
              <>
                Manager done. <span className="accent">Protocol is next.</span>
              </>
            ) : (
              <>
                I&apos;ll walk you through. <span className="accent">One step at a time.</span>
              </>
            )}
          </h1>
        </header>

        <div className="sandbox-coach__board" aria-live="polite">
          <div className="sandbox-coach__avatar" aria-hidden="true">
            <MessageCircle size={22} strokeWidth={1.75} />
            <span className="sandbox-coach__live">
              <i />
              Live
            </span>
          </div>

          <div className="sandbox-coach__speech">
            <p className="sandbox-coach__kicker">{beat.kicker}</p>
            <p className="sandbox-coach__say">
              {typed}
              {typed.length < beat.say.length ? (
                <span className="sandbox-coach__caret" aria-hidden="true" />
              ) : null}
            </p>
            {beat.tip ? <p className="sandbox-coach__tip">{beat.tip}</p> : null}

            <div className="sandbox-coach__progress" aria-hidden="true">
              <i style={{ width: `${progress}%` }} />
            </div>
            <p className="sandbox-coach__step-meta">
              Beat {index + 1} of {beats.length}
            </p>
          </div>
        </div>

        <div
          className={[
            'sandbox-coach__map',
            beat.id === 'hello' ? 'is-dim' : '',
            beat.id === 'map' || beat.id === 'manager-done' ? 'is-focus' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-label="Products"
        >
          {products.map((product) => {
            const Icon = product.icon;
            const interactive = product.selectable;
            return (
              <article
                key={product.key}
                className={[
                  'sandbox-coach__product',
                  product.highlighted ? 'is-spotlight' : '',
                  product.active ? 'is-active' : '',
                  product.done ? 'is-done' : '',
                  interactive ? 'is-pickable' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {interactive ? (
                  <button
                    type="button"
                    className="sandbox-coach__product-hit"
                    onClick={() =>
                      product.key === 'protocol' ? goToProtocolPhase() : goToManagerPhase()
                    }
                    aria-label={
                      product.key === 'protocol'
                        ? 'Skip to Liquidity Protocol'
                        : 'Stay on Liquidity Manager path'
                    }
                  />
                ) : null}
                <span className="sandbox-coach__product-icon" aria-hidden="true">
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                <div>
                  <p className="sandbox-coach__product-audience">{product.audience}</p>
                  <h2>{product.title}</h2>
                  <p>{product.text}</p>
                </div>
                {product.done ? (
                  <span className="sandbox-coach__pointer">Done</span>
                ) : product.highlighted ? (
                  <span className="sandbox-coach__pointer">Start here</span>
                ) : product.key === 'protocol' && !protocolPhase ? (
                  <span className="sandbox-coach__pointer is-skip">Skip anytime</span>
                ) : null}
              </article>
            );
          })}
        </div>

        {showCreds ? (
          <div className="sandbox-coach__creds" aria-label="Demo credentials preview">
            <p className="sandbox-coach__creds-label">You will use</p>
            <div className="sandbox-coach__creds-row">
              <span>Workmail</span>
              <code>{DEMO.email}</code>
            </div>
            <div className="sandbox-coach__creds-row">
              <span>Password</span>
              <code>{DEMO.password}</code>
            </div>
          </div>
        ) : null}

        {showWallet ? (
          <div className="sandbox-coach__creds" aria-label="Demo wallet preview">
            <p className="sandbox-coach__creds-label">Connect with</p>
            <div className="sandbox-coach__creds-row">
              <span>Wallet</span>
              <code>{WALLET_DEMO.wallet}</code>
            </div>
            <div className="sandbox-coach__creds-row">
              <span>Account</span>
              <code>{WALLET_DEMO.account}</code>
            </div>
          </div>
        ) : null}

        <div className="sandbox-coach__actions">
          <div className="sandbox-coach__actions-left">
            {index > 0 && !isLaunch ? (
              <button type="button" className="sandbox-coach__ghost" onClick={back}>
                Back
              </button>
            ) : (
              <Link href="/" className="sandbox-coach__ghost">
                Exit to home
              </Link>
            )}
            {!protocolPhase ? (
              <button
                type="button"
                className="sandbox-coach__skip"
                onClick={goToProtocolPhase}
              >
                Done with Manager — show Protocol
              </button>
            ) : (
              <button
                type="button"
                className="sandbox-coach__skip"
                onClick={goToManagerPhase}
              >
                Back to Manager path
              </button>
            )}
          </div>

          {!isLaunch ? (
            <button type="button" className="btn-primary sandbox-coach__next" onClick={advance}>
              <span>{beat.nextLabel ?? 'Continue'}</span>
              <ChevronRight size={16} />
            </button>
          ) : protocolPhase ? (
            <a
              href={PROTOCOL_SANDBOX_URL}
              className={[
                'btn-primary sandbox-coach__next',
                ctaPulse ? 'is-pulse' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span>Open Liquidity Protocol</span>
              <ArrowRight size={16} />
            </a>
          ) : (
            <a
              href={MANAGER_SANDBOX_URL}
              className={[
                'btn-primary sandbox-coach__next',
                ctaPulse ? 'is-pulse' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span>Open Liquidity Manager</span>
              <ArrowRight size={16} />
            </a>
          )}
        </div>
      </div>

      <aside className="sandbox-coach__rail" aria-label="Instructor checklist">
        <p className="sandbox-coach__rail-title">Your path</p>
        <ol>
          {beats.map((item, i) => (
            <li
              key={item.id}
              className={[
                i < index ? 'is-done' : '',
                i === index ? 'is-now' : '',
                i > index ? 'is-todo' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <button type="button" onClick={() => setIndex(i)}>
                <span>{i + 1}</span>
                <em>{item.kicker}</em>
              </button>
            </li>
          ))}
        </ol>
        {!protocolPhase ? (
          <button
            type="button"
            className="sandbox-coach__rail-skip"
            onClick={goToProtocolPhase}
          >
            Skip to Protocol →
          </button>
        ) : null}
        <div className="sandbox-coach__rail-note">
          <strong>Now</strong>
          <p>{beat.say}</p>
        </div>
      </aside>
    </div>
  );
}
