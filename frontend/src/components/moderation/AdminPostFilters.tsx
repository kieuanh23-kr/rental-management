'use client';

import {
  useEffect,
  useState,
  useRef,
  type FormEvent,
} from 'react';

import {
  getRentalTypes,
  getProvinces,
  getWards,
} from '@/services/catalog.service';

import type { CatalogItem } from '@/types/post';

import type {
  AdminPostQuery,
  PendingPostQuery,
} from '@/types/moderation';

interface FilterOption {
  value: string;
  label: string;
}

interface AdminPostFiltersProps {
  pending?: boolean;
  onApply: (
    query: AdminPostQuery | PendingPostQuery,
  ) => void;
}

const MODERATION_OPTIONS: FilterOption[] = [
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'REJECTED', label: 'Từ chối' },
];

const VISIBILITY_OPTIONS: FilterOption[] = [
  { value: 'PUBLIC', label: 'Công khai' },
  { value: 'HIDDEN', label: 'Tạm ẩn' },
];

const RESTRICTION_OPTIONS: FilterOption[] = [
  { value: 'UNRESTRICTED', label: 'Không hạn chế' },
  { value: 'RESTRICTED', label: 'Hạn chế' },
];

const RENTAL_OPTIONS: FilterOption[] = [
  { value: 'AVAILABLE', label: 'Còn trống' },
  { value: 'RENTED', label: 'Đã cho thuê' },
];

const DELETED_OPTIONS: FilterOption[] = [
  { value: 'NOT_DELETED', label: 'Chưa xóa' },
  { value: 'DELETED', label: 'Đã xóa' },
];

const SUBMISSION_OPTIONS: FilterOption[] = [
  { value: 'NEW', label: 'Duyệt bài mới' },
  { value: 'EDITED', label: 'Duyệt bài chỉnh sửa' },
  {
    value: 'REJECTED_REVIEW',
    label: 'Duyệt lại bài bị từ chối',
  },
  {
    value: 'RESTRICTED_REVIEW',
    label: 'Duyệt lại bài bị hạn chế',
  },
];

function toOptions(items: CatalogItem[]): FilterOption[] {
  return items.map((item) => ({
    value: item.id,
    label: item.name,
  }));
}

interface FilterSelectProps {
  label: string;
  name: string;
  options: FilterOption[];
  defaultValue?: string;
  allValue?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
}

