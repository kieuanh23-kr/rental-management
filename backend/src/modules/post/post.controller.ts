import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  Get,
  Param,
  Query,
  Patch,
  Delete,
} from '@nestjs/common';

import {
  FilesInterceptor,
} from '@nestjs/platform-express';

import { AccountRole } from '../../common/enums';

import {
  JwtAuthGuard,
} from '../../common/guards/jwt-auth.guard';

import {
  RolesGuard,
} from '../../common/guards/roles.guard';

import {
  Roles,
} from '../../common/decorators/roles.decorator';

import {
  CurrentUser,
} from '../../common/decorators/current-user.decorator';

import {
  ResponseMessage,
} from '../../common/decorators/response-message.decorator';

import {
  MAX_POST_IMAGES,
  MAX_IMAGE_SIZE,
  UploadedPostImage,
} from '../image/services/file-storage.service';

import { 
  CreatePostDto,
  PostQueryDto,
  PostIdParamDto,
  PostHistoryQueryDto,
  UpdatePostDto,
  UpdateVisibilityDto,
  UpdateRentalStatusDto,
 } from './dto';
import { PostService } from './post.service';

@Controller('me/posts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.USER)
export class PostController {
  constructor(
    private readonly postService: PostService,
  ) {}

  // ==================================================
  // API-POST-001: Create post
  // ==================================================

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage(
    'Tạo bài đăng thành công. Bài đăng đang chờ kiểm duyệt.',
  )
  @UseInterceptors(
    FilesInterceptor('images', MAX_POST_IMAGES, {
      limits: {
        files: MAX_POST_IMAGES,
        fileSize: MAX_IMAGE_SIZE,
        fields: 30,
        fieldSize: 64 * 1024,
      },
    }),
  )
  async createPost(
    @CurrentUser()
    user: {
      accountId?: string;
      id?: string;
    },

    @Body()
    dto: CreatePostDto,

    @UploadedFiles()
    files: UploadedPostImage[],
  ) {
    const ownerId =
      user?.accountId ?? user?.id;

    if (!ownerId) {
      throw new UnauthorizedException(
        'Không xác định được tài khoản đăng nhập.',
      );
    }

    return this.postService.createPost(
      ownerId,
      dto,
      files ?? [],
    );
  }

  // ==================================================
  // API-POST-002: Get personal posts
  // ==================================================

  @Get()
  @ResponseMessage(
    'Lấy danh sách bài đăng thành công.',
  )
  async getMyPosts(
    @CurrentUser()
    user: {
      accountId?: string;
      id?: string;
    },

    @Query()
    query: PostQueryDto,
  ) {
    const ownerId = this.getOwnerId(user);

    return this.postService.getMyPosts(
      ownerId,
      query,
    );
  }

  // ==================================================
  // API-POST-003: Get personal post detail
  // ==================================================

  @Get(':id')
  @ResponseMessage(
    'Lấy chi tiết bài đăng thành công.',
  )
  async getMyPostDetail(
    @CurrentUser()
    user: {
      accountId?: string;
      id?: string;
    },

    @Param()
    params: PostIdParamDto,
  ) {
    const ownerId = this.getOwnerId(user);

    return this.postService.getMyPostDetail(
      ownerId,
      params.id,
    );
  }

  // ==================================================
  // API-MOD-007: Get personal moderation history
  // ==================================================

  @Get(':id/moderation-history')
  @ResponseMessage(
    'Lấy lịch sử kiểm duyệt thành công.',
  )
  async getMyPostModerationHistory(
    @CurrentUser()
    user: {
      accountId?: string;
      id?: string;
    },

    @Param()
    params: PostIdParamDto,

    @Query()
    query: PostHistoryQueryDto,
  ) {
    const ownerId = this.getOwnerId(user);

    return this.postService
      .getMyPostModerationHistory(
        ownerId,
        params.id,
        query,
      );
  }

  private getOwnerId(user: {
    accountId?: string;
    id?: string;
  }): string {
    const ownerId =
      user?.accountId ?? user?.id;

    if (!ownerId) {
      throw new UnauthorizedException(
        'Không xác định được tài khoản đăng nhập.',
      );
    }

    return ownerId;
  }

  // ==================================================
  // API-POST-004: Update personal post
  // ==================================================

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(
    'Cập nhật bài đăng thành công.',
  )
  @UseInterceptors(
    FilesInterceptor(
      'images',
      MAX_POST_IMAGES,
      {
        limits: {
          files: MAX_POST_IMAGES,
          fileSize: MAX_IMAGE_SIZE,
          fields: 30,
          fieldSize: 64 * 1024,
        },
      },
    ),
  )
  async updatePost(
    @CurrentUser()
    user: {
      accountId?: string;
      id?: string;
    },

    @Param()
    params: PostIdParamDto,

    @Body()
    dto: UpdatePostDto,

    @UploadedFiles()
    files: UploadedPostImage[],
  ) {
    const ownerId =
      this.getOwnerId(user);

    return this.postService.updatePost(
      ownerId,
      params.id,
      dto,
      files ?? [],
    );
  }

  // ==================================================
  // API-POST-005: Update post visibility
  // ==================================================

  @Patch(':id/visibility')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(
    'Cập nhật trạng thái hiển thị bài đăng thành công.',
  )
  async updateVisibility(
    @CurrentUser()
    user: {
      accountId?: string;
      id?: string;
    },

    @Param()
    params: PostIdParamDto,

    @Body()
    dto: UpdateVisibilityDto,
  ) {
    const ownerId =
      this.getOwnerId(user);

    return this.postService.updateVisibility(
      ownerId,
      params.id,
      dto.visibilityStatus,
    );
  }

  // ==================================================
  // API-POST-006: Update rental status
  // ==================================================

  @Patch(':id/rental-status')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(
    'Cập nhật tình trạng cho thuê thành công.',
  )
  async updateRentalStatus(
    @CurrentUser()
    user: {
      accountId?: string;
      id?: string;
    },

    @Param()
    params: PostIdParamDto,

    @Body()
    dto: UpdateRentalStatusDto,
  ) {
    const ownerId =
      this.getOwnerId(user);

    return this.postService.updateRentalStatus(
      ownerId,
      params.id,
      dto.rentalStatus,
    );
  }

  // ==================================================
  // API-POST-007: Soft delete post
  // ==================================================

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(
    'Xóa bài đăng thành công.',
  )
  async deletePost(
    @CurrentUser()
    user: {
      accountId?: string;
      id?: string;
    },

    @Param()
    params: PostIdParamDto,
  ) {
      const ownerId =
        this.getOwnerId(user);

      return this.postService.deletePost(
        ownerId,
        params.id,
      );
  }

  // ==================================================
  // API-POST-008: Resubmit post
  // ==================================================

  @Post(':id/resubmit')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(
    'Gửi kiểm duyệt lại bài đăng thành công.',
  )
  async resubmitPost(
    @CurrentUser()
    user: {
      accountId?: string;
      id?: string;
    },

    @Param()
    params: PostIdParamDto,
  ) {
    return this.postService.resubmitPost(
      this.getOwnerId(user),
      params.id,
    );
  }


}