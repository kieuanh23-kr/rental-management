'use client';

import Link from 'next/link';

import {
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

import {
  usePathname,
} from 'next/navigation';

import type {
  ReactNode,
} from 'react';

import type {
  AuthSession,
} from '@/types/auth';

interface AdminLayoutProps {
  children: ReactNode;
  session: AuthSession;
  onLogout: () => Promise<void>;
}

export default function AdminLayout({
  children,
  session,
  onLogout,
}: AdminLayoutProps) {
  const pathname = usePathname();

  const isPending =
    pathname.startsWith(
      '/admin/posts/pending',
    );

  return (
    <div className="min-h-screen bg-surface md:flex">
      <aside className="w-full shrink-0 bg-brand text-white md:w-[250px] lg:w-[300px]">
        <div className="border-b border-white/40 px-8 py-10">
          <Link
            href="/admin/posts"
            className="text-[36px] font-bold"
          >
            KaKuyng
          </Link>
        </div>

        <nav className="space-y-6 p-7 font-semibold">
          <div className="flex items-center justify-between opacity-70">
            Dashboard & Thống kê

            <ChevronRight size={18} />
          </div>

          <div>
            <div className="flex items-center justify-between font-bold text-warning">
              Quản lý Bài đăng

              <ChevronDown size={18} />
            </div>

            <div className="mt-4 space-y-4 pl-5">
              <Link
                href="/admin/posts"
                className={`block ${
                  !isPending
                    ? 'text-warning'
                    : 'text-white'
                }`}
              >
                Danh sách Bài đăng
              </Link>

              <Link
                href="/admin/posts/pending"
                className={`block ${
                  isPending
                    ? 'text-warning'
                    : 'text-white'
                }`}
              >
                Danh sách Chờ duyệt
              </Link>
            </div>
          </div>

          <div className="opacity-70">
            Quản lý Báo cáo
          </div>

          <div className="flex items-center justify-between opacity-70">
            Quản lý Tài khoản

            <ChevronRight size={18} />
          </div>
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-end gap-4 px-5 py-7 lg:px-12">
          <span>
            Xin chào{' '}

            <strong className="text-confirm">
              {session.displayName ??
                'Admin'}
            </strong>
          </span>

          <button
            type="button"
            onClick={() =>
              void onLogout()
            }
            className="kk-button-primary"
          >
            Đăng xuất
          </button>
        </header>

        <main className="px-5 pb-12 lg:px-12">
          {children}
        </main>
      </div>
    </div>
  );
}