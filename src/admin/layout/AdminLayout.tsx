import React, { useEffect, useMemo, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  ChevronRight,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  PanelRight,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { AdminRole } from '../../types/admin';
import { useAdminAuth } from '../auth/AuthContext';
import { QuickJumpModal } from '../components/QuickJumpModal';
import { adminApiProvider } from '../providers/adminApiProvider';

interface AdminLayoutProps {
  basePath: string;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ basePath }) => {
  const { user, setRole, isLiveAuth, logout } = useAdminAuth();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [newInquiryCount, setNewInquiryCount] = useState(0);

  const prefix = basePath.replace(/\/+$/, '');
  const to = (path: string) => `${prefix}${path}`;

  /* Fetch live unread inquiry count for sidebar badge */
  useEffect(() => {
    const refreshCount = () => {
      void adminApiProvider
        .listInquiries()
        .then((list) => setNewInquiryCount(list.filter((i) => i.status === 'new').length))
        .catch(() => setNewInquiryCount(0));
    };
    refreshCount();
    window.addEventListener('pt:inquiries-updated', refreshCount);
    return () => window.removeEventListener('pt:inquiries-updated', refreshCount);
  }, [location.pathname]);

  /* Global Ctrl+K / Cmd+K Quick Jump shortcut */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentTab = useMemo(
    () => new URLSearchParams(location.search).get('tab'),
    [location.search]
  );

  const isNavItemActive = (key: string): boolean => {
    const p = location.pathname;
    if (key === 'dashboard') return p === to('/dashboard');
    if (key === 'products') return p.startsWith(to('/products'));
    if (key === 'inquiries') return p.startsWith(to('/inquiries'));
    if (key === 'pages') return p.startsWith(to('/pages'));
    if (key === 'headers-footers') {
      return (
        p === to('/elements') &&
        (currentTab === null || currentTab === 'header' || currentTab === 'footer')
      );
    }
    if (key === 'side-menu') return p === to('/elements') && currentTab === 'menu';
    if (key === 'modals') return p === to('/elements') && currentTab === 'modal';
    if (key === 'shared-sections') return p === to('/elements') && currentTab === 'section';
    if (key === 'media') return p.startsWith(to('/media'));
    if (key === 'settings') return p.startsWith(to('/settings'));
    return false;
  };

  const breadcrumb = useMemo(() => {
    const p = location.pathname;
    if (p === to('/dashboard')) return ['Store', 'Overview'];
    if (p === to('/products/new')) return ['Store', 'Handbags', 'Add Handbag'];
    if (p.startsWith(to('/products/'))) return ['Store', 'Handbags', 'Edit Handbag'];
    if (p === to('/products')) return ['Store', 'Handbags'];
    if (p.startsWith(to('/inquiries'))) return ['Store', 'Inquiries'];
    if (p.startsWith(to('/pages'))) return ['Website', 'Pages'];
    if (p === to('/elements')) {
      if (currentTab === 'menu') return ['Website', 'Side Menu'];
      if (currentTab === 'modal') return ['Website', 'Modals'];
      if (currentTab === 'footer') return ['Website', 'Header & Footer', 'Footers'];
      if (currentTab === 'section') return ['Website', 'Reusable Sections'];
      return ['Website', 'Header & Footer'];
    }
    if (p.startsWith(to('/media'))) return ['Website', 'Media Library'];
    if (p.startsWith(to('/settings'))) return ['Settings', 'Site Settings'];
    return ['Purse TIME Admin'];
  }, [location.pathname, currentTab, prefix]);

  const navGroups = [
    {
      heading: 'Store',
      items: [
        { key: 'dashboard', label: 'Overview', href: to('/dashboard'), icon: BarChart3 },
        { key: 'products', label: 'Handbags', href: to('/products'), icon: ShoppingBag },
        {
          key: 'inquiries',
          label: 'Inquiries',
          href: to('/inquiries'),
          icon: Mail,
          badge: newInquiryCount > 0 ? newInquiryCount : undefined,
        },
      ],
    },
    {
      heading: 'Website',
      items: [
        { key: 'pages', label: 'Pages', href: to('/pages'), icon: FileText },
        {
          key: 'headers-footers',
          label: 'Header & Footer',
          href: to('/elements?tab=header'),
          icon: LayoutTemplate,
        },
        {
          key: 'side-menu',
          label: 'Side Menu',
          href: to('/elements?tab=menu'),
          icon: PanelRight,
        },
        {
          key: 'modals',
          label: 'Modals',
          href: to('/elements?tab=modal'),
          icon: MessageSquare,
        },
        {
          key: 'shared-sections',
          label: 'Reusable Sections',
          href: to('/elements?tab=section'),
          icon: Layers,
        },
        { key: 'media', label: 'Media Library', href: to('/media'), icon: ImageIcon },
      ],
    },
    {
      heading: 'Settings',
      items: [
        { key: 'settings', label: 'Site Settings', href: to('/settings'), icon: Settings },
      ],
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#122A55] text-[#FAF8F5]">
      <div className="flex items-center justify-between border-b border-white/12 px-5 py-4">
        <Link to={to('/dashboard')} className="flex items-center gap-3">
          <img
            src="/assets/logo/purse-time-logo-white-512.png"
            alt="Purse TIME"
            className="h-9 w-9 object-contain"
          />
          <div>
            <p className="font-sans text-sm font-semibold tracking-tight text-white">Purse TIME</p>
            <p className="font-sans text-[11px] text-[#DFB572]">Admin Panel</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close sidebar"
          className="inline-grid h-9 w-9 cursor-pointer place-items-center text-white/80 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {navGroups.map((group) => (
          <div key={group.heading} className="mb-5">
            <p className="mb-1.5 px-3 font-sans text-[11px] font-medium text-[#D4DCE8]/65">
              {group.heading}
            </p>
            <ul className="grid gap-0.5" role="list">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item.key);
                return (
                  <li key={item.key}>
                    <Link
                      to={item.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setMobileNavOpen(false)}
                      className={`flex min-h-9 items-center justify-between gap-2 px-3 py-2 font-sans text-sm transition-colors duration-150 ${
                        active
                          ? 'bg-[#B53555] font-medium text-white'
                          : 'text-[#D4DCE8] hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          aria-label={`${item.badge} new inquiries`}
                          className={`min-w-5 px-1.5 py-0.5 text-center text-[10px] font-semibold tabular-nums ${
                            active
                              ? 'bg-white text-[#B53555]'
                              : 'bg-[#DFB572] text-[#122A55]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/12 p-4">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="mb-3 flex min-h-9 items-center justify-between border border-white/20 px-3 py-2 font-sans text-xs font-medium text-[#FAF8F5] transition-colors hover:border-[#DFB572] hover:bg-white/8"
        >
          <span className="inline-flex items-center gap-2">
            <Globe className="h-3.5 w-3.5 text-[#DFB572]" aria-hidden="true" />
            Open Live Site
          </span>
          <ExternalLink className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
        </a>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="min-w-0">
            <p className="truncate font-sans text-xs font-medium text-white">{user.name}</p>
            <p className="truncate font-sans text-[11px] capitalize text-[#D4DCE8]/75">
              {isLiveAuth ? `${user.role} · Signed in` : 'Demo session'}
            </p>
          </div>
          {isLiveAuth ? (
            <button
              type="button"
              onClick={() => void logout()}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 border border-white/20 bg-[#0D1E3E] px-2 font-sans text-[11px] text-white hover:border-[#DFB572] hover:bg-[#B53555]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Out</span>
            </button>
          ) : (
            <>
              <label className="sr-only" htmlFor="adminRoleSwitch">
                Access level
              </label>
              <select
                id="adminRoleSwitch"
                value={user.role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
                className="h-8 cursor-pointer border border-white/20 bg-[#0D1E3E] px-2 font-sans text-[11px] text-white focus:border-[#DFB572] focus:outline-none"
                title="Switch team permission level"
              >
                <option value="admin">Admin</option>
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F7F4] font-sans text-[#1A1918] dark:bg-[#1A1918] dark:text-[#F2EDE4]">
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-60 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 max-w-[82vw] shadow-xl">{renderSidebarContent()}</div>
          <button
            type="button"
            aria-label="Close navigation overlay"
            className="flex-1 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      )}

      {/* Fluid workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent Top Utility Bar with Breadcrumb + Quick Jump Search + Quick Action */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-hairline bg-surface/95 px-4 backdrop-blur-xs md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 text-sm font-medium text-heading lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
              <span>Menu</span>
            </button>

            <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs md:flex">
              {breadcrumb.map((part, idx) => (
                <React.Fragment key={part}>
                  {idx > 0 && (
                    <ChevronRight className="h-3.5 w-3.5 text-ink-3" aria-hidden="true" />
                  )}
                  <span
                    className={
                      idx === breadcrumb.length - 1 ? 'font-medium text-heading' : 'text-ink-3'
                    }
                  >
                    {part}
                  </span>
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setQuickJumpOpen(true)}
              aria-label="Quick Jump search (Ctrl+K)"
              className="inline-flex h-9 cursor-pointer items-center gap-2.5 border border-control bg-bg px-3 text-xs text-ink-3 transition-colors hover:border-gold hover:text-heading md:w-64 md:justify-between"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0 text-gold-ink" aria-hidden="true" />
                <span className="hidden truncate sm:inline">Search pages, bags, settings…</span>
                <span className="sm:hidden">Search</span>
              </span>
              <kbd className="hidden border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-3 md:inline">
                Ctrl K
              </kbd>
            </button>

            <Link
              to={to('/products/new')}
              className="hidden h-9 items-center gap-1.5 bg-[#122A55] px-3 text-xs font-medium text-white transition-colors hover:bg-[#B53555] sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Handbag
            </Link>
          </div>
        </header>

        <main className="flex-1">
          <Outlet />
        </main>
      </div>

      <QuickJumpModal
        open={quickJumpOpen}
        basePath={prefix}
        onClose={() => setQuickJumpOpen(false)}
      />
    </div>
  );
};
