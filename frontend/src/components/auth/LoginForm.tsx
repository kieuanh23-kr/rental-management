'use client';

import {
  useState,
  type FormEvent,
} from 'react';

import Link from 'next/link';

import {
  useRouter,
} from 'next/navigation';

import Button from '@/components/common/Button';

import Input from '@/components/common/Input';

import {
  loginUser,
  loginAdmin,
} from '@/services/auth.service';

import {
  ApiError,
} from '@/lib/api';

interface LoginFormProps {
  admin?: boolean;
}

export default function LoginForm({
  admin = false,
}: LoginFormProps) {
  const router = useRouter();

  const [identifier, setIdentifier] =
    useState('');

  const [password, setPassword] =
    useState('');

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState('');

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError('');
    setLoading(true);

    try {
      if (admin) {
        await loginAdmin({
          username: identifier.trim(),
          password,
        });

        router.replace(
          '/admin/posts',
        );
      } else {
        await loginUser({
          email: identifier.trim(),
          password,
        });

        router.replace('/me/posts');
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setError(
          error.errors.length
            ? error.errors.join('\n')
            : error.message,
        );
      } else {
        setError(
          error instanceof Error
            ? error.message
            : 'Đăng nhập thất bại.',
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="kk-card w-full max-w-[465px] px-8 py-9 sm:px-[60px]">
      <h1 className="kk-page-title mb-10 text-center">
        Đăng nhập
      </h1>

      <form
        onSubmit={handleSubmit}
        className="space-y-7"
      >
        <Input
          label={
            admin
              ? 'Tên đăng nhập'
              : 'Email'
          }
          type={
            admin
              ? 'text'
              : 'email'
          }
          placeholder={
            admin
              ? 'Nhập tên đăng nhập'
              : 'Nhập địa chỉ email'
          }
          autoComplete="username"
          value={identifier}
          onChange={(event) =>
            setIdentifier(
              event.target.value,
            )
          }
          required
        />

        <div>
          <Input
            label="Mật khẩu"
            type="password"
            placeholder="Nhập mật khẩu"
            autoComplete="current-password"
            value={password}
            onChange={(event) =>
              setPassword(
                event.target.value,
              )
            }
            required
          />

          {!admin && (
            <div className="mt-2 text-right">
              <span
                title="Chưa triển khai"
                className="cursor-not-allowed underline"
              >
                Quên mật khẩu
              </span>
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="whitespace-pre-line rounded-md bg-red-50 p-3 text-sm text-danger"
          >
            {error}
          </div>
        )}

        <Button
          type="submit"
          variant="confirm"
          loading={loading}
          className="w-full"
        >
          Đăng nhập
        </Button>
      </form>

      {!admin && (
        <div className="mt-4 space-y-1 text-center text-body">
          <p>
            Bạn chưa có tài khoản?{' '}

            <Link
              href="/register"
              className="kk-link"
            >
              Đăng ký
            </Link>
          </p>

          <Link
            href="/"
            className="underline"
          >
            Quay lại Trang chủ
          </Link>
        </div>
      )}
    </div>
  );
}