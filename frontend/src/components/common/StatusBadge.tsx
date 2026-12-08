const STATUS_CONFIG: Record<
  string,
  {
    label: string;
    color: string;
  }
> = {
  PENDING: {
    label: 'Chờ duyệt',
    color: 'bg-warning text-neutral',
  },
  APPROVED: {
    label: 'Đã duyệt',
    color: 'bg-positive text-white',
  },
  REJECTED: {
    label: 'Từ chối',
    color: 'bg-danger text-white',
  },
  PUBLIC: {
    label: 'Công khai',
    color: 'bg-brand text-white',
  },
  HIDDEN: {
    label: 'Đã ẩn',
    color: 'bg-neutral text-white',
  },
  RESTRICTED: {
    label: 'Hạn chế',
    color: 'bg-danger text-white',
  },
  AVAILABLE: {
    label: 'Còn trống',
    color: 'bg-positive text-white',
  },
  RENTED: {
    label: 'Đã thuê',
    color: 'bg-neutral text-white',
  },
  ACTIVE: {
    label: 'Hoạt động',
    color: 'bg-positive text-white',
  },
  LOCKED: {
    label: 'Bị khóa',
    color: 'bg-danger text-white',
  },
};

interface StatusBadgeProps {
  status: string;
  label?: string;
}

export default function StatusBadge({
  status,
  label,
}: StatusBadgeProps) {
  if (status === 'UNRESTRICTED') {
    return (
      <span className="text-gray-400">
        —
      </span>
    );
  }

  const config = STATUS_CONFIG[status];

  return (
    <span
      className={[
        'inline-flex min-w-[84px] items-center justify-center',
        'whitespace-nowrap rounded-full px-3 py-1 text-[13px]',
        config?.color ??
          'bg-neutral text-white',
      ].join(' ')}
    >
      {label ??
        config?.label ??
        status}
    </span>
  );
}