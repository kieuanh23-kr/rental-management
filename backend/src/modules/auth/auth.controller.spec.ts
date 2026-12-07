import {
  ConflictException,
  HttpStatus,
  RequestMethod,
  UnauthorizedException,
} from '@nestjs/common';

import {
  GUARDS_METADATA,
  HTTP_CODE_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
} from '@nestjs/common/constants';

import {
  AccountPurpose,
  AccountRole,
  AccountStatus,
} from '../../common/enums';

import {
  ROLES_KEY,
} from '../../common/decorators/roles.decorator';

import {
  RESPONSE_MESSAGE_KEY,
} from '../../common/decorators/response-message.decorator';

import {
  JwtAuthGuard,
} from '../../common/guards/jwt-auth.guard';

import {
  RolesGuard,
} from '../../common/guards/roles.guard';

import {
  AuthenticatedUser,
} from '../../common/interfaces/authenticated-user.interface';

import {
  RegisterDto,
  LoginDto,
  AdminLoginDto,
} from './dto';

import {
  RegisterResponse,
  LoginResponse,
} from './interfaces/auth-response.interface';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    adminLogin: jest.fn(),
    logout: jest.fn(),
  };

  const registerDto: RegisterDto = {
    fullName: 'Nguyen Van A',
    email: 'user@example.com',
    phone: '0912345678',
    password: 'Rental@123',
    confirmPassword: 'Rental@123',
    purpose: AccountPurpose.FIND_RENTAL,
  };

  const loginDto: LoginDto = {
    email: 'user@example.com',
    password: 'Rental@123',
  };

  const adminLoginDto: AdminLoginDto = {
    username: 'admin',
    password: 'Admin@123',
  };

  const registerResponse: RegisterResponse = {
    id: '2',
    role: AccountRole.USER,
    status: AccountStatus.ACTIVE,
    isEmailVerified: false,
  };

  const userLoginResponse: LoginResponse = {
    accessToken: 'mock-user-access-token',
    tokenType: 'Bearer',
    expiresIn: 86400,
    account: {
      id: '2',
      email: 'user@example.com',
      username: null,
      fullName: 'Nguyen Van A',
      purpose: AccountPurpose.FIND_RENTAL,
      role: AccountRole.USER,
      status: AccountStatus.ACTIVE,
      isEmailVerified: false,
    },
  };

  const adminLoginResponse: LoginResponse = {
    accessToken: 'mock-admin-access-token',
    tokenType: 'Bearer',
    expiresIn: 86400,
    account: {
      id: '1',
      email: null,
      username: 'admin',
      fullName: null,
      purpose: null,
      role: AccountRole.ADMIN,
      status: AccountStatus.ACTIVE,
      isEmailVerified: null,
    },
  };

  const authenticatedUser: AuthenticatedUser = {
    accountId: '2',
    sessionId: '101',
    role: AccountRole.USER,
  };

  const authenticatedAdmin: AuthenticatedUser = {
    accountId: '1',
    sessionId: '102',
    role: AccountRole.ADMIN,
  };

  beforeEach(() => {
    jest.resetAllMocks();

    mockAuthService.register.mockResolvedValue(
      registerResponse,
    );

    mockAuthService.login.mockResolvedValue(
      userLoginResponse,
    );

    mockAuthService.adminLogin.mockResolvedValue(
      adminLoginResponse,
    );

    mockAuthService.logout.mockResolvedValue(
      undefined,
    );

    controller = new AuthController(
      mockAuthService as unknown as AuthService,
    );
  });

  describe('Initialization', () => {
    it('AUTH-CTL-TC-001: should be defined', () => {
      expect(controller).toBeDefined();
    });
  });

  describe('Register', () => {
    it('AUTH-CTL-TC-002: delegates registration to AuthService', async () => {
      await controller.register(registerDto);

      expect(
        mockAuthService.register,
      ).toHaveBeenCalledWith(registerDto);

      expect(
        mockAuthService.register,
      ).toHaveBeenCalledTimes(1);
    });

    it('AUTH-CTL-TC-003: returns registration result', async () => {
      await expect(
        controller.register(registerDto),
      ).resolves.toEqual(registerResponse);
    });

    it('AUTH-CTL-TC-004: propagates registration conflict', async () => {
      const error = new ConflictException(
        'Email đã được sử dụng.',
      );

      mockAuthService.register.mockRejectedValue(
        error,
      );

      await expect(
        controller.register(registerDto),
      ).rejects.toBe(error);
    });
  });

  describe('User Login', () => {
    it('AUTH-CTL-TC-005: delegates user login to AuthService', async () => {
      await controller.login(loginDto);

      expect(
        mockAuthService.login,
      ).toHaveBeenCalledWith(loginDto);

      expect(
        mockAuthService.login,
      ).toHaveBeenCalledTimes(1);
    });

    it('AUTH-CTL-TC-006: returns user login result', async () => {
      await expect(
        controller.login(loginDto),
      ).resolves.toEqual(userLoginResponse);
    });

    it('AUTH-CTL-TC-007: propagates user login error', async () => {
      const error = new UnauthorizedException(
        'Email hoặc mật khẩu không chính xác.',
      );

      mockAuthService.login.mockRejectedValue(
        error,
      );

      await expect(
        controller.login(loginDto),
      ).rejects.toBe(error);
    });
  });

  describe('Admin Login', () => {
    it('AUTH-CTL-TC-008: delegates admin login to AuthService', async () => {
      await controller.adminLogin(adminLoginDto);

      expect(
        mockAuthService.adminLogin,
      ).toHaveBeenCalledWith(adminLoginDto);

      expect(
        mockAuthService.adminLogin,
      ).toHaveBeenCalledTimes(1);
    });

    it('AUTH-CTL-TC-009: returns admin login result', async () => {
      await expect(
        controller.adminLogin(adminLoginDto),
      ).resolves.toEqual(adminLoginResponse);
    });

    it('AUTH-CTL-TC-010: propagates admin login error', async () => {
      const error = new UnauthorizedException(
        'Tên đăng nhập hoặc mật khẩu không chính xác.',
      );

      mockAuthService.adminLogin.mockRejectedValue(
        error,
      );

      await expect(
        controller.adminLogin(adminLoginDto),
      ).rejects.toBe(error);
    });
  });

  describe('Logout', () => {
    it('AUTH-CTL-TC-011: delegates user logout to AuthService', async () => {
      await controller.logout(authenticatedUser);

      expect(
        mockAuthService.logout,
      ).toHaveBeenCalledWith(authenticatedUser);

      expect(
        mockAuthService.logout,
      ).toHaveBeenCalledTimes(1);
    });

    it('AUTH-CTL-TC-012: delegates admin logout to AuthService', async () => {
      await controller.logout(authenticatedAdmin);

      expect(
        mockAuthService.logout,
      ).toHaveBeenCalledWith(authenticatedAdmin);
    });

    it('AUTH-CTL-TC-013: returns no business data after logout', async () => {
      await expect(
        controller.logout(authenticatedUser),
      ).resolves.toBeUndefined();
    });

    it('AUTH-CTL-TC-014: propagates logout error', async () => {
      const error = new UnauthorizedException(
        'Phiên xác thực không hợp lệ hoặc đã hết hiệu lực.',
      );

      mockAuthService.logout.mockRejectedValue(
        error,
      );

      await expect(
        controller.logout(authenticatedUser),
      ).rejects.toBe(error);
    });
  });

  describe('Route Metadata', () => {
    it('AUTH-CTL-TC-015: uses auth controller prefix', () => {
      expect(
        Reflect.getMetadata(
          PATH_METADATA,
          AuthController,
        ),
      ).toBe('auth');
    });

    it('AUTH-CTL-TC-016: configures register route correctly', () => {
      const handler =
        AuthController.prototype.register;

      expect(
        Reflect.getMetadata(
          PATH_METADATA,
          handler,
        ),
      ).toBe('register');

      expect(
        Reflect.getMetadata(
          METHOD_METADATA,
          handler,
        ),
      ).toBe(RequestMethod.POST);

      expect(
        Reflect.getMetadata(
          HTTP_CODE_METADATA,
          handler,
        ),
      ).toBe(HttpStatus.CREATED);
    });

    it('AUTH-CTL-TC-017: configures user login route correctly', () => {
      const handler =
        AuthController.prototype.login;

      expect(
        Reflect.getMetadata(
          PATH_METADATA,
          handler,
        ),
      ).toBe('login');

      expect(
        Reflect.getMetadata(
          METHOD_METADATA,
          handler,
        ),
      ).toBe(RequestMethod.POST);

      expect(
        Reflect.getMetadata(
          HTTP_CODE_METADATA,
          handler,
        ),
      ).toBe(HttpStatus.OK);
    });

    it('AUTH-CTL-TC-018: configures admin login route correctly', () => {
      const handler =
        AuthController.prototype.adminLogin;

      expect(
        Reflect.getMetadata(
          PATH_METADATA,
          handler,
        ),
      ).toBe('admin/login');

      expect(
        Reflect.getMetadata(
          METHOD_METADATA,
          handler,
        ),
      ).toBe(RequestMethod.POST);

      expect(
        Reflect.getMetadata(
          HTTP_CODE_METADATA,
          handler,
        ),
      ).toBe(HttpStatus.OK);
    });

    it('AUTH-CTL-TC-019: configures logout route correctly', () => {
      const handler =
        AuthController.prototype.logout;

      expect(
        Reflect.getMetadata(
          PATH_METADATA,
          handler,
        ),
      ).toBe('logout');

      expect(
        Reflect.getMetadata(
          METHOD_METADATA,
          handler,
        ),
      ).toBe(RequestMethod.POST);

      expect(
        Reflect.getMetadata(
          HTTP_CODE_METADATA,
          handler,
        ),
      ).toBe(HttpStatus.OK);
    });
  });

  describe('Security Metadata', () => {
    it('AUTH-CTL-TC-020: register has no authentication guard', () => {
      expect(
        Reflect.getMetadata(
          GUARDS_METADATA,
          AuthController.prototype.register,
        ),
      ).toBeUndefined();
    });

    it('AUTH-CTL-TC-021: user login has no authentication guard', () => {
      expect(
        Reflect.getMetadata(
          GUARDS_METADATA,
          AuthController.prototype.login,
        ),
      ).toBeUndefined();
    });

    it('AUTH-CTL-TC-022: admin login has no authentication guard', () => {
      expect(
        Reflect.getMetadata(
          GUARDS_METADATA,
          AuthController.prototype.adminLogin,
        ),
      ).toBeUndefined();
    });

    it('AUTH-CTL-TC-023: logout applies guards in correct order', () => {
      expect(
        Reflect.getMetadata(
          GUARDS_METADATA,
          AuthController.prototype.logout,
        ),
      ).toEqual([
        JwtAuthGuard,
        RolesGuard,
      ]);
    });

    it('AUTH-CTL-TC-024: logout allows USER and ADMIN roles', () => {
      expect(
        Reflect.getMetadata(
          ROLES_KEY,
          AuthController.prototype.logout,
        ),
      ).toEqual([
        AccountRole.USER,
        AccountRole.ADMIN,
      ]);
    });

    it('AUTH-CTL-TC-025: controller has no class-level guard', () => {
      expect(
        Reflect.getMetadata(
          GUARDS_METADATA,
          AuthController,
        ),
      ).toBeUndefined();
    });
  });

  describe('Response Message Metadata', () => {
    it('AUTH-CTL-TC-026: defines registration response message', () => {
      expect(
        Reflect.getMetadata(
          RESPONSE_MESSAGE_KEY,
          AuthController.prototype.register,
        ),
      ).toBe(
        'Đăng ký tài khoản thành công.',
      );
    });

    it('AUTH-CTL-TC-027: defines user login response message', () => {
      expect(
        Reflect.getMetadata(
          RESPONSE_MESSAGE_KEY,
          AuthController.prototype.login,
        ),
      ).toBe(
        'Đăng nhập thành công.',
      );
    });

    it('AUTH-CTL-TC-028: defines admin login response message', () => {
      expect(
        Reflect.getMetadata(
          RESPONSE_MESSAGE_KEY,
          AuthController.prototype.adminLogin,
        ),
      ).toBe(
        'Đăng nhập thành công.',
      );
    });

    it('AUTH-CTL-TC-029: defines logout response message', () => {
      expect(
        Reflect.getMetadata(
          RESPONSE_MESSAGE_KEY,
          AuthController.prototype.logout,
        ),
      ).toBe(
        'Đăng xuất thành công.',
      );
    });
  });
});