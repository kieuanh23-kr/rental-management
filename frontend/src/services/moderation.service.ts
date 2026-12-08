import { apiRequest } from '@/lib/api';

import type { PaginatedResponse } from '@/types/api';

import type {
  AdminPostListItem,
  AdminPostQuery,
  PendingPostQuery,
  AdminPostDetail,
  AdminModerationHistoryItem,
  ApprovePostPayload,
  RejectPostPayload,
  RestrictPostPayload,
  ReviewResult,
  BulkReviewPayload,
  BulkReviewResult,
} from '@/types/moderation';

const BASE_PATH = '/admin/posts';

function buildQueryString(query: object): string {
  const params = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ''
    ) {
      params.set(key, String(value));
    }
  });

  const result = params.toString();

  return result ? `?${result}` : '';
}

// 1. Danh sách quản lý bài đăng

export function getAdminPosts(
  query: AdminPostQuery = {},
) {
  return apiRequest<
    PaginatedResponse<AdminPostListItem>
  >(
    `${BASE_PATH}${buildQueryString(query)}`,
  );
}

// 2. Danh sách bài đăng chờ kiểm duyệt

export function getPendingPosts(
  query: PendingPostQuery = {},
) {
  return apiRequest<
    PaginatedResponse<AdminPostListItem>
  >(
    `${BASE_PATH}/pending${buildQueryString(query)}`,
  );
}

// 3. Chi tiết bài đăng

export function getAdminPostDetail(id: string) {
  return apiRequest<AdminPostDetail>(
    `${BASE_PATH}/${encodeURIComponent(id)}`,
  );
}

// 4. Lịch sử kiểm duyệt

export function getAdminPostHistory(
  id: string,
  page = 1,
  limit = 10,
) {
  return apiRequest<
    PaginatedResponse<AdminModerationHistoryItem>
  >(
    `${BASE_PATH}/${encodeURIComponent(id)}/moderation-history?page=${page}&limit=${limit}`,
  );
}

export async function getAllAdminPostHistory(
  id: string,
): Promise<AdminModerationHistoryItem[]> {
  const firstPage = await getAdminPostHistory(id);

  const items = [...firstPage.items];

  for (
    let page = 2;
    page <= firstPage.pagination.totalPages;
    page++
  ) {
    const response = await getAdminPostHistory(
      id,
      page,
    );

    items.push(...response.items);
  }

  return items.map((item) => ({
    ...item,

    submissionType:
      item.submission?.submissionType ?? null,
  }));
}

// 5. Phê duyệt bài đăng

export function approvePost(
  id: string,
  payload: ApprovePostPayload,
) {
  return apiRequest<ReviewResult>(
    `${BASE_PATH}/${encodeURIComponent(id)}/approve`,
    {
      method: 'POST',
      json: { ...payload },
    },
  );
}

// 6. Từ chối bài đăng

export function rejectPost(
  id: string,
  payload: RejectPostPayload,
) {
  return apiRequest<ReviewResult>(
    `${BASE_PATH}/${encodeURIComponent(id)}/reject`,
    {
      method: 'POST',
      json: { ...payload },
    },
  );
}

// 7. Hạn chế bài đăng

export function restrictPost(
  id: string,
  payload: RestrictPostPayload,
) {
  return apiRequest<ReviewResult>(
    `${BASE_PATH}/${encodeURIComponent(id)}/restrict`,
    {
      method: 'POST',
      json: { ...payload },
    },
  );
}

// 8. Kiểm duyệt hàng loạt

export function bulkReview(
  payload: BulkReviewPayload,
) {
  return apiRequest<BulkReviewResult>(
    `${BASE_PATH}/bulk-review`,
    {
      method: 'POST',
      json: { ...payload },
    },
  );
}