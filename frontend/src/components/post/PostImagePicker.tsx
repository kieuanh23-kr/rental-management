'use client';

import {
  useEffect,
  useState,
} from 'react';

import {
  X,
  Star,
} from 'lucide-react';

const MAX_IMAGES = 10;

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

interface PostImagePickerProps {
  images: File[];
  coverIndex: number;

  disabled?: boolean;

  onChange: (
    images: File[],
    coverIndex: number,
  ) => void;
}

function getFileKey(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function ImagePreview({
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

export default function PostImagePicker({
  images,
  coverIndex,
  disabled = false,
  onChange,
}: PostImagePickerProps) {
  const [error, setError] = useState('');

  function addImages(
    selectedFiles: File[],
  ) {
    setError('');

    const newImages = [...images];

    for (const file of selectedFiles) {
      if (
        !/\.(jpe?g|png|webp)$/i.test(file.name) ||
        (
          file.type &&
          !ALLOWED_TYPES.includes(file.type)
        )
      ) {
        setError(
          'Chỉ hỗ trợ ảnh JPG, JPEG, PNG và WEBP.',
        );

        return;
      }

      if (
        file.size === 0 ||
        file.size > MAX_FILE_SIZE
      ) {
        setError(
          `Ảnh "${file.name}" không hợp lệ hoặc vượt quá 5 MB.`,
        );

        return;
      }

      const duplicated = newImages.some(
        (image) =>
          getFileKey(image) === getFileKey(file),
      );

      if (!duplicated) {
        newImages.push(file);
      }
    }

    if (newImages.length > MAX_IMAGES) {
      setError(
        'Chỉ được tải tối đa 10 hình ảnh.',
      );

      return;
    }

    onChange(
      newImages,
      images.length === 0 ? 0 : coverIndex,
    );
  }

  function removeImage(index: number) {
    const nextImages = images.filter(
      (_, currentIndex) =>
        currentIndex !== index,
    );

    let nextCoverIndex = coverIndex;

    if (index === coverIndex) {
      nextCoverIndex = 0;
    } else if (index < coverIndex) {
      nextCoverIndex = coverIndex - 1;
    }

    onChange(
      nextImages,
      nextImages.length ? nextCoverIndex : 0,
    );

    setError('');
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <label
          className={`kk-button-primary ${
            disabled || images.length >= MAX_IMAGES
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
              images.length >= MAX_IMAGES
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

      {images.length > 0 && (
        <div className="flex flex-wrap gap-4">
          {images.map((file, index) => (
            <div
              key={getFileKey(file)}
              className={`relative h-[140px] w-[140px] overflow-hidden rounded-md border-2 ${
                index === coverIndex
                  ? 'border-brand'
                  : 'border-transparent'
              }`}
            >
              <ImagePreview file={file} />

              <button
                type="button"
                disabled={disabled}
                onClick={() => removeImage(index)}
                aria-label={`Xóa ảnh ${index + 1}`}
                className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white"
              >
                <X size={16} />
              </button>

              <button
                type="button"
                disabled={disabled}
                onClick={() =>
                  onChange(images, index)
                }
                className={`absolute bottom-0 left-0 flex w-full items-center justify-center gap-1 px-1 py-2 text-xs text-white ${
                  index === coverIndex
                    ? 'bg-brand'
                    : 'bg-black/60 hover:bg-brand'
                }`}
              >
                <Star
                  size={14}
                  fill={
                    index === coverIndex
                      ? 'currentColor'
                      : 'none'
                  }
                />

                {index === coverIndex
                  ? 'Ảnh đại diện'
                  : 'Đặt làm đại diện'}
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="text-supporting text-gray-400">
        Ảnh đầu tiên sẽ được mặc định đặt làm
        ảnh đại diện.
      </p>

      <p className="text-supporting text-brand">
        Đã chọn {images.length}/{MAX_IMAGES} ảnh
      </p>
    </div>
  );
}