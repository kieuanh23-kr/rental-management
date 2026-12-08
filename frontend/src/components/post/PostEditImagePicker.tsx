'use client';

import {
  useEffect,
  useState,
} from 'react';

import {
  X,
  Star,
} from 'lucide-react';

import PostThumbnail from '@/components/common/PostThumbnail';

import type {
  EditablePostImage,
} from '@/types/post';

interface Props {
  images: EditablePostImage[];
  coverKey: string;
  disabled?: boolean;

  onChange: (
    images: EditablePostImage[],
    coverKey: string,
  ) => void;
}

function NewImagePreview({
  file,
}: {
  file: File;
}) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    const objectUrl =
      URL.createObjectURL(file);

    setUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  if (!url) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={file.name}
      className="h-full w-full object-cover"
    />
  );
}

export default function PostEditImagePicker({
  images,
  coverKey,
  disabled = false,
  onChange,
}: Props) {
  const [error, setError] = useState('');

  function addImages(files: File[]) {
    setError('');

    const nextImages = [...images];

    for (const file of files) {
      if (
        !/\.(jpe?g|png|webp)$/i.test(file.name) ||
        (
          file.type &&
          ![
            'image/jpeg',
            'image/png',
            'image/webp',
          ].includes(file.type)
        )
      ) {
        setError(
          'Chỉ hỗ trợ ảnh JPG, JPEG, PNG và WEBP.',
        );

        return;
      }

      if (
        file.size === 0 ||
        file.size > 5 * 1024 * 1024
      ) {
        setError(
          `Ảnh "${file.name}" không hợp lệ hoặc vượt quá 5 MB.`,
        );

        return;
      }

      const key =
        `new:${file.name}:${file.size}:${file.lastModified}`;

      if (
        !nextImages.some(
          (item) => item.key === key,
        )
      ) {
        nextImages.push({
          key,
          kind: 'new',
          file,
        });
      }
    }

    if (nextImages.length > 10) {
      setError(
        'Bài đăng chỉ được có tối đa 10 hình ảnh.',
      );

      return;
    }

    onChange(
      nextImages,
      coverKey ||
        nextImages[0]?.key ||
        '',
    );
  }

  function removeImage(key: string) {
    const nextImages = images.filter(
      (item) => item.key !== key,
    );

    onChange(
      nextImages,
      key === coverKey
        ? nextImages[0]?.key ?? ''
        : coverKey,
    );

    setError('');
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <label
          className={`kk-button-primary ${
            disabled || images.length >= 10
              ? 'pointer-events-none opacity-50'
              : 'cursor-pointer'
          }`}
        >
          Chọn ảnh

          <input
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp"
            disabled={
              disabled ||
              images.length >= 10
            }
            className="sr-only"
            onChange={(event) => {
              addImages(
                Array.from(
                  event.target.files ?? [],
                ),
              );

              event.target.value = '';
            }}
          />
        </label>

        <span className="text-supporting text-gray-400">
          Tải từ 1–10 ảnh, tối đa 5 MB/ảnh.
          JPG, JPEG, PNG, WEBP.
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="text-sm text-danger"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-4">
        {images.map((item) => (
          <div
            key={item.key}
            className={`relative h-[140px] w-[140px] overflow-hidden rounded-md border-2 ${
              item.key === coverKey
                ? 'border-brand'
                : 'border-transparent'
            }`}
          >
            {item.kind === 'existing' ? (
              <PostThumbnail
                imageUrl={item.image.imageUrl}
                className="h-full w-full"
                title="Hình ảnh hiện tại"
              />
            ) : (
              <NewImagePreview
                file={item.file}
              />
            )}

            {item.kind === 'new' && (
              <span className="absolute left-1 top-1 rounded bg-brand px-2 py-1 text-xs text-white">
                Ảnh mới
              </span>
            )}

            <button
              type="button"
              disabled={disabled}
              aria-label="Xóa hình ảnh"
              onClick={() =>
                removeImage(item.key)
              }
              className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white"
            >
              <X size={16} />
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                onChange(images, item.key)
              }
              className={`absolute bottom-0 left-0 flex w-full items-center justify-center gap-1 px-1 py-2 text-xs text-white ${
                item.key === coverKey
                  ? 'bg-brand'
                  : 'bg-black/60 hover:bg-brand'
              }`}
            >
              <Star
                size={14}
                fill={
                  item.key === coverKey
                    ? 'currentColor'
                    : 'none'
                }
              />

              {item.key === coverKey
                ? 'Ảnh đại diện'
                : 'Đặt làm đại diện'}
            </button>
          </div>
        ))}
      </div>

      {images.length === 0 && (
        <p className="text-sm text-danger">
          Bài đăng phải có ít nhất một hình ảnh.
        </p>
      )}

      <p className="text-supporting text-brand">
        Đã chọn {images.length}/10 ảnh
      </p>

      <p className="text-supporting text-gray-400">
        Thay đổi hình ảnh chỉ được lưu khi
        xác nhận cập nhật bài đăng.
      </p>
    </div>
  );
}