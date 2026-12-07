import {
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

import { AccountRole } from '../enums';

import {
  AuthenticatedUser,
} from '../interfaces/authenticated-user.interface';

import {
  CurrentUser,
  extractCurrentUser,
} from './current-user.decorator';

describe('CurrentUser Decorator', () => {
  const mockUser: AuthenticatedUser = {
    accountId: '2',
    sessionId: '101',
    role: AccountRole.USER,
  };

  const createContext = (
    user?: AuthenticatedUser,
  ): ExecutionContext => {
    return {
      switchToHttp: jest.fn()
        .mockReturnValue({
          getRequest: jest.fn()
            .mockReturnValue({
              user,
            }),
        }),
    } as unknown as ExecutionContext;
  };

  it('CUR-USER-TC-001: defines the decorator', () => {
    expect(CurrentUser).toBeDefined();
    expect(typeof CurrentUser).toBe('function');
  });

  it('CUR-USER-TC-002: returns the authenticated user', () => {
    const context = createContext(mockUser);

    expect(
      extractCurrentUser(
        undefined,
        context,
      ),
    ).toEqual(mockUser);
  });

  it('CUR-USER-TC-003: returns account ID', () => {
    const context = createContext(mockUser);

    expect(
      extractCurrentUser(
        'accountId',
        context,
      ),
    ).toBe('2');
  });

  it('CUR-USER-TC-004: returns session ID', () => {
    const context = createContext(mockUser);

    expect(
      extractCurrentUser(
        'sessionId',
        context,
      ),
    ).toBe('101');
  });

  it('CUR-USER-TC-005: returns account role', () => {
    const context = createContext(mockUser);

    expect(
      extractCurrentUser(
        'role',
        context,
      ),
    ).toBe(AccountRole.USER);
  });

  it('CUR-USER-TC-006: supports ADMIN account', () => {
    const admin: AuthenticatedUser = {
      accountId: '1',
      sessionId: '102',
      role: AccountRole.ADMIN,
    };

    const context = createContext(admin);

    expect(
      extractCurrentUser(
        undefined,
        context,
      ),
    ).toEqual(admin);

    expect(
      extractCurrentUser(
        'role',
        context,
      ),
    ).toBe(AccountRole.ADMIN);
  });

  it('CUR-USER-TC-007: rejects missing authenticated user', () => {
    const context = createContext();

    expect(
      () => extractCurrentUser(
        undefined,
        context,
      ),
    ).toThrow(UnauthorizedException);
  });

  it('CUR-USER-TC-008: rejects property access without authentication', () => {
    const context = createContext();

    expect(
      () => extractCurrentUser(
        'accountId',
        context,
      ),
    ).toThrow(UnauthorizedException);
  });
});