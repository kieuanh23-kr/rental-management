'use client';

import { Menu } from 'lucide-react';

import PostThumbnail from '@/components/common/PostThumbnail';
import StatusBadge from '@/components/common/StatusBadge';

import {
  formatCurrency,
  formatArea,
} from '@/lib/format';

import type { PostListItem } from '@/types/post';

interface PostListRowProps {
  post: PostListItem;
  onChanged: () => void;
}

import Link from 'next/link';

import PostActionDialog from '@/components/post/PostActionDialog';

import {
  getPostActions,
  POST_ACTION_CONFIG,
  type PostAction,
} from '@/lib/post-actions';

import {useState} from 'react';

export default function PostListRow({
  post,
  onChanged,
}: PostListRowProps) {
  const address = [
    post.wardName ?? post.ward?.name,
    post.provinceName ?? post.province?.name,
  ]
    .filter(Boolean)
    .join(', ');

  const rentalType =
    post.rentalTypeName ??
    post.rentalType?.name ??
    '';

  const imageUrl =
    post.coverImage?.imageUrl ??
    post.coverImageUrl;

    const [
    pendingPostAction,
    setPendingPostAction,
    ] = useState<PostAction | null>(null);

    const availablePostActions =
    getPostActions(post);

  return (
    <tr className="bg-white shadow-card">
      <td className="rounded-l-md p-3">
        <div className="flex items-center gap-4">
          <PostThumbnail
            imageUrl={imageUrl}
            title={post.title}
            className="h-[90px] w-[90px]"
          />

          <div className="min-w-0 space-y-2">
            <Link
                href={`/me/posts/${post.id}`}
                className="line-clamp-2 text-body font-bold hover:text-brand hover:underline"
                >
                {post.title}
            </Link>

            <p className="text-supporting text-neutral">
              {[
                rentalType,
                formatArea(post.area),
                address,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-body font-bold text-brand">
                {formatCurrency(post.rentPrice)}/tháng
              </span>

              <span className="text-supporting text-gray-400">
                {new Date(
                  post.createdAt,
                ).toLocaleDateString('vi-VN')}
              </span>
            </div>
          </div>
        </div>
      </td>

      <td className="p-3 text-center">
        <StatusBadge
          status={post.moderationStatus}
        />
      </td>

      <td className="p-3 text-center">
        <StatusBadge
          status={post.visibilityStatus}
        />
      </td>

      <td className="p-3 text-center">
        <StatusBadge
          status={post.rentalStatus}
        />
      </td>

      <td className="p-3 text-center">
        <StatusBadge
          status={post.restrictionStatus}
        />
      </td>

      <td className="rounded-r-md p-3 text-center">
        <details className="relative inline-block">
          <summary
            aria-label="Thao tác bài đăng"
            className="flex cursor-pointer list-none items-center justify-center p-2 hover:text-brand"
          >
            <Menu size={23} />
          </summary>

          <div className="absolute right-0 z-20 mt-1 w-48 rounded-md border bg-white p-1 text-left text-sm shadow-lg">
            <Link
                href={`/me/posts/${post.id}`}
                className="block rounded px-3 py-2 hover:bg-brand-pale hover:text-brand"
                >
                Xem chi tiết
            </Link>
            <Link
                href={`/me/posts/${post.id}/edit`}
                className="block rounded px-3 py-2 hover:bg-brand-pale hover:text-brand"
                >
                Chỉnh sửa
            </Link>
                    {availablePostActions.map((action) => (
                    <button
                    key={action}
                    type="button"
                    className={`
                        block w-full rounded px-3 py-2
                        text-left text-sm
                        hover:bg-brand-pale
                        hover:text-brand
                        ${
                        action === 'delete'
                            ? 'text-danger'
                            : ''
                        }
                    `}
                    onClick={(event) => {
                        const menu =
                        event.currentTarget.closest('details');

                        if (menu) {
                        menu.open = false;
                        }

                        setPendingPostAction(action);
                    }}
                    >
                    {POST_ACTION_CONFIG[action].label}
                    </button>
                ))}
                </div>
            </details>

            {pendingPostAction && (
                <PostActionDialog
                post={post}
                action={pendingPostAction}
                onClose={() => {
                    setPendingPostAction(null);
                }}
                onSuccess={() => {
                    setPendingPostAction(null);

                    onChanged();
                }}
                />
            )}
            </td>
        </tr>
        );
        }