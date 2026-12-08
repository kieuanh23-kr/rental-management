'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import StatusBadge from '@/components/common/StatusBadge';

import {
  approvePost,
  rejectPost,
  restrictPost,
} from '@/services/moderation.service';

import type { AdminPostDetail } from '@/types/moderation';

export type SingleModerationAction =
  | 'APPROVE'
  | 'REJECT'
  | 'RESTRICT';

interface ModerationActionDialogProps {
  post: AdminPostDetail;
  action: SingleModerationAction;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onRefresh: () => void;
}

const CONFIG = {
  APPROVE: {
    title: 'Phê duyệt bài đăng',
    description:
      'Bạn có chắc chắn muốn phê duyệt bài đăng này không?',
    label: 'Ghi chú phê duyệt (Không bắt buộc)',
    placeholder: 'Nhập ghi chú phê duyệt',
    hint:
      'Nếu bài đăng đang bị hạn chế, hạn chế sẽ được tự động gỡ bỏ khi phê duyệt thành công.',
    button: 'Phê duyệt',
    buttonClass: 'border-confirm bg-confirm text-white',
    successMessage: 'Phê duyệt bài đăng thành công.',
  },
  REJECT: {
    title: 'Từ chối bài đăng',
    description:
      'Vui lòng cung cấp lý do từ chối kiểm duyệt bài đăng.',
    label: 'Lý do từ chối',
    placeholder: 'Nhập lý do từ chối',
    hint:
      'Lý do từ chối sẽ được hiển thị cho chủ sở hữu bài đăng trong lịch sử kiểm duyệt.',
    button: 'Từ chối',
    buttonClass: 'border-danger bg-danger text-white',
    successMessage: 'Từ chối bài đăng thành công.',
  },
  RESTRICT: {
    title: 'Hạn chế bài đăng',
    description:
      'Bài đăng sẽ không được công khai sau khi bị hạn chế.',
    label: 'Lý do hạn chế',
    placeholder: 'Nhập lý do hạn chế',
    hint:
      'Hạn chế chỉ được gỡ bỏ khi bài đăng được phê duyệt lại thành công.',
    button: 'Hạn chế',
    buttonClass: 'border-danger bg-white text-danger',
    successMessage: 'Hạn chế bài đăng thành công.',
  },
};

export default function ModerationActionDialog({
  post,
  action,
  onClose,
  onSuccess,
  onRefresh,
}: ModerationActionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const submittingRef = useRef(false);

  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const config = CONFIG[action];

  const required = action !== 'APPROVE';

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      dialog?.close();
    };
  }, []);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submittingRef.current) return;

    setError('');

    const text = value.trim();

    if (required && !text) {
      setError(`${config.label} không được để trống.`);
      return;
    }

    if (text.length > 1000) {
      setError('Nội dung không được vượt quá 1000 ký tự.');
      return;
    }

    if (
      post.contentVersion == null ||
      post.restrictionVersion == null
    ) {
      setError(
        'Thiếu thông tin phiên bản bài đăng. Vui lòng tải lại dữ liệu.',
      );
      return;
    }

    const versions = {
      contentVersion: String(post.contentVersion),
      restrictionVersion: String(post.restrictionVersion),
    };

    submittingRef.current = true;
    setSubmitting(true);

    try {
      if (action === 'RESTRICT') {
        await restrictPost(post.id, {
          ...versions,
          reason: text,
        });
      } else {
        const submissionId = post.currentSubmission?.id;

        if (!submissionId) {
          throw new Error(
            'Không tìm thấy phiếu chờ kiểm duyệt. Vui lòng tải lại dữ liệu.',
          );
        }

        const reviewVersions = {
          ...versions,
          submissionId,
        };

        if (action === 'APPROVE') {
          await approvePost(post.id, {
            ...reviewVersions,
            note: text || undefined,
          });
        } else {
          await rejectPost(post.id, {
            ...reviewVersions,
            reason: text,
          });
        }
      }

      onSuccess(config.successMessage);
    } catch (requestError: unknown) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Thực hiện kiểm duyệt thất bại.',
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="moderation-dialog-title"
      className="m-auto w-[calc(100%-32px)] max-w-[530px] rounded-lg bg-white p-7 shadow-xl backdrop:bg-black/40"
      onCancel={(event) => {
        event.preventDefault();

        if (!submittingRef.current) {
          onClose();
        }
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <h2
          id="moderation-dialog-title"
          className="text-xl font-bold"
        >
          {config.title}
        </h2>

        <p className="text-body">
          {config.description}
        </p>

        {action === 'APPROVE' && (
          <div className="flex items-center gap-3 rounded-md bg-gray-100 p-4">
            <StatusBadge status={post.moderationStatus} />

            <span>→</span>

            <StatusBadge status="APPROVED" />
          </div>
        )}

        <div className="space-y-2">
          <label
            htmlFor="moderation-reason"
            className="block font-bold"
          >
            {config.label}

            {required && (
              <span className="ml-1 text-danger">*</span>
            )}
          </label>

          <textarea
            id="moderation-reason"
            value={value}
            onChange={(event) =>
              setValue(event.target.value)
            }
            placeholder={config.placeholder}
            required={required}
            maxLength={1000}
            disabled={submitting}
            rows={action === 'APPROVE' ? 4 : 6}
            className="w-full resize-y rounded-md border border-gray-500 p-3 outline-none focus:border-brand focus:ring-1 focus:ring-brand"
          />

          <p className="text-right text-xs text-gray-400">
            {value.length}/1000
          </p>
        </div>

        <p className="text-sm text-gray-400">
          {config.hint}
        </p>

        {error && (
          <div
            role="alert"
            className="space-y-2 rounded-md bg-red-50 p-3 text-sm text-danger"
          >
            <p>{error}</p>

            <button
              type="button"
              onClick={onRefresh}
              disabled={submitting}
              className="font-bold underline"
            >
              Tải lại thông tin bài đăng
            </button>
          </div>
        )}

        <div className="flex justify-end gap-4 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="min-w-[110px] rounded-md border border-gray-400 bg-white px-5 py-3 font-bold text-gray-700 disabled:opacity-50"
          >
            Hủy
          </button>

          <button
            type="submit"
            disabled={
              submitting ||
              (required && !value.trim())
            }
            className={`min-w-[110px] rounded-md border px-5 py-3 font-bold disabled:cursor-not-allowed disabled:opacity-50 ${config.buttonClass}`}
          >
            {submitting
              ? 'Đang xử lý...'
              : config.button}
          </button>
        </div>
      </form>
    </dialog>
  );
}