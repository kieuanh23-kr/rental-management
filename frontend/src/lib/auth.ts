import type {
  AuthSession,
} from '@/types/auth';

const AUTH_SESSION_KEY =
  'rental_auth_session';

export function saveSession(
  session: AuthSession,
): void {
  if (typeof window === 'undefined') {
    return;
  }

  sessionStorage.setItem(
    AUTH_SESSION_KEY,
    JSON.stringify(session),
  );

  window.dispatchEvent(
    new Event(AUTH_CHANGE_EVENT),
    );
}

export function getSession():
  AuthSession | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const value = sessionStorage.getItem(
    AUTH_SESSION_KEY,
  );

  if (!value) {
    return null;
  }

  try {
    const session = JSON.parse(
      value,
    ) as AuthSession;

    if (
      !session.accessToken ||
      !['USER', 'ADMIN'].includes(
        session.role,
      )
    ) {
      clearSession();
      return null;
    }

    return session;
  } catch {
    clearSession();
    return null;
  }
}

export function getAccessToken():
  string | null {
  return getSession()?.accessToken ?? null;
}

export function clearSession(): void {
  if (typeof window === 'undefined') {
    return;
  }

  sessionStorage.removeItem(
    AUTH_SESSION_KEY,
  );

  window.dispatchEvent(
    new Event(AUTH_CHANGE_EVENT),
    );
}

export function isAuthenticated():
  boolean {
  return Boolean(getAccessToken());
}

export const AUTH_CHANGE_EVENT =
  'rental-auth-changed';