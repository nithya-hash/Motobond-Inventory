import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import BrandMark from '../components/BrandMark';
import { canAnimateReveal, scheduleAfterFirstPaint } from '../components/Reveal';
import { TAPE_CATEGORIES } from '../config/catalog';
import { SITE_CONFIG } from '../config/site';
import '../styles/public.css';

const PUBLIC_NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Products' },
  { to: '/industries', label: 'Industries' },
  { to: '/capabilities', label: 'Capabilities' },
  { to: '/contact', label: 'Contact' },
];

const FOOTER_PRODUCTS = TAPE_CATEGORIES.slice(0, 6);

export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null);
  const sentinelRef = useRef(null);
  const { pathname } = useLocation();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    let observer;

    const cancelSchedule = scheduleAfterFirstPaint(() => {
      if (canAnimateReveal()) {
        document.documentElement.classList.add('js-reveal-ready');
      }

      const sentinel = sentinelRef.current;
      if (sentinel && typeof IntersectionObserver !== 'undefined') {
        observer = new IntersectionObserver(
          ([entry]) => {
            if (headerRef.current) {
              headerRef.current.classList.toggle('mb-public-header--scrolled', !entry.isIntersecting);
            }
          },
          { threshold: 0 }
        );
        observer.observe(sentinel);
      }
    });

    return () => {
      cancelSchedule();
      if (observer) observer.disconnect();
      document.documentElement.classList.remove('js-reveal-ready');
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  const navLinkClass = ({ isActive }) =>
    `mb-public-nav__link ${isActive ? 'mb-public-nav__link--active' : ''}`.trim();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        style={{ position: 'absolute', top: 0, left: 0, width: 1, height: 8, pointerEvents: 'none' }}
      />
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header ref={headerRef} className="mb-public-header">
        <div className="container mb-public-header__inner">
          <Link to="/" className="mb-brand">
            <BrandMark />
            <span>{SITE_CONFIG.companyName}</span>
          </Link>

          <nav className="mb-public-nav" aria-label="Primary">
            {PUBLIC_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mb-public-actions">
            <Link to="/employee/inventory" className="mb-btn mb-btn--secondary mb-btn--sm">
              Employee Portal
            </Link>
            <Link to="/admin/dashboard" className="mb-btn mb-btn--primary mb-btn--sm">
              Admin Portal
            </Link>
          </div>

          <button
            type="button"
            className="mb-mobile-toggle"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="public-mobile-drawer"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>

        {menuOpen && (
          <nav
            id="public-mobile-drawer"
            className="mb-public-drawer"
            aria-label="Mobile navigation"
          >
            {PUBLIC_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navLinkClass}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mb-public-drawer__actions">
              <Link
                to="/employee/inventory"
                className="mb-btn mb-btn--secondary"
                onClick={() => setMenuOpen(false)}
              >
                Employee Portal
              </Link>
              <Link
                to="/admin/dashboard"
                className="mb-btn mb-btn--primary"
                onClick={() => setMenuOpen(false)}
              >
                Admin Portal
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" style={{ flex: 1 }}>
        <Outlet />
      </main>

      <footer className="mb-public-footer">
        <div className="container">
          <div className="mb-public-footer__grid mb-public-footer__grid--4">
            <div>
              <div className="mb-brand" style={{ color: '#FFFFFF', marginBottom: 'var(--space-3)' }}>
                <BrandMark />
                <span>{SITE_CONFIG.companyName}</span>
              </div>
              <p className="mb-public-footer__desc">
                {SITE_CONFIG.description}
              </p>
              <div className="mb-public-footer__contact">
                <div>
                  <a href={`mailto:${SITE_CONFIG.contact.email}`}>{SITE_CONFIG.contact.email}</a>
                </div>
                <div>
                  <a href={SITE_CONFIG.contact.phoneHref} className="tabular-nums">
                    {SITE_CONFIG.contact.phone}
                  </a>
                </div>
                <div>{SITE_CONFIG.contact.address.formatted}</div>
              </div>
            </div>

            <div>
              <h2 className="mb-public-footer__heading">Quick Links</h2>
              <ul className="mb-public-footer__links">
                {PUBLIC_NAV_LINKS.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to}>{item.label}</Link>
                  </li>
                ))}
                <li>
                  <a href="/sitemap.xml">Sitemap</a>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="mb-public-footer__heading">Products</h2>
              <ul className="mb-public-footer__links">
                {FOOTER_PRODUCTS.map((cat) => (
                  <li key={cat.id}>
                    <Link to={`/products#${cat.id}`}>{cat.name}</Link>
                  </li>
                ))}
                <li>
                  <Link to="/products">View all 12 categories</Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="mb-public-footer__heading">Portals</h2>
              <ul className="mb-public-footer__links">
                <li>
                  <Link to="/employee/inventory">Employee Portal</Link>
                </li>
                <li>
                  <Link to="/admin/dashboard">Admin Portal</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mb-public-footer__bottom">
            <span>
              &copy; {new Date().getFullYear()} {SITE_CONFIG.companyName}. All rights reserved.
            </span>
            <span>{SITE_CONFIG.tagline}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
