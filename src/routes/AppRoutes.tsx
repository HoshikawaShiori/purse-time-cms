import React, { Suspense, lazy } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { SiteLayout } from '../components/layout/SiteLayout';
import { useShowroom } from '../context/ShowroomContext';
import { DynamicPage } from '../pages/DynamicPage';
import type { ResolvedPage } from '../types/cms';

const LazyAdminApp = lazy(() => import('../admin/AdminApp'));

interface AppRoutesProps {
  ssrPage?: ResolvedPage | null;
}

function isAdminSubdomain(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.toLowerCase().startsWith('admin.');
}

const AdminRouteFallback: React.FC = () => (
  <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] font-sans text-sm text-[#4E4A45] dark:bg-[#1A1918] dark:text-[#B8B1A6]">
    Loading Purse TIME Studio…
  </div>
);

/**
 * Persistent site shell mounted once across all route transitions so Header, Footer,
 * NavModal, and InquiryModal never unmount or flicker between pages.
 */
const PersistentShell: React.FC<{ initialVariant?: 'home' | 'inner' }> = ({ initialVariant }) => {
  const location = useLocation();
  const { pageVariant } = useShowroom();
  const resolvedVariant =
    pageVariant ?? initialVariant ?? (location.pathname === '/' ? 'home' : 'inner');

  return (
    <SiteLayout pageVariant={resolvedVariant}>
      <Outlet />
    </SiteLayout>
  );
};

export const AppRoutes: React.FC<AppRoutesProps> = ({ ssrPage }) => {
  /* Dedicated subdomain host (admin.domainname) mounts the Admin SPA at root */
  if (isAdminSubdomain()) {
    return (
      <Suspense fallback={<AdminRouteFallback />}>
        <LazyAdminApp basePath="" />
      </Suspense>
    );
  }

  return (
    <Routes>
      {/* Lazy-loaded Admin CMS SPA (/admin/* and /app/*) — 0 KB added to storefront initial bundle */}
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<AdminRouteFallback />}>
            <LazyAdminApp basePath="/admin" />
          </Suspense>
        }
      />
      <Route
        path="/app/*"
        element={
          <Suspense fallback={<AdminRouteFallback />}>
            <LazyAdminApp basePath="/app" />
          </Suspense>
        }
      />

      <Route element={<PersistentShell initialVariant={ssrPage?.page.pageVariant} />}>
        <Route path="/" element={<DynamicPage slugOverride="/" ssrPage={ssrPage} />} />
        <Route path="/gallery" element={<DynamicPage slugOverride="/gallery" ssrPage={ssrPage} />} />
        <Route path="/about" element={<DynamicPage slugOverride="/about" ssrPage={ssrPage} />} />
        <Route path="/product" element={<DynamicPage slugOverride="/product" ssrPage={ssrPage} />} />
        <Route path="/product/:slug" element={<DynamicPage slugOverride="/product" ssrPage={ssrPage} />} />

        {/* Graceful redirects from legacy static HTML URLs */}
        <Route path="/index.html" element={<Navigate to="/" replace />} />
        <Route path="/gallery.html" element={<Navigate to="/gallery" replace />} />
        <Route path="/about.html" element={<Navigate to="/about" replace />} />
        <Route path="/product.html" element={<Navigate to="/product" replace />} />

        {/* Any single-segment or nested CMS-created page resolved dynamically by slug */}
        <Route path="/*" element={<DynamicPage ssrPage={ssrPage} />} />
      </Route>
    </Routes>
  );
};
