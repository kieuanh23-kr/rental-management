import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';

import { AccountRole } from '../../common/enums';

import {
  ResponseMessage,
} from '../../common/decorators/response-message.decorator';

import {
  CurrentUser,
} from '../../common/decorators/current-user.decorator';

import {
  Roles,
} from '../../common/decorators/roles.decorator';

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

import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  // Đăng ký tài khoản User.
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Đăng ký tài khoản thành công.')
  async register(
    @Body() dto: RegisterDto,
  ): Promise<RegisterResponse> {
    return this.authService.register(dto);
  }

  // Đăng nhập User.
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Đăng nhập thành công.')
  async login(
    @Body() dto: LoginDto,
  ): Promise<LoginResponse> {
    return this.authService.login(dto);
  }

  // Đăng nhập Admin.
  @Post('admin/login')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Đăng nhập thành công.')
  async adminLogin(
    @Body() dto: AdminLoginDto,
  ): Promise<LoginResponse> {
    return this.authService.adminLogin(dto);
  }

  // Đăng xuất User hoặc Admin.
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.USER, AccountRole.ADMIN)
  @ResponseMessage('Đăng xuất thành công.')
  async logout(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.authService.logout(user);
  }
}