function FilterSelect({
  label,
  name,
  options,
  defaultValue = '',
  allValue = '',
  disabled,
  onChange,
}: FilterSelectProps) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-sm font-semibold">
        {label}
      </span>

      <select
        name={name}
        defaultValue={defaultValue}
        disabled={disabled}
        onChange={(event) =>
          onChange?.(event.target.value)
        }
        className="h-10 w-full rounded border border-gray-200 bg-white px-3 text-sm text-black outline-none focus:ring-2 focus:ring-white/50 disabled:opacity-70"
      >
        <option value={allValue}>Tất cả</option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function AdminPostFilters({
  pending = false,
  onApply,
}: AdminPostFiltersProps) {
  const [rentalTypes, setRentalTypes] = useState<
    CatalogItem[]
  >([]);

  const [provinces, setProvinces] = useState<
    CatalogItem[]
  >([]);

  const [wards, setWards] = useState<CatalogItem[]>([]);

  const [provinceId, setProvinceId] = useState('');

  const [formKey, setFormKey] = useState(0);

  const [catalogError, setCatalogError] = useState('');
  const [wardError, setWardError] = useState('');
  const [filterError, setFilterError] = useState('');

  const [wardLoading, setWardLoading] = useState(false);
  const appliedQueryRef = useRef<
    AdminPostQuery & PendingPostQuery
    >({
    page: 1,
    limit: 10,
    ...(!pending
        ? { deletedScope: 'NOT_DELETED' as const }
        : {}),
    });

  useEffect(() => {
    let active = true;

    Promise.all([
      getRentalTypes(),
      getProvinces(),
    ])
      .then(([types, provinceItems]) => {
        if (!active) return;

        setRentalTypes(types);
        setProvinces(provinceItems);
      })
      .catch(() => {
        if (active) {
          setCatalogError(
            'Không thể tải danh mục bộ lọc.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    setWards([]);
    setWardError('');

    if (!provinceId) {
      setWardLoading(false);
      return;
    }

    setWardLoading(true);

    getWards(provinceId)
      .then((items) => {
        if (active) {
          setWards(items);
        }
      })
      .catch(() => {
        if (active) {
          setWardError(
            'Không thể tải danh sách xã/phường.',
          );
        }
      })
      .finally(() => {
        if (active) {
          setWardLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [provinceId]);

function applyQuery(
  query: AdminPostQuery & PendingPostQuery,
) {
  const nextQuery = {
    ...query,
    page: 1,
    limit: 10,
  };

  appliedQueryRef.current = nextQuery;

  onApply(nextQuery);
}

// Chỉ áp dụng từ khóa khi nhấn Tìm kiếm.

function handleSubmit(
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault();

  const formData = new FormData(
    event.currentTarget,
  );

  const keyword = String(
    formData.get('keyword') ?? '',
  ).trim();

  applyQuery({
    ...appliedQueryRef.current,
    keyword: keyword || undefined,
  });
}

// Tự động gọi API khi bộ lọc thay đổi.

function handleFilterChange(
  event: FormEvent<HTMLFormElement>,
) {
  const target = event.target;

  if (
    !(target instanceof HTMLSelectElement) &&
    !(target instanceof HTMLInputElement)
  ) {
    return;
  }

  const { name, value } = target;

  // Không tự động tìm kiếm khi nhập từ khóa.

  if (!name || name === 'keyword') {
    return;
  }

  const nextQuery = {
    ...appliedQueryRef.current,
  };

  const fromKey = pending
    ? 'submittedFrom'
    : 'createdFrom';

  const toKey = pending
    ? 'submittedTo'
    : 'createdTo';

  // Kiểm tra khoảng ngày.

  if (name === fromKey || name === toKey) {
    const formData = new FormData(
      event.currentTarget,
    );

    const from = String(
      formData.get(fromKey) ?? '',
    );

    const to = String(
      formData.get(toKey) ?? '',
    );

    if (from && to && from > to) {
      setFilterError(
        'Ngày bắt đầu không được lớn hơn ngày kết thúc.',
      );

      return;
    }

    setFilterError('');

    Object.assign(nextQuery, {
      [fromKey]: from || undefined,
      [toKey]: to || undefined,
    });
  } else {
    Object.assign(nextQuery, {
      [name]: value || undefined,
    });
  }

  // Khi thay đổi tỉnh, bỏ xã/phường đã chọn.

  if (name === 'provinceId') {
    nextQuery.wardId = undefined;
  }

  applyQuery(nextQuery);
}

function resetFilters() {
  setProvinceId('');
  setWards([]);
  setFilterError('');
  setWardError('');

  setFormKey((previous) => previous + 1);

  applyQuery({
    page: 1,
    limit: 10,
    ...(!pending
      ? { deletedScope: 'NOT_DELETED' as const }
      : {}),
  });
}

  return (
    <form
      key={formKey}
      onSubmit={handleSubmit}
      onChange={handleFilterChange}
      className="space-y-4 rounded-md bg-brand p-4 text-white"
    >
      {/* Tìm kiếm */}

      <div className="flex items-center gap-2 rounded-full bg-white p-1.5">
        <input
          name="keyword"
          maxLength={254}
          placeholder="Nhập từ khóa tìm kiếm"
          className="min-w-0 flex-1 rounded-full bg-transparent px-4 py-2 text-sm text-black outline-none"
        />

        <button
          type="submit"
          className="rounded-full bg-confirm px-7 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          Tìm kiếm
        </button>
      </div>

      {/* Bộ lọc */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <FilterSelect
          label="Loại hình nhà trọ"
          name="rentalTypeId"
          options={toOptions(rentalTypes)}
        />

        <FilterSelect
          label="Tỉnh/Thành phố"
          name="provinceId"
          options={toOptions(provinces)}
          onChange={(value) => {
            setWards([]);
            setProvinceId(value);
          }}
        />

        <FilterSelect
          key={provinceId}
          label="Xã/Phường"
          name="wardId"
          options={toOptions(wards)}
          disabled={!provinceId || wardLoading}
        />

        {!pending && (
          <FilterSelect
            label="Kiểm duyệt"
            name="moderationStatus"
            options={MODERATION_OPTIONS}
          />
        )}

        <FilterSelect
          label="Hiển thị"
          name="visibilityStatus"
          options={VISIBILITY_OPTIONS}
        />

        <FilterSelect
          label="Hạn chế"
          name="restrictionStatus"
          options={RESTRICTION_OPTIONS}
        />

        <FilterSelect
          label="Cho thuê"
          name="rentalStatus"
          options={RENTAL_OPTIONS}
        />

        {pending ? (
          <FilterSelect
            label="Loại kiểm duyệt"
            name="submissionType"
            options={SUBMISSION_OPTIONS}
          />
        ) : (
          <FilterSelect
            label="Tình trạng xóa"
            name="deletedScope"
            options={DELETED_OPTIONS}
            defaultValue="NOT_DELETED"
            allValue="ALL"
          />
        )}

        <div className="min-w-0">
          <span className="mb-1.5 block text-sm font-semibold">
            {pending ? 'Ngày gửi duyệt' : 'Ngày tạo'}
          </span>

          <div className="grid grid-cols-2 gap-1">
            <input
              type="date"
              name={
                pending
                  ? 'submittedFrom'
                  : 'createdFrom'
              }
              aria-label="Từ ngày"
              className="h-10 min-w-0 rounded bg-white px-1 text-xs text-black outline-none"
            />

            <input
              type="date"
              name={
                pending
                  ? 'submittedTo'
                  : 'createdTo'
              }
              aria-label="Đến ngày"
              className="h-10 min-w-0 rounded bg-white px-1 text-xs text-black outline-none"
            />
          </div>
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={resetFilters}
            className="h-10 w-full rounded border border-gray-800 bg-white px-3 text-sm font-semibold text-gray-800 hover:bg-gray-100"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      </div>

      {(filterError || catalogError || wardError) && (
        <div
          role="alert"
          className="rounded bg-white/95 p-2 text-sm text-danger"
        >
          {filterError || catalogError || wardError}
        </div>
      )}
    </form>
  );
}