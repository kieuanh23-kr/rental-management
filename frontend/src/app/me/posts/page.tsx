'use client';

import { useEffect, useState } from 'react';

import { Loader2 } from 'lucide-react';

import PostFilters from '@/components/post/PostFilters';
import PostListRow from '@/components/post/PostListRow';

import Button from '@/components/common/Button';
import Pagination from '@/components/common/Pagination';

import { getMyPosts } from '@/services/post.service';
import { getRentalTypes } from '@/services/catalog.service';

import type {
  CatalogItem,
  PostListItem,
  PostListQuery,
} from '@/types/post';

const INITIAL_QUERY: PostListQuery = {
  page: 1,
  limit: 10,
};


export default function MyPostsPage() {
    const [reloadKey, setReloadKey] =
    useState(0);
  const [query, setQuery] =
    useState<PostListQuery>(INITIAL_QUERY);

  const [filterKey, setFilterKey] = useState(0);

  const [posts, setPosts] = useState<
    PostListItem[]
  >([]);

  const [rentalTypes, setRentalTypes] = useState<
    CatalogItem[]
  >([]);

  const [total, setTotal] = useState(0);

  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [catalogError, setCatalogError] =
    useState('');

  useEffect(() => {
    let active = true;

    getRentalTypes()
      .then((items) => {
        if (active) {
          setRentalTypes(items);
        }
      })
      .catch(() => {
        if (active) {
          setCatalogError(
            'Không thể tải danh mục loại hình nhà trọ.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    getMyPosts(query)
      .then((response) => {
        if (!active) return;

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

        setTotal(
          response.pagination.total,
        );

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
  }, [query,reloadKey]);

  function resetFilters() {
    setQuery({
      ...INITIAL_QUERY,
    });

    setFilterKey((previous) => previous + 1);
  }

  return (
    <main className="kk-user-container pb-10 pt-12">
      <h1 className="kk-page-title mb-6">
        Quản lý bài đăng cá nhân
      </h1>

      <PostFilters
        key={filterKey}
        query={query}
        rentalTypes={rentalTypes}
        onChange={setQuery}
      />

      {catalogError && (
        <p className="mt-2 text-sm text-danger">
          {catalogError}
        </p>
      )}

      <div className="my-6 flex items-center justify-between">
        <p className="text-body">
          <strong className="text-brand">
            {total}
          </strong>{' '}
          Bài đăng
        </p>

        <Button
          variant="outline"
          onClick={resetFilters}
        >
          Xóa bộ lọc
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="kk-card py-12 text-center"
        >
          <p className="mb-4 text-danger">
            {error}
          </p>

          <Button
            onClick={() =>
              setQuery((previous) => ({
                ...previous,
              }))
            }
          >
            Thử lại
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <table className="w-full min-w-[960px] border-separate border-spacing-y-3 text-body">
            <thead>
              <tr className="bg-brand-pale text-brand">
                <th className="w-[40%] rounded-l-md px-3 py-4 text-left">
                  Thông tin bài đăng
                </th>

                <th className="w-[12%] p-3">
                  Kiểm duyệt
                </th>

                <th className="w-[12%] p-3">
                  Hiển thị
                </th>

                <th className="w-[12%] p-3">
                  Cho thuê
                </th>

                <th className="w-[12%] p-3">
                  Hạn chế
                </th>

                <th className="w-[12%] rounded-r-md p-3">
                  Thao tác
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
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
                    colSpan={6}
                    className="rounded-md bg-white py-16 text-center text-gray-500"
                  >
                    Không tìm thấy bài đăng phù hợp.
                  </td>
                </tr>
              ) : (
                posts.map((post) => (
                  <PostListRow
                    key={post.id}
                    post={post}
                    onChanged={() => {
                    setReloadKey(
                    (previous) => previous + 1,
                    );
                }}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && (
        <Pagination
          page={query.page ?? 1}
          totalPages={totalPages}
          onChange={(page) =>
            setQuery((previous) => ({
              ...previous,
              page,
            }))
          }
        />
      )}
    </main>
  );
}