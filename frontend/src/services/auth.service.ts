import {
  apiRequest,
  ApiError,
} from '@/lib/api';

import {
  saveSession,
  clearSession,
} from '@/lib/auth';

import type {
  LoginResponse,
  UserLoginRequest,
  AdminLoginRequest,
  RegisterRequest,
} from '@/types/auth';

export async function loginUser(
  payload: UserLoginRequest,
) {
  const result =
    await apiRequest<LoginResponse>(
      '/auth/login',
      {
        method: 'POST',
        auth: false,
        json: payload,
      },
    );

  if (!result.accessToken) {
    throw new Error(
      'Máy chủ không trả về Access Token.',
    );
  }

  saveSession({
    accessToken: result.accessToken,
    role: 'USER',
    displayName: payload.email,
  });

  return result;
}

export async function loginAdmin(
  payload: AdminLoginRequest,
) {
  const result =
    await apiRequest<LoginResponse>(
      '/auth/admin/login',
      {
        method: 'POST',
        auth: false,
        json: payload,
      },
    );

  if (!result.accessToken) {
    throw new Error(
      'Máy chủ không trả về Access Token.',
    );
  }

  saveSession({
    accessToken: result.accessToken,
    role: 'ADMIN',
    displayName: payload.username,
  });

  return result;
}

export async function registerUser(
  payload: RegisterRequest,
) {
  return apiRequest(
    '/auth/register',
    {
      method: 'POST',
      auth: false,
      json: payload,
    },
  );
}

export async function logout() {
  try {
    await apiRequest('/auth/logout', {
      method: 'POST',
    });
  } catch (error) {
    if (
      !(
        error instanceof ApiError &&
        error.statusCode === 401
      )
    ) {
      throw error;
    }
  }

  clearSession();
}