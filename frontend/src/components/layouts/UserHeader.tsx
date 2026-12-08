'use client';

import Link from 'next/link';

import {
  usePathname,
} from 'next/navigation';

import {
  CircleUserRound,
} from 'lucide-react';

import type {
  AuthSession,
} from '@/types/auth';

import SearchBanner from './SearchBanner';

interface UserHeaderProps {
  session: AuthSession | null;
  onLogout: () => Promise<void>;
}

export default function UserHeader({
  session,
  onLogout,
}: UserHeaderProps) {
  const pathname = usePathname();

  const isUser =
    session?.role === 'USER';

  const showSearch =
    !isUser || pathname === '/';

  function navClass(active: boolean) {
    return active
      ? 'font-bold text-brand'
      : 'font-bold text-black';
  }

  return (
    <>
      <header className="bg-surface">
        <div className="mx-auto flex max-w-[1920px] flex-wrap items-center gap-5 px-5 py-7 lg:px-[4.5%] lg:py-12">
          <Link
            href="/"
            className="mr-3 text-[32px] font-bold leading-none text-black lg:text-[44px]"
          >
            KaKuyng
          </Link>

          {isUser ? (
            <>
              <nav className="flex flex-1 flex-wrap items-center justify-around gap-5 rounded-full bg-white px-6 py-4 shadow-card">
                <Link
                  href="/"
                  className={navClass(
                    pathname === '/',
                  )}
                >
                  Trang chủ
                </Link>

                <Link
                  href="/me/posts"
                  className={navClass(
                    pathname.startsWith(
                      '/me/posts',
                    ),
                  )}
                >
                  Bài đăng của tôi
                </Link>

                <span
                  title="Chưa triển khai"
                  className="cursor-not-allowed font-bold"
                >
                  Bài đăng yêu thích
                </span>

                <span
                  title="Chưa triển khai"
                  className="cursor-not-allowed font-bold"
                >
                  Bài đăng báo cáo
                </span>
              </nav>

              <details className="relative">
                <summary
                  aria-label="Menu tài khoản"
                  className="cursor-pointer list-none"
                >
                  <CircleUserRound
                    size={48}
                    strokeWidth={2}
                  />
                </summary>

                <div className="absolute right-0 z-30 mt-2 min-w-52 rounded-md border bg-white p-3 shadow-card">
                  <p className="mb-2 break-all text-sm font-semibold">
                    {session?.displayName ??
                      'Người dùng'}
                  </p>

                  <button
                    type="button"
                    className="w-full rounded-md px-3 py-2 text-left text-danger hover:bg-gray-100"
                    onClick={() =>
                      void onLogout()
                    }
                  >
                    Đăng xuất
                  </button>
                </div>
              </details>
            </>
          ) : (
            <>
              <Link
                href="/"
                className={`rounded-full bg-white px-10 py-4 shadow-card ${navClass(
                  pathname === '/',
                )}`}
              >
                Trang chủ
              </Link>

              <div className="flex-1" />

              <div className="flex items-center gap-5 rounded-full bg-white px-8 py-4 shadow-card">
                <Link
                  href="/register"
                  className={navClass(
                    pathname ===
                      '/register',
                  )}
                >
                  Đăng ký
                </Link>

                <span className="text-xl font-bold">
                  |
                </span>

                <Link
                  href="/login"
                  className={navClass(
                    pathname ===
                      '/login',
                  )}
                >
                  Đăng nhập
                </Link>
              </div>
            </>
          )}

          <Link
            href={
              isUser
                ? '/me/posts/create'
                : '/login'
            }
            className="rounded-full bg-brand px-10 py-4 font-bold text-white"
          >
            Đăng bài
          </Link>
        </div>
      </header>

      {showSearch && <SearchBanner />}
    </>
  );
}