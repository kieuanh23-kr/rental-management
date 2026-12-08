export function formatCurrency(
  value: number | string | null | undefined,
): string {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return '—';
  }

  return new Intl.NumberFormat(
    'vi-VN',
    {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    },
  ).format(Number(value));
}

export function formatDateTime(
  value: string | null | undefined,
): string {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat(
    'vi-VN',
    {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Ho_Chi_Minh',
    },
  ).format(date);
}

export function formatArea(
  value: number | string,
): string {
  return `${new Intl.NumberFormat(
    'vi-VN',
    {
      maximumFractionDigits: 2,
    },
  ).format(Number(value))} m²`;
}

export function formatSubmissionType(
  value?: string | null,
): string {
  switch (value) {
    case 'NEW':
      return 'Duyệt bài mới';

    case 'EDITED':
      return 'Duyệt bài chỉnh sửa';

    case 'REJECTED_REVIEW':
      return 'Duyệt lại bài bị từ chối';

    case 'RESTRICTED_REVIEW':
      return 'Duyệt lại bài bị hạn chế';

    default:
      return value || '—';
  }
}