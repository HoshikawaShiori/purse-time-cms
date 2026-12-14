import React from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { SiteLayout } from '../components/layout/SiteLayout';
import { DynamicPage } from '../pages/DynamicPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import type { ResolvedPage } from '../types/cms';

interface AppRoutesProps {
  ssrPage?: ResolvedPage | null;
}

/**
 * Persistent site shell mounted once across all route transitions so Header, Footer,
 * NavModal, and InquiryModal never unmount or flicker between pages.
 */
const PersistentShell: React.FC = () => {
  const location = useLocation();
  const pageVariant = location.pathname === '/' ? 'home' : 'inner';
  return (
    <SiteLayout pageVariant={pageVariant}>
      <Outlet />
    </SiteLayout>
  );
};

export const AppRoutes: React.FC<AppRoutesProps> = ({ ssrPage }) => (
  <Routes>
    <Route element={<PersistentShell />}>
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

      {/* Future CMS-created pages resolved dynamically by slug */}
      <Route path="/:slug" element={<DynamicPage ssrPage={ssrPage} />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
);
