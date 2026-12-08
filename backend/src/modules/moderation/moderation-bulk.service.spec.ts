import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import {
  AccountRole,
  AccountStatus,
} from '../../common/enums';

import { BulkReviewDto } from './dto';
import { ModerationService } from './moderation.service';

describe('ModerationService - bulkReview', () => {
  let service: ModerationService;

  const adminId = '10';

  const mockAccountRepository = {
    findOneBy: jest.fn(),
  };

  const mockManager = {
    getRepository: jest.fn(),
  };

  const mockDataSource = {
    manager: mockManager,
  };

  const createItem = (postId: string) => ({
    postId,
    contentVersion: '1',
    restrictionVersion: '0',
    submissionId: postId,
  });

  const createDto = (
    overrides: Partial<BulkReviewDto> = {},
  ): BulkReviewDto =>
    ({
      action: 'APPROVE',
      items: [
        createItem('1'),
        createItem('2'),
        createItem('3'),
      ],
      ...overrides,
    }) as BulkReviewDto;

  type ApproveResult = Awaited<
    ReturnType<
      ModerationService['approvePost']
    >
  >;

  type RejectResult = Awaited<
    ReturnType<
      ModerationService['rejectPost']
    >
  >;

  beforeEach(() => {
    jest.resetAllMocks();

    mockManager.getRepository.mockReturnValue(
      mockAccountRepository,
    );

    mockAccountRepository.findOneBy
      .mockResolvedValue({
        id: adminId,
        role: AccountRole.ADMIN,
        status: AccountStatus.ACTIVE,
      });

    service = new ModerationService(
      mockDataSource as unknown as DataSource,
    );

    jest.spyOn(
      service,
      'approvePost',
    ).mockImplementation(
      async (_, postId) =>
        ({
          id: postId,
          moderationStatus: 'APPROVED',
        }) as ApproveResult,
    );

    jest.spyOn(
      service,
      'rejectPost',
    ).mockImplementation(
      async (_, postId) =>
        ({
          id: postId,
          moderationStatus: 'REJECTED',
        }) as RejectResult,
    );
  });

  it('should approve all selected posts', async () => {
    const result = await service.bulkReview(
      adminId,
      createDto(),
    );

    expect(result).toEqual(
      expect.objectContaining({
        action: 'APPROVE',
        total: 3,
        successCount: 3,
        failedCount: 0,
        notProcessedCount: 0,
      }),
    );

    expect(
      service.approvePost,
    ).toHaveBeenCalledTimes(3);

    expect(
      service.rejectPost,
    ).not.toHaveBeenCalled();
  });

  it('should reject all selected posts', async () => {
    const dto = {
      ...createDto(),
      action: 'REJECT',
      reason: 'Invalid listing information',
    } as BulkReviewDto;

    const result = await service.bulkReview(
      adminId,
      dto,
    );

    expect(result.successCount).toBe(3);

    expect(
      service.rejectPost,
    ).toHaveBeenCalledTimes(3);

    expect(
      service.approvePost,
    ).not.toHaveBeenCalled();
  });

  it('should forward version information', async () => {
    await service.bulkReview(
      adminId,
      createDto(),
    );

    expect(
      service.approvePost,
    ).toHaveBeenNthCalledWith(
      1,
      adminId,
      '1',
      {
        contentVersion: '1',
        restrictionVersion: '0',
        submissionId: '1',
        note: undefined,
      },
    );
  });

  it('should use a shared approval note', async () => {
    await service.bulkReview(
      adminId,
      createDto({
        note: '  Valid listings  ',
      }),
    );

    expect(
      service.approvePost,
    ).toHaveBeenCalledWith(
      adminId,
      '1',
      expect.objectContaining({
        note: 'Valid listings',
      }),
    );

    expect(
      service.approvePost,
    ).toHaveBeenCalledWith(
      adminId,
      '2',
      expect.objectContaining({
        note: 'Valid listings',
      }),
    );
  });

  it('should use a shared rejection reason', async () => {
    const dto = {
      ...createDto(),
      action: 'REJECT',
      reason: '  Invalid listings  ',
    } as BulkReviewDto;

    await service.bulkReview(
      adminId,
      dto,
    );

    expect(
      service.rejectPost,
    ).toHaveBeenCalledWith(
      adminId,
      '1',
      expect.objectContaining({
        reason: 'Invalid listings',
      }),
    );

    expect(
      service.rejectPost,
    ).toHaveBeenCalledWith(
      adminId,
      '2',
      expect.objectContaining({
        reason: 'Invalid listings',
      }),
    );
  });

  it('should continue after an individual conflict', async () => {
    jest.mocked(
      service.approvePost,
    ).mockRejectedValueOnce(
      new ConflictException(
        'Post version has changed.',
      ),
    );

    const result = await service.bulkReview(
      adminId,
      createDto(),
    );

    expect(result.successCount).toBe(2);
    expect(result.failedCount).toBe(1);

    expect(result.results[0]).toEqual(
      expect.objectContaining({
        postId: '1',
        success: false,
        statusCode: 409,
        message: 'Post version has changed.',
        data: null,
      }),
    );

    expect(
      service.approvePost,
    ).toHaveBeenCalledTimes(3);
  });

  it('should handle a nonexistent post', async () => {
    jest.mocked(
      service.approvePost,
    ).mockRejectedValueOnce(
      new NotFoundException(
        'Post not found.',
      ),
    );

    const result = await service.bulkReview(
      adminId,
      createDto(),
    );

    expect(
      result.results[0].statusCode,
    ).toBe(404);

    expect(result.successCount).toBe(2);
    expect(result.failedCount).toBe(1);
  });

  it('should handle an unexpected database error', async () => {
    jest.mocked(
      service.approvePost,
    ).mockRejectedValueOnce(
      new Error('Database error'),
    );

    const result = await service.bulkReview(
      adminId,
      createDto(),
    );

    expect(
      result.results[0].statusCode,
    ).toBe(500);

    expect(
      result.results[0].message,
    ).not.toContain('Database error');

    expect(result.successCount).toBe(2);
    expect(result.failedCount).toBe(1);
  });

  it('should summarize total failure', async () => {
    jest.mocked(
      service.approvePost,
    ).mockRejectedValue(
      new ConflictException(
        'Invalid post state.',
      ),
    );

    const result = await service.bulkReview(
      adminId,
      createDto(),
    );

    expect(result.total).toBe(3);
    expect(result.successCount).toBe(0);
    expect(result.failedCount).toBe(3);
  });

  it('should preserve input order', async () => {
    const result = await service.bulkReview(
      adminId,
      createDto({
        items: [
          createItem('3'),
          createItem('1'),
          createItem('2'),
        ],
      }),
    );

    expect(
      result.results.map(
        (item) => item.postId,
      ),
    ).toEqual(['3', '1', '2']);
  });

  it('should stop when administrator permission is lost', async () => {
    jest.mocked(
      service.approvePost,
    ).mockResolvedValueOnce({
      id: '1',
      moderationStatus: 'APPROVED',
    } as ApproveResult)
      .mockRejectedValueOnce(
        new ForbiddenException(
          'Permission denied.',
        ),
      );

    const result = await service.bulkReview(
      adminId,
      createDto(),
    );

    expect(result.successCount).toBe(1);
    expect(result.failedCount).toBe(2);
    expect(result.notProcessedCount).toBe(1);

    expect(
      result.results[2],
    ).toEqual(
      expect.objectContaining({
        postId: '3',
        success: false,
        processed: false,
        statusCode: 403,
      }),
    );

    expect(
      service.approvePost,
    ).toHaveBeenCalledTimes(2);
  });

  it('should reject a nonexistent administrator', async () => {
    mockAccountRepository.findOneBy
      .mockResolvedValue(null);

    await expect(
      service.bulkReview(
        adminId,
        createDto(),
      ),
    ).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    expect(
      service.approvePost,
    ).not.toHaveBeenCalled();
  });

  it('should reject an invalid action', async () => {
    const dto = {
      ...createDto(),
      action: 'RESTRICT',
    } as unknown as BulkReviewDto;

    await expect(
      service.bulkReview(
        adminId,
        dto,
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('should reject an empty list', async () => {
    await expect(
      service.bulkReview(
        adminId,
        createDto({
          items: [],
        }),
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('should reject more than 100 posts', async () => {
    const items = Array.from(
      { length: 101 },
      (_, index) =>
        createItem(String(index + 1)),
    );

    await expect(
      service.bulkReview(
        adminId,
        createDto({ items }),
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('should reject duplicate post IDs', async () => {
    await expect(
      service.bulkReview(
        adminId,
        createDto({
          items: [
            createItem('1'),
            createItem('1'),
          ],
        }),
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(
      service.approvePost,
    ).not.toHaveBeenCalled();
  });

  it('should reject an approval note exceeding 1000 characters', async () => {
    await expect(
      service.bulkReview(
        adminId,
        createDto({
          note: 'a'.repeat(1001),
        }),
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('should reject approval requests containing a rejection reason', async () => {
    await expect(
      service.bulkReview(
        adminId,
        createDto({
          reason: 'Invalid reason',
        }),
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it.each([
    undefined,
    '',
    '   ',
    'a'.repeat(1001),
  ])(
    'should reject an invalid common reason',
    async (reason) => {
      const dto = {
        ...createDto(),
        action: 'REJECT',
        reason,
      } as BulkReviewDto;

      await expect(
        service.bulkReview(
          adminId,
          dto,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(
        service.rejectPost,
      ).not.toHaveBeenCalled();
    },
  );

  it('should reject rejection requests containing an approval note', async () => {
    const dto = {
      ...createDto(),
      action: 'REJECT',
      reason: 'Invalid listings',
      note: 'Approval note',
    } as BulkReviewDto;

    await expect(
      service.bulkReview(
        adminId,
        dto,
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});