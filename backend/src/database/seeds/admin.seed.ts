import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Account } from '../../entities';

export async function seedAdmin(
  dataSource: DataSource,
): Promise<void> {
  const accountRepository = dataSource.getRepository(Account);

  // 1. Kiểm tra tài khoản Admin đã tồn tại chưa
  const existingAdmin = await accountRepository
    .createQueryBuilder('account')
    .where('account.role = :role', { role: 'ADMIN' })
    .getOne();

  if (existingAdmin) {
    console.log('[Seed] Admin account already exists. Skipped.');
    return;
  }

  // 2. Đọc thông tin từ biến môi trường
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const rounds = Number(process.env.BCRYPT_ROUNDS ?? 12);

  // 3. Kiểm tra cấu hình
  if (!username || !password) {
    throw new Error(
      'ADMIN_USERNAME and ADMIN_PASSWORD are required.',
    );
  }

  if (username.length > 32) {
    throw new Error(
      'ADMIN_USERNAME must not exceed 32 characters.',
    );
  }

  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error(
      'ADMIN_PASSWORD must have at least 8 characters and at most 72 bytes.',
    );
  }

  if (!Number.isInteger(rounds) || rounds < 10 || rounds > 15) {
    throw new Error(
      'BCRYPT_ROUNDS must be an integer between 10 and 15.',
    );
  }

  // 4. Băm mật khẩu
  const passwordHash = await bcrypt.hash(password, rounds);

  // 5. Khởi tạo tài khoản Admin
  await dataSource.query(
    `INSERT INTO accounts (
      username,
      password_hash,
      role,
      status
    ) VALUES ($1, $2, $3, $4)`,
    [username, passwordHash, 'ADMIN', 'ACTIVE'],
  );

  console.log('[Seed] Admin account created successfully.');
}