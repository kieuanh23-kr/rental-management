'use client';

import { useState } from 'react';

import {
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import PostThumbnail from '@/components/common/PostThumbnail';

import type {
  PostImage,
} from '@/types/post';

interface PostGalleryProps {
  images: PostImage[];
  title: string;
}

export default function PostGallery({
  images,
  title,
}: PostGalleryProps) {
  const initialIndex = images.findIndex(
    (image) => image.isCover,
  );

  const [activeIndex, setActiveIndex] =
    useState(
      initialIndex >= 0 ? initialIndex : 0,
    );

  const currentImage = images[activeIndex];

  function previousImage() {
    setActiveIndex((previous) =>
      previous === 0
        ? images.length - 1
        : previous - 1,
    );
  }

  function nextImage() {
    setActiveIndex((previous) =>
      previous === images.length - 1
        ? 0
        : previous + 1,
    );
  }

  return (
    <div>
      <div className="relative">
        <PostThumbnail
          imageUrl={currentImage?.imageUrl}
          title={title}
          fit="contain"
          className="h-[280px] w-full bg-gray-100 sm:h-[400px]"
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Ảnh trước"
              onClick={previousImage}
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow"
            >
              <ChevronLeft size={24} />
            </button>

            <button
              type="button"
              aria-label="Ảnh tiếp theo"
              onClick={nextImage}
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow"
            >
              <ChevronRight size={24} />
            </button>

            <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
              {activeIndex + 1}/{images.length}
            </span>
          </>
        )}
      </div>

      <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
        {images.map((image, index) => (
          <button
            type="button"
            key={image.id}
            aria-label={`Xem ảnh ${index + 1}`}
            aria-pressed={index === activeIndex}
            onClick={() => setActiveIndex(index)}
            className={`shrink-0 rounded-md border-2 ${
              index === activeIndex
                ? 'border-brand'
                : 'border-transparent'
            }`}
          >
            <PostThumbnail
              imageUrl={image.imageUrl}
              title={`${title} - Ảnh ${index + 1}`}
              className="h-20 w-20"
            />
          </button>
        ))}
      </div>
    </div>
  );
}