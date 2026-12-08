import StatusBadge from '@/components/common/StatusBadge';

import type {
  PostDetail,
} from '@/types/post';

interface PostStatusPanelProps {
  post: PostDetail;
}

export default function PostStatusPanel({
  post,
}: PostStatusPanelProps) {
  const publiclyVisible =
    post.isPubliclyVisible ??
    (
      post.moderationStatus === 'APPROVED' &&
      post.visibilityStatus === 'PUBLIC' &&
      post.restrictionStatus === 'UNRESTRICTED' &&
      post.rentalStatus === 'AVAILABLE' &&
      post.isDeleted !== true
    );

  const statuses = [
    {
      label: 'Kiểm duyệt',
      value: post.moderationStatus,
    },
    {
      label: 'Hiển thị',
      value: post.visibilityStatus,
    },
    {
      label: 'Cho thuê',
      value: post.rentalStatus,
    },
    {
      label: 'Hạn chế',
      value: post.restrictionStatus,
    },
  ];

  return (
    <section className="kk-card p-6">
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4 lg:grid-cols-1">
        {statuses.map((item) => (
          <div
            key={item.label}
            className="space-y-2"
          >
            <p className="text-body font-semibold">
              {item.label}
            </p>

            <StatusBadge
              status={item.value}
            />
          </div>
        ))}
      </div>

      <div className="mt-5 border-t pt-4">
        <p
          className={`text-supporting font-semibold ${
            publiclyVisible
              ? 'text-positive'
              : 'text-danger'
          }`}
        >
          {publiclyVisible
            ? 'Đủ điều kiện công khai'
            : 'Không công khai'}
        </p>
      </div>
    </section>
  );
}