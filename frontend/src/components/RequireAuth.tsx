import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export default function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-clay-200 border-t-clay-700" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={admin ? '/admin/login' : '/signin'} state={{ from: location.pathname }} replace />;
  }

  if (admin && !isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-earth-950">Admin access only</h1>
        <p className="mt-2 text-earth-600">Sign in with the admin account to open the dashboard.</p>
      </div>
    );
  }

  return <>{children}</>;
}
