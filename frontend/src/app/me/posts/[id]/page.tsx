'use client';

import {
  useEffect,
  useState,
} from 'react';

import Link from 'next/link';

import { Loader2 } from 'lucide-react';

import Button from '@/components/common/Button';

import PostStatusPanel from '@/components/post/PostStatusPanel';

import ModerationHistoryTable from '@/components/post/ModerationHistoryTable';

import PostDetailContent from '@/components/post/PostDetailContent';

import {
  getMyPostDetail,
  getAllMyPostHistory,
} from '@/services/post.service';

import type {
  PostDetail,
  ModerationHistoryItem,
} from '@/types/post';

import PostActionDialog from '@/components/post/PostActionDialog';

import {
  getPostActions,
  type PostAction,
} from '@/lib/post-actions';
import { useRouter } from 'next/navigation';

interface PostDetailPageProps {
  params: {
    id: string;
  };
}

export default function MyPostDetailPage({
  params,
}: PostDetailPageProps) {
  const postId = params.id;

  const router = useRouter();

    const [
    pendingPostAction,
    setPendingPostAction,
    ] = useState<PostAction | null>(null);

  const [post, setPost] =
    useState<PostDetail | null>(null);

  const [histories, setHistories] =
    useState<ModerationHistoryItem[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [historyLoading, setHistoryLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [historyError, setHistoryError] =
    useState('');

  const [reloadKey, setReloadKey] =
    useState(0);

  // 1. Tải thông tin chi tiết

  useEffect(() => {
    let active = true;

    setLoading(true);
    setPost(null);
    setError('');

    getMyPostDetail(postId)
      .then((response) => {
        if (active) {
          setPost(response);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : 'Không thể tải thông tin bài đăng.',
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [postId, reloadKey]);

  // 2. Tải lịch sử kiểm duyệt

  useEffect(() => {
    let active = true;

    setHistoryLoading(true);
    setHistories([]);
    setHistoryError('');

    getAllMyPostHistory(postId)
      .then((response) => {
        if (active) {
          setHistories(response);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setHistoryError(
            error instanceof Error
              ? error.message
              : 'Không thể tải lịch sử kiểm duyệt.',
          );
        }
      })
      .finally(() => {
        if (active) {
          setHistoryLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [postId, reloadKey]);

  return (
    <main className="kk-user-container pb-12 pt-12">
      {/* Breadcrumb */}

      <h1 className="kk-page-title mb-10">
        <Link
          href="/me/posts"
          className="hover:text-brand"
        >
          Quản lý bài đăng cá nhân
        </Link>

        {' > '}

        Chi tiết bài đăng
      </h1>

      {/* Trạng thái loading */}

      {loading && (
        <div className="kk-card flex items-center justify-center gap-3 py-20 text-gray-500">
          <Loader2
            size={24}
            className="animate-spin text-brand"
          />

          Đang tải thông tin bài đăng...
        </div>
      )}

      {/* Trạng thái lỗi */}

      {!loading && (error || !post) && (
        <div
          role="alert"
          className="kk-card space-y-5 py-16 text-center"
        >
          <p className="text-danger">
            {
              error ||
              'Không tìm thấy bài đăng.'
            }
          </p>

          <div className="flex justify-center gap-4">
            <Link
              href="/me/posts"
              className="kk-button-outline"
            >
              Quay lại danh sách
            </Link>

            <Button
              onClick={() =>
                setReloadKey(
                  (previous) => previous + 1,
                )
              }
            >
              Thử lại
            </Button>
          </div>
        </div>
      )}

      {/* Nội dung chi tiết */}

      {!loading && post && !error && (
        <div className="space-y-8">
          <div className="grid items-stretch gap-5 lg:grid-cols-[175px_minmax(0,1fr)]">
            <PostStatusPanel post={post} />

            <ModerationHistoryTable
              histories={histories}
              restrictionStatus={
                post.restrictionStatus
              }
              loading={historyLoading}
              error={historyError}
            />
          </div>

          {/* Thanh thao tác */}

          <div className="flex flex-wrap justify-end gap-5">

            {getPostActions(post).includes('resubmit') && (
                <Button
                variant="primary"
                className="min-w-[110px] !bg-warning !text-white"
                onClick={() => {
                    setPendingPostAction('resubmit');
                }}
                >
                Gửi duyệt lại
                </Button>
            )}

            <Link
            href="/me/posts"
            className="inline-flex min-w-[110px] items-center justify-center rounded-md border border-gray-400 bg-white px-5 py-3 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-100"
            >
            Quay lại
            </Link>

            {post.allowedActions?.canEdit !== false && (
                <Link
                href={`/me/posts/${post.id}/edit`}
                className="
                    kk-button-outline
                    inline-flex
                    min-w-[110px]
                    items-center
                    justify-center
                "
                >
                Chỉnh sửa
                </Link>
            )}

            <Button
                variant="confirm"
                className="min-w-[110px]"
                onClick={() => {
                setPendingPostAction(
                    post.rentalStatus === 'AVAILABLE'
                    ? 'rent'
                    : 'available',
                );
                }}
            >
                {post.rentalStatus === 'AVAILABLE'
                ? 'Đã cho thuê'
                : 'Còn trống'}
            </Button>

            <Button
                variant="primary"
                className="min-w-[110px]"
                onClick={() => {
                setPendingPostAction(
                    post.visibilityStatus === 'PUBLIC'
                    ? 'hide'
                    : 'show',
                );
                }}
            >
                {post.visibilityStatus === 'PUBLIC'
                ? 'Tạm ẩn'
                : 'Hiển thị lại'}
            </Button>

            <Button
                variant="danger"
                className="min-w-[110px]"
                onClick={() => {
                setPendingPostAction('delete');
                }}
            >
                Xóa
            </Button>
            {pendingPostAction && (
            <PostActionDialog
                post={post}
                action={pendingPostAction}
                onClose={() => {
                setPendingPostAction(null);
                }}
                onSuccess={(completedAction) => {
                setPendingPostAction(null);

                if (completedAction === 'delete') {
                    router.replace('/me/posts');

                    return;
                }

                setReloadKey(
                    (previous) => previous + 1,
                );
                }}
            />
            )}

        </div>

        <div>
            <h2 className="kk-page-title mb-6">
              Thông tin bài đăng
            </h2>

            <PostDetailContent
              key={post.id}
              post={post}
            />
          </div>
        </div>
      )}
    </main>
  );
}