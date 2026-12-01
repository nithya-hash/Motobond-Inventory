import React, { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import BrandMark from '../components/BrandMark';
import Seo from '../components/Seo';

export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Seo
        title="Automotive Adhesive Tape Solutions"
        description="Motobond Industries supplies precision automotive adhesive tapes to Tier 1 and Tier 2 manufacturers."
      />
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="mb-public-header">
        <div className="container mb-public-header__inner">
          <Link to="/" className="mb-brand">
            <BrandMark />
            <span>Motobond Industries</span>
          </Link>

          <nav className="mb-public-nav" aria-label="Primary">
            <a href="#products" className="mb-public-nav__link">Products</a>
            <a href="#industries" className="mb-public-nav__link">Industries</a>
            <a href="#capabilities" className="mb-public-nav__link">Capabilities</a>
            <a href="#contact" className="mb-public-nav__link">Contact</a>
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
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {menuOpen && (
          <nav className="mb-public-drawer" aria-label="Mobile navigation">
            <a href="#products" className="mb-public-nav__link" onClick={() => setMenuOpen(false)}>
              Products
            </a>
            <a href="#industries" className="mb-public-nav__link" onClick={() => setMenuOpen(false)}>
              Industries
            </a>
            <a href="#capabilities" className="mb-public-nav__link" onClick={() => setMenuOpen(false)}>
              Capabilities
            </a>
            <a href="#contact" className="mb-public-nav__link" onClick={() => setMenuOpen(false)}>
              Contact
            </a>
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
          </nav>
        )}
      </header>

      <main id="main-content" style={{ flex: 1 }}>
        <Outlet />
      </main>

      <footer className="mb-public-footer">
        <div className="container">
          <div className="mb-public-footer__grid">
            <div>
              <div className="mb-brand" style={{ color: '#FFFFFF', marginBottom: 'var(--space-3)' }}>
                <BrandMark />
                <span>Motobond Industries</span>
              </div>
              <p style={{ color: 'var(--text-on-ink-muted)', maxWidth: 360, fontSize: 14 }}>
                Precision automotive adhesive tapes and roll-level converting solutions for Tier 1 and Tier 2 suppliers.
              </p>
            </div>
            <div>
              <h2 className="mb-public-footer__heading">Portals</h2>
              <ul className="mb-public-footer__links">
                <li><Link to="/employee/inventory">Employee Portal</Link></li>
                <li><Link to="/admin/dashboard">Admin Portal</Link></li>
              </ul>
            </div>
            <div>
              <h2 className="mb-public-footer__heading">Company</h2>
              <ul className="mb-public-footer__links">
                <li><a href="#products">Tape Categories</a></li>
                <li><a href="#capabilities">Capabilities</a></li>
                <li><a href="#contact">Contact</a></li>
              </ul>
            </div>
          </div>
          <div className="mb-public-footer__bottom">
            <span>© {new Date().getFullYear()} Motobond Industries. All rights reserved.</span>
            <span>Automotive Adhesive &amp; Tape Solutions</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
