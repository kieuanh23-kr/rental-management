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

// ======================================================
// 1. Kết quả xử lý chuyển đổi trạng thái
// ======================================================

export interface PostTransitionResult {
  nextState: ModerationState;
  incrementContentVersion: boolean;
  submissionType: ModerationSubmissionType | null;
}

// ======================================================
// 2. Khởi tạo trạng thái bài đăng
// BR-POST-008
// ======================================================

export function createInitialPostState(): ModerationState {
  return {
    moderationStatus: ModerationStatus.PENDING,
    visibilityStatus: VisibilityStatus.PUBLIC,
    restrictionStatus: RestrictionStatus.UNRESTRICTED,
    rentalStatus: RentalStatus.AVAILABLE,
    isDeleted: false,
  };
}

// ======================================================
// 3. Trích xuất trạng thái bài đăng
// Phục vụ ghi nhận lịch sử kiểm duyệt
// ======================================================

export function snapshotPostState(
  post: ModerationState,
): ModerationState {
  return {
    moderationStatus: post.moderationStatus,
    visibilityStatus: post.visibilityStatus,
    restrictionStatus: post.restrictionStatus,
    rentalStatus: post.rentalStatus,
    isDeleted: post.isDeleted,
  };
}

// ======================================================
// 4. Kiểm tra khả năng hiển thị công khai
// BR-SEARCH-002
// ======================================================

export function isPostPubliclyVisible(
  post: ModerationState,
  ownerStatus: AccountStatus,
): boolean {
  return (
    !post.isDeleted &&
    ownerStatus === AccountStatus.ACTIVE &&
    post.moderationStatus === ModerationStatus.APPROVED &&
    post.visibilityStatus === VisibilityStatus.PUBLIC &&
    post.restrictionStatus ===
      RestrictionStatus.UNRESTRICTED &&
    post.rentalStatus === RentalStatus.AVAILABLE
  );
}

// ======================================================
// 5. Kiểm tra bài đăng có thể được quản lý
// BR-POST-009, BR-POST-018
// ======================================================

export function canManagePost(
  post: ModerationState,
): boolean {
  return !post.isDeleted;
}

// ======================================================
// 6. Xác định loại gửi kiểm duyệt lại
// BR-MOD-020
// Chỉ sử dụng khi bài đăng không đang PENDING
// ======================================================

function resolveReviewSubmissionType(
  post: ModerationState,
): ModerationSubmissionType {
  if (
    post.restrictionStatus ===
    RestrictionStatus.RESTRICTED
  ) {
    return ModerationSubmissionType.RESTRICTED_REVIEW;
  }

  if (
    post.moderationStatus === ModerationStatus.REJECTED
  ) {
    return ModerationSubmissionType.REJECTED_REVIEW;
  }

  return ModerationSubmissionType.EDITED;
}

// ======================================================
// 7. Xử lý trạng thái khi chỉnh sửa nội dung
// BR-POST-011, BR-POST-012, BR-POST-013, BR-POST-020
// ======================================================

export function resolvePostEditTransition(
  post: ModerationState,
  hasContentChanged: boolean,
): PostTransitionResult | null {
  if (!canManagePost(post)) {
    return null;
  }

  const nextState = snapshotPostState(post);

  // Nội dung không thay đổi
  if (!hasContentChanged) {
    return {
      nextState,
      incrementContentVersion: false,
      submissionType: null,
    };
  }

  // Bài đăng đang chờ kiểm duyệt
  if (
    post.moderationStatus === ModerationStatus.PENDING
  ) {
    return {
      nextState,
      incrementContentVersion: true,
      submissionType: null,
    };
  }

  // Bài đã duyệt hoặc bị từ chối:
  // tự động gửi kiểm duyệt lại
  const submissionType =
    resolveReviewSubmissionType(post);

  nextState.moderationStatus =
    ModerationStatus.PENDING;

  return {
    nextState,
    incrementContentVersion: true,
    submissionType,
  };
}

// ======================================================
// 8. Kiểm tra điều kiện gửi kiểm duyệt lại
// BR-POST-019
// ======================================================

export function canResubmitPost(
  post: ModerationState,
): boolean {
  return (
    !post.isDeleted &&
    post.moderationStatus !== ModerationStatus.PENDING &&
    (
      post.moderationStatus === ModerationStatus.REJECTED ||
      post.restrictionStatus === RestrictionStatus.RESTRICTED
    )
  );
}

// ======================================================
// 9. Xử lý trạng thái khi chủ động gửi kiểm duyệt lại
// BR-POST-020
// ======================================================

export function resolvePostResubmitTransition(
  post: ModerationState,
): PostTransitionResult | null {
  if (!canResubmitPost(post)) {
    return null;
  }

  const submissionType =
    resolveReviewSubmissionType(post);

  const nextState = snapshotPostState(post);

  nextState.moderationStatus =
    ModerationStatus.PENDING;

  return {
    nextState,
    incrementContentVersion: false,
    submissionType,
  };
}

// ======================================================
// 10. Kiểm tra điều kiện ẩn bài đăng
// BR-POST-014
// ======================================================

export function canHidePost(
  post: ModerationState,
): boolean {
  return (
    !post.isDeleted &&
    post.visibilityStatus === VisibilityStatus.PUBLIC
  );
}

// ======================================================
// 11. Kiểm tra điều kiện hiển thị lại
// BR-POST-015
// ======================================================

export function canShowPost(
  post: ModerationState,
): boolean {
  return (
    !post.isDeleted &&
    post.visibilityStatus === VisibilityStatus.HIDDEN
  );
}

// ======================================================
// 12. Kiểm tra điều kiện cập nhật tình trạng cho thuê
// BR-POST-016
// ======================================================

export function canChangeRentalStatus(
  post: ModerationState,
  targetStatus: RentalStatus,
): boolean {
  if (post.isDeleted) {
    return false;
  }

  return (
    (
      post.rentalStatus === RentalStatus.AVAILABLE &&
      targetStatus === RentalStatus.RENTED
    ) ||
    (
      post.rentalStatus === RentalStatus.RENTED &&
      targetStatus === RentalStatus.AVAILABLE
    )
  );
}

// ======================================================
// 13. Kiểm tra điều kiện xóa mềm
// BR-POST-017, BR-POST-018
// ======================================================

export function canDeletePost(
  post: ModerationState,
): boolean {
  return !post.isDeleted;
}

// ======================================================
// 14. Kiểm tra điều kiện phê duyệt
// BR-MOD-008
// ======================================================

export function canApprovePost(
  post: ModerationState,
): boolean {
  return (
    !post.isDeleted &&
    post.moderationStatus === ModerationStatus.PENDING
  );
}

// ======================================================
// 15. Kiểm tra điều kiện từ chối
// BR-MOD-009
// ======================================================

export function canRejectPost(
  post: ModerationState,
): boolean {
  return (
    !post.isDeleted &&
    post.moderationStatus === ModerationStatus.PENDING
  );
}

// ======================================================
// 16. Kiểm tra điều kiện hạn chế trực tiếp
// BR-MOD-010
// ======================================================

export function canDirectlyRestrictPost(
  post: ModerationState,
): boolean {
  return (
    !post.isDeleted &&
    post.moderationStatus === ModerationStatus.APPROVED &&
    post.restrictionStatus ===
      RestrictionStatus.UNRESTRICTED
  );
}