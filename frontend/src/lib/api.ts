import type {
  ApiResponse,
  ApiErrorResponse,
} from '@/types/api';

import {
  getAccessToken,
  clearSession,
} from '@/lib/auth';

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:4070/api'
).replace(/\/+$/, '');

export class ApiError extends Error {
  readonly statusCode: number;
  readonly errorCode?: string;
  readonly errors: string[];

  constructor(
    message: string,
    statusCode: number,
    errorCode?: string,
    errors: string[] = [],
  ) {
    super(message);

    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.errors = errors;
  }
}

interface ApiRequestOptions
  extends RequestInit {
  auth?: boolean;
  json?: unknown;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    auth = true,
    json,
    ...requestOptions
  } = options;

  const headers = new Headers(
    requestOptions.headers,
  );

  headers.set(
    'Accept',
    'application/json',
  );

  const token =
    auth ? getAccessToken() : null;

  if (token) {
    headers.set(
      'Authorization',
      `Bearer ${token}`,
    );
  }

  let body = requestOptions.body;

  if (json !== undefined) {
    headers.set(
      'Content-Type',
      'application/json',
    );

    body = JSON.stringify(json);
  }

  const normalizedPath = path.replace(
    /^\/+/,
    '',
  );

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/${normalizedPath}`,
      {
        ...requestOptions,
        headers,
        body,
        cache: 'no-store',
      },
    );
  } catch {
    throw new ApiError(
      'Không thể kết nối đến máy chủ.',
      0,
      'NETWORK_ERROR',
    );
  }

  const responseText =
    await response.text();

  let result:
    | ApiResponse<T>
    | ApiErrorResponse;

  try {
    result = JSON.parse(responseText);
  } catch {
    throw new ApiError(
      'Phản hồi từ máy chủ không hợp lệ.',
      response.status,
    );
  }

  if (!response.ok || !result.success) {
    const error =
      result as ApiErrorResponse;

    if (
      response.status === 401 &&
      token &&
      token === getAccessToken()
    ) {
      clearSession();
    }

    throw new ApiError(
      error.message ||
        'Đã xảy ra lỗi.',
      error.statusCode ||
        response.status,
      error.errorCode,
      error.errors ?? [],
    );
  }

  return result.data as T;
}

export function getImageUrl(
  path: string | null | undefined,
): string {
  if (!path) {
    return '';
  }

  try {
    return new URL(
      path,
      `${API_BASE_URL}/`,
    ).toString();
  } catch {
    return '';
  }
}