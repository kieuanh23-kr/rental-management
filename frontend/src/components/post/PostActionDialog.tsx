'use client';

import {
  useEffect,
  useRef,
  useState,
} from 'react';

import Button from '@/components/common/Button';

import { ApiError } from '@/lib/api';

import {
  POST_ACTION_CONFIG,
  executePostAction,
  getPostActions,
  type ActionablePost,
  type PostAction,
} from '@/lib/post-actions';

interface PostActionDialogProps {
  post: ActionablePost;
  action: PostAction;
  onClose: () => void;
  onSuccess: (action: PostAction) => void;
}

const MODERATION_LABELS = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

export default function PostActionDialog({
  post,
  action,
  onClose,
  onSuccess,
}: PostActionDialogProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const submittingRef =
    useRef(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState('');

  const config =
    POST_ACTION_CONFIG[action];

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  async function handleConfirm() {
    if (submittingRef.current) {
      return;
    }

    if (!getPostActions(post).includes(action)) {
      setError(
        'Thao tác không phù hợp với trạng thái hiện tại của bài đăng.',
      );

      return;
    }

    submittingRef.current = true;

    setLoading(true);
    setError('');

    try {
      await executePostAction(
        String(post.id),
        action,
      );
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(
          err.errors.length > 0
            ? err.errors.join('\n')
            : err.message,
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể thực hiện thao tác.',
        );
      }

      submittingRef.current = false;
      setLoading(false);

      return;
    }

    submittingRef.current = false;
    setLoading(false);

    onSuccess(action);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="post-action-dialog-title"
      aria-describedby="post-action-dialog-description"
      className="
        fixed inset-0
        m-auto
        max-h-[calc(100%-2rem)]
        w-[calc(100%-2rem)]
        max-w-[540px]
        overflow-y-auto
        rounded-md
        bg-white
        p-8
        shadow-xl
        backdrop:bg-black/40
      "
      onCancel={(event) => {
        event.preventDefault();

        if (!submittingRef.current) {
          onClose();
        }
      }}
    >
      <div className="space-y-5">
        <h2
          id="post-action-dialog-title"
          className="kk-section-title"
        >
          {config.title}
        </h2>

        <div
          id="post-action-dialog-description"
          className="space-y-2 text-body"
        >
          <p>{config.question}</p>

          {action === 'resubmit' && (
            <div className="
              flex flex-wrap
              items-center gap-2
              rounded-md
              bg-gray-100
              p-3
            ">
              <span className="text-gray-500">
                Trạng thái kiểm duyệt sau khi gửi:
              </span>

              <strong
                className={
                  post.moderationStatus ===
                  'REJECTED'
                    ? 'text-danger'
                    : 'text-confirm'
                }
              >
                {
                  MODERATION_LABELS[
                    post.moderationStatus
                  ]
                }
              </strong>

              <span>→</span>

              <strong className="text-warning">
                Chờ duyệt
              </strong>
            </div>
          )}

          <p className="text-gray-400">
            {config.description}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="
              whitespace-pre-line
              rounded-md
              bg-red-50
              p-3
              text-sm
              text-danger
            "
          >
            {error}
          </div>
        )}

        <div className="
          flex flex-wrap
          justify-end gap-5 pt-2
        ">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            className="min-w-[110px]"
            onClick={onClose}
          >
            Hủy
          </Button>

          <Button
            type="button"
            variant={config.variant}
            loading={loading}
            disabled={loading}
            className="min-w-[110px]"
            onClick={handleConfirm}
          >
            {config.confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}