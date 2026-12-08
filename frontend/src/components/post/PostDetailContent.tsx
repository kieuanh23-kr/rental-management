import {
  Phone,
} from 'lucide-react';

import PostGallery from '@/components/post/PostGallery';

import {
  formatCurrency,
  formatArea,
} from '@/lib/format';

import type {
  PostDetail,
} from '@/types/post';

interface PostDetailContentProps {
  post: PostDetail;
}

function InfoItem({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div className="space-y-2">
      <p className="text-body font-semibold">
        {label}
      </p>

      <p className="whitespace-pre-wrap break-words text-body">
        {value || 'Chưa cập nhật'}
      </p>
    </div>
  );
}

function formatCost(
  value?: string | number | null,
  unit = '',
) {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return 'Chưa cập nhật';
  }

  return `${formatCurrency(value)}${unit}`;
}

export default function PostDetailContent({
  post,
}: PostDetailContentProps) {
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
    '';

  const images =
    post.images?.length
      ? post.images
      : post.coverImage
        ? [post.coverImage]
        : [];

  const costs = [
    {
      label: 'Tiền cọc',
      value: formatCost(post.deposit),
    },
    {
      label: 'Tiền điện',
      value: formatCost(
        post.electricityPrice,
        '/kWh',
      ),
    },
    {
      label: 'Tiền nước',
      value: formatCost(
        post.waterPrice,
        '/m³',
      ),
    },
    {
      label: 'Chi phí khác',
      value:
        post.otherCosts || 'Chưa cập nhật',
    },
  ];

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(240px,1fr)]">
      {/* Cột thông tin bài đăng */}

      <section className="kk-card min-w-0 p-5">
        <PostGallery
          images={images}
          title={post.title}
        />

        <div className="mt-6 space-y-3">
          <h2 className="kk-page-title break-words">
            {post.title}
          </h2>

          <p className="text-lg font-bold text-brand">
            {formatCurrency(post.rentPrice)}/tháng
          </p>

          <p className="text-supporting text-gray-400">
            Ngày đăng:{' '}
            {new Date(
              post.createdAt,
            ).toLocaleDateString('vi-VN')}
          </p>
        </div>

        <hr className="my-7" />

        <div className="space-y-6">
          <h3 className="kk-section-title">
            Thông tin nhà trọ
          </h3>

          <div className="grid gap-6 md:grid-cols-2">
            <InfoItem
              label="Địa chỉ"
              value={address}
            />

            <InfoItem
              label="Loại hình phòng trọ · Diện tích"
              value={[
                rentalType,
                formatArea(post.area),
              ]
                .filter(Boolean)
                .join(' · ')}
            />
          </div>

          <InfoItem
            label="Mô tả chi tiết"
            value={post.description}
          />

          <div>
            <p className="mb-3 text-body font-semibold">
              Tiện ích
            </p>

            {post.amenities?.length ? (
              <div className="flex flex-wrap gap-3">
                {post.amenities.map((item) => (
                  <span
                    key={item.id}
                    className="rounded-full bg-brand-pale px-3 py-1.5 text-supporting font-medium text-brand"
                  >
                    {item.name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-body text-gray-400">
                Chưa cập nhật tiện ích.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Cột bên phải */}

      <aside className="space-y-5">
        <section className="kk-card p-5">
          <h3 className="kk-section-title mb-4">
            Thông tin liên hệ
          </h3>

          <p className="mb-4 text-lg font-bold text-brand">
            {
              post.contactName ||
              'Người đăng bài'
            }
          </p>

          <div className="space-y-3">
            {post.contactPhone && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-positive text-white">
                  <Phone
                    size={16}
                    fill="currentColor"
                  />
                </span>

                <a
                  href={`tel:${post.contactPhone}`}
                  className="rounded-full bg-positive px-4 py-1.5 text-sm text-white"
                >
                  {post.contactPhone}
                </a>
              </div>
            )}

            {post.zaloPhone && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-brand-light px-3 py-1.5 text-sm text-white">
                  Zalo
                </span>

                <a
                  href={`https://zalo.me/${post.zaloPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-brand-light px-4 py-1.5 text-sm text-white"
                >
                  {post.zaloPhone}
                </a>
              </div>
            )}
          </div>
        </section>

        <section className="kk-card p-5">
          <h3 className="kk-section-title mb-3">
            Chi phí liên quan
          </h3>

          {costs.map((cost) => (
            <div
              key={cost.label}
              className="flex justify-between gap-3 border-b py-4 text-body last:border-b-0"
            >
              <span className="shrink-0 font-semibold">
                {cost.label}
              </span>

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