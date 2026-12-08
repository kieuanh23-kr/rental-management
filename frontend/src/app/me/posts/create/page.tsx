'use client';

import {
  useEffect,
  useState,
  type FormEvent,
} from 'react';

import Link from 'next/link';

import { useRouter } from 'next/navigation';

import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import Select from '@/components/common/Select';

import PostFormSection from '@/components/post/PostFormSection';
import PostNumberInput from '@/components/post/PostNumberInput';
import PostImagePicker from '@/components/post/PostImagePicker';

import {
  getRentalTypes,
  getAmenities,
  getProvinces,
  getWards,
} from '@/services/catalog.service';

import {
  createPost,
} from '@/services/post.service';

import { ApiError } from '@/lib/api';

import type {
  CatalogItem,
} from '@/types/post';

function toOptions(items: CatalogItem[]) {
  return items.map((item) => ({
    value: String(item.id),
    label: item.name,
  }));
}

export default function CreatePostPage() {
  const router = useRouter();

  // 1. Danh mục

  const [rentalTypes, setRentalTypes] =
    useState<CatalogItem[]>([]);

  const [amenities, setAmenities] =
    useState<CatalogItem[]>([]);

  const [provinces, setProvinces] =
    useState<CatalogItem[]>([]);

  const [wards, setWards] =
    useState<CatalogItem[]>([]);

  // 2. Địa chỉ

  const [provinceId, setProvinceId] =
    useState('');

  const [wardId, setWardId] =
    useState('');

  // 3. Tiện ích

  const [amenityIds, setAmenityIds] =
    useState<string[]>([]);

  // 4. Hình ảnh

  const [images, setImages] =
    useState<File[]>([]);

  const [coverIndex, setCoverIndex] =
    useState(0);

  // 5. Trạng thái giao diện

  const [loading, setLoading] =
    useState(false);

  const [catalogLoading, setCatalogLoading] =
    useState(true);

  const [wardLoading, setWardLoading] =
    useState(false);

  const [catalogError, setCatalogError] =
    useState('');

  const [wardError, setWardError] =
    useState('');

  const [error, setError] =
    useState('');

  const [reloadKey, setReloadKey] =
    useState(0);

  // 6. Tải danh mục ban đầu

  useEffect(() => {
    let active = true;

    setCatalogLoading(true);
    setCatalogError('');

    Promise.all([
      getRentalTypes(),
      getAmenities(),
      getProvinces(),
    ])
      .then(
        ([
          rentalTypeItems,
          amenityItems,
          provinceItems,
        ]) => {
          if (!active) return;

          setRentalTypes(rentalTypeItems);
          setAmenities(amenityItems);
          setProvinces(provinceItems);
        },
      )
      .catch(() => {
        if (active) {
          setCatalogError(
            'Không thể tải danh mục. Vui lòng thử lại.',
          );
        }
      })
      .finally(() => {
        if (active) {
          setCatalogLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  // 7. Tải xã/phường theo tỉnh/thành phố

  useEffect(() => {
    let active = true;

    setWards([]);
    setWardError('');

    if (!provinceId) {
      setWardLoading(false);

      return;
    }

    setWardLoading(true);

    getWards(provinceId)
      .then((items) => {
        if (active) {
          setWards(items);
        }
      })
      .catch(() => {
        if (active) {
          setWardError(
            'Không thể tải danh sách xã/phường.',
          );
        }
      })
      .finally(() => {
        if (active) {
          setWardLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [provinceId, reloadKey]);

  function changeProvince(value: string) {
    setProvinceId(value);
    setWardId('');
  }

  // 8. Lựa chọn tiện ích

  function toggleAmenity(id: string) {
    setAmenityIds((previous) =>
      previous.includes(id)
        ? previous.filter(
            (item) => item !== id,
          )
        : [...previous, id],
    );
  }

  // 9. Xử lý đăng bài

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (loading) return;

    setError('');

    const source = new FormData(
      event.currentTarget,
    );

    const title = String(
      source.get('title') ?? '',
    ).trim();

    const description = String(
      source.get('description') ?? '',
    ).trim();

    const addressDetail = String(
      source.get('addressDetail') ?? '',
    ).trim();

    const contactName = String(
      source.get('contactName') ?? '',
    ).trim();

    if (
      title.length < 10 ||
      title.length > 150
    ) {
      setError(
        'Tiêu đề bài đăng phải từ 10 đến 150 ký tự.',
      );

      return;
    }

    if (
      description.length < 30 ||
      description.length > 5000
    ) {
      setError(
        'Nội dung mô tả phải từ 30 đến 5000 ký tự.',
      );

      return;
    }

    if (
      !provinceId ||
      !wardId ||
      !addressDetail
    ) {
      setError(
        'Vui lòng nhập đầy đủ thông tin địa chỉ.',
      );

      return;
    }

    if (!contactName) {
      setError(
        'Vui lòng nhập tên người liên hệ.',
      );

      return;
    }

    if (
      images.length < 1 ||
      images.length > 10
    ) {
      setError(
        'Vui lòng chọn từ 1 đến 10 hình ảnh.',
      );

      return;
    }

    if (
      coverIndex < 0 ||
      coverIndex >= images.length
    ) {
      setError(
        'Ảnh đại diện không hợp lệ.',
      );

      return;
    }

    // 10. Chuẩn bị multipart/form-data

    const formData = new FormData();

    source.forEach((value, key) => {
      if (
        typeof value === 'string' &&
        value.trim() !== ''
      ) {
        formData.append(
          key,
          value.trim(),
        );
      }
    });

    formData.set(
      'provinceId',
      provinceId,
    );

    formData.set(
      'wardId',
      wardId,
    );

    formData.set(
      'amenityIds',
      JSON.stringify(amenityIds),
    );

    formData.set(
      'coverIndex',
      String(coverIndex),
    );

    images.forEach((file) => {
      formData.append(
        'images',
        file,
      );
    });

    // 11. Gọi API

    setLoading(true);

    try {
      await createPost(formData);

      router.replace('/me/posts');
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setError(
          error.errors.length > 0
            ? error.errors.join('\n')
            : error.message,
        );
      } else {
        setError(
          error instanceof Error
            ? error.message
            : 'Đăng bài thất bại.',
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="kk-user-container pb-12 pt-12">
      {/* Tiêu đề */}

      <h1 className="kk-page-title mb-12">
        <Link
          href="/me/posts"
          className="hover:text-brand"
        >
          Quản lý bài đăng cá nhân
        </Link>

        {' > '}

        Tạo bài đăng
      </h1>

      {catalogError && (
        <div
          role="alert"
          className="mb-6 rounded-md bg-red-50 p-4 text-danger"
        >
          <p>{catalogError}</p>

          <Button
            variant="outline"
            className="mt-3"
            onClick={() =>
              setReloadKey((previous) => previous + 1)
            }
          >
            Thử lại
          </Button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5"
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
            />

            <Select
              label="Loại nhà trọ"
              name="rentalTypeId"
              placeholder="Chọn loại hình nhà trọ"
              options={toOptions(rentalTypes)}
              disabled={catalogLoading}
              required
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
              onChange={(event) =>
                changeProvince(
                  event.target.value,
                )
              }
              disabled={catalogLoading}
              required
            />

            <Select
              label="Xã/Phường"
              name="wardId"
              placeholder={
                wardLoading
                  ? 'Đang tải...'
                  : 'Chọn'
              }
              options={toOptions(wards)}
              value={wardId}
              onChange={(event) =>
                setWardId(
                  event.target.value,
                )
              }
              disabled={
                !provinceId ||
                wardLoading
              }
              required
            />
          </div>

          {wardError && (
            <div className="text-sm text-danger">
              {wardError}{' '}

              <button
                type="button"
                className="underline"
                onClick={() =>
                  setReloadKey(
                    (previous) => previous + 1,
                  )
                }
              >
                Thử lại
              </button>
            </div>
          )}

          <Input
            label="Địa chỉ chi tiết"
            name="addressDetail"
            placeholder="Số nhà, tên đường"
            maxLength={255}
            required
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
                    disabled={catalogLoading}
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
            />

            <PostNumberInput
              label="Tiền đặt cọc"
              name="deposit"
              placeholder="Nhập"
              unit="VNĐ"
              min={0}
              max={1000000000}
              step={1}
            />

            <PostNumberInput
              label="Giá điện"
              name="electricityPrice"
              placeholder="Nhập"
              unit="VNĐ/kWh"
              min={0}
              step="0.01"
            />

            <PostNumberInput
              label="Giá nước"
              name="waterPrice"
              placeholder="Nhập"
              unit="VNĐ/m³"
              min={0}
              step="0.01"
            />
          </div>

          <Input
            label="Chi phí khác"
            name="otherCosts"
            placeholder="Nhập thông tin chi phí khác"
            maxLength={500}
          />
        </PostFormSection>

        {/* 5. Hình ảnh nhà trọ */}

        <PostFormSection title="Hình ảnh nhà trọ">
          <PostImagePicker
            images={images}
            coverIndex={coverIndex}
            disabled={loading}
            onChange={(files, index) => {
              setImages(files);
              setCoverIndex(index);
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
            />

            <Input
              label="Zalo"
              name="zaloPhone"
              type="tel"
              placeholder="Nhập thông tin"
              pattern="0[0-9]{9}"
              maxLength={10}
            />
          </div>
        </PostFormSection>

        {/* Thông báo lỗi */}

        {error && (
          <div
            role="alert"
            className="whitespace-pre-line rounded-md bg-red-50 p-4 text-body text-danger"
          >
            {error}
          </div>
        )}

        {/* Các nút thao tác */}

        <div className="flex justify-end gap-5 pt-2">
          <Button
            variant="outline"
            type="button"
            disabled={loading}
            className="min-w-[110px]"
            onClick={() =>
              router.push('/me/posts')
            }
          >
            Hủy
          </Button>

          <Button
            type="submit"
            variant="confirm"
            loading={loading}
            disabled={
              catalogLoading ||
              wardLoading ||
              !!catalogError ||
              !!wardError
            }
            className="min-w-[110px]"
          >
            Đăng bài
          </Button>
        </div>
      </form>
    </main>
  );
}