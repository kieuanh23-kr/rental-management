'use client';

import { useState } from 'react';

import {
  ChevronLeft,
  ChevronRight,
  Phone,
} from 'lucide-react';

import PostThumbnail from '@/components/common/PostThumbnail';

import {
  formatCurrency,
  formatArea,
} from '@/lib/format';

import type { AdminPostDetail } from '@/types/moderation';

interface AdminPostContentProps {
  post: AdminPostDetail;
}

function formatCost(value?: string | number | null) {
  if (value === undefined || value === null || value === '') {
    return '—';
  }

  return formatCurrency(value);
}

export default function AdminPostContent({
  post,
}: AdminPostContentProps) {
  const images = post.images ?? [];

  const [activeIndex, setActiveIndex] = useState(() => {
    const coverIndex = images.findIndex((image) => image.isCover);

    return coverIndex >= 0 ? coverIndex : 0;
  });

  const activeImage =
    images[activeIndex] ?? images[0];

  const address = [
    post.addressDetail,
    post.wardName ?? post.ward?.name,
    post.provinceName ?? post.province?.name,
  ]
    .filter(Boolean)
    .join(', ');

  const rentalType =
    post.rentalTypeName ??
    post.rentalType?.name ??
    '—';

  function changeImage(direction: number) {
    if (images.length === 0) return;

    setActiveIndex(
      (previous) =>
        (previous + direction + images.length) %
        images.length,
    );
  }

  const costs = [
    {
      label: 'Tiền cọc',
      value: formatCost(post.deposit),
    },
    {
      label: 'Tiền điện',
      value: formatCost(post.electricityPrice),
    },
    {
      label: 'Tiền nước',
      value: formatCost(post.waterPrice),
    },
    {
      label: 'Chi phí khác',
      value: post.otherCosts || '—',
    },
  ];

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(240px,1fr)]">

      {/* Nội dung chính */}
      <section className="kk-card min-w-0 space-y-5 p-5">

        {/* Hình ảnh */}
        <div className="relative overflow-hidden rounded-md bg-gray-100">
          {activeImage ? (
            <PostThumbnail
              imageUrl={activeImage.imageUrl}
              title={post.title}
              className="aspect-[2/1] w-full [&_img]:object-contain"
            />
          ) : (
            <div className="flex aspect-[2/1] items-center justify-center text-gray-500">
              Không có hình ảnh
            </div>
          )}

          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Ảnh trước"
                onClick={() => changeImage(-1)}
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow"
              >
                <ChevronLeft size={22} />
              </button>

              <button
                type="button"
                aria-label="Ảnh tiếp theo"
                onClick={() => changeImage(1)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow"
              >
                <ChevronRight size={22} />
              </button>
            </>
          )}
        </div>

        {/* Danh sách ảnh thu nhỏ */}
        <div className="flex gap-3 overflow-x-auto pb-2">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              aria-label={`Xem ảnh ${index + 1}`}
              onClick={() => setActiveIndex(index)}
              className={`shrink-0 overflow-hidden rounded-md border-2 ${
                activeIndex === index
                  ? 'border-brand'
                  : 'border-transparent'
              }`}
            >
              <PostThumbnail
                imageUrl={image.imageUrl}
                title={post.title}
                className="h-[75px] w-[75px]"
              />
            </button>
          ))}
        </div>

        {/* Tiêu đề và giá thuê */}
        <div className="space-y-3">
          <h2 className="text-2xl font-bold">
            {post.title}
          </h2>

          <p className="text-lg font-bold text-brand">
            {formatCurrency(post.rentPrice)}/tháng
          </p>

          <p className="text-sm text-gray-400">
            Ngày đăng:{' '}
            {new Date(post.createdAt).toLocaleDateString(
              'vi-VN',
            )}
          </p>
        </div>

        <hr className="border-gray-300" />

        {/* Thông tin nhà trọ */}
        <div className="space-y-5">
          <h3 className="text-lg font-bold">
            Thông tin nhà trọ
          </h3>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-2 font-bold">Địa chỉ</p>
              <p>{address || '—'}</p>
            </div>

            <div>
              <p className="mb-2 font-bold">
                Loại hình phòng trọ · Diện tích
              </p>

              <p>
                {rentalType} · {formatArea(post.area)}
              </p>
            </div>
          </div>

          <div>
            <h4 className="mb-2 font-bold">
              Mô tả chi tiết
            </h4>

            <p className="whitespace-pre-wrap break-words">
              {post.description}
            </p>
          </div>

          <div>
            <h4 className="mb-3 font-bold">Tiện ích</h4>

            <div className="flex flex-wrap gap-2">
              {post.amenities.length > 0 ? (
                post.amenities.map((amenity) => (
                  <span
                    key={amenity.id}
                    className="rounded-full bg-brand-pale px-3 py-1 text-sm text-brand"
                  >
                    {amenity.name}
                  </span>
                ))
              ) : (
                <span className="text-gray-400">
                  Không có thông tin tiện ích.
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Cột thông tin bên phải */}
      <aside className="space-y-5">

        <section className="kk-card space-y-4 p-5">
          <h3 className="text-lg font-bold">
            Thông tin liên hệ
          </h3>

          <p className="text-lg font-bold text-brand">
            {post.contactName || '—'}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-confirm p-2 text-white">
              <Phone size={16} />
            </span>

            <a
              href={`tel:${post.contactPhone}`}
              className="rounded-full bg-confirm px-4 py-2 text-sm text-white"
            >
              {post.contactPhone}
            </a>
          </div>

          {post.zaloPhone && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-pale px-3 py-2 text-sm font-bold text-brand">
                Zalo
              </span>

              <span className="rounded-full bg-brand-pale px-3 py-2 text-sm text-brand">
                {post.zaloPhone}
              </span>
            </div>
          )}
        </section>

        <section className="kk-card p-5">
          <h3 className="mb-4 text-lg font-bold">
            Chi phí liên quan
          </h3>

          {costs.map((cost) => (
            <div
              key={cost.label}
              className="flex items-start justify-between gap-3 border-b py-3 text-sm"
            >
              <strong className="shrink-0">
                {cost.label}
              </strong>

              <span className="break-words text-right">
                {cost.value}
              </span>
            </div>
          ))}
        </section>
      </aside>
    </div>
  );
}