'use client';

import {
  useEffect,
  useState,
} from 'react';

import {
  ChevronRight,
  Loader2,
} from 'lucide-react';

import Button from '@/components/common/Button';
import Pagination from '@/components/common/Pagination';

import AdminPostFilters from './AdminPostFilters';
import AdminPostListRow from './AdminPostListRow';

import {
  getAdminPosts,
  getPendingPosts,
} from '@/services/moderation.service';

import type {
  AdminPostListItem,
  AdminPostQuery,
  PendingPostQuery,
} from '@/types/moderation';

import BulkReviewDialog from './BulkReviewDialog';

import type {
  BulkReviewItem,
} from '@/types/moderation';

interface AdminPostListProps {
  pending?: boolean;
}

export default function AdminPostList({
  pending = false,
}: AdminPostListProps) {
  const [query, setQuery] = useState<
    AdminPostQuery | PendingPostQuery
  >({
    page: 1,
    limit: 10,
    ...(!pending
      ? { deletedScope: 'NOT_DELETED' as const }
      : {}),
  });

  const [posts, setPosts] = useState<
    AdminPostListItem[]
  >([]);

  const [rowActionMessage, setRowActionMessage] =
  useState('');

  const [total, setTotal] = useState(0);

  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [reloadKey, setReloadKey] = useState(0);

  const [selectedIds, setSelectedIds] = useState<
  string[]
    >([]);

    const [bulkRequest, setBulkRequest] = useState<{
  action: 'APPROVE' | 'REJECT';
  items: BulkReviewItem[];
} | null>(null);

const selectablePosts = pending
  ? posts.filter(
      (post) =>
        !post.isDeleted &&
        post.moderationStatus === 'PENDING' &&
        post.currentSubmission !== null,
    )
  : [];

const selectedPosts = selectablePosts.filter(
  (post) => selectedIds.includes(post.id),
);

const allSelected =
  selectablePosts.length > 0 &&
  selectedPosts.length === selectablePosts.length;

const partiallySelected =
  selectedPosts.length > 0 &&
  !allSelected;

function togglePost(
  postId: string,
  checked: boolean,
) {
  setSelectedIds((previous) =>
    checked
      ? Array.from(
          new Set([...previous, postId]),
        )
      : previous.filter((id) => id !== postId),
  );
}

function toggleAllPosts(checked: boolean) {
  setSelectedIds(
    checked
      ? selectablePosts.map((post) => post.id)
      : [],
  );
}

function changeQuery(
  nextQuery: AdminPostQuery | PendingPostQuery,
) {
  setSelectedIds([]);
  setLoading(true);
  setQuery(nextQuery);
}

function reloadPosts() {
  setSelectedIds([]);
  setLoading(true);

  setReloadKey(
    (previous) => previous + 1,
  );
}

  const title = pending
    ? 'Danh sách Chờ duyệt'
    : 'Danh sách Bài đăng';

const headers = [
  ...(pending ? ['__select__'] : []),

  'Mã',
  pending ? 'Ngày gửi duyệt' : 'Ngày tạo',
  'Ảnh',
  'Người đăng',
  'Tiêu đề',
  'Giá thuê',
  'Địa chỉ',

  ...(pending
    ? ['Loại kiểm duyệt']
    : ['Kiểm duyệt', 'Hiển thị', 'Cho thuê']),

  'Hạn chế',
  'Thao tác',
];

function openBulkReview(
  action: 'APPROVE' | 'REJECT',
) {
  if (
    loading ||
    error ||
    selectedPosts.length === 0
  ) {
    return;
  }

  const items: BulkReviewItem[] =
    selectedPosts.flatMap((post) => {
      const submission =
        post.currentSubmission;

      if (!submission) {
        return [];
      }

      return [
        {
          postId: post.id,
          contentVersion:
            post.contentVersion,
          restrictionVersion:
            post.restrictionVersion,
          submissionId:
            submission.id,
        },
      ];
    });

  if (
    items.length === 0 ||
    items.length > 100
  ) {
    return;
  }

  setBulkRequest({
    action,
    items,
  });
}

  useEffect(() => {
    let active = true;

setSelectedIds([]);
setLoading(true);
setError('');

    const request = pending
      ? getPendingPosts(query)
      : getAdminPosts(query);

    request
      .then((response) => {
        if (!active) return;

        // Tự điều chỉnh nếu trang hiện tại
        // không còn dữ liệu sau khi kiểm duyệt.

        const lastPage = Math.max(
          1,
          response.pagination.totalPages,
        );

        if ((query.page ?? 1) > lastPage) {
          setQuery((previous) => ({
            ...previous,
            page: lastPage,
          }));

          return;
        }

        setPosts(response.items);
        setTotal(response.pagination.total);
        setTotalPages(
          response.pagination.totalPages,
        );
      })
      .catch((error: unknown) => {
        if (!active) return;

        setPosts([]);
        setTotal(0);
        setTotalPages(0);

        setError(
          error instanceof Error
            ? error.message
            : 'Không thể tải danh sách bài đăng.',
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [pending, query, reloadKey]);

  return (
    <div className="min-w-0 space-y-6 pb-10">
      {/* Breadcrumb */}

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="kk-page-title">
          Quản lý Bài đăng
        </h1>

        <ChevronRight size={22} />

        <h2 className="kk-page-title">
          {title}
        </h2>
      </div>

      {/* Bộ lọc */}

      <AdminPostFilters
        pending={pending}
        onApply={changeQuery}
        />

      {/* Tổng số bài đăng */}

      <div className="flex flex-wrap items-center justify-between gap-3">
  <div className="text-body">
    <strong className="text-brand">
      {total}
    </strong>{' '}
    Bài đăng

    {pending && selectedPosts.length > 0 && (
      <span className="ml-3 text-sm text-gray-500">
        (Đã chọn {selectedPosts.length})
      </span>
    )}
  </div>

  {pending && (
    <div className="flex items-center gap-4">
      <Button
        variant="primary"
        disabled={
          loading ||
          Boolean(error) ||
          selectedPosts.length === 0
        }
        onClick={() =>
          openBulkReview('APPROVE')
        }
      >
        Phê duyệt
      </Button>

      <Button
        variant="danger"
        disabled={
          loading ||
          Boolean(error) ||
          selectedPosts.length === 0
        }
        onClick={() =>
          openBulkReview('REJECT')
        }
      >
        Từ chối
      </Button>
    </div>
  )}
</div>

      {/* Trạng thái lỗi */}

      {error ? (
        <div
          role="alert"
          className="kk-card space-y-4 py-12 text-center"
        >
          <p className="text-danger">
            {error}
          </p>

          <Button onClick={reloadPosts}>
            Thử lại
            </Button>
        </div>
      ) : (
        <>
          {/* Danh sách bài đăng */}

          <div className="overflow-x-auto pb-4">
            {rowActionMessage && (
            <div
                role="status"
                className="mb-4 flex items-center justify-between gap-3 rounded-md border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700"
            >
                <span>{rowActionMessage}</span>

                <button
                type="button"
                onClick={() => setRowActionMessage('')}
                className="font-bold"
                >
                Đóng
                </button>
            </div>
            )}
            <table className="w-full min-w-[1100px] border-separate border-spacing-y-3">
              <thead>
  <tr className="bg-brand-pale text-brand">
    {headers.map((header, index) => (
      <th
        key={header}
        className={`
          whitespace-nowrap
          px-3 py-4
          text-center
          text-supporting
          font-bold
          ${index === 0
            ? 'rounded-l-md'
            : ''}
          ${index === headers.length - 1
            ? 'rounded-r-md'
            : ''}
        `}
      >
        {header === '__select__' ? (
          <input
            type="checkbox"
            checked={allSelected}
            disabled={
              loading ||
              Boolean(error) ||
              selectablePosts.length === 0
            }
            aria-label="Chọn tất cả bài đăng trên trang hiện tại"
            ref={(element) => {
              if (element) {
                element.indeterminate =
                  partiallySelected;
              }
            }}
            onChange={(event) =>
              toggleAllPosts(event.target.checked)
            }
            className="h-5 w-5 cursor-pointer rounded accent-brand disabled:cursor-not-allowed"
          />
        ) : (
          header
        )}
      </th>
    ))}
  </tr>
</thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={headers.length}
                      className="rounded-md bg-white py-16"
                    >
                      <div className="flex items-center justify-center gap-3 text-gray-500">
                        <Loader2
                          size={22}
                          className="animate-spin text-brand"
                        />

                        Đang tải danh sách bài đăng...
                      </div>
                    </td>
                  </tr>
                ) : posts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={headers.length}
                      className="rounded-md bg-white py-16 text-center text-gray-500"
                    >
                      {pending
                        ? 'Không có bài đăng chờ kiểm duyệt phù hợp.'
                        : 'Không tìm thấy bài đăng phù hợp.'}
                    </td>
                  </tr>
                ) : (
                  posts.map((post) => (
                    <AdminPostListRow
  key={post.id}
  post={post}
  pending={pending}
  selected={selectedIds.includes(post.id)}
  onChanged={(message) => {
  setRowActionMessage(message ?? '');
  reloadPosts();
}}
  onSelectedChange={
    pending &&
    post.moderationStatus === 'PENDING' &&
    !post.isDeleted &&
    post.currentSubmission
      ? (checked) =>
          togglePost(post.id, checked)
      : undefined
  }
/>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Phân trang */}

          {!loading && totalPages > 1 && (
            <Pagination
              page={query.page ?? 1}
              totalPages={totalPages}
              onChange={(page) =>
                changeQuery({
                    ...query,
                    page,
                })
                }
            />
          )}
        </>
      )}

      {bulkRequest && (
  <BulkReviewDialog
    action={bulkRequest.action}
    items={bulkRequest.items}
    onClose={() =>
      setBulkRequest(null)
    }
    onCompleted={reloadPosts}
  />
)}
    </div>
  );
}