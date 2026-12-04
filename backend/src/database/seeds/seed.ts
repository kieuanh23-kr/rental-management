import { AppDataSource } from '../data-source';

import { seedAdmin } from './admin.seed';
import { seedRentalTypes } from './rental-types.seed';
import { seedAmenities } from './amenities.seed';
import { seedProvinces } from './provinces.seed';
import { seedWards } from './wards.seed';

async function runSeeds(): Promise<void> {
  console.log('========================================');
  console.log('[Seed] Starting database seeding...');
  console.log('========================================');

  try {
    // 1. Khởi tạo kết nối cơ sở dữ liệu
    await AppDataSource.initialize();

    console.log('[Seed] Database connected successfully.');

    // 2. Khởi tạo tài khoản Admin
    await seedAdmin(AppDataSource);

    // 3. Khởi tạo danh mục loại hình nhà trọ
    await seedRentalTypes(AppDataSource);

    // 4. Khởi tạo danh mục tiện ích
    await seedAmenities(AppDataSource);

    // 5. Khởi tạo danh mục tỉnh/thành phố
    await seedProvinces(AppDataSource);

    // 6. Khởi tạo danh mục xã/phường
    await seedWards(AppDataSource);

    console.log('========================================');
    console.log('[Seed] Database seeding completed.');
    console.log('========================================');
  } catch (error) {
    // 7. Xử lý lỗi
    console.error('[Seed] Database seeding failed:', error);

    process.exitCode = 1;
  } finally {
    // 8. Đóng kết nối cơ sở dữ liệu
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();

      console.log('[Seed] Database connection closed.');
    }
  }
}

// 9. Thực thi chương trình Seeding
runSeeds().catch((error) => {
  console.error('[Seed] Unexpected error:', error);
  process.exitCode = 1;
});