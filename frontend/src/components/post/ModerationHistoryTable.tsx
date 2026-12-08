import {
  MODERATION_ACTION_LABELS,
  SUBMISSION_TYPE_LABELS,
  formatStateTransition,
} from '@/lib/moderation';

import {
  formatDateTime,
} from '@/lib/format';

import type {
  ModerationHistoryItem,
  RestrictionStatus,
} from '@/types/post';

interface ModerationHistoryTableProps {
  histories: ModerationHistoryItem[];

  restrictionStatus: RestrictionStatus;

  loading?: boolean;

  error?: string;
}

export default function ModerationHistoryTable({
  histories,
  restrictionStatus,
  loading = false,
  error,
}: ModerationHistoryTableProps) {
  const sortedHistories = [...histories].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime() ||
      b.id.localeCompare(a.id, undefined, {
        numeric: true,
      }),
  );

  const latestRestriction =
    sortedHistories.find(
      (item) => item.action === 'RESTRICT',
    );

  function getRestrictionEffect(
    item: ModerationHistoryItem,
  ) {
    if (item.action !== 'RESTRICT') {
      return '—';
    }

    if (
      typeof item.restriction?.isActive === 'boolean'
    ) {
      return item.restriction.isActive
        ? 'Còn hiệu lực'
        : 'Hết hiệu lực';
    }

    if (
      item.restriction &&
      'resolvedAt' in item.restriction
    ) {
      return item.restriction.resolvedAt
        ? 'Hết hiệu lực'
        : 'Còn hiệu lực';
    }

    if (restrictionStatus === 'UNRESTRICTED') {
      return 'Hết hiệu lực';
    }

    return item.id === latestRestriction?.id
      ? 'Còn hiệu lực'
      : 'Hết hiệu lực';
  }

  return (
    <section className="kk-card min-w-0 p-6">
      <h2 className="kk-section-title mb-4">
        Lịch sử kiểm duyệt
      </h2>

      {error ? (
        <p
          role="alert"
          className="py-8 text-center text-body text-danger"
        >
          {error}
        </p>
      ) : loading ? (
        <p className="py-8 text-center text-body text-gray-500">
          Đang tải lịch sử kiểm duyệt...
        </p>
      ) : (
        <div className="max-h-[335px] overflow-auto">
          <table className="w-full min-w-[780px] text-left text-body">
            <thead className="sticky top-0 z-10 bg-brand-pale text-brand">
              <tr>
                <th className="px-3 py-3">
                  Thời gian
                </th>

                <th className="px-3 py-3">
                  Thao tác
                </th>

                <th className="px-3 py-3">
                  Loại kiểm duyệt
                </th>

                <th className="px-3 py-3">
                  Thay đổi trạng thái
                </th>

                <th className="px-3 py-3">
                  Lý do/Ghi chú
                </th>

                <th className="px-3 py-3 text-center">
                  Hiệu lực hạn chế
                </th>
              </tr>
            </thead>

            <tbody>
              {sortedHistories.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-gray-400"
                  >
                    Chưa có lịch sử kiểm duyệt.
                  </td>
                </tr>
              ) : (
                sortedHistories.map((item) => {
                  const submissionType =
                    item.submissionType ??
                    item.submission?.submissionType;

                  const effect =
                    getRestrictionEffect(item);

                  return (
                    <tr
                      key={item.id}
                      className="border-b align-top"
                    >
                      <td className="whitespace-nowrap px-3 py-4">
                        {formatDateTime(
                          item.createdAt,
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-4">
                        {
                          MODERATION_ACTION_LABELS[
                            item.action
                          ] ?? item.action
                        }
                      </td>

                      <td className="px-3 py-4">
                        {submissionType
                          ? SUBMISSION_TYPE_LABELS[
                              submissionType
                            ]
                          : '—'}
                      </td>

                      <td className="whitespace-pre-line px-3 py-4">
                        {
                          formatStateTransition(item)
                        }
                      </td>

                      <td className="min-w-[180px] whitespace-pre-wrap break-words px-3 py-4">
                        {
                          item.reason ??
                          item.note ??
                          '—'
                        }
                      </td>

                      <td
                        className={`px-3 py-4 text-center ${
                          effect === 'Còn hiệu lực'
                            ? 'font-medium text-danger'
                            : 'text-gray-500'
                        }`}
                      >
                        {effect}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}