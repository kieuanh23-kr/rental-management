'use client';

import Link from 'next/link';
import AdminPostActionMenu from '@/components/moderation/AdminPostActionMenu';

import PostThumbnail from '@/components/common/PostThumbnail';
import StatusBadge from '@/components/common/StatusBadge';

import { formatCurrency } from '@/lib/format';

import type { SubmissionType } from '@/types/post';

import type {
  AdminPostListItem,
} from '@/types/moderation';


interface AdminPostListRowProps {
  post: AdminPostListItem;
  pending?: boolean;
  selected?: boolean;
  onSelectedChange?: (checked: boolean) => void;
  onChanged: (message?: string) => void;
}

const SUBMISSION_LABELS: Record<
  SubmissionType,
  string
> = {
  NEW: 'Duyệt bài mới',
  EDITED: 'Duyệt bài chỉnh sửa',
  REJECTED_REVIEW: 'Duyệt lại bài bị từ chối',
  RESTRICTED_REVIEW: 'Duyệt lại bài bị hạn chế',
};

export default function AdminPostListRow({
  post,
  pending = false,
  selected = false,
  onSelectedChange,
  onChanged,
}: AdminPostListRowProps) {

const detailUrl = pending
  ? `/admin/posts/${post.id}?from=pending`
  : `/admin/posts/${post.id}`;

  const address = [
    post.ward?.name,
    post.province?.name,
  ]
    .filter(Boolean)
    .join(', ');

  const submission = post.currentSubmission;

  const date = pending
    ? submission?.submittedAt
    : post.createdAt;



  return (
    <tr className="bg-white text-supporting shadow-card">

        {pending && (
  <td className="rounded-l-md p-3 text-center">
    <input
      type="checkbox"
      checked={selected}
      disabled={!onSelectedChange}
      aria-label={`Chọn bài đăng ${post.id}`}
      onChange={(event) =>
        onSelectedChange?.(
          event.target.checked,
        )
      }
      className="h-5 w-5 cursor-pointer rounded accent-brand disabled:cursor-not-allowed"
    />
  </td>
)}
      {/* Mã bài đăng */}

      <td
        className={`p-3 text-center ${
            pending ? '' : 'rounded-l-md'
        }`}
        >
        <Link
          href={detailUrl}
          className="font-bold text-brand hover:underline"
        >
          {post.id}
        </Link>
      </td>

      {/* Ngày tạo hoặc ngày gửi duyệt */}

      <td className="whitespace-nowrap p-3 text-center">
        {date
          ? new Date(date).toLocaleDateString('vi-VN')
          : '—'}

        {pending && date && (
          <div className="mt-1 text-xs text-gray-500">
            {new Date(date).toLocaleTimeString(
              'vi-VN',
              {
                hour: '2-digit',
                minute: '2-digit',
              },
            )}
          </div>
        )}
      </td>

      {/* Ảnh đại diện */}

      <td className="p-2">
        <div className="flex justify-center">
          <PostThumbnail
            imageUrl={post.coverImage?.imageUrl}
            title={post.title}
            className="h-[58px] w-[58px]"
          />
        </div>
      </td>

      {/* Người đăng */}

      <td className="p-3">
        <div className="font-semibold">
          {post.owner.fullName ?? '—'}
        </div>

        <div className="mt-1 break-all text-xs text-gray-500">
          {post.owner.email ?? '—'}
        </div>
      </td>

      {/* Tiêu đề */}

      <td className="max-w-[220px] p-3">
        <Link
          href={detailUrl}
          className="line-clamp-2 font-semibold hover:text-brand hover:underline"
        >
          {post.title}
        </Link>

        <div className="mt-1 text-xs text-gray-500">
          {post.rentalType?.name ?? '—'}
        </div>

        {post.isDeleted && (
          <div className="mt-1 text-xs font-semibold text-danger">
            Đã xóa
          </div>
        )}
      </td>

      {/* Giá thuê */}

      <td className="whitespace-nowrap p-3">
        {formatCurrency(post.rentPrice)}/tháng
      </td>

      {/* Địa chỉ */}

      <td className="p-3">
        {address || '—'}
      </td>

      {pending ? (
        <td className="p-3">
          {submission
            ? SUBMISSION_LABELS[
                submission.submissionType
              ]
            : '—'}
        </td>
      ) : (
        <>
          <td className="p-3 text-center">
            <StatusBadge
              status={post.moderationStatus}
            />
          </td>

          <td className="p-3 text-center">
            <StatusBadge
              status={post.visibilityStatus}
            />
          </td>

          <td className="p-3 text-center">
            <StatusBadge
              status={post.rentalStatus}
            />
          </td>
        </>
      )}

      {/* Hạn chế */}

      <td className="p-3 text-center">
        <StatusBadge
          status={post.restrictionStatus}
        />
      </td>

      {/* Thao tác */}

        <td className="rounded-r-md p-2 text-center">
        <AdminPostActionMenu
            post={post}
            pending={pending}
            detailUrl={detailUrl}
            onChanged={onChanged}
        />
        </td>
    </tr>
  );
}