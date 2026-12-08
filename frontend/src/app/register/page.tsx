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
  registerUser,
} from '@/services/auth.service';

import {
  ApiError,
} from '@/lib/api';

import type {
  RegisterRequest,
  AccountPurpose,
} from '@/types/auth';

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] =
    useState<RegisterRequest>({
      fullName: '',
      email: '',
      phone: '',
      zaloPhone: '',
      password: '',
      confirmPassword: '',
      purpose: 'FIND_RENTAL',
    });

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState('');

  function setField<
    K extends keyof RegisterRequest
  >(
    key: K,
    value: RegisterRequest[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError('');

    if (
      form.password !==
      form.confirmPassword
    ) {
      setError(
        'Mật khẩu xác nhận không trùng khớp.',
      );

      return;
    }

    setLoading(true);

    try {
      const {
        zaloPhone,
        ...fields
      } = form;

      await registerUser({
        ...fields,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        ...(zaloPhone?.trim()
          ? {
              zaloPhone:
                zaloPhone.trim(),
            }
          : {}),
      });

      router.push('/login');
    } catch (error) {
      setError(
        error instanceof ApiError
          ? error.errors.length
            ? error.errors.join('\n')
            : error.message
          : error instanceof Error
            ? error.message
            : 'Đăng ký thất bại.',
      );
    } finally {
      setLoading(false);
    }
  }

  const purposes: {
    value: AccountPurpose;
    label: string;
  }[] = [
    {
      value: 'FIND_RENTAL',
      label: 'Tìm trọ',
    },
    {
      value: 'RENT_OUT',
      label: 'Cho thuê trọ',
    },
    {
      value: 'BOTH',
      label: 'Cả 2',
    },
  ];

  return (
    <main className="px-4 pb-20 pt-14">
      <div className="kk-card mx-auto max-w-[870px] px-7 py-10 sm:px-[60px]">
        <h1 className="kk-page-title mb-10 text-center">
          Đăng ký tài khoản
        </h1>

        <form
          onSubmit={handleSubmit}
          className="space-y-7"
        >
          <div className="grid gap-x-14 gap-y-7 md:grid-cols-2">
            <Input
              label="Họ và tên"
              placeholder="Nhập họ và tên"
              value={form.fullName}
              maxLength={100}
              required
              onChange={(event) =>
                setField(
                  'fullName',
                  event.target.value,
                )
              }
            />

            <Input
              label="Email"
              type="email"
              placeholder="Nhập địa chỉ email"
              value={form.email}
              maxLength={254}
              required
              onChange={(event) =>
                setField(
                  'email',
                  event.target.value,
                )
              }
            />

            <Input
              label="Số điện thoại"
              type="tel"
              placeholder="Nhập số điện thoại"
              value={form.phone}
              pattern="0[0-9]{9}"
              maxLength={10}
              required
              onChange={(event) =>
                setField(
                  'phone',
                  event.target.value,
                )
              }
            />

            <Input
              label="Zalo"
              type="tel"
              placeholder="Nhập số Zalo"
              pattern="0[0-9]{9}"
              value={form.zaloPhone}
              maxLength={10}
              onChange={(event) =>
                setField(
                  'zaloPhone',
                  event.target.value,
                )
              }
            />

            <Input
              label="Mật khẩu"
              type="password"
              placeholder="Nhập mật khẩu"
              autoComplete="new-password"
              value={form.password}
              minLength={8}
              maxLength={32}
              required
              onChange={(event) =>
                setField(
                  'password',
                  event.target.value,
                )
              }
            />

            <Input
              label="Xác nhận mật khẩu"
              type="password"
              placeholder="Nhập lại mật khẩu"
              autoComplete="new-password"
              value={form.confirmPassword}
              maxLength={32}
              required
              onChange={(event) =>
                setField(
                  'confirmPassword',
                  event.target.value,
                )
              }
            />
          </div>

          <fieldset>
            <legend className="kk-label">
              Mục đích sử dụng

              <span className="kk-required">
                *
              </span>
            </legend>

            <div className="space-y-3 pl-2">
              {purposes.map((purpose) => (
                <label
                  key={purpose.value}
                  className="flex cursor-pointer items-center gap-3"
                >
                  <input
                    type="radio"
                    name="purpose"
                    value={purpose.value}
                    checked={
                      form.purpose ===
                      purpose.value
                    }
                    onChange={() =>
                      setField(
                        'purpose',
                        purpose.value,
                      )
                    }
                    className="h-5 w-5"
                  />

                  {purpose.label}
                </label>
              ))}
            </div>
          </fieldset>

          {error && (
            <div
              role="alert"
              className="whitespace-pre-line rounded-md bg-red-50 p-3 text-sm text-danger"
            >
              {error}
            </div>
          )}

          <div className="mx-auto max-w-[300px]">
            <Button
              type="submit"
              variant="confirm"
              className="w-full"
              loading={loading}
            >
              Đăng ký
            </Button>
          </div>
        </form>

        <div className="mt-4 space-y-1 text-center">
          <p>
            Đã có tài khoản?{' '}

            <Link
              href="/login"
              className="kk-link"
            >
              Đăng nhập
            </Link>
          </p>

          <Link
            href="/"
            className="underline"
          >
            Quay lại Trang chủ
          </Link>
        </div>
      </div>
    </main>
  );
}