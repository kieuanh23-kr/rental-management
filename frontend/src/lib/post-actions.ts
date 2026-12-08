import type {
  PostListItem,
} from '@/types/post';

import {
  updatePostVisibility,
  updatePostRentalStatus,
  deletePost,
  resubmitPost,
} from '@/services/post.service';

export type PostAction =
  | 'hide'
  | 'show'
  | 'rent'
  | 'available'
  | 'delete'
  | 'resubmit';

export type ActionablePost = Pick<
  PostListItem,
  | 'id'
  | 'title'
  | 'moderationStatus'
  | 'visibilityStatus'
  | 'rentalStatus'
  | 'restrictionStatus'
> & {
  isDeleted?: boolean;
};

export interface PostActionConfig {
  title: string;
  label: string;
  question: string;
  description: string;
  confirmLabel: string;
  variant: 'confirm' | 'danger';
}

export const POST_ACTION_CONFIG: Record<
  PostAction,
  PostActionConfig
> = {
  hide: {
    title: 'Tạm ẩn bài đăng',
    label: 'Tạm ẩn',
    question:
      'Bạn có chắc chắn muốn tạm ẩn bài đăng này không?',
    description:
      'Bài đăng sẽ không được hiển thị công khai.',
    confirmLabel: 'Tạm ẩn',
    variant: 'danger',
  },

  show: {
    title: 'Hiển thị lại bài đăng',
    label: 'Hiển thị lại',
    question:
      'Bạn có chắc chắn muốn hiển thị lại bài đăng này không?',
    description:
      'Bài đăng chỉ được công khai khi đáp ứng đầy đủ điều kiện.',
    confirmLabel: 'Hiển thị lại',
    variant: 'confirm',
  },

  rent: {
    title: 'Đánh dấu đã cho thuê',
    label: 'Đánh dấu đã cho thuê',
    question:
      'Bạn có chắc chắn nhà trọ này đã được cho thuê không?',
    description:
      'Bài đăng sẽ không còn được hiển thị công khai.',
    confirmLabel: 'Xác nhận',
    variant: 'confirm',
  },

  available: {
    title: 'Đánh dấu còn trống',
    label: 'Đánh dấu còn trống',
    question:
      'Bạn có muốn cập nhật nhà trọ này về tình trạng còn trống không?',
    description:
      'Bài đăng có thể được công khai nếu đủ điều kiện.',
    confirmLabel: 'Xác nhận',
    variant: 'confirm',
  },

  delete: {
    title: 'Xóa bài đăng',
    label: 'Xóa',
    question:
      'Bạn có chắc chắn muốn xóa bài đăng này không?',
    description:
      'Bài đăng sẽ bị loại khỏi danh sách quản lý của bạn và không thể khôi phục.',
    confirmLabel: 'Xóa',
    variant: 'danger',
  },

  resubmit: {
    title: 'Gửi kiểm duyệt lại',
    label: 'Gửi duyệt lại',
    question:
      'Bạn có muốn gửi bài đăng này để Admin kiểm duyệt lại không?',
    description:
      'Nếu bài đăng đang bị hạn chế, hạn chế vẫn được giữ nguyên cho đến khi bài đăng được phê duyệt lại.',
    confirmLabel: 'Gửi duyệt lại',
    variant: 'confirm',
  },
};

export function getPostActions(
  post: ActionablePost,
): PostAction[] {
  if (post.isDeleted) {
    return [];
  }

  const actions: PostAction[] = [];

  const canResubmit =
    post.moderationStatus !== 'PENDING' &&
    (
      post.moderationStatus === 'REJECTED' ||
      post.restrictionStatus === 'RESTRICTED'
    );

  if (canResubmit) {
    actions.push('resubmit');
  }

  actions.push(
    post.rentalStatus === 'AVAILABLE'
      ? 'rent'
      : 'available',
  );

  actions.push(
    post.visibilityStatus === 'PUBLIC'
      ? 'hide'
      : 'show',
  );

  actions.push('delete');

  return actions;
}

export async function executePostAction(
  postId: string,
  action: PostAction,
): Promise<void> {
  switch (action) {
    case 'hide':
      await updatePostVisibility(
        postId,
        'HIDDEN',
      );
      break;

    case 'show':
      await updatePostVisibility(
        postId,
        'PUBLIC',
      );
      break;

    case 'rent':
      await updatePostRentalStatus(
        postId,
        'RENTED',
      );
      break;

    case 'available':
      await updatePostRentalStatus(
        postId,
        'AVAILABLE',
      );
      break;

    case 'delete':
      await deletePost(postId);
      break;

    case 'resubmit':
      await resubmitPost(postId);
      break;
  }
}