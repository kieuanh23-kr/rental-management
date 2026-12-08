'use client';

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export default function Pagination({
  page,
  totalPages,
  onChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from(
    new Set([
      1,
      page - 1,
      page,
      page + 1,
      totalPages,
    ]),
  )
    .filter(
      (value) =>
        value >= 1 && value <= totalPages,
    )
    .sort((a, b) => a - b);

  const buttonClass =
    'flex h-8 w-8 items-center justify-center rounded-full text-sm hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-30';

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 py-6">
      <button
        type="button"
        aria-label="Trang đầu"
        className={buttonClass}
        disabled={page === 1}
        onClick={() => onChange(1)}
      >
        <ChevronsLeft size={19} />
      </button>

      <button
        type="button"
        aria-label="Trang trước"
        className={buttonClass}
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft size={19} />
      </button>

      {pages.map((value, index) => (
        <div
          key={value}
          className="flex items-center gap-2"
        >
          {index > 0 &&
            value - pages[index - 1] > 1 && (
              <span className="text-sm">
                ...
              </span>
            )}

          <button
            type="button"
            aria-current={
              value === page ? 'page' : undefined
            }
            onClick={() => onChange(value)}
            className={`${buttonClass} ${
              value === page
                ? 'bg-brand text-white hover:bg-brand'
                : ''
            }`}
          >
            {value}
          </button>
        </div>
      ))}

      <button
        type="button"
        aria-label="Trang sau"
        className={buttonClass}
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight size={19} />
      </button>

      <button
        type="button"
        aria-label="Trang cuối"
        className={buttonClass}
        disabled={page >= totalPages}
        onClick={() => onChange(totalPages)}
      >
        <ChevronsRight size={19} />
      </button>
    </div>
  );
}