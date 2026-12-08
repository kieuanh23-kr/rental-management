import { apiRequest } from '@/lib/api';
import type { CatalogItem } from '@/types/post';

interface CatalogResponse {
  rentalTypes: CatalogItem[];
  amenities: CatalogItem[];
}

export function getCatalogs() {
  return apiRequest<CatalogResponse>(
    '/catalogs',
    { auth: false },
  );
}

export async function getRentalTypes() {
  const response = await apiRequest<{
    rentalTypes: CatalogItem[];
  }>(
    '/catalogs?group=rental-types',
    { auth: false },
  );

  return response.rentalTypes;
}

export async function getAmenities() {
  const response = await apiRequest<{
    amenities: CatalogItem[];
  }>(
    '/catalogs?group=amenities',
    { auth: false },
  );

  return response.amenities;
}

export function getProvinces() {
  return apiRequest<CatalogItem[]>(
    '/catalogs/provinces',
    { auth: false },
  );
}

export function getWards(provinceId: string) {
  return apiRequest<CatalogItem[]>(
    `/catalogs/provinces/${provinceId}/wards`,
    { auth: false },
  );
}