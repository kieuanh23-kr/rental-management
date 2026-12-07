import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PostImage } from '../../entities';

import { AccountRole } from '../../common/enums';

import {
  isPostPubliclyVisible,
} from '../../common/utils/post-state.util';

import {
  FileStorageService,
  StoredImageData,
} from './services/file-storage.service';

export interface ImageViewer {
  accountId: string;
  role: AccountRole;
}

@Injectable()
export class ImageService {
  constructor(
    @InjectRepository(PostImage)
    private readonly postImageRepository:
      Repository<PostImage>,

    private readonly fileStorageService:
      FileStorageService,
  ) {}

  async getImage(
    imageId: string,
    viewer?: ImageViewer,
  ): Promise<StoredImageData> {
    if (!this.isValidId(imageId)) {
      throw new BadRequestException(
        'Mã hình ảnh không hợp lệ.',
      );
    }

    const image =
      await this.postImageRepository.findOne({
        where: {
          id: imageId,
        },
        relations: {
          post: {
            owner: true,
          },
        },
      });

    if (!image || !image.post) {
      throw new NotFoundException(
        'Không tìm thấy hình ảnh.',
      );
    }

    const post = image.post;

    // Admin được truy cập ảnh phục vụ quản trị
    if (viewer?.role === AccountRole.ADMIN) {
      return this.fileStorageService.readImage(
        image.filePath,
      );
    }

    // Guest và User không được xem ảnh bài đã xóa
    if (post.isDeleted) {
      throw new NotFoundException(
        'Không tìm thấy hình ảnh.',
      );
    }

    // User sở hữu được xem ảnh bài đăng của mình
    if (
      viewer?.role === AccountRole.USER &&
      viewer.accountId === post.ownerId
    ) {
      return this.fileStorageService.readImage(
        image.filePath,
      );
    }

    // Guest hoặc User khác chỉ được xem ảnh
    // nếu bài đăng đủ điều kiện công khai
    if (
      !post.owner ||
      !isPostPubliclyVisible(
        post,
        post.owner.status,
      )
    ) {
      throw new NotFoundException(
        'Không tìm thấy hình ảnh.',
      );
    }

    return this.fileStorageService.readImage(
      image.filePath,
    );
  }

  private isValidId(value: string): boolean {
    const maxBigInt = '9223372036854775807';

    if (!/^[1-9][0-9]{0,18}$/.test(value)) {
      return false;
    }

    return (
      value.length < maxBigInt.length ||
      value <= maxBigInt
    );
  }
}