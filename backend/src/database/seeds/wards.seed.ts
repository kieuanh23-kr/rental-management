import { DataSource } from 'typeorm';
import { Province, Ward } from '../../entities';
import WARDS_DATA = require('./data/wards.data.json');

export async function seedWards(
  dataSource: DataSource,
): Promise<void> {
  await dataSource.transaction(async (manager) => {
    const provinceRepository = manager.getRepository(Province);
    const wardRepository = manager.getRepository(Ward);

    // 1. Lấy toàn bộ danh sách tỉnh/thành phố
    const provinces = await provinceRepository.find();

    // 2. Tạo Map ánh xạ mã tỉnh sang ID
    const provinceMap = new Map(
      provinces.map((province) => [
        province.code,
        province.id,
      ]),
    );

    // 3. Lấy danh sách mã xã/phường đã tồn tại
    const existingWards = await wardRepository.find({
      select: ['code'],
    });

    const existingCodes = new Set(
      existingWards.map((ward) => ward.code),
    );

    // 4. Chuẩn bị dữ liệu cần khởi tạo
    const wardsToInsert: {
      code: string;
      name: string;
      provinceId: string;
    }[] = [];

    let skippedCount = 0;

    for (const item of WARDS_DATA) {
      // Kiểm tra tỉnh/thành phố tương ứng
      const provinceId = provinceMap.get(item.provinceCode);

      if (provinceId === undefined) {
        throw new Error(
          `Province ${item.provinceCode} not found for ward ${item.code}.`,
        );
      }

      // Bỏ qua nếu mã xã/phường đã tồn tại
      if (existingCodes.has(item.code)) {
        skippedCount++;
        continue;
      }

      // Chuẩn bị bản ghi mới
      wardsToInsert.push({
        code: item.code,
        name: item.name,
        provinceId: String(provinceId),
      });

      existingCodes.add(item.code);
    }

    // 5. Thêm dữ liệu theo lô
    const batchSize = 500;

    for (let i = 0; i < wardsToInsert.length; i += batchSize) {
      const batch = wardsToInsert.slice(i, i + batchSize);

      const parameters = batch.flatMap((ward) => [
        ward.code,
        ward.name,
        ward.provinceId,
      ]);

      const placeholders = batch.map((_, index) => {
        const offset = index * 3;

        return `($${offset + 1}, $${offset + 2}, $${offset + 3})`;
      });

      await manager.query(
        `INSERT INTO wards (code, name, province_id)
         VALUES ${placeholders.join(', ')}`,
        parameters,
      );
    }

    // 6. Thông báo kết quả
    console.log(
      `[Seed] Wards: ${wardsToInsert.length} created, ${skippedCount} skipped.`,
    );
  });
}