import {
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import {
  DataSource,
  EntityManager,
  In,
} from 'typeorm';

import {
  ModerationService,
} from './moderation.service';

import {
  Account,
  Post,
  ModerationHistory,
  PostRestriction,
} from '../../entities';

import {
  AccountRole,
  AccountStatus,
  ModerationAction,
  ModerationStatus,
  ModerationSubmissionType,
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
} from '../../common/enums';

describe(
  'ModerationService - Moderation History',
  () => {
    let service: ModerationService;

    const adminId = '1';
    const postId = '10';

    const now = new Date();

    const mockAccountRepository = {
      findOneBy: jest.fn(),
    };

    const mockPostRepository = {
      findOne: jest.fn(),
    };

    const mockHistoryRepository = {
      findAndCount: jest.fn(),
    };

    const mockRestrictionRepository = {
      find: jest.fn(),
    };

    const mockManager = {
      getRepository: jest.fn(
        (entity: unknown) => {
          switch (entity) {
            case Account:
              return mockAccountRepository;

            case Post:
              return mockPostRepository;

            case ModerationHistory:
              return mockHistoryRepository;

            case PostRestriction:
              return mockRestrictionRepository;

            default:
              throw new Error(
                'Unexpected repository',
              );
          }
        },
      ),
    };

    const mockDataSource = {
      transaction: jest.fn(
        async (
          _isolationLevel: string,
          callback: (
            manager: EntityManager,
          ) => Promise<unknown>,
        ) =>
          callback(
            mockManager as unknown as EntityManager,
          ),
      ),
    };

    const createMockState = () => ({
      moderationStatus:
        ModerationStatus.PENDING,

      visibilityStatus:
        VisibilityStatus.PUBLIC,

      restrictionStatus:
        RestrictionStatus.UNRESTRICTED,

      rentalStatus:
        RentalStatus.AVAILABLE,

      isDeleted: false,
    });

    const createMockHistory = () => ({
      id: '100',

      postId,

      actorId: '2',

      submissionId: '20',

      action: ModerationAction.SUBMIT,

      actor: {
        id: '2',
        role: AccountRole.USER,
        username: null,
        fullName: 'Nguyen Van Test',
        passwordHash: 'private-hash',
      },

      submission: {
        id: '20',

        submissionType:
          ModerationSubmissionType.NEW,

        submittedContentVersion: '1',

        submittedAt: now,

        reviewedAt: null,
      },

      previousState: null,

      newState: createMockState(),

      reason: null,

      note: null,

      createdAt: now,
    });

    beforeEach(() => {
      jest.clearAllMocks();

      service = new ModerationService(
        mockDataSource as unknown as DataSource,
      );

      mockAccountRepository.findOneBy
        .mockResolvedValue({
          id: adminId,

          role: AccountRole.ADMIN,

          status: AccountStatus.ACTIVE,
        });

      mockPostRepository.findOne
        .mockResolvedValue({
          id: postId,
          isDeleted: false,
        });

      mockHistoryRepository.findAndCount
        .mockResolvedValue([
          [createMockHistory()],
          1,
        ]);

      mockRestrictionRepository.find
        .mockResolvedValue([]);
    });

    it(
      'should return moderation history successfully',
      async () => {
        const result =
          await service
            .getAdminPostModerationHistory(
              adminId,
              postId,
              {
                page: 1,
                limit: 10,
              },
            );

        expect(result.items).toHaveLength(1);

        expect(result.items[0]).toEqual(
          expect.objectContaining({
            id: '100',

            action:
              ModerationAction.SUBMIT,

            submissionId: '20',

            previousState: null,
          }),
        );

        expect(
          result.items[0].submission,
        ).toEqual(
          expect.objectContaining({
            id: '20',

            submissionType:
              ModerationSubmissionType.NEW,
          }),
        );

        expect(result.pagination).toEqual({
          page: 1,
          limit: 10,
          total: 1,
          totalPages: 1,
        });
      },
    );

    it(
      'should apply pagination and descending order',
      async () => {
        await service
          .getAdminPostModerationHistory(
            adminId,
            postId,
            {
              page: 2,
              limit: 5,
            },
          );

        expect(
          mockHistoryRepository.findAndCount,
        ).toHaveBeenCalledWith({
          where: {
            postId,
          },

          relations: {
            actor: true,
            submission: true,
          },

          order: {
            createdAt: 'DESC',
            id: 'DESC',
          },

          skip: 5,
          take: 5,
        });
      },
    );

    it(
      'should allow viewing history of a deleted post',
      async () => {
        mockPostRepository.findOne
          .mockResolvedValue({
            id: postId,
            isDeleted: true,
          });

        const result =
          await service
            .getAdminPostModerationHistory(
              adminId,
              postId,
              {
                page: 1,
                limit: 10,
              },
            );

        expect(result.items).toHaveLength(1);

        expect(
          mockPostRepository.findOne,
        ).toHaveBeenCalledWith({
          where: {
            id: postId,
          },
          withDeleted: true,
          select: {
            id: true,
          },
        });
      },
    );

    it(
      'should return an empty history list',
      async () => {
        mockHistoryRepository.findAndCount
          .mockResolvedValue([[], 0]);

        const result =
          await service
            .getAdminPostModerationHistory(
              adminId,
              postId,
              {
                page: 1,
                limit: 10,
              },
            );

        expect(result.items).toEqual([]);

        expect(
          result.pagination.total,
        ).toBe(0);

        expect(
          mockRestrictionRepository.find,
        ).not.toHaveBeenCalled();
      },
    );

    it(
      'should include active restriction information',
      async () => {
        mockHistoryRepository.findAndCount
          .mockResolvedValue([
            [
              {
                ...createMockHistory(),

                action:
                  ModerationAction.RESTRICT,

                submissionId: null,

                submission: null,

                reason:
                  'Thông tin sai sự thật.',

                previousState: {
                  ...createMockState(),

                  moderationStatus:
                    ModerationStatus.APPROVED,
                },

                newState: {
                  ...createMockState(),

                  moderationStatus:
                    ModerationStatus.APPROVED,

                  restrictionStatus:
                    RestrictionStatus.RESTRICTED,
                },
              },
            ],
            1,
          ]);

        mockRestrictionRepository.find
          .mockResolvedValue([
            {
              id: '200',

              postId,

              historyId: '100',

              source: 'DIRECT',

              reportId: null,

              reason:
                'Thông tin sai sự thật.',

              createdAt: now,

              resolvedAt: null,
            },
          ]);

        const result =
          await service
            .getAdminPostModerationHistory(
              adminId,
              postId,
              {
                page: 1,
                limit: 10,
              },
            );

        expect(
          result.items[0].restriction,
        ).toEqual(
          expect.objectContaining({
            id: '200',

            source: 'DIRECT',

            isActive: true,
          }),
        );

        expect(
          result.items[0].submission,
        ).toBeNull();

        expect(
          mockRestrictionRepository.find,
        ).toHaveBeenCalledWith({
          where: {
            postId,

            historyId: In(['100']),
          },
        });
      },
    );

    it(
      'should identify resolved restrictions',
      async () => {
        mockHistoryRepository.findAndCount
          .mockResolvedValue([
            [
              {
                ...createMockHistory(),
                action:
                  ModerationAction.RESTRICT,
                submissionId: null,
                submission: null,
              },
            ],
            1,
          ]);

        mockRestrictionRepository.find
          .mockResolvedValue([
            {
              id: '200',

              historyId: '100',

              source: 'DIRECT',

              reportId: null,

              reason:
                'Nội dung không phù hợp.',

              createdAt: now,

              resolvedAt: now,
            },
          ]);

        const result =
          await service
            .getAdminPostModerationHistory(
              adminId,
              postId,
              {
                page: 1,
                limit: 10,
              },
            );

        expect(
          result.items[0].restriction?.isActive,
        ).toBe(false);
      },
    );

    it(
      'should not expose actor password hash',
      async () => {
        const result =
          await service
            .getAdminPostModerationHistory(
              adminId,
              postId,
              {
                page: 1,
                limit: 10,
              },
            );

        expect(
          result.items[0].actor,
        ).not.toHaveProperty(
          'passwordHash',
        );
      },
    );

    it(
      'should reject a nonexistent post',
      async () => {
        mockPostRepository.findOne
          .mockResolvedValue(null);

        await expect(
          service
            .getAdminPostModerationHistory(
              adminId,
              postId,
              {
                page: 1,
                limit: 10,
              },
            ),
        ).rejects.toBeInstanceOf(
          NotFoundException,
        );

        expect(
          mockHistoryRepository.findAndCount,
        ).not.toHaveBeenCalled();
      },
    );

    it(
      'should reject a non-admin account',
      async () => {
        mockAccountRepository.findOneBy
          .mockResolvedValue({
            id: '2',

            role: AccountRole.USER,

            status: AccountStatus.ACTIVE,
          });

        await expect(
          service
            .getAdminPostModerationHistory(
              '2',
              postId,
              {
                page: 1,
                limit: 10,
              },
            ),
        ).rejects.toBeInstanceOf(
          ForbiddenException,
        );

        expect(
          mockPostRepository.findOne,
        ).not.toHaveBeenCalled();
      },
    );
  },
);