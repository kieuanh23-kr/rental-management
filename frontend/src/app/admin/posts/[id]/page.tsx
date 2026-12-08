'use client';

import {
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import Link from 'next/link';

import {
  ChevronRight,
  Loader2,
} from 'lucide-react';

import StatusBadge from '@/components/common/StatusBadge';
import Button from '@/components/common/Button';

import AdminModerationHistory, {
  formatSubmissionType,
  formatModerationDate,
} from '@/components/moderation/AdminModerationHistory';

import AdminPostContent from '@/components/moderation/AdminPostContent';

import ModerationActionDialog, {
  type SingleModerationAction,
} from '@/components/moderation/ModerationActionDialog';

import {
  getAdminPostDetail,
  getAllAdminPostHistory,
} from '@/services/moderation.service';

import type {
  AdminPostDetail,
  AdminModerationHistoryItem,
} from '@/types/moderation';

interface AdminPostDetailPageProps {
  params: {
    id: string;
  };

  searchParams?: {
    from?: string;
  };
}

interface InfoFieldProps {
  label: string;
  children: ReactNode;
}

function InfoField({
  label,
  children,
}: InfoFieldProps) {
  return (
    <div className="min-w-0 space-y-3">
      <p className="text-sm font-bold">
        {label}
      </p>

      <div className="break-words text-sm">
        {children}
      </div>
    </div>
  );
}

const ACTION_BUTTON_CLASS =
  'min-w-[110px] rounded-md border px-5 py-3 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40';

export default function AdminPostDetailPage({
  params,
  searchParams,
}: AdminPostDetailPageProps) {
  const postId = params.id;

  const backHref =
    searchParams?.from === 'pending'
      ? '/admin/posts/pending'
      : '/admin/posts';

  const [post, setPost] =
    useState<AdminPostDetail | null>(null);

  const [histories, setHistories] =
    useState<AdminModerationHistoryItem[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [successMessage, setSuccessMessage] =
    useState('');

  const [reloadKey, setReloadKey] = useState(0);

  const [pendingAction, setPendingAction] =
    useState<SingleModerationAction | null>(null);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    Promise.all([
      getAdminPostDetail(postId),
      getAllAdminPostHistory(postId),
    ])
      .then(([detail, historyItems]) => {
        if (!active) return;

        setPost(detail);
        setHistories(historyItems);
      })
      .catch((requestError: unknown) => {
        if (!active) return;

        setPost(null);
        setHistories([]);

        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Không thể tải thông tin bài đăng.',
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
  }, [postId, reloadKey]);

  function reloadPost() {
    setPendingAction(null);
    setLoading(true);
    setReloadKey((previous) => previous + 1);
  }

  function handleActionSuccess(message: string) {
    setSuccessMessage(message);
    reloadPost();
  }

  const latestSubmission =
    post?.currentSubmission ??
    post?.latestSubmission;

  const isPubliclyVisible = Boolean(
    post &&
      !post.isDeleted &&
      post.moderationStatus === 'APPROVED' &&
      post.visibilityStatus === 'PUBLIC' &&
      post.restrictionStatus === 'UNRESTRICTED' &&
      post.rentalStatus === 'AVAILABLE' &&
      post.owner?.status === 'ACTIVE',
  );

  return (
    <main className="space-y-5 pb-12">

      {/* Breadcrumb */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link
          href={backHref}
          className="kk-page-title hover:text-brand"
        >
          Quản lý Bài đăng
        </Link>

        <ChevronRight size={25} />

        <h1 className="kk-page-title">
          Chi tiết Bài đăng
        </h1>
      </div>

      {/* Thông báo thành công */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-md border border-green-200 bg-green-50 px-5 py-4 text-green-700"
        >
          <span>{successMessage}</span>

          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="text-sm font-bold"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="kk-card flex items-center justify-center gap-3 py-20">
          <Loader2
            size={24}
            className="animate-spin text-brand"
          />

          <span className="text-gray-500">
            Đang tải thông tin bài đăng...
          </span>
        </div>
      ) : error || !post ? (
        <div className="kk-card space-y-5 py-16 text-center">
          <p role="alert" className="text-danger">
            {error || 'Không tìm thấy bài đăng.'}
          </p>

          <div className="flex justify-center gap-3">
            <Link
              href={backHref}
              className={`${ACTION_BUTTON_CLASS} border-gray-400 bg-white text-gray-700`}
            >
              Quay lại
            </Link>

            <Button onClick={reloadPost}>
              Thử lại
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* 1. Thông tin quản lý */}
          <section className="kk-card p-6">
            <h2 className="mb-6 text-lg font-bold">
              Thông tin quản lý
            </h2>

            <div className="grid gap-6 2xl:grid-cols-[5fr_4fr]">

              {/* Các trạng thái bài đăng */}
              <div className="grid grid-cols-2 gap-5 md:grid-cols-5">
                <InfoField label="Kiểm duyệt">
                  <StatusBadge
                    status={post.moderationStatus}
                  />
                </InfoField>

                <InfoField label="Hiển thị">
                  <StatusBadge
                    status={post.visibilityStatus}
                  />
                </InfoField>

                <InfoField label="Cho thuê">
                  <StatusBadge
                    status={post.rentalStatus}
                  />
                </InfoField>

                <InfoField label="Hạn chế">
                  <StatusBadge
                    status={post.restrictionStatus}
                  />
                </InfoField>

                <InfoField label="Tình trạng xóa">
                  <span
                    className={`inline-block rounded-full px-4 py-2 text-xs text-white ${
                      post.isDeleted
                        ? 'bg-danger'
                        : 'bg-confirm'
                    }`}
                  >
                    {post.isDeleted
                      ? 'Đã xóa'
                      : 'Chưa xóa'}
                  </span>
                </InfoField>
              </div>

              {/* Thông tin công khai và kiểm duyệt */}
              <div className="grid grid-cols-2 gap-5 border-t border-gray-300 pt-5 md:grid-cols-3 2xl:border-l 2xl:border-t-0 2xl:pl-6 2xl:pt-0">
                <InfoField label="Khả năng công khai">
                  <span
                    className={`font-bold ${
                      isPubliclyVisible
                        ? 'text-confirm'
                        : 'text-danger'
                    }`}
                  >
                    {isPubliclyVisible
                      ? 'Có thể công khai'
                      : 'Không công khai'}
                  </span>
                </InfoField>

                <InfoField label="Loại kiểm duyệt">
                  {formatSubmissionType(
                    latestSubmission?.submissionType,
                  )}
                </InfoField>

                <InfoField label="Thời gian gửi">
                  {formatModerationDate(
                    latestSubmission?.submittedAt,
                  )}
                </InfoField>
              </div>
            </div>
          </section>

          {/* 2. Thông tin người đăng và lịch sử kiểm duyệt */}
          <div className="grid gap-5 xl:grid-cols-[270px_minmax(0,1fr)]">

            {/* Thông tin người đăng */}
            <section className="kk-card p-6">
              <h2 className="mb-6 text-lg font-bold">
                Thông tin người đăng
              </h2>

              <div className="grid grid-cols-2 gap-x-4 gap-y-7">
                <InfoField label="Mã tài khoản">
                  {post.owner?.id ?? '—'}
                </InfoField>

                <InfoField label="Họ và tên">
                  {post.owner?.fullName ?? '—'}
                </InfoField>

                <InfoField label="Email">
                  {post.owner?.email ?? '—'}
                </InfoField>

                <InfoField label="Số điện thoại">
                  {post.owner?.phone ?? '—'}
                </InfoField>

                <InfoField label="Số Zalo">
                  —
                </InfoField>

                <InfoField label="Trạng thái tài khoản">
                  {post.owner?.status === 'ACTIVE' ? (
                    <span className="text-confirm">
                      Đang hoạt động
                    </span>
                  ) : post.owner?.status === 'LOCKED' ? (
                    <span className="text-danger">
                      Đã khóa
                    </span>
                  ) : (
                    '—'
                  )}
                </InfoField>
              </div>
            </section>

            <AdminModerationHistory
              items={histories}
            />
          </div>

          {/* 3. Tiêu đề và các button thao tác */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-3">
            <h2 className="kk-page-title">
              Thông tin bài đăng
            </h2>

            <div className="flex flex-wrap items-center gap-3">

              <Link
                href={backHref}
                className={`${ACTION_BUTTON_CLASS} border-gray-400 bg-white text-center text-gray-700 hover:bg-gray-50`}
              >
                Quay lại
              </Link>

              <button
                type="button"
                disabled={!post.allowedActions?.canRestrict}
                onClick={() =>
                  setPendingAction('RESTRICT')
                }
                className={`${ACTION_BUTTON_CLASS} border-danger bg-white text-danger`}
              >
                Hạn chế
              </button>

              <button
                type="button"
                disabled={!post.allowedActions?.canApprove}
                onClick={() =>
                  setPendingAction('APPROVE')
                }
                className={`${ACTION_BUTTON_CLASS} border-brand bg-brand text-white`}
              >
                Phê duyệt
              </button>

              <button
                type="button"
                disabled={!post.allowedActions?.canReject}
                onClick={() =>
                  setPendingAction('REJECT')
                }
                className={`${ACTION_BUTTON_CLASS} border-danger bg-danger text-white`}
              >
                Từ chối
              </button>
            </div>
          </div>

          {/* 4. Nội dung bài đăng */}
          <div className="2xl:max-w-[1200px]">
            <AdminPostContent
              key={post.id}
              post={post}
            />
          </div>

          {/* 5. Modal kiểm duyệt */}
          {pendingAction && (
            <ModerationActionDialog
              key={`${post.id}-${pendingAction}`}
              post={post}
              action={pendingAction}
              onClose={() => setPendingAction(null)}
              onSuccess={handleActionSuccess}
              onRefresh={reloadPost}
            />
          )}
        </>
      )}
    </main>
  );
}