import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminAuthProvider, useAdminAuth } from './auth/AuthContext';
import { AdminDialogProvider } from './components/AdminDialogContext';
import { AdminLoginPage } from './components/AdminLoginPage';
import { AdminToastProvider } from './components/AdminToastContext';
import { AdminLayout } from './layout/AdminLayout';
import { DashboardPage } from './pages/DashboardPage';
import { GlobalElementsPage } from './pages/GlobalElementsPage';
import { GlobalSettingsPage } from './pages/GlobalSettingsPage';
import { InquiriesPage } from './pages/InquiriesPage';
import { MediaLibraryPage } from './pages/MediaLibraryPage';
import { PageEditorPage } from './pages/PageEditorPage';
import { PagesListPage } from './pages/PagesListPage';
import { ProductEditorPage } from './pages/ProductEditorPage';
import { ProductsListPage } from './pages/ProductsListPage';

interface AdminAppProps {
  /** '' when hosted on admin.domainname, or '/admin' / '/app' when mounted under a path */
  basePath: string;
}

const AdminProtectedRoutes: React.FC<{ prefix: string }> = ({ prefix }) => {
  const { authenticated, authLoading } = useAdminAuth();

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] font-sans text-sm text-[#4E4A45] dark:bg-[#1A1918] dark:text-[#B8B1A6]">
        Checking admin session…
      </div>
    );
  }

  if (!authenticated) {
    return <AdminLoginPage />;
  }

  return (
    <Routes>
      {/* Full-screen Visual Page Builder without sidebar chrome for maximum canvas space */}
      <Route path="pages/:pageId/editor" element={<PageEditorPage basePath={prefix} />} />

      {/* Standard Operate-mode Admin shell with persistent sidebar */}
      <Route element={<AdminLayout basePath={prefix} />}>
        <Route index element={<Navigate to={`${prefix}/dashboard`} replace />} />
        <Route path="dashboard" element={<DashboardPage basePath={prefix} />} />
        <Route path="pages" element={<PagesListPage basePath={prefix} />} />
        <Route path="elements" element={<GlobalElementsPage />} />
        <Route path="products" element={<ProductsListPage basePath={prefix} />} />
        <Route path="products/new" element={<ProductEditorPage basePath={prefix} />} />
        <Route path="products/:productId" element={<ProductEditorPage basePath={prefix} />} />
        <Route path="inquiries" element={<InquiriesPage />} />
        <Route path="media" element={<MediaLibraryPage />} />
        <Route path="settings" element={<GlobalSettingsPage basePath={prefix} />} />
        <Route path="*" element={<Navigate to={`${prefix}/dashboard`} replace />} />
      </Route>
    </Routes>
  );
};

const AdminApp: React.FC<AdminAppProps> = ({ basePath }) => {
  const prefix = basePath.replace(/\/+$/, '');

  return (
    <AdminAuthProvider>
      <AdminToastProvider>
        <AdminDialogProvider>
          <AdminProtectedRoutes prefix={prefix} />
        </AdminDialogProvider>
      </AdminToastProvider>
    </AdminAuthProvider>
  );
};

export default AdminApp;
