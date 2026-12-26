import React, { createContext, useContext, useState } from 'react';
import type { AdminRole, AdminUser } from '../../types/admin';

interface AdminAuthContextValue {
  user: AdminUser;
  setRole: (role: AdminRole) => void;
  canEditCustomJs: boolean;
  canPublish: boolean;
}

const DEFAULT_USER: AdminUser = {
  id: 'usr-admin-1',
  name: 'Showroom Director',
  email: 'director@pursetime.example.com',
  role: 'admin',
};

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser>(DEFAULT_USER);

  const setRole = (role: AdminRole) => {
    setUser((prev) => ({ ...prev, role }));
  };

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        setRole,
        canEditCustomJs: user.role === 'admin',
        canPublish: user.role === 'admin' || user.role === 'editor',
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside <AdminAuthProvider>');
  return ctx;
}
