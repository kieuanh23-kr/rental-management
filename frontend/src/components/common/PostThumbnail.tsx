'use client';

import { useEffect, useState } from 'react';
import { ImageIcon } from 'lucide-react';

import { getAccessToken } from '@/lib/auth';
import { getImageUrl } from '@/lib/api';

interface PostThumbnailProps {
  imageUrl?: string | null;
  title?: string;
  className?: string;
  fit?: 'cover' | 'contain';
}

export default function PostThumbnail({
  imageUrl,
  title,
  className = '',
  fit = 'cover',
}: PostThumbnailProps) {
  const [src, setSrc] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;

    const controller = new AbortController();

    setSrc(null);

    async function loadImage() {
      if (!imageUrl) return;

      try {
        const url = getImageUrl(imageUrl);

        const token = getAccessToken();

        const response = await fetch(url, {
          signal: controller.signal,

          headers: token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : {},
        });

        if (!response.ok) {
          throw new Error('Không tải được ảnh.');
        }

        const blob = await response.blob();

        if (!active) return;

        objectUrl = URL.createObjectURL(blob);

        setSrc(objectUrl);
      } catch {
        if (active) {
          setSrc(null);
        }
      }
    }

    void loadImage();

    return () => {
      active = false;

      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [imageUrl]);

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-gray-200 ${className}`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={title ?? 'Ảnh đại diện bài đăng'}
          className={`h-full w-full ${
                fit === 'contain'
                    ? 'object-contain'
                    : 'object-cover'
                }`}
        />
      ) : (
        <div className="flex flex-col items-center gap-1 text-gray-500">
          <ImageIcon size={22} />

          <span className="text-[10px]">
            Ảnh đại diện
          </span>
        </div>
      )}
    </div>
  );
}