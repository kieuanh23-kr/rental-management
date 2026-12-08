'use client';

import {
  useEffect,
  useState,
} from 'react';

import type {
  FormEvent,
} from 'react';

import Link from 'next/link';

import { useRouter } from 'next/navigation';

import Button from '@/components/common/Button';
import StatusBadge from '@/components/common/StatusBadge';
import PostFormSection from '@/components/post/PostFormSection';
import PostEditImagePicker from '@/components/post/PostEditImagePicker';

import Input from '@/components/common/Input';
import Select from '@/components/common/Select';
import PostNumberInput from '@/components/post/PostNumberInput';

import {
  getRentalTypes,
  getProvinces,
  getWards,
  getAmenities,
} from '@/services/catalog.service';

import {
  getMyPostDetail,
  getAllMyPostHistory,
  updatePost,
} from '@/services/post.service';

import {
  appendPostEditImages,
} from '@/lib/post-edit';

import type {
  CatalogItem,
  PostDetail,
  EditablePostImage,
  ModerationHistoryItem,
} from '@/types/post';



interface EditPostPageProps {
  params: {
    id: string;
  };
}

interface EditPostFormProps {
  post: PostDetail;
  rentalTypes: CatalogItem[];
  provinces: CatalogItem[];
  amenities: CatalogItem[];
  history: ModerationHistoryItem[];
}


function toOptions(items: CatalogItem[]) {
  return items.map((item) => ({
    value: String(item.id),
    label: item.name,
  }));
}

