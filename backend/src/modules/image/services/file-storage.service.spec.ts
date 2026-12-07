import {
  BadRequestException,
  NotFoundException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';

import {
  mkdtemp,
  rm,
} from 'node:fs/promises';

import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  FileStorageService,
  MAX_IMAGE_SIZE,
} from './file-storage.service';

describe('FileStorageService', () => {
  let service: FileStorageService;
  let tempDirectory: string;

  const jpeg = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0,
  ]);

  const png = Buffer.from([
    0x89, 0x50, 0x4e, 0x47,
    0x0d, 0x0a, 0x1a, 0x0a,
  ]);

  const webp = Buffer.concat([
    Buffer.from('RIFF'),
    Buffer.alloc(4),
    Buffer.from('WEBP'),
  ]);

  beforeEach(async () => {
    tempDirectory = await mkdtemp(
      join(tmpdir(), 'rental-images-test-'),
    );

    const cwdSpy = jest
      .spyOn(process, 'cwd')
      .mockReturnValue(tempDirectory);

    try {
      service = new FileStorageService();
    } finally {
      cwdSpy.mockRestore();
    }
  });

  afterEach(async () => {
    await rm(tempDirectory, {
      recursive: true,
      force: true,
    });
  });

  describe('validateImageCount', () => {
    it.each([1, 5, 10])(
      'should accept %s images',
      (count) => {
        expect(() => {
          service.validateImageCount(count);
        }).not.toThrow();
      },
    );

    it.each([0, -1, 11, 1.5])(
      'should reject invalid count %s',
      (count) => {
        expect(() => {
          service.validateImageCount(count);
        }).toThrow(BadRequestException);
      },
    );
  });

  describe('validateImage', () => {
    it.each([
      {
        buffer: jpeg,
        mimetype: 'image/jpeg',
        extension: 'jpg',
      },
      {
        buffer: png,
        mimetype: 'image/png',
        extension: 'png',
      },
      {
        buffer: webp,
        mimetype: 'image/webp',
        extension: 'webp',
      },
    ])(
      'should accept $mimetype',
      ({ buffer, mimetype, extension }) => {
        expect(
          service.validateImage({
            buffer,
            mimetype,
          }),
        ).toEqual({
          extension,
          contentType: mimetype,
        });
      },
    );

    it('should reject an empty image', () => {
      expect(() => {
        service.validateImage({
          buffer: Buffer.alloc(0),
          mimetype: 'image/jpeg',
        });
      }).toThrow(BadRequestException);
    });

    it('should reject an oversized image', () => {
      expect(() => {
        service.validateImage({
          buffer: Buffer.alloc(
            MAX_IMAGE_SIZE + 1,
          ),
          mimetype: 'image/jpeg',
        });
      }).toThrow(PayloadTooLargeException);
    });

    it('should reject unsupported content', () => {
      expect(() => {
        service.validateImage({
          buffer: Buffer.from('invalid content'),
          mimetype: 'image/jpeg',
        });
      }).toThrow(
        UnsupportedMediaTypeException,
      );
    });

    it('should reject mismatched MIME type', () => {
      expect(() => {
        service.validateImage({
          buffer: png,
          mimetype: 'image/jpeg',
        });
      }).toThrow(
        UnsupportedMediaTypeException,
      );
    });
  });

  describe('file operations', () => {
    it('should save and read an image', async () => {
      const filePath =
        await service.saveImage({
          buffer: jpeg,
          mimetype: 'image/jpeg',
        });

      expect(filePath).toMatch(/\.jpg$/);

      await expect(
        service.readImage(filePath),
      ).resolves.toEqual({
        buffer: jpeg,
        contentType: 'image/jpeg',
      });
    });

    it('should generate unique file names', async () => {
      const file = {
        buffer: jpeg,
        mimetype: 'image/jpeg',
      };

      const first = await service.saveImage(file);
      const second = await service.saveImage(file);

      expect(first).not.toBe(second);
    });

    it('should remove a stored image', async () => {
      const filePath =
        await service.saveImage({
          buffer: jpeg,
          mimetype: 'image/jpeg',
        });

      await service.removeImage(filePath);

      await expect(
        service.readImage(filePath),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject unsafe file paths', async () => {
      await expect(
        service.readImage('../../.env'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject removing unsafe paths', async () => {
      await expect(
        service.removeImage('../../.env'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});