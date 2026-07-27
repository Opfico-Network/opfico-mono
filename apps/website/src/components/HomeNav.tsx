'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Factory,
  Globe2,
  Layers3,
  Menu,
  X,
} from 'lucide-react';
import { DOCS_APP_URL, INSIGHTS_APP_URL } from '@/lib/urls';
import './HomeNav.css';

const PRODUCTS = [
  {
    key: 'manager',
    title: 'Liquidity Manager',
    audience: 'For operators',
    text: 'Procure, route, and monitor liquidity with real-time control and SLA-driven performance.',
    href: '/liquidity-manager',
    cta: 'Open Manager',
    icon: Layers3,
    tone: 'manager' as const,
  },
  {
    key: 'protocol',
    title: 'Liquidity Protocol',
    audience: 'For providers',
    text: 'Permissionless market making to discover offers and earn across global prediction markets.',
    href: '/liquidity-protocol',
    cta: 'Open Protocol',
    icon: Globe2,
    tone: 'protocol' as const,
  },
  {
    key: 'factory',
    title: 'Liquidity Factory',
    audience: 'For builders',
    text: 'Programmable tooling to design, deploy, and scale custom market-making strategies.',
    href: '/#products',
    cta: 'Coming soon',
    icon: Factory,
    tone: 'factory' as const,
    soon: true,
  },
];

type MenuLink = { label: string; href: string; external?: boolean };

const MENUS: { key: 'platform' | 'resources'; label: string; items: MenuLink[] }[] = [
  {
    key: 'platform',
    label: 'Platform',
    items: [
      { label: 'How it works', href: '/#how-it-works' },
      { label: 'Ecosystem', href: '/#ecosystem' },
      { label: 'Company', href: '/#company' },
    ],
  },
  {
    key: 'resources',
    label: 'Resources',
    items: [
      { label: 'Insights', href: INSIGHTS_APP_URL, external: true },
      { label: 'Guides & education', href: '/#resources' },
      { label: 'Documentation', href: DOCS_APP_URL, external: true },
      { label: 'Network thesis', href: `${DOCS_APP_URL}/network/thesis`, external: true },
    ],
  },
];

type OpenMenu = 'products' | 'platform' | 'resources' | null;

