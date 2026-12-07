import {
  AccountStatus,
  ModerationStatus,
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
  ModerationSubmissionType,
} from '../enums';

import type {
  ModerationState,
} from '../../entities/moderation-history.entity';

import {
  createInitialPostState,
  snapshotPostState,
  isPostPubliclyVisible,
  canManagePost,
  resolvePostEditTransition,
  canResubmitPost,
  resolvePostResubmitTransition,
  canHidePost,
  canShowPost,
  canChangeRentalStatus,
  canDeletePost,
  canApprovePost,
  canRejectPost,
  canDirectlyRestrictPost,
} from './post-state.util';

describe('Post State Utility', () => {
  const createPost = (
    overrides: Partial<ModerationState> = {},
  ): ModerationState => ({
    ...createInitialPostState(),
    ...overrides,
  });

  // ====================================================
  // 1. Initial state
  // ====================================================

  describe('createInitialPostState', () => {
    it('should initialize all post statuses correctly', () => {
      expect(createInitialPostState()).toEqual({
        moderationStatus: ModerationStatus.PENDING,
        visibilityStatus: VisibilityStatus.PUBLIC,
        restrictionStatus:
          RestrictionStatus.UNRESTRICTED,
        rentalStatus: RentalStatus.AVAILABLE,
        isDeleted: false,
      });
    });

    it('should return independent state objects', () => {
      const first = createInitialPostState();
      const second = createInitialPostState();

      expect(first).not.toBe(second);
    });
  });

  // ====================================================
  // 2. State snapshot
  // ====================================================

  describe('snapshotPostState', () => {
    it('should return an independent state snapshot', () => {
      const post = createPost();
      const snapshot = snapshotPostState(post);

      expect(snapshot).toEqual(post);
      expect(snapshot).not.toBe(post);
    });

    it('should not include unrelated properties', () => {
      const post = {
        ...createPost(),
        id: '1',
        ownerId: '2',
        title: 'Phòng trọ tại Hà Nội',
        contentVersion: '1',
      };

      expect(snapshotPostState(post)).toEqual(
        createInitialPostState(),
      );
    });
  });

  // ====================================================
  // 3. Public visibility
  // ====================================================

  describe('isPostPubliclyVisible', () => {
    const approvedPost = () =>
      createPost({
        moderationStatus: ModerationStatus.APPROVED,
      });

    it('should allow public visibility when all conditions are met', () => {
      expect(
        isPostPubliclyVisible(
          approvedPost(),
          AccountStatus.ACTIVE,
        ),
      ).toBe(true);
    });

    const invalidStates: Partial<ModerationState>[] = [
      {
        moderationStatus: ModerationStatus.PENDING,
      },
      {
        moderationStatus: ModerationStatus.REJECTED,
      },
      {
        visibilityStatus: VisibilityStatus.HIDDEN,
      },
      {
        restrictionStatus: RestrictionStatus.RESTRICTED,
      },
      {
        rentalStatus: RentalStatus.RENTED,
      },
      {
        isDeleted: true,
      },
    ];

    it.each(invalidStates)(
      'should prevent public visibility for %j',
      (overrides) => {
        const post = {
          ...approvedPost(),
          ...overrides,
        };

        expect(
          isPostPubliclyVisible(
            post,
            AccountStatus.ACTIVE,
          ),
        ).toBe(false);
      },
    );

    it('should prevent visibility when owner is locked', () => {
      expect(
        isPostPubliclyVisible(
          approvedPost(),
          AccountStatus.LOCKED,
        ),
      ).toBe(false);
    });
  });

  // ====================================================
  // 4. Manage post
  // ====================================================

  describe('canManagePost', () => {
    it.each(Object.values(ModerationStatus))(
      'should allow management for %s',
      (moderationStatus) => {
        expect(
          canManagePost(
            createPost({ moderationStatus }),
          ),
        ).toBe(true);
      },
    );

    it('should reject deleted posts', () => {
      expect(
        canManagePost(
          createPost({ isDeleted: true }),
        ),
      ).toBe(false);
    });
  });

  // ====================================================
  // 5. Edit post
  // ====================================================

  describe('resolvePostEditTransition', () => {
    it('should reject editing a deleted post', () => {
      expect(
        resolvePostEditTransition(
          createPost({ isDeleted: true }),
          true,
        ),
      ).toBeNull();
    });

    it('should preserve state when content has not changed', () => {
      const post = createPost({
        moderationStatus: ModerationStatus.APPROVED,
      });

      expect(
        resolvePostEditTransition(post, false),
      ).toEqual({
        nextState: post,
        incrementContentVersion: false,
        submissionType: null,
      });
    });

    it.each(Object.values(RestrictionStatus))(
      'should not create a new submission for pending post with %s',
      (restrictionStatus) => {
        const post = createPost({
          moderationStatus: ModerationStatus.PENDING,
          restrictionStatus,
        });

        expect(
          resolvePostEditTransition(post, true),
        ).toEqual({
          nextState: post,
          incrementContentVersion: true,
          submissionType: null,
        });
      },
    );

    const editCases = [
      {
        moderationStatus: ModerationStatus.APPROVED,
        restrictionStatus:
          RestrictionStatus.UNRESTRICTED,
        expectedType:
          ModerationSubmissionType.EDITED,
      },
      {
        moderationStatus: ModerationStatus.REJECTED,
        restrictionStatus:
          RestrictionStatus.UNRESTRICTED,
        expectedType:
          ModerationSubmissionType.REJECTED_REVIEW,
      },
      {
        moderationStatus: ModerationStatus.APPROVED,
        restrictionStatus:
          RestrictionStatus.RESTRICTED,
        expectedType:
          ModerationSubmissionType.RESTRICTED_REVIEW,
      },
      {
        moderationStatus: ModerationStatus.REJECTED,
        restrictionStatus:
          RestrictionStatus.RESTRICTED,
        expectedType:
          ModerationSubmissionType.RESTRICTED_REVIEW,
      },
    ];

    it.each(editCases)(
      'should resolve edit transition for $moderationStatus and $restrictionStatus',
      ({
        moderationStatus,
        restrictionStatus,
        expectedType,
      }) => {
        const post = createPost({
          moderationStatus,
          restrictionStatus,
          visibilityStatus: VisibilityStatus.HIDDEN,
          rentalStatus: RentalStatus.RENTED,
        });

        expect(
          resolvePostEditTransition(post, true),
        ).toEqual({
          nextState: {
            ...post,
            moderationStatus: ModerationStatus.PENDING,
          },
          incrementContentVersion: true,
          submissionType: expectedType,
        });
      },
    );

    it('should not mutate the original post', () => {
      const post = createPost({
        moderationStatus: ModerationStatus.APPROVED,
      });

      resolvePostEditTransition(post, true);

      expect(post.moderationStatus).toBe(
        ModerationStatus.APPROVED,
      );
    });
  });

  // ====================================================
  // 6. Resubmit post
  // ====================================================

  describe('canResubmitPost', () => {
    const cases = [
      {
        moderationStatus: ModerationStatus.PENDING,
        restrictionStatus:
          RestrictionStatus.UNRESTRICTED,
        expected: false,
      },
      {
        moderationStatus: ModerationStatus.PENDING,
        restrictionStatus:
          RestrictionStatus.RESTRICTED,
        expected: false,
      },
      {
        moderationStatus: ModerationStatus.APPROVED,
        restrictionStatus:
          RestrictionStatus.UNRESTRICTED,
        expected: false,
      },
      {
        moderationStatus: ModerationStatus.APPROVED,
        restrictionStatus:
          RestrictionStatus.RESTRICTED,
        expected: true,
      },
      {
        moderationStatus: ModerationStatus.REJECTED,
        restrictionStatus:
          RestrictionStatus.UNRESTRICTED,
        expected: true,
      },
      {
        moderationStatus: ModerationStatus.REJECTED,
        restrictionStatus:
          RestrictionStatus.RESTRICTED,
        expected: true,
      },
    ];

    it.each(cases)(
      'should return $expected for $moderationStatus and $restrictionStatus',
      ({
        moderationStatus,
        restrictionStatus,
        expected,
      }) => {
        expect(
          canResubmitPost(
            createPost({
              moderationStatus,
              restrictionStatus,
            }),
          ),
        ).toBe(expected);
      },
    );

    it('should reject deleted posts', () => {
      expect(
        canResubmitPost(
          createPost({
            moderationStatus: ModerationStatus.REJECTED,
            isDeleted: true,
          }),
        ),
      ).toBe(false);
    });
  });

  describe('resolvePostResubmitTransition', () => {
    it('should reject an ineligible post', () => {
      expect(
        resolvePostResubmitTransition(createPost()),
      ).toBeNull();
    });

    it('should resubmit a rejected post without increasing version', () => {
      const post = createPost({
        moderationStatus: ModerationStatus.REJECTED,
      });

      expect(
        resolvePostResubmitTransition(post),
      ).toEqual({
        nextState: {
          ...post,
          moderationStatus: ModerationStatus.PENDING,
        },
        incrementContentVersion: false,
        submissionType:
          ModerationSubmissionType.REJECTED_REVIEW,
      });
    });

    it.each([
      ModerationStatus.APPROVED,
      ModerationStatus.REJECTED,
    ])(
      'should prioritize restricted review for %s',
      (moderationStatus) => {
        const post = createPost({
          moderationStatus,
          restrictionStatus:
            RestrictionStatus.RESTRICTED,
          visibilityStatus: VisibilityStatus.HIDDEN,
          rentalStatus: RentalStatus.RENTED,
        });

        expect(
          resolvePostResubmitTransition(post),
        ).toEqual({
          nextState: {
            ...post,
            moderationStatus: ModerationStatus.PENDING,
          },
          incrementContentVersion: false,
          submissionType:
            ModerationSubmissionType.RESTRICTED_REVIEW,
        });
      },
    );

    it('should not mutate the original post', () => {
      const post = createPost({
        moderationStatus: ModerationStatus.REJECTED,
      });

      resolvePostResubmitTransition(post);

      expect(post.moderationStatus).toBe(
        ModerationStatus.REJECTED,
      );
    });
  });

  // ====================================================
  // 7. Hide and show
  // ====================================================

  describe('canHidePost', () => {
    it.each(Object.values(ModerationStatus))(
      'should allow hiding a public post with %s',
      (moderationStatus) => {
        expect(
          canHidePost(
            createPost({
              moderationStatus,
              visibilityStatus:
                VisibilityStatus.PUBLIC,
            }),
          ),
        ).toBe(true);
      },
    );

    it('should reject an already hidden post', () => {
      expect(
        canHidePost(
          createPost({
            visibilityStatus: VisibilityStatus.HIDDEN,
          }),
        ),
      ).toBe(false);
    });

    it('should reject a deleted post', () => {
      expect(
        canHidePost(
          createPost({ isDeleted: true }),
        ),
      ).toBe(false);
    });
  });

  describe('canShowPost', () => {
    it.each(Object.values(ModerationStatus))(
      'should allow showing a hidden post with %s',
      (moderationStatus) => {
        expect(
          canShowPost(
            createPost({
              moderationStatus,
              visibilityStatus: VisibilityStatus.HIDDEN,
              restrictionStatus:
                RestrictionStatus.RESTRICTED,
              rentalStatus: RentalStatus.RENTED,
            }),
          ),
        ).toBe(true);
      },
    );

    it('should reject an already public post', () => {
      expect(
        canShowPost(createPost()),
      ).toBe(false);
    });

    it('should reject a deleted post', () => {
      expect(
        canShowPost(
          createPost({
            visibilityStatus: VisibilityStatus.HIDDEN,
            isDeleted: true,
          }),
        ),
      ).toBe(false);
    });
  });

  // ====================================================
  // 8. Rental status
  // ====================================================

  describe('canChangeRentalStatus', () => {
    it('should allow AVAILABLE to RENTED', () => {
      expect(
        canChangeRentalStatus(
          createPost(),
          RentalStatus.RENTED,
        ),
      ).toBe(true);
    });

    it('should allow RENTED to AVAILABLE', () => {
      expect(
        canChangeRentalStatus(
          createPost({
            rentalStatus: RentalStatus.RENTED,
          }),
          RentalStatus.AVAILABLE,
        ),
      ).toBe(true);
    });

    it.each(Object.values(RentalStatus))(
      'should reject unchanged rental status %s',
      (rentalStatus) => {
        expect(
          canChangeRentalStatus(
            createPost({ rentalStatus }),
            rentalStatus,
          ),
        ).toBe(false);
      },
    );

    it('should reject deleted posts', () => {
      expect(
        canChangeRentalStatus(
          createPost({ isDeleted: true }),
          RentalStatus.RENTED,
        ),
      ).toBe(false);
    });
  });

  // ====================================================
  // 9. Delete post
  // ====================================================

  describe('canDeletePost', () => {
    it.each(Object.values(ModerationStatus))(
      'should allow deletion for %s',
      (moderationStatus) => {
        expect(
          canDeletePost(
            createPost({
              moderationStatus,
              restrictionStatus:
                RestrictionStatus.RESTRICTED,
              visibilityStatus: VisibilityStatus.HIDDEN,
              rentalStatus: RentalStatus.RENTED,
            }),
          ),
        ).toBe(true);
      },
    );

    it('should reject an already deleted post', () => {
      expect(
        canDeletePost(
          createPost({ isDeleted: true }),
        ),
      ).toBe(false);
    });
  });

  // ====================================================
  // 10. Approve and reject
  // ====================================================

  describe('moderation conditions', () => {
    it.each(Object.values(RestrictionStatus))(
      'should allow reviewing a pending post with %s',
      (restrictionStatus) => {
        const post = createPost({
          restrictionStatus,
          visibilityStatus: VisibilityStatus.HIDDEN,
          rentalStatus: RentalStatus.RENTED,
        });

        expect(canApprovePost(post)).toBe(true);
        expect(canRejectPost(post)).toBe(true);
      },
    );

    it.each([
      ModerationStatus.APPROVED,
      ModerationStatus.REJECTED,
    ])(
      'should reject reviewing a post with %s',
      (moderationStatus) => {
        const post = createPost({
          moderationStatus,
        });

        expect(canApprovePost(post)).toBe(false);
        expect(canRejectPost(post)).toBe(false);
      },
    );

    it('should reject reviewing a deleted post', () => {
      const post = createPost({
        isDeleted: true,
      });

      expect(canApprovePost(post)).toBe(false);
      expect(canRejectPost(post)).toBe(false);
    });
  });

  // ====================================================
  // 11. Direct restriction
  // ====================================================

  describe('canDirectlyRestrictPost', () => {
    it('should allow restriction of an approved unrestricted post', () => {
      expect(
        canDirectlyRestrictPost(
          createPost({
            moderationStatus: ModerationStatus.APPROVED,
            visibilityStatus: VisibilityStatus.HIDDEN,
            rentalStatus: RentalStatus.RENTED,
          }),
        ),
      ).toBe(true);
    });

    it.each([
      ModerationStatus.PENDING,
      ModerationStatus.REJECTED,
    ])(
      'should reject direct restriction for %s',
      (moderationStatus) => {
        expect(
          canDirectlyRestrictPost(
            createPost({ moderationStatus }),
          ),
        ).toBe(false);
      },
    );

    it('should reject an already restricted post', () => {
      expect(
        canDirectlyRestrictPost(
          createPost({
            moderationStatus: ModerationStatus.APPROVED,
            restrictionStatus:
              RestrictionStatus.RESTRICTED,
          }),
        ),
      ).toBe(false);
    });

    it('should reject a deleted post', () => {
      expect(
        canDirectlyRestrictPost(
          createPost({
            moderationStatus: ModerationStatus.APPROVED,
            isDeleted: true,
          }),
        ),
      ).toBe(false);
    });
  });
});