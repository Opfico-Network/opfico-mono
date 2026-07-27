'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, LogIn, Menu, X } from 'lucide-react';
import { BrandLogo, type BrandProduct } from './BrandLogo';
import './SiteNav.css';

export type NavLinkItem = {
  label: string;
  href: string;
  external?: boolean;
};

export type NavGroupItem = {
  label: string;
  children: NavLinkItem[];
};

export type NavEntry = NavLinkItem | NavGroupItem;

type SiteNavProps = {
  brand: BrandProduct;
  items: NavEntry[];
  homeHref?: string;
  ctaHref?: string;
  ctaLabel?: string;
};

const BRAND_HOME: Record<BrandProduct, string> = {
  manager: '/liquidity-manager',
  protocol: '/liquidity-protocol',
};

function isGroup(item: NavEntry): item is NavGroupItem {
  return 'children' in item;
}

function splitHref(href: string) {
  const [path, hash = ''] = href.split('#');
  return { path: path || '/', hash: hash ? `#${hash}` : '' };
}

export function SiteNav({
  brand,
  items,
  homeHref = BRAND_HOME[brand],
  ctaHref = '#',
  ctaLabel = 'Launch App',
}: SiteNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState('');
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileOpenGroup, setMobileOpenGroup] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const menuId = useId();

  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [pathname]);

  useEffect(() => {
    if (!openGroup) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenGroup(null);
    };
    const onDocPointer = (event: MouseEvent) => {
      if (!navRef.current?.contains(event.target as Node)) {
        setOpenGroup(null);
      }
    };

    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDocPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDocPointer);
    };
  }, [openGroup]);

  useEffect(() => {
    if (!open) setMobileOpenGroup(null);
  }, [open]);

  const isActive = (href: string) => {
    if (href.startsWith('http')) return false;
    const target = splitHref(href);
    const pageHomeHash =
      brand === 'manager' ? '#overview' : brand === 'protocol' ? '#home' : '';

    if (!hash || hash === pageHomeHash) {
      if (target.hash === pageHomeHash || !target.hash) {
        return pathname === target.path;
      }
    }

    if (target.hash) {
      return pathname === target.path && hash === target.hash;
    }

    return pathname === target.path && !hash;
  };

  const groupActive = (group: NavGroupItem) =>
    group.children.some((child) => !child.external && isActive(child.href));

  const renderLink = (item: NavLinkItem, className: string, onNavigate?: () => void) => {
    if (item.external || item.href.startsWith('http')) {
      return (
        <a key={item.href} href={item.href} className={className} onClick={onNavigate}>
          {item.label}
        </a>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        className={[className, isActive(item.href) ? 'is-active' : ''].filter(Boolean).join(' ')}
        onClick={onNavigate}
      >
        {item.label}
      </Link>
    );
  };

  return (
    <header
      ref={navRef}
      className={['site-nav', openGroup ? 'is-menu-open' : ''].filter(Boolean).join(' ')}
    >
      <div className="site-container site-nav__inner">
        <Link href={homeHref} className="site-nav__brand" onClick={() => setOpen(false)}>
          <BrandLogo brand={brand} variant="full" height={40} className="site-nav__logo" />
        </Link>

        <nav className="site-nav__links" aria-label="Primary">
          {items.map((item) => {
            if (!isGroup(item)) {
              return renderLink(item, 'site-nav__link');
            }

            const expanded = openGroup === item.label;
            return (
              <div
                key={item.label}
                className={['site-nav__dropdown', expanded ? 'is-open' : ''].filter(Boolean).join(' ')}
              >
                <button
                  type="button"
                  className={[
                    'site-nav__link',
                    'site-nav__link--btn',
                    groupActive(item) ? 'is-active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-expanded={expanded}
                  aria-haspopup="true"
                  aria-controls={`${menuId}-${item.label}`}
                  onClick={() => setOpenGroup((v) => (v === item.label ? null : item.label))}
                >
                  {item.label}
                  <ChevronDown size={14} className="site-nav__chevron" aria-hidden="true" />
                </button>
                {expanded ? (
                  <div
                    id={`${menuId}-${item.label}`}
                    className="site-nav__menu"
                    role="menu"
                    aria-label={item.label}
                  >
                    {item.children.map((child) =>
                      renderLink(child, 'site-nav__menu-link', () => setOpenGroup(null)),
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="site-nav__actions">
          <Link href="/" className="site-nav__network">
            Network
          </Link>
          <a href={ctaHref} className="btn-primary btn-primary--sm site-nav__cta">
            <LogIn size={16} />
            <span>{ctaLabel}</span>
          </a>
          <button
            type="button"
            className="site-nav__menu-btn"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="site-nav__drawer">
          <nav className="site-container site-nav__drawer-links" aria-label="Mobile">
            {items.map((item) => {
              if (!isGroup(item)) {
                return renderLink(item, 'site-nav__drawer-link', () => setOpen(false));
              }

              const expanded = mobileOpenGroup === item.label;
              return (
                <div key={item.label} className="site-nav__drawer-group">
                  <button
                    type="button"
                    className="site-nav__drawer-toggle"
                    aria-expanded={expanded}
                    onClick={() =>
                      setMobileOpenGroup((v) => (v === item.label ? null : item.label))
                    }
                  >
                    {item.label}
                    <ChevronDown size={16} className={expanded ? 'is-open' : ''} />
                  </button>
                  {expanded ? (
                    <div className="site-nav__drawer-children">
                      {item.children.map((child) =>
                        renderLink(child, 'site-nav__drawer-child', () => setOpen(false)),
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
            <Link href="/" className="site-nav__drawer-link" onClick={() => setOpen(false)}>
              Network Home
            </Link>
            <a href={ctaHref} className="btn-primary site-nav__drawer-cta">
              <LogIn size={16} />
              <span>{ctaLabel}</span>
            </a>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