function EditPostForm({
  post,
  rentalTypes,
  provinces,
  amenities,
  history,
}: EditPostFormProps) {
  const router = useRouter();

  const [provinceId, setProvinceId] =
    useState(
      String(
        post.provinceId ??
        post.province?.id ??
        '',
      ),
    );

  const [wardId, setWardId] =
    useState(
      String(
        post.wardId ??
        post.ward?.id ??
        '',
      ),
    );

  const [wards, setWards] =
    useState<CatalogItem[]>([]);

  const [loadingWards, setLoadingWards] =
    useState(false);

  const [wardError, setWardError] =
    useState('');

  const [amenityIds, setAmenityIds] =
    useState<string[]>(
      post.amenities.map(
        (item) => String(item.id),
      ),
    );

  const [images, setImages] =
    useState<EditablePostImage[]>(() =>
      [...post.images]
        .sort(
          (a, b) =>
            (a.sortOrder ?? 0) -
            (b.sortOrder ?? 0),
        )
        .map((image) => ({
          key: `existing:${image.id}`,
          kind: 'existing',
          image,
        })),
    );

  const [coverKey, setCoverKey] =
    useState(() => {
      const cover =
        post.images.find(
          (image) => image.isCover,
        ) ?? post.images[0];

      return cover
        ? `existing:${cover.id}`
        : '';
    });

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState('');

  useEffect(() => {
    let cancelled = false;

    setWardError('');

    if (!provinceId) {
      setWards([]);
      setLoadingWards(false);
      return;
    }

    setLoadingWards(true);

    getWards(provinceId)
      .then((result) => {
        if (!cancelled) {
          setWards(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setWards([]);
          setWardError(
            'Không thể tải danh sách phường/xã.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingWards(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [provinceId]);

  function toggleAmenity(id: string) {
    setAmenityIds((current) =>
      current.includes(id)
        ? current.filter(
            (item) => item !== id,
          )
        : [...current, id],
    );
  }

  const publiclyVisible =
    post.isPubliclyVisible ??
    (
      post.moderationStatus === 'APPROVED' &&
      post.visibilityStatus === 'PUBLIC' &&
      post.restrictionStatus === 'UNRESTRICTED' &&
      post.rentalStatus === 'AVAILABLE' &&
      !post.isDeleted
    );

  const sortedHistory = [...history].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime(),
  );

  const rejectionHistory =
    sortedHistory.find(
      (item) => item.action === 'REJECT',
    );

  const restrictionHistory =
    sortedHistory.find(
      (item) => item.action === 'RESTRICT',
    );

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (saving) {
      return;
    }

    setError('');

    if (!post.contentVersion) {
      setError(
        'Không xác định được phiên bản bài đăng. Vui lòng tải lại trang.',
      );
      return;
    }

    if (loadingWards || wardError) {
      setError(
        'Vui lòng kiểm tra lại thông tin địa chỉ.',
      );
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData(
        event.currentTarget,
      );

      const requiredFields = [
        'rentalTypeId',
        'provinceId',
        'wardId',
        'title',
        'description',
        'addressDetail',
        'area',
        'rentPrice',
        'contactPhone',
      ];

      for (const name of requiredFields) {
        const value = String(
          formData.get(name) ?? '',
        ).trim();

        if (!value) {
          throw new Error(
            'Vui lòng nhập đầy đủ thông tin bắt buộc.',
          );
        }

        formData.set(name, value);
      }

      const title = String(
        formData.get('title'),
      );

      const description = String(
        formData.get('description'),
      );

      if (
        title.length < 10 ||
        title.length > 150
      ) {
        throw new Error(
          'Tiêu đề phải có từ 10 đến 150 ký tự.',
        );
      }

      if (
        description.length < 30 ||
        description.length > 5000
      ) {
        throw new Error(
          'Mô tả phải có từ 30 đến 5000 ký tự.',
        );
      }

      const optionalFields = [
        'deposit',
        'electricityPrice',
        'waterPrice',
        'otherCosts',
        'contactName',
        'zaloPhone',
      ];

      for (const name of optionalFields) {
        const value = String(
          formData.get(name) ?? '',
        ).trim();

        if (value) {
          formData.set(name, value);
        } else {
          formData.delete(name);
        }
      }

      formData.set(
        'contentVersion',
        String(post.contentVersion),
      );

      formData.set(
        'amenityIds',
        JSON.stringify(amenityIds),
      );

      appendPostEditImages(
        formData,
        images,
        coverKey,
      );

      await updatePost(
        String(post.id),
        formData,
      );

      router.replace(
        `/me/posts/${post.id}`,
      );
    } catch (err) {
      const apiError = err as {
        message?: string;
        errors?: string[];
      };

      setError(
        apiError.errors?.length
          ? apiError.errors.join('\n')
          : apiError.message ??
              'Không thể cập nhật bài đăng.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="kk-page-title mb-12">
        <Link
            href="/me/posts"
            className="hover:text-brand"
        >
            Quản lý bài đăng cá nhân
        </Link>

        {' > '}

        Chỉnh sửa bài đăng
        </h1>

      {/* Thông tin trạng thái */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="kk-card p-5">
          <h2 className="kk-section-title">
            Trạng thái bài đăng
          </h2>

          <div className="mt-4 flex flex-wrap gap-3">
            <StatusBadge
              status={post.moderationStatus}
            />

            <StatusBadge
              status={post.visibilityStatus}
            />

            <StatusBadge
              status={post.restrictionStatus}
            />

            <StatusBadge
              status={post.rentalStatus}
            />
          </div>

          <div className="mt-4 border-t pt-3 text-sm">
            {publiclyVisible ? (
              <span className="font-semibold text-green-600">
                Đang công khai
              </span>
            ) : (
              <span className="font-semibold text-red-500">
                Không công khai
              </span>
            )}
          </div>
        </div>

        <div className="kk-card p-5">
          <h2 className="kk-section-title">
            Lý do/Ghi chú trạng thái
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="font-semibold">
                Lý do kiểm duyệt
              </p>

              <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">
                {post.moderationStatus ===
                'REJECTED'
                  ? rejectionHistory?.reason ??
                    rejectionHistory?.note ??
                    'Không có thông tin.'
                  : 'Không có.'}
              </p>
            </div>

            <div>
              <p className="font-semibold">
                Lý do hạn chế
              </p>

              <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">
                {post.restrictionStatus ===
                'RESTRICTED'
                  ? restrictionHistory?.reason ??
                    restrictionHistory?.note ??
                    'Không có thông tin.'
                  : 'Không có.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <fieldset
          disabled={saving}
          className="min-w-0 space-y-5"
        >
          {/* 1. Thông tin chung */}
            <PostFormSection title="Thông tin chung">
            <div className="grid gap-6 md:grid-cols-2 md:gap-12">
                <Input
                label="Tiêu đề bài đăng"
                name="title"
                placeholder="Nhập tiêu đề bài đăng"
                minLength={10}
                maxLength={150}
                required
                defaultValue={post.title}
                />

                <Select
                label="Loại nhà trọ"
                name="rentalTypeId"
                placeholder="Chọn loại hình nhà trọ"
                options={toOptions(rentalTypes)}
                required
                defaultValue={String(
                    post.rentalTypeId ??
                    post.rentalType?.id ??
                    '',
                )}
                />
            </div>

            <label className="block">
                <span className="kk-label">
                Nội dung mô tả

                <span className="ml-1 text-danger">
                    *
                </span>
                </span>

                <textarea
                name="description"
                placeholder="Mô tả chi tiết thông tin nhà trọ"
                minLength={30}
                maxLength={5000}
                required
                defaultValue={post.description}
                className="kk-input min-h-[180px] resize-y py-3"
                />
            </label>
            </PostFormSection>
        
          

          {/* 2. Địa chỉ */}
            <PostFormSection title="Địa chỉ">
            <div className="grid gap-6 md:grid-cols-2 md:gap-12">
                <Select
                label="Tỉnh/Thành phố"
                name="provinceId"
                options={toOptions(provinces)}
                value={provinceId}
                onChange={(event) => {
                    setProvinceId(event.target.value);
                    setWardId('');
                    setWards([]);
                }}
                required
                />

                <Select
                label="Xã/Phường"
                name="wardId"
                placeholder={
                    loadingWards
                    ? 'Đang tải...'
                    : 'Chọn'
                }
                options={toOptions(wards)}
                value={wardId}
                onChange={(event) =>
                    setWardId(event.target.value)
                }
                disabled={
                    !provinceId ||
                    loadingWards
                }
                required
                />
            </div>

            {wardError && (
                <div className="text-sm text-danger">
                {wardError}
                </div>
            )}

            <Input
                label="Địa chỉ chi tiết"
                name="addressDetail"
                placeholder="Số nhà, tên đường"
                maxLength={255}
                required
                defaultValue={post.addressDetail ?? ''}
            />
            </PostFormSection>

          {/* 3. Đặc điểm nhà trọ */}
            <PostFormSection title="Đặc điểm nhà trọ">
            <PostNumberInput
                label="Diện tích"
                name="area"
                placeholder="Nhập diện tích"
                unit="m²"
                min={1}
                max={10000}
                step="0.01"
                required
                defaultValue={post.area}
            />

            <div>
                <p className="kk-label mb-4">
                Tiện ích
                </p>

                <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                {amenities.map((amenity) => (
                    <label
                    key={amenity.id}
                    className="flex cursor-pointer items-center gap-3 text-body"
                    >
                    <input
                        type="checkbox"
                        checked={
                        amenityIds.includes(
                            String(amenity.id),
                        )
                        }
                        disabled={saving}
                        onChange={() =>
                        toggleAmenity(
                            String(amenity.id),
                        )
                        }
                        className="h-5 w-5 accent-brand"
                    />

                    {amenity.name}
                    </label>
                ))}
                </div>
            </div>
            </PostFormSection>

          {/* 4. Chi phí */}
            <PostFormSection title="Chi phí">
            <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
                <PostNumberInput
                label="Giá thuê"
                name="rentPrice"
                placeholder="Nhập"
                unit="VNĐ/tháng"
                min={1}
                max={1000000000}
                step={1}
                required
                defaultValue={post.rentPrice}
                />

                <PostNumberInput
                label="Tiền đặt cọc"
                name="deposit"
                placeholder="Nhập"
                unit="VNĐ"
                min={0}
                max={1000000000}
                step={1}
                defaultValue={post.deposit ?? ''}
                />

                <PostNumberInput
                label="Giá điện"
                name="electricityPrice"
                placeholder="Nhập"
                unit="VNĐ/kWh"
                min={0}
                step="0.01"
                defaultValue={post.electricityPrice ?? ''}
                />

                <PostNumberInput
                label="Giá nước"
                name="waterPrice"
                placeholder="Nhập"
                unit="VNĐ/m³"
                min={0}
                step="0.01"
                defaultValue={post.waterPrice ?? ''}
                />
            </div>

            <Input
                label="Chi phí khác"
                name="otherCosts"
                placeholder="Nhập thông tin chi phí khác"
                maxLength={500}
                defaultValue={post.otherCosts ?? ''}
            />
            </PostFormSection>

          {/* 5. Hình ảnh */}
          <PostFormSection title="Hình ảnh nhà trọ">
            <PostEditImagePicker
              images={images}
              coverKey={coverKey}
              disabled={saving}
              onChange={(
                nextImages,
                nextCoverKey,
              ) => {
                setImages(nextImages);
                setCoverKey(nextCoverKey);
              }}
            />
          </PostFormSection>

          {/* 6. Thông tin liên hệ */}
            <PostFormSection title="Thông tin liên hệ">
            <Input
                label="Tên người liên hệ"
                name="contactName"
                placeholder="Nhập thông tin"
                maxLength={100}
                required
                defaultValue={post.contactName ?? ''}
            />

            <div className="grid gap-6 md:grid-cols-2 md:gap-12">
                <Input
                label="Số điện thoại liên hệ"
                name="contactPhone"
                type="tel"
                placeholder="Nhập thông tin"
                pattern="0[0-9]{9}"
                maxLength={10}
                required
                defaultValue={post.contactPhone}
                />

                <Input
                label="Zalo"
                name="zaloPhone"
                type="tel"
                placeholder="Nhập thông tin"
                pattern="0[0-9]{9}"
                maxLength={10}
                defaultValue={post.zaloPhone ?? ''}
                />
            </div>
            </PostFormSection>
        </fieldset>

        {error && (
          <div
            role="alert"
            className="whitespace-pre-wrap rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-5 pt-2">
            <Button
                variant="outline"
                type="button"
                disabled={saving}
                className="min-w-[110px]"
                onClick={() =>
                router.push(`/me/posts/${post.id}`)
                }
            >
                Hủy
            </Button>

            <Button
                type="submit"
                variant="confirm"
                loading={saving}
                disabled={
                saving ||
                loadingWards ||
                !!wardError
                }
                className="min-w-[110px]"
            >
                Lưu thay đổi
            </Button>
            </div>
      </form>
    </div>
  );
}

export default function EditPostPage({
  params,
}: EditPostPageProps) {
  const [post, setPost] =
    useState<PostDetail | null>(null);

  const [rentalTypes, setRentalTypes] =
    useState<CatalogItem[]>([]);

  const [provinces, setProvinces] =
    useState<CatalogItem[]>([]);

  const [amenities, setAmenities] =
    useState<CatalogItem[]>([]);

  const [history, setHistory] =
    useState<ModerationHistoryItem[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError('');
      setPost(null);

      try {
        const [
          postResult,
          rentalTypeResult,
          provinceResult,
          amenityResult,
          historyResult,
        ] = await Promise.all([
          getMyPostDetail(params.id),
          getRentalTypes(),
          getProvinces(),
          getAmenities(),
          getAllMyPostHistory(params.id),
        ]);

        if (cancelled) {
          return;
        }

        setPost(postResult);
        setRentalTypes(rentalTypeResult);
        setProvinces(provinceResult);
        setAmenities(amenityResult);
        setHistory(historyResult);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không thể tải dữ liệu bài đăng.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [params.id]);

  return (
    <main className="kk-user-container pb-12 pt-12">
      {loading ? (
        <div className="kk-card p-10 text-center text-gray-500">
          Đang tải thông tin bài đăng...
        </div>
      ) : error || !post ? (
        <div className="kk-card space-y-4 p-8 text-center">
          <p className="text-red-500">
            {error ||
              'Không tìm thấy bài đăng.'}
          </p>

          <Link
            href="/me/posts"
            className="kk-button-outline inline-flex"
          >
            Về danh sách bài đăng
          </Link>
        </div>
      ) : (
        <EditPostForm
          key={`${post.id}:${post.contentVersion}`}
          post={post}
          rentalTypes={rentalTypes}
          provinces={provinces}
          amenities={amenities}
          history={history}
        />
      )}
    </main>
  );
}