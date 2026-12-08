import 'reflect-metadata';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  ApprovePostDto,
  RejectPostDto,
  RestrictPostDto,
  BulkReviewDto,
} from './index';

describe('Moderation DTO', () => {
  const validVersion = {
    contentVersion: '1',
    restrictionVersion: '0',
    submissionId: '10',
  };

  const validRestrictVersion = {
    contentVersion: '1',
    restrictionVersion: '0',
  };

  describe('ApprovePostDto', () => {
    it('should accept approval without note', async () => {
      const dto = plainToInstance(
        ApprovePostDto,
        validVersion,
      );

      expect(await validate(dto)).toHaveLength(0);
    });

    it('should trim approval note', async () => {
      const dto = plainToInstance(
        ApprovePostDto,
        {
          ...validVersion,
          note: '  Valid post  ',
        },
      );

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.note).toBe('Valid post');
    });

    it('should reject note longer than 1000 characters', async () => {
      const dto = plainToInstance(
        ApprovePostDto,
        {
          ...validVersion,
          note: 'a'.repeat(1001),
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });

    it.each(['0', '-1', '1.5', 'abc'])(
      'should reject invalid content version %s',
      async (contentVersion) => {
        const dto = plainToInstance(
          ApprovePostDto,
          {
            ...validVersion,
            contentVersion,
          },
        );

        expect(
          (await validate(dto)).length,
        ).toBeGreaterThan(0);
      },
    );

    it('should accept zero restriction version', async () => {
      const dto = plainToInstance(
        ApprovePostDto,
        validVersion,
      );

      expect(await validate(dto)).toHaveLength(0);
    });

    it('should reject missing submission ID', async () => {
      const dto = plainToInstance(
        ApprovePostDto,
        {
          contentVersion: '1',
          restrictionVersion: '0',
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });

    it('should reject a negative restriction version', async () => {
      const dto = plainToInstance(
        ApprovePostDto,
        {
          ...validVersion,
          restrictionVersion: '-1',
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });
  });

  describe('RejectPostDto', () => {
    it('should accept a valid reason', async () => {
      const dto = plainToInstance(
        RejectPostDto,
        {
          ...validVersion,
          reason: 'Invalid post content',
        },
      );

      expect(await validate(dto)).toHaveLength(0);
    });

    it.each(['', '   ', undefined])(
      'should reject an empty reason',
      async (reason) => {
        const dto = plainToInstance(
          RejectPostDto,
          {
            ...validVersion,
            reason,
          },
        );

        expect(
          (await validate(dto)).length,
        ).toBeGreaterThan(0);
      },
    );

    it('should reject a reason longer than 1000 characters', async () => {
      const dto = plainToInstance(
        RejectPostDto,
        {
          ...validVersion,
          reason: 'a'.repeat(1001),
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });
  });

  describe('RestrictPostDto', () => {
    it('should accept restriction without submission ID', async () => {
      const dto = plainToInstance(
        RestrictPostDto,
        {
          ...validRestrictVersion,
          reason: 'Violation of post rules',
        },
      );

      expect(await validate(dto)).toHaveLength(0);
    });

    it('should reject an empty reason', async () => {
      const dto = plainToInstance(
        RestrictPostDto,
        {
          ...validRestrictVersion,
          reason: '   ',
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });
  });

  describe('BulkReviewDto', () => {
    const validItem = {
      postId: '1',
      ...validVersion,
    };

    it('should accept bulk approval', async () => {
      const dto = plainToInstance(
        BulkReviewDto,
        {
          action: 'APPROVE',
          items: [validItem],
        },
      );

      expect(await validate(dto)).toHaveLength(0);
    });

    it('should accept bulk rejection with reason', async () => {
      const dto = plainToInstance(
        BulkReviewDto,
        {
          action: 'REJECT',
          items: [validItem],
          reason: 'Invalid post content',
        },
      );

      expect(await validate(dto)).toHaveLength(0);
    });

    it('should reject bulk rejection without reason', async () => {
      const dto = plainToInstance(
        BulkReviewDto,
        {
          action: 'REJECT',
          items: [validItem],
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });

    it('should reject bulk restriction', async () => {
      const dto = plainToInstance(
        BulkReviewDto,
        {
          action: 'RESTRICT',
          items: [validItem],
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });

    it('should reject duplicate posts', async () => {
      const dto = plainToInstance(
        BulkReviewDto,
        {
          action: 'APPROVE',
          items: [validItem, validItem],
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });

    it('should reject empty post list', async () => {
      const dto = plainToInstance(
        BulkReviewDto,
        {
          action: 'APPROVE',
          items: [],
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });

    it('should validate each post version', async () => {
      const dto = plainToInstance(
        BulkReviewDto,
        {
          action: 'APPROVE',
          items: [
            {
              ...validItem,
              contentVersion: '-1',
            },
          ],
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });
  });
});