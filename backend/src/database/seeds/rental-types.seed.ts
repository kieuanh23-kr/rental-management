import { DataSource } from 'typeorm';
import { RentalType } from '../../entities';
import { RENTAL_TYPES_DATA } from './data/rental-types.data';

export async function seedRentalTypes(
  dataSource: DataSource,
): Promise<void> {
  const rentalTypeRepository =
    dataSource.getRepository(RentalType);

  let createdCount = 0;
  let skippedCount = 0;

  for (const item of RENTAL_TYPES_DATA) {
    // 1. Kiểm tra loại hình nhà trọ đã tồn tại chưa
    const existingRentalType =
      await rentalTypeRepository.findOneBy({
        name: item.name,
      });

    // 2. Bỏ qua nếu đã tồn tại
    if (existingRentalType) {
      skippedCount++;
      continue;
    }

    // 3. Khởi tạo bản ghi mới
    const rentalType = rentalTypeRepository.create({
      name: item.name,
    });

    // 4. Lưu vào cơ sở dữ liệu
    await rentalTypeRepository.save(rentalType);

    createdCount++;
  }

  // 5. Thông báo kết quả
  console.log(
    `[Seed] Rental types: ${createdCount} created, ${skippedCount} skipped.`,
  );
}