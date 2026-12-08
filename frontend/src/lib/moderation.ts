import type {
  ModerationAction,
  SubmissionType,
  ModerationHistoryItem,
  PostState,
} from '@/types/post';

export const MODERATION_ACTION_LABELS: Record<
  ModerationAction,
  string
> = {
  SUBMIT: 'Gửi duyệt',
  RESUBMIT: 'Gửi lại',
  APPROVE: 'Phê duyệt',
  REJECT: 'Từ chối',
  RESTRICT: 'Hạn chế',
};

export const SUBMISSION_TYPE_LABELS: Record<
  SubmissionType,
  string
> = {
  NEW: 'Bài đăng mới',
  EDITED: 'Bài đăng chỉnh sửa',
  REJECTED_REVIEW: 'Bài đăng bị từ chối',
  RESTRICTED_REVIEW: 'Bài đăng bị hạn chế',
};

const STATE_LABELS: Record<string, string> = {
  PENDING: 'Chờ duyệt',

  APPROVED: 'Đã duyệt',

  REJECTED: 'Từ chối',

  PUBLIC: 'Hiển thị',

  HIDDEN: 'Tạm ẩn',

  UNRESTRICTED: 'Không hạn chế',

  RESTRICTED: 'Hạn chế',

  AVAILABLE: 'Còn trống',

  RENTED: 'Đã cho thuê',
};

export function formatStateTransition(
  history: ModerationHistoryItem,
): string {
  const previous = history.previousState;
  const next = history.newState;

  if (!next) return '—';

  if (!previous) {
    return next.moderationStatus
      ? STATE_LABELS[next.moderationStatus]
      : '—';
  }

  const keys: (keyof PostState)[] = [
    'moderationStatus',
    'visibilityStatus',
    'restrictionStatus',
    'rentalStatus',
  ];

  const changes = keys
    .filter(
      (key) =>
        previous[key] &&
        next[key] &&
        previous[key] !== next[key],
    )
    .map(
      (key) =>
        `${STATE_LABELS[previous[key]]} → ${
          STATE_LABELS[next[key]]
        }`,
    );

  return changes.length
    ? changes.join('\n')
    : 'Không thay đổi';
}