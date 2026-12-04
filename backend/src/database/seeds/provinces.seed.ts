import { DataSource } from 'typeorm';
import { Province } from '../../entities';
import PROVINCES_DATA = require('./data/provinces.data.json');

export async function seedProvinces(
  dataSource: DataSource,
): Promise<void> {
  const provinceRepository =
    dataSource.getRepository(Province);

  let createdCount = 0;
  let skippedCount = 0;

  for (const item of PROVINCES_DATA) {
    // 1. Kiểm tra tỉnh/thành phố đã tồn tại chưa
    const existingProvince =
      await provinceRepository.findOneBy({
        code: item.code,
      });

    // 2. Bỏ qua nếu đã tồn tại
    if (existingProvince) {
      skippedCount++;
      continue;
    }

    // 3. Khởi tạo bản ghi mới
    const province = provinceRepository.create({
      code: item.code,
      name: item.name,
    });

    // 4. Lưu vào cơ sở dữ liệu
    await provinceRepository.save(province);

    createdCount++;
  }

  // 5. Thông báo kết quả
  console.log(
    `[Seed] Provinces: ${createdCount} created, ${skippedCount} skipped.`,
  );
}