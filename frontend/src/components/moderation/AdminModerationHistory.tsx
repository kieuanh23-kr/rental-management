import type { AdminModerationHistoryItem } from '@/types/moderation';
import type {
  PostState,
  SubmissionType,
} from '@/types/post';

const ACTION_LABELS: Record<string, string> = {
  SUBMIT: 'Gửi duyệt',
  RESUBMIT: 'Gửi lại',
  APPROVE: 'Phê duyệt',
  REJECT: 'Từ chối',
  RESTRICT: 'Hạn chế',
};

const SUBMISSION_LABELS: Record<SubmissionType, string> = {
  NEW: 'Bài đăng mới',
  EDITED: 'Bài đăng chỉnh sửa',
  REJECTED_REVIEW: 'Duyệt lại bài bị từ chối',
  RESTRICTED_REVIEW: 'Duyệt lại bài bị hạn chế',
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  PUBLIC: 'Hiển thị',
  HIDDEN: 'Tạm ẩn',
  AVAILABLE: 'Còn trống',
  RENTED: 'Đã cho thuê',
  RESTRICTED: 'Hạn chế',
  UNRESTRICTED: 'Không hạn chế',
};

const HEADERS = [
  'Thời gian',
  'Thao tác',
  'Loại kiểm duyệt',
  'Người TH',
  'Thay đổi trạng thái',
  'Lý do/Ghi chú',
  'Nguồn hạn chế',
  'Hiệu lực hạn chế',
];

export function formatSubmissionType(
  type?: SubmissionType | null,
) {
  return type ? SUBMISSION_LABELS[type] ?? type : '—';
}

export function formatModerationDate(
  date?: string | null,
) {
  if (!date) return '—';

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return '—';
  }

  return `${value.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  })} ${value.toLocaleDateString('vi-VN')}`;
}

function formatStateChange(
  previous: PostState | null,
  next: PostState,
) {
  if (!previous) {
    return STATUS_LABELS[next.moderationStatus] ?? '—';
  }

  const keys = [
    'moderationStatus',
    'visibilityStatus',
    'rentalStatus',
    'restrictionStatus',
  ] as const;

  const changes = keys
    .filter((key) => previous[key] !== next[key])
    .map(
      (key) =>
        `${STATUS_LABELS[previous[key]]} → ${STATUS_LABELS[next[key]]}`,
    );

  return changes.join('; ') || '—';
}

interface AdminModerationHistoryProps {
  items: AdminModerationHistoryItem[];
}

export default function AdminModerationHistory({
  items,
}: AdminModerationHistoryProps) {
  return (
    <section className="kk-card min-w-0 p-6">
      <h2 className="mb-4 text-lg font-bold">
        Lịch sử kiểm duyệt
      </h2>

      <div className="max-h-[350px] overflow-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="sticky top-0 z-10 bg-brand-pale text-brand">
            <tr>
              {HEADERS.map((header) => (
                <th
                  key={header}
                  className="px-3 py-3 font-bold"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {items.length === 0 ? (
              <tr>
                <td
                  colSpan={HEADERS.length}
                  className="py-12 text-center text-gray-500"
                >
                  Chưa có lịch sử kiểm duyệt.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-gray-200"
                >
                  <td className="whitespace-nowrap px-3 py-4">
                    {formatModerationDate(item.createdAt)}
                  </td>

                  <td className="px-3 py-4">
                    {ACTION_LABELS[item.action] ?? item.action}
                  </td>

                  <td className="px-3 py-4">
                    {formatSubmissionType(
                      item.submission?.submissionType ??
                        item.submissionType,
                    )}
                  </td>

                  <td
                    className="px-3 py-4"
                    title={
                      item.actor?.fullName ??
                      item.actor?.username ??
                      ''
                    }
                  >
                    {item.actor?.role === 'ADMIN'
                      ? 'Admin'
                      : item.actor?.role === 'USER'
                        ? 'User'
                        : item.actor?.role ?? '—'}
                  </td>

                  <td className="px-3 py-4">
                    {formatStateChange(
                      item.previousState,
                      item.newState,
                    )}
                  </td>

                  <td className="max-w-[250px] whitespace-pre-wrap break-words px-3 py-4">
                    {[item.reason, item.note]
                      .filter(Boolean)
                      .join('\n') || '—'}
                  </td>

                  <td className="px-3 py-4 text-center">
                    {item.restriction
                      ? item.restriction.reportId
                        ? `BC${item.restriction.reportId}`
                        : 'Trực tiếp'
                      : '—'}
                  </td>

                  <td className="px-3 py-4 text-center">
                    {item.restriction ? (
                      <span
                        className={
                          item.restriction.isActive
                            ? 'text-danger'
                            : 'text-gray-400'
                        }
                      >
                        {item.restriction.isActive
                          ? 'Còn hiệu lực'
                          : 'Hết hiệu lực'}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}