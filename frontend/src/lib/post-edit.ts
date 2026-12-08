import type {
  EditablePostImage,
} from '@/types/post';

export function appendPostEditImages(
  formData: FormData,
  images: EditablePostImage[],
  coverKey: string,
): void {
  if (images.length < 1 || images.length > 10) {
    throw new Error(
      'Bài đăng phải có từ 1 đến 10 hình ảnh.',
    );
  }

  const coverIndex = images.findIndex(
    (image) => image.key === coverKey,
  );

  if (coverIndex < 0) {
    throw new Error(
      'Vui lòng chọn hình ảnh đại diện.',
    );
  }

  const imageRefs: string[] = [];

  let newImageIndex = 0;

  for (const image of images) {
    if (image.kind === 'existing') {
      imageRefs.push(
        `existing:${image.image.id}`,
      );
    } else {
      imageRefs.push(
        `new:${newImageIndex}`,
      );

      formData.append(
        'images',
        image.file,
      );

      newImageIndex++;
    }
  }

  formData.set(
    'imageRefs',
    JSON.stringify(imageRefs),
  );

  formData.set(
    'coverIndex',
    String(coverIndex),
  );
}