import { apiRequest } from '@/lib/api';

import type {
  PaginatedResponse,
} from '@/types/api';

import type {
  PostListItem,
  PostListQuery,
  PostDetail,
  ModerationHistoryItem,
  VisibilityStatus,
  RentalStatus,
} from '@/types/post';

export function getMyPosts(
  query: PostListQuery = {},
) {
  const params = new URLSearchParams();

  Object.entries(query).forEach(
    ([key, value]) => {
      if (
        value !== undefined &&
        value !== null &&
        value !== ''
      ) {
        params.set(key, String(value));
      }
    },
  );

  const queryString = params.toString();

  return apiRequest<
    PaginatedResponse<PostListItem>
  >(
    `/me/posts${queryString ? `?${queryString}` : ''}`,
  );
}

export function createPost(formData: FormData) {
  return apiRequest<unknown>(
    '/me/posts',
    {
      method: 'POST',
      body: formData,
    },
  );
}

export async function getMyPostDetail(
  id: string,
): Promise<PostDetail> {
  const response = await apiRequest<
    PostDetail | { post: PostDetail }
  >(
    `/me/posts/${encodeURIComponent(id)}`,
  );

  if ('post' in response) {
    return {
      ...response.post,
      ...response,
    };
  }

  return response;
}

export function getMyPostHistory(
  id: string,
  page = 1,
  limit = 10,
) {
  return apiRequest<
    PaginatedResponse<ModerationHistoryItem>
  >(
    `/me/posts/${encodeURIComponent(id)}/moderation-history?page=${page}&limit=${limit}`,
  );
}

export async function getAllMyPostHistory(
  id: string,
): Promise<ModerationHistoryItem[]> {
  const firstPage = await getMyPostHistory(
    id,
    1,
    10,
  );

  const items = [...firstPage.items];

  for (
    let page = 2;
    page <= firstPage.pagination.totalPages;
    page++
  ) {
    const response = await getMyPostHistory(
      id,
      page,
      10,
    );

    items.push(...response.items);
  }

  return items;
}

export function updatePost(
  id: string,
  formData: FormData,
) {
  return apiRequest<unknown>(
    `/me/posts/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: formData,
    },
  );
}

export function updatePostVisibility(
  id: string,
  visibilityStatus: VisibilityStatus,
) {
  return apiRequest<unknown>(
    `/me/posts/${encodeURIComponent(id)}/visibility`,
    {
      method: 'PATCH',
      json: {
        visibilityStatus,
      },
    },
  );
}

export function updatePostRentalStatus(
  id: string,
  rentalStatus: RentalStatus,
) {
  return apiRequest<unknown>(
    `/me/posts/${encodeURIComponent(id)}/rental-status`,
    {
      method: 'PATCH',
      json: {
        rentalStatus,
      },
    },
  );
}

export function deletePost(id: string) {
  return apiRequest<unknown>(
    `/me/posts/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
  );
}

export function resubmitPost(id: string) {
  return apiRequest<unknown>(
    `/me/posts/${encodeURIComponent(id)}/resubmit`,
    {
      method: 'POST',
    },
  );
}