export function HomeNav() {
  const [open, setOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!openMenu) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };

    const onDocPointer = (event: MouseEvent) => {
      if (!navRef.current?.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };

    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDocPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDocPointer);
    };
  }, [openMenu]);

  useEffect(() => {
    if (!open) setMobileGroup(null);
  }, [open]);

  const toggleMenu = (key: Exclude<OpenMenu, null>) => {
    setOpenMenu((current) => (current === key ? null : key));
  };

  return (
    <header
      ref={navRef}
      className={['home-nav', openMenu === 'products' ? 'is-products-open' : ''].filter(Boolean).join(' ')}
    >
      <div className="site-container home-nav__inner">
        <Link href="/" className="home-nav__brand" onClick={() => setOpen(false)} aria-label="Opfico home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/opfico-logo.png"
            alt="Opfico Network"
            height={40}
            width={117}
            className="home-nav__logo"
            draggable={false}
          />
        </Link>

        <nav className="home-nav__links" aria-label="Primary">
          <div
            className={['home-nav__dropdown', openMenu === 'products' ? 'is-open' : '']
              .filter(Boolean)
              .join(' ')}
          >
            <button
              type="button"
              className="home-nav__link home-nav__link--btn"
              aria-expanded={openMenu === 'products'}
              aria-haspopup="true"
              aria-controls={`${menuId}-products`}
              onClick={() => toggleMenu('products')}
            >
              Products
              <ChevronDown size={14} className="home-nav__chevron" aria-hidden="true" />
            </button>
          </div>

          {MENUS.map((menu) => {
            const expanded = openMenu === menu.key;
            return (
              <div
                key={menu.key}
                className={['home-nav__dropdown', expanded ? 'is-open' : ''].filter(Boolean).join(' ')}
              >
                <button
                  type="button"
                  className="home-nav__link home-nav__link--btn"
                  aria-expanded={expanded}
                  aria-haspopup="true"
                  aria-controls={`${menuId}-${menu.key}`}
                  onClick={() => toggleMenu(menu.key)}
                >
                  {menu.label}
                  <ChevronDown size={14} className="home-nav__chevron" aria-hidden="true" />
                </button>
                {expanded ? (
                  <div
                    id={`${menuId}-${menu.key}`}
                    className="home-nav__menu"
                    role="menu"
                    aria-label={menu.label}
                  >
                    {menu.items.map((item) =>
                      item.external ? (
                        <a
                          key={item.href}
                          href={item.href}
                          className="home-nav__menu-link"
                          role="menuitem"
                          onClick={() => setOpenMenu(null)}
                        >
                          {item.label}
                        </a>
                      ) : (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="home-nav__menu-link"
                          role="menuitem"
                          onClick={() => setOpenMenu(null)}
                        >
                          {item.label}
                        </Link>
                      ),
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="home-nav__actions">
          <Link href="/liquidity-manager" className="home-nav__login">
            For operators
          </Link>
          <Link href="/sandbox" className="btn-primary btn-primary--sm home-nav__cta">
            Sandbox
          </Link>
          <button
            type="button"
            className="home-nav__menu-btn"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {openMenu === 'products' ? (
        <div id={`${menuId}-products`} className="home-nav__mega" role="menu" aria-label="Products">
          <div className="site-container">
            <div className="home-nav__mega-panel">
              <div className="home-nav__mega-main">
                <div className="home-nav__mega-head">
                  <p className="home-nav__mega-eyebrow">Products</p>
                  <p className="home-nav__mega-lead">
                    Three surfaces. One liquidity network for operators, providers, and builders.
                  </p>
                </div>

                <div className="home-nav__mega-grid">
                  {PRODUCTS.map((product) => {
                    const Icon = product.icon;
                    return (
                      <Link
                        key={product.key}
                        href={product.href}
                        className={[
                          'home-nav__product',
                          `home-nav__product--${product.tone}`,
                          product.soon ? 'is-soon' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                      >
                        <span className="home-nav__product-icon" aria-hidden="true">
                          <Icon size={18} strokeWidth={1.75} />
                        </span>
                        <span className="home-nav__product-copy">
                          <span className="home-nav__product-top">
                            <span className="home-nav__product-title">{product.title}</span>
                            {product.soon ? (
                              <span className="home-nav__product-badge">Soon</span>
                            ) : (
                              <span className="home-nav__product-audience">{product.audience}</span>
                            )}
                          </span>
                          <span className="home-nav__product-text">{product.text}</span>
                          <span className="home-nav__product-cta">
                            {product.cta}
                            <ArrowRight size={14} />
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <aside className="home-nav__mega-aside">
                <p className="home-nav__mega-aside-eyebrow">Sandbox</p>
                <p className="home-nav__mega-aside-title">
                  A live instructor walks you through both products.
                </p>
                <p className="home-nav__mega-aside-text">
                  Start with Liquidity Manager demo login, then open the operator workspace —
                  Protocol comes next.
                </p>
                <div className="home-nav__mega-aside-actions">
                  <Link
                    href="/#products"
                    className="home-nav__mega-aside-link"
                    onClick={() => setOpenMenu(null)}
                  >
                    Compare products
                    <ArrowRight size={14} />
                  </Link>
                  <Link
                    href="/sandbox"
                    className="home-nav__mega-aside-btn"
                    onClick={() => setOpenMenu(null)}
                  >
                    Start guided sandbox
                  </Link>
                </div>
              </aside>
            </div>
          </div>
        </div>
      ) : null}

      {open ? (
        <div className="home-nav__drawer">
          <nav className="site-container home-nav__drawer-links" aria-label="Mobile">
            <div className="home-nav__drawer-products">
              <button
                type="button"
                className="home-nav__drawer-products-toggle"
                aria-expanded={mobileGroup === 'products'}
                onClick={() => setMobileGroup((v) => (v === 'products' ? null : 'products'))}
              >
                Products
                <ChevronDown size={16} className={mobileGroup === 'products' ? 'is-open' : ''} />
              </button>
              {mobileGroup === 'products' ? (
                <div className="home-nav__drawer-product-list">
                  {PRODUCTS.map((product) => {
                    const Icon = product.icon;
                    return (
                      <Link
                        key={product.key}
                        href={product.href}
                        className={[
                          'home-nav__drawer-product',
                          `home-nav__drawer-product--${product.tone}`,
                        ].join(' ')}
                        onClick={() => setOpen(false)}
                      >
                        <span className="home-nav__drawer-product-icon" aria-hidden="true">
                          <Icon size={16} strokeWidth={1.75} />
                        </span>
                        <span>
                          <strong>{product.title}</strong>
                          <span>{product.text}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {MENUS.map((menu) => {
              const expanded = mobileGroup === menu.key;
              return (
                <div key={menu.key} className="home-nav__drawer-group">
                  <button
                    type="button"
                    className="home-nav__drawer-products-toggle"
                    aria-expanded={expanded}
                    onClick={() => setMobileGroup((v) => (v === menu.key ? null : menu.key))}
                  >
                    {menu.label}
                    <ChevronDown size={16} className={expanded ? 'is-open' : ''} />
                  </button>
                  {expanded ? (
                    <div className="home-nav__drawer-nested">
                      {menu.items.map((item) =>
                        item.external ? (
                          <a key={item.href} href={item.href} onClick={() => setOpen(false)}>
                            {item.label}
                          </a>
                        ) : (
                          <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                            {item.label}
                          </Link>
                        ),
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}

            <Link href="/liquidity-manager" onClick={() => setOpen(false)}>
              For operators
            </Link>
            <Link
              href="/sandbox"
              className="btn-primary home-nav__drawer-cta"
              onClick={() => setOpen(false)}
            >
              Sandbox
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
