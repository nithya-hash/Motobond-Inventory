import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  Building2,
  History,
  LayoutDashboard,
  Mail,
  Menu,
  PackagePlus,
  Scissors,
  Tags,
  X,
} from 'lucide-react';
import { listEnquiries } from '../api';
import BrandMark from '../components/BrandMark';
import Seo from '../components/Seo';

const EMPLOYEE_LINKS = [
  { to: '/employee/inventory', label: 'Inventory', icon: Boxes },
  { to: '/employee/add-stock', label: 'Add Stock', icon: PackagePlus },
  { to: '/employee/cut-tape', label: 'Cut Tape', icon: Scissors },
  { to: '/employee/history', label: 'Stock History', icon: History },
];

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/add-stock', label: 'Add Stock', icon: PackagePlus },
  { to: '/admin/cut-tape', label: 'Cut Tape', icon: Scissors },
  { to: '/admin/history', label: 'Stock History', icon: History },
  { to: '/admin/products', label: 'Products', icon: Tags },
  { to: '/admin/vendors', label: 'Vendors', icon: Building2 },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Mail, showUnread: true },
];

export default function PortalLayout({ portal = 'employee' }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadEnquiries, setUnreadEnquiries] = useState(0);
  const isAdmin = portal === 'admin';
  const portalTitle = isAdmin ? 'Admin Portal' : 'Employee Portal';
  const links = isAdmin ? ADMIN_LINKS : EMPLOYEE_LINKS;

  const loadUnreadCount = useCallback(async (signal) => {
    if (!isAdmin) return;
    try {
      const { meta } = await listEnquiries({ status: 'new', limit: 1 }, { signal });
      setUnreadEnquiries(meta?.newCount ?? meta?.total ?? 0);
    } catch {
      // Non-blocking badge fetch; ignore transient failures or aborts.
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return undefined;
    const controller = new AbortController();
    loadUnreadCount(controller.signal);

    const handleRefresh = () => loadUnreadCount();
    window.addEventListener('mb:enquiries-updated', handleRefresh);

    return () => {
      controller.abort();
      window.removeEventListener('mb:enquiries-updated', handleRefresh);
    };
  }, [isAdmin, loadUnreadCount]);

  return (
    <div className="mb-portal-shell">
      <Seo title={portalTitle} noindex />

      <a href="#portal-main" className="skip-link">
        Skip to main content
      </a>

      {sidebarOpen && (
        <div
          className="mb-portal-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`mb-portal-sidebar ${sidebarOpen ? 'mb-portal-sidebar--open' : ''}`.trim()}
        aria-label={`${portalTitle} navigation`}
      >
        <div className="mb-portal-sidebar__brand">
          <Link to="/" className="mb-brand" style={{ fontSize: 15 }}>
            <BrandMark size={24} />
            <span>Motobond Industries</span>
          </Link>
        </div>

        <nav className="mb-portal-nav">
          {links.map(({ to, label, icon: Icon, showUnread }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `mb-portal-nav__link ${isActive ? 'mb-portal-nav__link--active' : ''}`.trim()
              }
            >
              <Icon size={18} aria-hidden="true" />
              <span style={{ flex: 1 }}>{label}</span>
              {showUnread && unreadEnquiries > 0 && (
                <span className="mb-portal-nav__badge tabular-nums" aria-label={`${unreadEnquiries} unread`}>
                  {unreadEnquiries}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="mb-portal-body">
        <header className={`mb-portal-topbar ${isAdmin ? 'mb-portal-topbar--admin' : ''}`.trim()}>
          <div className="mb-portal-topbar__left">
            <button
              type="button"
              className="mb-mobile-toggle"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-expanded={sidebarOpen}
              aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <span
              className={`mb-portal-tag ${isAdmin ? 'mb-portal-tag--admin' : 'mb-portal-tag--employee'}`}
            >
              {portalTitle}
            </span>
          </div>

          <Link to="/" className="mb-btn mb-btn--ghost mb-btn--sm">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to website
          </Link>
        </header>

        <main id="portal-main" className="mb-portal-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
