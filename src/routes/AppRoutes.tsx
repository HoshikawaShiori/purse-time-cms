import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { DynamicPage } from '../pages/DynamicPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import type { ResolvedPage } from '../types/cms';

interface AppRoutesProps {
  ssrPage?: ResolvedPage | null;
}

export const AppRoutes: React.FC<AppRoutesProps> = ({ ssrPage }) => (
  <Routes>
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
  </Routes>
);
