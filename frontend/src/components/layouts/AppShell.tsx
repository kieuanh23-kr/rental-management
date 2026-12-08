'use client';

import {
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import {
  usePathname,
  useRouter,
} from 'next/navigation';

import {
  AUTH_CHANGE_EVENT,
  getSession,
} from '@/lib/auth';

import {
  logout,
} from '@/services/auth.service';

import type {
  AuthSession,
} from '@/types/auth';

import UserHeader from './UserHeader';

import AdminLayout from './AdminLayout';

export default function AppShell({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  const router = useRouter();

  const [session, setSession] =
    useState<AuthSession | null>(
      null,
    );

  const [ready, setReady] =
    useState(false);

  const isAdminLogin =
    pathname === '/admin/login';

  const requiresAdmin =
    pathname.startsWith('/admin/') &&
    !isAdminLogin;

  const requiresUser =
    pathname === '/me' ||
    pathname.startsWith('/me/');

  useEffect(() => {
    function syncSession() {
      setSession(getSession());
      setReady(true);
    }

    syncSession();

    window.addEventListener(
      AUTH_CHANGE_EVENT,
      syncSession,
    );

    return () => {
      window.removeEventListener(
        AUTH_CHANGE_EVENT,
        syncSession,
      );
    };
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }

    if (
      requiresAdmin &&
      session?.role !== 'ADMIN'
    ) {
      router.replace('/admin/login');
    }

    if (
      requiresUser &&
      session?.role !== 'USER'
    ) {
      router.replace('/login');
    }
  }, [
    ready,
    session,
    requiresAdmin,
    requiresUser,
    router,
  ]);

  async function handleLogout() {
    const role = session?.role;

    try {
      await logout();

      router.replace(
        role === 'ADMIN'
          ? '/admin/login'
          : '/login',
      );
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : 'Không thể đăng xuất.',
      );
    }
  }

  if (isAdminLogin) {
    return <>{children}</>;
  }

  if (
    !ready ||
    (
      requiresAdmin &&
      session?.role !== 'ADMIN'
    ) ||
    (
      requiresUser &&
      session?.role !== 'USER'
    )
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-neutral">
          Đang tải...
        </p>
      </div>
    );
  }

  if (requiresAdmin && session) {
    return (
      <AdminLayout
        session={session}
        onLogout={handleLogout}
      >
        {children}
      </AdminLayout>
    );
  }

  return (
    <>
      <UserHeader
        session={session}
        onLogout={handleLogout}
      />

      {children}
    </>
  );
}