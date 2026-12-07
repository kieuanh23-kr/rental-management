import {
  Injectable,
  BadRequestException,
  NotFoundException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';

import {
  mkdir,
  writeFile,
  readFile,
  rm,
} from 'node:fs/promises';

import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

export const MAX_POST_IMAGES = 10;

export const MAX_IMAGE_SIZE =
  5 * 1024 * 1024;

export interface UploadedPostImage {
  buffer: Buffer;
  mimetype: string;
}

export interface StoredImageData {
  buffer: Buffer;
  contentType: string;
}

type SupportedImageType = {
  extension: 'jpg' | 'png' | 'webp';
  contentType: string;
};

@Injectable()
export class FileStorageService {
  private readonly uploadDirectory = resolve(
    process.cwd(),
    'uploads',
    'posts',
  );

  // ====================================================
  // 1. Kiểm tra tổng số lượng ảnh
  // ====================================================

  validateImageCount(count: number): void {
    if (
      !Number.isInteger(count) ||
      count < 1 ||
      count > MAX_POST_IMAGES
    ) {
      throw new BadRequestException(
        'Mỗi bài đăng phải có từ 1 đến 10 hình ảnh.',
      );
    }
  }

  // ====================================================
  // 2. Nhận diện định dạng ảnh từ nội dung tệp
  // ====================================================

  private detectImageType(
    buffer: Buffer,
  ): SupportedImageType | null {
    // JPEG: FF D8 FF
    if (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return {
        extension: 'jpg',
        contentType: 'image/jpeg',
      };
    }

    // PNG signature
    const pngSignature = Buffer.from([
      0x89,
      0x50,
      0x4e,
      0x47,
      0x0d,
      0x0a,
      0x1a,
      0x0a,
    ]);

    if (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(pngSignature)
    ) {
      return {
        extension: 'png',
        contentType: 'image/png',
      };
    }

    // WEBP: RIFF ... WEBP
    if (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    ) {
      return {
        extension: 'webp',
        contentType: 'image/webp',
      };
    }

    return null;
  }

  // ====================================================
  // 3. Kiểm tra hình ảnh tải lên
  // ====================================================

  validateImage(
    file: UploadedPostImage,
  ): SupportedImageType {
    if (
      !file ||
      !Buffer.isBuffer(file.buffer) ||
      file.buffer.length === 0
    ) {
      throw new BadRequestException(
        'Tệp hình ảnh không hợp lệ hoặc không có dữ liệu.',
      );
    }

    if (file.buffer.length > MAX_IMAGE_SIZE) {
      throw new PayloadTooLargeException(
        'Dung lượng mỗi hình ảnh không được vượt quá 5 MB.',
      );
    }

    const imageType =
      this.detectImageType(file.buffer);

    if (
      !imageType ||
      file.mimetype !== imageType.contentType
    ) {
      throw new UnsupportedMediaTypeException(
        'Chỉ hỗ trợ hình ảnh JPG, JPEG, PNG và WEBP hợp lệ.',
      );
    }

    return imageType;
  }

  // ====================================================
  // 4. Lưu một tệp hình ảnh
  // ====================================================

  async saveImage(
    file: UploadedPostImage,
  ): Promise<string> {
    const imageType = this.validateImage(file);

    await mkdir(this.uploadDirectory, {
      recursive: true,
    });

    const fileName =
      `${randomUUID()}.${imageType.extension}`;

    const absolutePath = resolve(
      this.uploadDirectory,
      fileName,
    );

    await writeFile(
      absolutePath,
      file.buffer,
      {
        flag: 'wx',
      },
    );

    return fileName;
  }

  // ====================================================
  // 5. Kiểm tra đường dẫn tệp được lưu trữ
  // ====================================================

  private resolveStoredPath(
    filePath: string,
  ): string {
    const validFileName =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

    if (!validFileName.test(filePath)) {
      throw new NotFoundException(
        'Không tìm thấy hình ảnh.',
      );
    }

    return resolve(
      this.uploadDirectory,
      filePath,
    );
  }

  // ====================================================
  // 6. Đọc tệp hình ảnh
  // ====================================================

  async readImage(
    filePath: string,
  ): Promise<StoredImageData> {
    const absolutePath =
      this.resolveStoredPath(filePath);

    let buffer: Buffer;

    try {
      buffer = await readFile(absolutePath);
    } catch (error) {
      if (
        (error as NodeJS.ErrnoException).code ===
        'ENOENT'
      ) {
        throw new NotFoundException(
          'Không tìm thấy hình ảnh.',
        );
      }

      throw error;
    }

    const imageType =
      this.detectImageType(buffer);

    if (
      !imageType ||
      buffer.length > MAX_IMAGE_SIZE ||
      !filePath.endsWith(`.${imageType.extension}`)
    ) {
      throw new NotFoundException(
        'Hình ảnh không còn khả dụng.',
      );
    }

    return {
      buffer,
      contentType: imageType.contentType,
    };
  }

  // ====================================================
  // 7. Xóa tệp vật lý
  // Chỉ sử dụng khi nghiệp vụ cho phép
  // ====================================================

  async removeImage(
    filePath: string,
  ): Promise<void> {
    const absolutePath =
      this.resolveStoredPath(filePath);

    await rm(absolutePath, {
      force: true,
    });
  }
}