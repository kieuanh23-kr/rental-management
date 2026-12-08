'use client';

import { useState } from 'react';

import type {
  CatalogItem,
  PostListQuery,
} from '@/types/post';

interface PostFiltersProps {
  query: PostListQuery;
  rentalTypes: CatalogItem[];
  onChange: (query: PostListQuery) => void;
}

interface FilterSelectProps {
  label: string;
  value: string;
  options: {
    value: string;
    label: string;
  }[];
  onChange: (value: string) => void;
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: FilterSelectProps) {
  return (
    <label className="min-w-0">
      <span className="mb-1 block text-sm font-medium text-white">
        {label}
      </span>

      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className="h-10 w-full rounded-sm border-0 bg-white px-2 text-sm text-neutral"
      >
        <option value="">Tất cả</option>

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

export default function PostFilters({
  query,
  rentalTypes,
  onChange,
}: PostFiltersProps) {
  const [keyword, setKeyword] = useState(
    query.keyword ?? '',
  );

  function updateFilter(
    key: keyof PostListQuery,
    value: string,
  ) {
    onChange({
      ...query,
      [key]: value || undefined,
      page: 1,
    });
  }

  return (
    <div className="rounded-md bg-brand p-5">
      <form
        className="mb-4 flex items-center rounded-full bg-white p-1"
        onSubmit={(event) => {
          event.preventDefault();

          onChange({
            ...query,
            keyword: keyword.trim() || undefined,
            page: 1,
          });
        }}
      >
        <input
          value={keyword}
          onChange={(event) =>
            setKeyword(event.target.value)
          }
          placeholder="Nhập từ khóa tìm kiếm"
          className="min-w-0 flex-1 rounded-full bg-transparent px-4 py-2 text-body outline-none"
        />

        <button
          type="submit"
          className="rounded-full bg-positive px-8 py-2 text-sm font-semibold text-white hover:brightness-95"
        >
          Tìm kiếm
        </button>
      </form>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <FilterSelect
          label="Loại hình nhà trọ"
          value={query.rentalTypeId ?? ''}
          options={rentalTypes.map((item) => ({
            value: String(item.id),
            label: item.name,
          }))}
          onChange={(value) =>
            updateFilter('rentalTypeId', value)
          }
        />

        <FilterSelect
          label="Kiểm duyệt"
          value={query.moderationStatus ?? ''}
          options={[
            { value: 'PENDING', label: 'Chờ duyệt' },
            { value: 'APPROVED', label: 'Đã duyệt' },
            { value: 'REJECTED', label: 'Từ chối' },
          ]}
          onChange={(value) =>
            updateFilter('moderationStatus', value)
          }
        />

        <FilterSelect
          label="Hiển thị"
          value={query.visibilityStatus ?? ''}
          options={[
            { value: 'PUBLIC', label: 'Hiển thị' },
            { value: 'HIDDEN', label: 'Tạm ẩn' },
          ]}
          onChange={(value) =>
            updateFilter('visibilityStatus', value)
          }
        />

        <FilterSelect
          label="Hạn chế"
          value={query.restrictionStatus ?? ''}
          options={[
            {
              value: 'UNRESTRICTED',
              label: 'Không hạn chế',
            },
            {
              value: 'RESTRICTED',
              label: 'Hạn chế',
            },
          ]}
          onChange={(value) =>
            updateFilter('restrictionStatus', value)
          }
        />

        <FilterSelect
          label="Cho thuê"
          value={query.rentalStatus ?? ''}
          options={[
            { value: 'AVAILABLE', label: 'Còn trống' },
            { value: 'RENTED', label: 'Đã cho thuê' },
          ]}
          onChange={(value) =>
            updateFilter('rentalStatus', value)
          }
        />
      </div>
    </div>
  );
}