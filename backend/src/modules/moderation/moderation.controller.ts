import {
  Controller,
  UseGuards,
  UnauthorizedException,
  Get,
  Query,
  Param,
  Post,
Body,
HttpCode,
HttpStatus,
} from '@nestjs/common';

import { ModerationService } from './moderation.service';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

import { AccountRole } from '../../common/enums';

import { CurrentUser } from '../../common/decorators/current-user.decorator';

import { ResponseMessage } from '../../common/decorators/response-message.decorator';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';

import {
  AdminPostQueryDto,
  PendingPostQueryDto,
  ApprovePostDto,
  RejectPostDto,
  RestrictPostDto,
  BulkReviewDto,
} from './dto';

import { PostIdParamDto,
     PostHistoryQueryDto,
 } from '../post/dto';

@Controller('admin/posts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.ADMIN)
export class ModerationController {
  constructor(
    private readonly moderationService: ModerationService,
  ) {}

  private getAdminId(user: {
    accountId?: string;
    id?: string;
  }): string {
    const adminId = user?.accountId ?? user?.id;

    if (!adminId) {
      throw new UnauthorizedException(
        'Thông tin xác thực không hợp lệ.',
      );
    }

    return adminId;
  }

    @Get()
    @ResponseMessage(
    'Lấy danh sách quản lý bài đăng thành công.',
    )
    async getAdminPosts(
    @CurrentUser()
    user: {
        accountId?: string;
        id?: string;
    },

    @Query()
    query: AdminPostQueryDto,
    ) {
    return this.moderationService.getAdminPosts(
        this.getAdminId(user),
        query,
    );
    }

    @Get('pending')
    @ResponseMessage(
    'Lấy danh sách bài đăng chờ kiểm duyệt thành công.',
    )
    async getPendingPosts(
    @CurrentUser()
    user: {
        accountId?: string;
        id?: string;
    },

    @Query()
    query: PendingPostQueryDto,
    ) {
    return this.moderationService.getPendingPosts(
        this.getAdminId(user),
        query,
    );
    }

    @Get(':id')
    @ResponseMessage(
    'Lấy thông tin chi tiết bài đăng thành công.',
    )
    getAdminPostDetail(
    @CurrentUser()
    user: AuthenticatedUser,

    @Param()
    params: PostIdParamDto,
    ) {
    return this.moderationService.getAdminPostDetail(
        this.getAdminId(user),
        params.id,
    );
    }

    @Post('bulk-review')
    @HttpCode(HttpStatus.OK)
    @ResponseMessage('Hoàn thành xử lý kiểm duyệt hàng loạt.')
    async bulkReview(
      @CurrentUser() user: AuthenticatedUser,
      @Body() dto: BulkReviewDto,
    ) {
      return this.moderationService.bulkReview(
        this.getAdminId(user),
        dto,
      );
    }

    @Get(':id/moderation-history')
    @ResponseMessage(
    'Lấy lịch sử kiểm duyệt bài đăng thành công.',
    )
    getAdminPostModerationHistory(
    @CurrentUser()
    user: AuthenticatedUser,

    @Param()
    params: PostIdParamDto,

    @Query()
    query: PostHistoryQueryDto,
    ) {
    return this.moderationService
        .getAdminPostModerationHistory(
        this.getAdminId(user),
        params.id,
        query,
        );
    }

    @Post(':id/approve')
    @HttpCode(HttpStatus.OK)
    @ResponseMessage(
    'Phê duyệt bài đăng thành công.',
    )
    approvePost(
    @CurrentUser()
    user: AuthenticatedUser,

    @Param()
    params: PostIdParamDto,

    @Body()
    dto: ApprovePostDto,
    ) {
    return this.moderationService.approvePost(
        this.getAdminId(user),
        params.id,
        dto,
    );
    }

    @Post(':id/reject')
    @HttpCode(HttpStatus.OK)
    @ResponseMessage(
    'Từ chối bài đăng thành công.',
    )
    rejectPost(
    @CurrentUser()
    user: AuthenticatedUser,

    @Param()
    params: PostIdParamDto,

    @Body()
    dto: RejectPostDto,
    ) {
    return this.moderationService.rejectPost(
        this.getAdminId(user),
        params.id,
        dto,
    );
    }

    @Post(':id/restrict')
    @HttpCode(HttpStatus.OK)
    @ResponseMessage('Hạn chế bài đăng thành công.')
    async restrictPost(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: PostIdParamDto,
    @Body() dto: RestrictPostDto,
    ) {
    return this.moderationService.restrictPost(
        this.getAdminId(user),
        params.id,
        dto,
    );
    }
}