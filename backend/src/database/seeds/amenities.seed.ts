import { DataSource } from 'typeorm';
import { Amenity } from '../../entities';
import { AMENITIES_DATA } from './data/amenities.data';

export async function seedAmenities(
  dataSource: DataSource,
): Promise<void> {
  const amenityRepository =
    dataSource.getRepository(Amenity);

  let createdCount = 0;
  let skippedCount = 0;

  for (const item of AMENITIES_DATA) {
    // 1. Kiểm tra tiện ích đã tồn tại chưa
    const existingAmenity =
      await amenityRepository.findOneBy({
        name: item.name,
      });

    // 2. Bỏ qua nếu đã tồn tại
    if (existingAmenity) {
      skippedCount++;
      continue;
    }

    // 3. Khởi tạo bản ghi mới
    const amenity = amenityRepository.create({
      name: item.name,
    });

    // 4. Lưu vào cơ sở dữ liệu
    await amenityRepository.save(amenity);

    createdCount++;
  }

  // 5. Thông báo kết quả
  console.log(
    `[Seed] Amenities: ${createdCount} created, ${skippedCount} skipped.`,
  );
}