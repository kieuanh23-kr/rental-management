import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import { AccountRole } from '../enums';

import {
  Roles,
  ROLES_KEY,
} from '../decorators/roles.decorator';

import {
  AuthenticatedRequest,
  AuthenticatedUser,
} from '../interfaces/authenticated-user.interface';

import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;

  const mockReflector = {
    getAllAndOverride: jest.fn(),
  };

  const createUser = (
    role: AccountRole = AccountRole.USER,
  ): AuthenticatedUser => ({
    accountId: '2',
    sessionId: '101',
    role,
  });

  const createContext = (
    user?: AuthenticatedUser,
  ) => {
    const request = {
      user,
    } as AuthenticatedRequest;

    const handler = jest.fn();

    class TestController {}

    const context = {
      getHandler: jest.fn()
        .mockReturnValue(handler),

      getClass: jest.fn()
        .mockReturnValue(TestController),

      switchToHttp: jest.fn()
        .mockReturnValue({
          getRequest: jest.fn()
            .mockReturnValue(request),
        }),
    } as unknown as ExecutionContext;

    return {
      context,
      request,
      handler,
      controller: TestController,
    };
  };

  beforeEach(() => {
    jest.resetAllMocks();

    guard = new RolesGuard(
      mockReflector as unknown as Reflector,
    );
  });

  it('ROLE-GRD-TC-001: initializes the guard', () => {
    expect(guard).toBeDefined();
  });

  it('ROLE-GRD-TC-002: allows access when no roles are declared', () => {
    mockReflector.getAllAndOverride
      .mockReturnValue(undefined);

    const { context } = createContext();

    expect(
      guard.canActivate(context),
    ).toBe(true);
  });

  it('ROLE-GRD-TC-003: allows USER to access USER endpoint', () => {
    mockReflector.getAllAndOverride
      .mockReturnValue([
        AccountRole.USER,
      ]);

    const { context } = createContext(
      createUser(AccountRole.USER),
    );

    expect(
      guard.canActivate(context),
    ).toBe(true);
  });

  it('ROLE-GRD-TC-004: allows ADMIN to access ADMIN endpoint', () => {
    mockReflector.getAllAndOverride
      .mockReturnValue([
        AccountRole.ADMIN,
      ]);

    const { context } = createContext(
      createUser(AccountRole.ADMIN),
    );

    expect(
      guard.canActivate(context),
    ).toBe(true);
  });

  it('ROLE-GRD-TC-005: rejects USER accessing ADMIN endpoint', () => {
    mockReflector.getAllAndOverride
      .mockReturnValue([
        AccountRole.ADMIN,
      ]);

    const { context } = createContext(
      createUser(AccountRole.USER),
    );

    expect(
      () => guard.canActivate(context),
    ).toThrow(ForbiddenException);
  });

  it('ROLE-GRD-TC-006: rejects ADMIN accessing USER endpoint', () => {
    mockReflector.getAllAndOverride
      .mockReturnValue([
        AccountRole.USER,
      ]);

    const { context } = createContext(
      createUser(AccountRole.ADMIN),
    );

    expect(
      () => guard.canActivate(context),
    ).toThrow(ForbiddenException);
  });

  it('ROLE-GRD-TC-007: allows USER when both roles are permitted', () => {
    mockReflector.getAllAndOverride
      .mockReturnValue([
        AccountRole.USER,
        AccountRole.ADMIN,
      ]);

    const { context } = createContext(
      createUser(AccountRole.USER),
    );

    expect(
      guard.canActivate(context),
    ).toBe(true);
  });

  it('ROLE-GRD-TC-008: allows ADMIN when both roles are permitted', () => {
    mockReflector.getAllAndOverride
      .mockReturnValue([
        AccountRole.USER,
        AccountRole.ADMIN,
      ]);

    const { context } = createContext(
      createUser(AccountRole.ADMIN),
    );

    expect(
      guard.canActivate(context),
    ).toBe(true);
  });

  it('ROLE-GRD-TC-009: rejects unauthenticated request', () => {
    mockReflector.getAllAndOverride
      .mockReturnValue([
        AccountRole.USER,
      ]);

    const { context } = createContext();

    expect(
      () => guard.canActivate(context),
    ).toThrow(UnauthorizedException);
  });

  it('ROLE-GRD-TC-010: reads handler metadata before controller metadata', () => {
    mockReflector.getAllAndOverride
      .mockReturnValue(undefined);

    const {
      context,
      handler,
      controller,
    } = createContext();

    guard.canActivate(context);

    expect(
      mockReflector.getAllAndOverride,
    ).toHaveBeenCalledWith(
      ROLES_KEY,
      [
        handler,
        controller,
      ],
    );
  });

  it('ROLE-GRD-TC-011: rejects an empty allowed-role list', () => {
    mockReflector.getAllAndOverride
      .mockReturnValue([]);

    const { context } = createContext(
      createUser(AccountRole.USER),
    );

    expect(
      () => guard.canActivate(context),
    ).toThrow(ForbiddenException);
  });

  it('ROLE-GRD-TC-012: does not modify authenticated user', () => {
    mockReflector.getAllAndOverride
      .mockReturnValue([
        AccountRole.USER,
      ]);

    const user = createUser();

    const { context, request } =
      createContext(user);

    guard.canActivate(context);

    expect(request.user).toEqual({
      accountId: '2',
      sessionId: '101',
      role: AccountRole.USER,
    });

    expect(request.user).toBe(user);
  });

  it('ROLE-GRD-TC-013: prioritizes method-level roles', () => {
    @Roles(AccountRole.ADMIN)
    class TestController {
      @Roles(AccountRole.USER)
      testMethod() {}
    }

    const request = {
      user: createUser(AccountRole.USER),
    };

    const context = {
      getHandler: () =>
        TestController.prototype.testMethod,

      getClass: () => TestController,

      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;

    const realGuard = new RolesGuard(
      new Reflector(),
    );

    expect(
      realGuard.canActivate(context),
    ).toBe(true);
  });

  it('ROLE-GRD-TC-014: falls back to controller-level roles', () => {
    @Roles(AccountRole.ADMIN)
    class TestController {
      testMethod() {}
    }

    const request = {
      user: createUser(AccountRole.USER),
    };

    const context = {
      getHandler: () =>
        TestController.prototype.testMethod,

      getClass: () => TestController,

      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;

    const realGuard = new RolesGuard(
      new Reflector(),
    );

    expect(
      () => realGuard.canActivate(context),
    ).toThrow(ForbiddenException);
  });
});