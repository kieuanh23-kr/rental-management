'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import Button from '@/components/common/Button';

import {
  bulkReview,
} from '@/services/moderation.service';

import type {
  BulkReviewItem,
  BulkReviewResult,
} from '@/types/moderation';

interface BulkReviewDialogProps {
  action: 'APPROVE' | 'REJECT';
  items: BulkReviewItem[];

  onClose: () => void;
  onCompleted: () => void;
}

export default function BulkReviewDialog({
  action,
  items,
  onClose,
  onCompleted,
}: BulkReviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const [content, setContent] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState('');

  const [requestFailed, setRequestFailed] =
    useState(false);

  const [result, setResult] =
    useState<BulkReviewResult | null>(null);

  const isApprove = action === 'APPROVE';

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      submittingRef.current ||
      requestFailed ||
      result ||
      items.length === 0 ||
      items.length > 100
    ) {
      return;
    }

    const value = content.trim();

    if (!isApprove && !value) {
      setError(
        'Vui lòng nhập lý do từ chối.',
      );

      return;
    }

    if (Array.from(value).length > 1000) {
      setError(
        'Nội dung không được vượt quá 1000 ký tự.',
      );

      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setError('');

    try {
      const response = await bulkReview(
        isApprove
          ? {
              action: 'APPROVE',
              items,
              ...(value
                ? { note: value }
                : {}),
            }
          : {
              action: 'REJECT',
              items,
              reason: value,
            },
      );

      setResult(response);

      onCompleted();
    } catch (error: unknown) {
      setError(
        error instanceof Error
          ? error.message
          : 'Không thể thực hiện kiểm duyệt hàng loạt.',
      );

      setRequestFailed(true);

      // Tải lại để kiểm tra trạng thái thực tế
      // trước khi thực hiện lại thao tác.

      onCompleted();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="bulk-review-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!submittingRef.current) {
          onClose();
        }
      }}
      className="m-auto max-h-[90vh] w-11/12 max-w-xl overflow-y-auto rounded-lg bg-white p-8 text-black shadow-xl backdrop:bg-black/40"
    >
      {result ? (
        <div className="space-y-6">
          <h2
            id="bulk-review-title"
            className="text-xl font-bold"
          >
            Kết quả kiểm duyệt hàng loạt
          </h2>

          <p className="text-sm text-gray-500">
            {isApprove
              ? 'Phê duyệt bài đăng'
              : 'Từ chối bài đăng'}
          </p>

          {/* Tổng hợp kết quả */}

          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-md border border-gray-400 p-4 text-center">
              <p>Tổng</p>

              <strong className="mt-2 block text-lg">
                {result.total}
              </strong>
            </div>

            <div className="rounded-md border border-gray-400 p-4 text-center">
              <p>Thành công</p>

              <strong className="mt-2 block text-lg text-confirm">
                {result.successCount}
              </strong>
            </div>

            <div className="rounded-md border border-gray-400 p-4 text-center">
              <p>Thất bại</p>

              <strong className="mt-2 block text-lg text-danger">
                {result.failedCount}
              </strong>
            </div>
          </div>

          {/* Kết quả từng bài đăng */}

          <div className="max-h-72 overflow-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-brand-pale text-brand">
                  <th className="p-3">
                    Mã bài đăng
                  </th>

                  <th className="p-3">
                    Kết quả
                  </th>

                  <th className="p-3">
                    Lý do
                  </th>
                </tr>
              </thead>

              <tbody>
                {result.results.map((item) => (
                  <tr
                    key={item.postId}
                    className="border-b"
                  >
                    <td className="p-3">
                      {item.postId}
                    </td>

                    <td
                      className={`p-3 font-medium ${
                        item.success
                          ? 'text-confirm'
                          : 'text-danger'
                      }`}
                    >
                      {item.success
                        ? 'Thành công'
                        : item.processed
                          ? 'Thất bại'
                          : 'Chưa xử lý'}
                    </td>

                    <td className="p-3">
                      {item.success
                        ? '—'
                        : item.message}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {result.failedCount > 0 && (
            <p className="text-sm text-gray-500">
              Vui lòng kiểm tra lại các bài đăng
              xử lý không thành công.
            </p>
          )}

          <div className="flex justify-end">
            <Button
              variant="outline"
              onClick={onClose}
            >
              Đóng
            </Button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          <h2
            id="bulk-review-title"
            className="text-xl font-bold"
          >
            {isApprove
              ? 'Phê duyệt hàng loạt'
              : 'Từ chối hàng loạt'}
          </h2>

          <p className="text-body">
            Bạn đang thực hiện{' '}
            {isApprove
              ? 'phê duyệt'
              : 'từ chối'}{' '}
            <strong>{items.length}</strong>{' '}
            bài đăng đã chọn.
          </p>

          <label className="block">
            <span className="mb-2 block font-bold">
              {isApprove
                ? 'Ghi chú phê duyệt (Không bắt buộc)'
                : 'Lý do từ chối'}

              {!isApprove && (
                <span className="text-danger">
                  {' '}*
                </span>
              )}
            </span>

            <textarea
              value={content}
              onChange={(event) => {
                setContent(event.target.value);
                setError('');
              }}
              required={!isApprove}
              maxLength={1000}
              rows={5}
              disabled={submitting || requestFailed}
              placeholder={
                isApprove
                  ? 'Nhập ghi chú chung'
                  : 'Nhập lý do từ chối chung'
              }
              className="w-full resize-y rounded-md border border-gray-700 p-3 outline-none focus:ring-2 focus:ring-brand"
            />

            <span className="mt-1 block text-right text-xs text-gray-500">
              {content.length}/1000
            </span>
          </label>

          <p className="text-sm text-gray-500">
            {isApprove
              ? 'Ghi chú được áp dụng cho tất cả bài đăng được phê duyệt thành công.'
              : 'Lý do này được áp dụng cho tất cả bài đăng được từ chối thành công.'}
          </p>

          {error && (
            <div
              role="alert"
              className="space-y-1 rounded-md bg-red-50 p-3 text-sm text-danger"
            >
              <p>{error}</p>

              {requestFailed && (
                <p>
                  Hãy đóng hộp thoại và kiểm tra
                  lại danh sách trước khi thử lại.
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={onClose}
            >
              {requestFailed ? 'Đóng' : 'Hủy'}
            </Button>

            {!requestFailed && (
              <Button
                type="submit"
                variant={
                  isApprove
                    ? 'primary'
                    : 'danger'
                }
                disabled={
                  submitting ||
                  items.length === 0 ||
                  items.length > 100 ||
                  (!isApprove &&
                    !content.trim())
                }
              >
                {submitting
                  ? 'Đang xử lý...'
                  : isApprove
                    ? 'Phê duyệt'
                    : 'Từ chối'}
              </Button>
            )}
          </div>
        </form>
      )}
    </dialog>
  );
}