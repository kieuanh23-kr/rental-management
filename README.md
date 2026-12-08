# KaKuyng – Phần mềm quản lý và tra cứu thông tin nhà trọ

Dự án bài tập lớn môn Công nghệ phần mềm – IT40.020.

**Đơn vị thực tế:** Công ty TNHH Phát triển phần mềm CY Việt Nam.  
**Phiên bản:** Bản bàn giao phục vụ kiểm thử (Test Build).  
**Phạm vi:** Quản lý bài đăng và Kiểm duyệt bài đăng, với xác thực tài khoản là chức năng hỗ trợ.

## 1. Phạm vi chức năng

Phiên bản triển khai gồm 22 yêu cầu chức năng: 21 Must have (M) và 1 Should have (S).

| Mã FR | Chức năng | Ưu tiên |
|---|---|:---:|
| FR-AUTH-001 | Đăng ký tài khoản | M |
| FR-AUTH-002 | Đăng nhập | M |
| FR-AUTH-003 | Đăng xuất | M |
| FR-POST-001 | Tạo bài đăng | M |
| FR-POST-002 | Xem danh sách bài đăng cá nhân | M |
| FR-POST-003 | Tìm kiếm và lọc bài đăng cá nhân | S |
| FR-POST-004 | Xem chi tiết bài đăng cá nhân | M |
| FR-POST-005 | Chỉnh sửa bài đăng | M |
| FR-POST-006 | Tạm ẩn bài đăng | M |
| FR-POST-007 | Hiển thị lại bài đăng | M |
| FR-POST-008 | Cập nhật tình trạng cho thuê | M |
| FR-POST-009 | Xóa bài đăng | M |
| FR-POST-010 | Gửi kiểm duyệt lại bài đăng | M |
| FR-MOD-001 | Xem danh sách quản lý bài đăng | M |
| FR-MOD-002 | Tìm kiếm và lọc bài đăng | M |
| FR-MOD-003 | Xem chi tiết bài đăng | M |
| FR-MOD-004 | Phê duyệt bài đăng | M |
| FR-MOD-005 | Từ chối bài đăng | M |
| FR-MOD-006 | Hạn chế bài đăng | M |
| FR-MOD-007 | Xem lịch sử kiểm duyệt | M |
| FR-MOD-008 | Xem danh sách bài đăng chờ kiểm duyệt | M |
| FR-MOD-009 | Kiểm duyệt bài đăng hàng loạt | M |

Các chức năng tra cứu công khai (SEARCH), yêu thích, báo cáo vi phạm, quản lý tài khoản, dashboard và các chức năng xác thực nâng cao không thuộc phạm vi bản build này. Các mục điều hướng ngoài phạm vi có thể chưa được triển khai.

## 2. Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Frontend | Next.js 14.2.35, React, TypeScript, Tailwind CSS |
| Backend | Node.js, NestJS 10.4.22, TypeScript |
| ORM | TypeORM 0.3.31 |
| Cơ sở dữ liệu | PostgreSQL 16 (Docker) |
| Xác thực | JWT, bcrypt |
| Quản lý cơ sở dữ liệu | pgAdmin (Docker) |
| Kiểm thử Backend | Jest |
| Quản lý mã nguồn | Git, GitHub |

Frontend và Backend chạy trực tiếp trên máy phát triển/kiểm thử; PostgreSQL và pgAdmin chạy bằng Docker Compose. Không yêu cầu cài PostgreSQL trực tiếp trên Windows.

## 3. Cấu trúc repository

```text
rental-management/
├── backend/                  # NestJS REST API
│   └── src/
│       ├── common/           # Guards, decorators, utilities...
│       ├── database/         # Migration, seed
│       ├── entities/         # TypeORM entities
│       └── modules/          # Auth, post, moderation, catalog, image...
├── frontend/                 # Next.js App Router
│   └── src/
│       ├── app/              # Các màn hình và route
│       ├── components/       # Thành phần giao diện
│       ├── lib/              # Tiện ích và API client
│       ├── services/         # Gọi API nghiệp vụ
│       └── types/            # Kiểu dữ liệu TypeScript
├── docker-compose.yml
└── README.md
```

## 4. Yêu cầu môi trường

- Windows 10/11 với PowerShell (hoặc môi trường tương đương).
- Git.
- Node.js 22.x và npm (khuyến nghị dùng cùng dòng phiên bản với môi trường nhóm đã phát triển).
- Docker Desktop có Docker Compose v2, chạy Linux containers.
- Trình duyệt Chrome hoặc Edge.
- Quyền truy cập repository GitHub.

Kiểm tra công cụ:

```powershell
node -v
npm.cmd -v
git --version
docker --version
docker compose version
```

Trong PowerShell sử dụng `npm.cmd` để tránh lỗi execution policy đối với `npm.ps1`.

## 5. Cài đặt lần đầu

### 5.1. Tải mã nguồn

Lấy URL GitHub của repository từ người bàn giao hoặc mục **Code / HTTPS** trên GitHub. Thay `REPOSITORY_URL` bằng URL đó; nếu repository ở chế độ private, cần được cấp quyền truy cập.

```powershell
git clone REPOSITORY_URL
cd rental-management
git rev-parse HEAD
```

Nếu đã được bàn giao một commit/tag kiểm thử cụ thể, checkout đúng commit/tag đó trước khi cài dependencies. Ghi lại commit thực tế để đối chiếu BM-13. Nếu không, dùng nhánh `main` tại thời điểm tải.

### 5.2. Khởi động cơ sở dữ liệu

Mở Docker Desktop và chờ Docker Engine chạy. Từ thư mục gốc `rental-management`:

```powershell
docker compose up -d
docker compose ps
```

Thông số môi trường mặc định của dự án:

| Thành phần | Địa chỉ/cấu hình |
|---|---|
| PostgreSQL container | `rental_postgres` |
| PostgreSQL host / port (từ Backend chạy trên máy) | `127.0.0.1:5470` |
| Database | `rental_management` |
| Database user | `rental_user` |
| pgAdmin container | `rental_pgadmin` |
| pgAdmin web | `http://localhost:5070` |

Mật khẩu PostgreSQL và thông tin đăng nhập pgAdmin lấy từ cấu hình Compose hoặc bộ cấu hình kiểm thử được bàn giao. Không dùng mật khẩu thật của môi trường production. Nếu đăng ký server bên trong pgAdmin, sử dụng tên service PostgreSQL trong Compose làm host (thông thường `postgres`) và cổng nội bộ `5432`, không dùng cổng host `5470`.

### 5.3. Cấu hình Backend

Từ thư mục gốc:

```powershell
cd backend
npm.cmd ci
```

Nếu repository có `backend/.env.example`, tạo `.env` từ file mẫu:

```powershell
Copy-Item .env.example .env
```

Chỉnh thông tin cục bộ theo mẫu của chính repository hoặc thông tin người bàn giao cung cấp. Nếu chưa có file mẫu, các biến đã xác định của dự án gồm:

```dotenv
NODE_ENV=development
PORT=4070
FRONTEND_URL=http://localhost:3070
DB_HOST=127.0.0.1
DB_PORT=5470
DB_NAME=rental_management
DB_USER=rental_user
DB_PASSWORD=REPLACE_WITH_COMPOSE_PASSWORD
BCRYPT_ROUNDS=10
ADMIN_USERNAME=admin
ADMIN_PASSWORD=REPLACE_WITH_TEST_ADMIN_PASSWORD
JWT_SECRET=REPLACE_WITH_RANDOM_SECRET
JWT_EXPIRES_IN=3600
```

Đây là mẫu tham khảo, không phải bộ thông tin đăng nhập có sẵn. Thay các giá trị `REPLACE_WITH_...` trước khi chạy. Đặt mật khẩu Admin thử nghiệm đáp ứng validation hiện tại; cung cấp riêng cho Tester. Kiểm tra giá trị và kiểu `JWT_EXPIRES_IN` theo schema validation và cấu hình JWT hiện tại (ví dụ `3600` nếu dự án đọc số giây; dùng định dạng theo file mẫu nếu khác). Giữ nguyên mọi biến bổ sung có trong `.env.example` hoặc cấu hình thực tế, bao gồm thiết lập lưu trữ ảnh nếu có.

Tạo chuỗi JWT secret ngẫu nhiên trên máy:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Dán kết quả vào `JWT_SECRET`. Không commit `.env` hoặc mật khẩu/secret thật lên GitHub.

### 5.4. Khởi tạo schema và dữ liệu danh mục

Trong `backend/`, sau khi PostgreSQL đã sẵn sàng và `.env` đã đúng:

```powershell
npm.cmd run migration:show
npm.cmd run migration:run
npm.cmd run migration:show
npm.cmd run seed
```

Migration tạo các bảng theo schema đã thiết kế; seed khởi tạo tài khoản Admin cùng danh mục loại hình cho thuê, tiện ích, tỉnh/thành phố và xã/phường. Không chạy `migration:generate` để cài đặt bản build có sẵn.

Kiểm tra dữ liệu:

```powershell
docker exec rental_postgres psql -U rental_user -d rental_management -c "\dt"
docker exec rental_postgres psql -U rental_user -d rental_management -c "SELECT 'rental_types' AS table_name, COUNT(*) FROM rental_types UNION ALL SELECT 'amenities', COUNT(*) FROM amenities UNION ALL SELECT 'provinces', COUNT(*) FROM provinces UNION ALL SELECT 'wards', COUNT(*) FROM wards;"
```

Dữ liệu seed đã được kiểm tra trong quá trình phát triển: 5 loại hình cho thuê, 14 tiện ích, 34 tỉnh/thành phố và 3.321 xã/phường. Số lượng có thể khác nếu phiên bản danh mục được cập nhật có chủ đích.

Không cần tạo tài khoản User bằng SQL: dùng màn đăng ký của phần mềm để tạo dữ liệu kiểm thử. Khi dùng cơ sở dữ liệu đã có, không chạy lại seed nếu chưa xác định seed có an toàn để chạy nhiều lần hay không.

### 5.5. Khởi động Backend

```powershell
npm.cmd run start:dev
```

Giữ cửa sổ terminal này mở. Kiểm tra từ cửa sổ PowerShell khác:

```powershell
Invoke-RestMethod -Uri "http://localhost:4070/api/health" -Method GET
```

Backend URL: `http://localhost:4070/api`. Mong đợi HTTP 200 khi dịch vụ và cơ sở dữ liệu hoạt động bình thường.

### 5.6. Cài đặt và khởi động Frontend

Mở terminal mới tại thư mục gốc `rental-management`:

```powershell
cd frontend
npm.cmd ci
```

Nếu có `.env.example`, sao chép sang `.env.local` và chỉnh API URL. Nếu không có, kiểm tra tên biến API trong `src/lib/api.ts`:

```powershell
Get-ChildItem .\src -Recurse -Include *.ts,*.tsx | Select-String 'process\.env\.NEXT_PUBLIC_'
```

Ví dụ nội dung `frontend/.env.local` nếu API client sử dụng `NEXT_PUBLIC_API_URL`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:4070/api
```

Nếu mã nguồn sử dụng tên biến khác (chẳng hạn `NEXT_PUBLIC_API_BASE_URL`), dùng đúng tên biến và dạng URL mà API client yêu cầu. Kiểm tra không ghép trùng `/api`. Khởi động lại Frontend sau khi đổi cấu hình.

```powershell
npm.cmd run dev
```

Nếu script dev không thiết lập cổng `3070`, chạy `npm.cmd run dev -- -p 3070` thay cho lệnh trên. Không chạy đồng thời hai lệnh dev. Truy cập `http://localhost:3070`.

## 6. Địa chỉ truy cập

| Chức năng | Đường dẫn |
|---|---|
| Trang chủ | `http://localhost:3070/` |
| Đăng ký User | `http://localhost:3070/register` |
| Đăng nhập User | `http://localhost:3070/login` |
| Quản lý bài đăng cá nhân | `http://localhost:3070/me/posts` |
| Đăng nhập Admin | `http://localhost:3070/admin/login` |
| Danh sách bài đăng phía Admin | `http://localhost:3070/admin/posts` |
| Danh sách bài đăng chờ duyệt | `http://localhost:3070/admin/posts/pending` |
| Health check API | `http://localhost:4070/api/health` |
| pgAdmin | `http://localhost:5070` |

## 7. Dữ liệu và luồng kiểm tra nhanh

- **User:** đăng ký tài khoản mới trên giao diện bằng email, số điện thoại hợp lệ và mật khẩu đáp ứng quy tắc của hệ thống; đăng nhập bằng email/mật khẩu đã đăng ký.
- **Admin:** đăng nhập bằng tài khoản được seed từ `ADMIN_USERNAME` và `ADMIN_PASSWORD` ở lần khởi tạo; nếu database đã có Admin, sử dụng thông tin đăng nhập được bàn giao cho database đó.
- Chuẩn bị ảnh thử nghiệm phù hợp với quy định tải ảnh của hệ thống. Không dùng dữ liệu cá nhân thật.

| Bước | Thao tác | Kết quả cần kiểm tra |
|---|---|---|
| 1 | User đăng ký, đăng nhập | Truy cập quản lý bài đăng cá nhân |
| 2 | User tạo bài đăng và tải ảnh | Bài đăng ở trạng thái Chờ duyệt |
| 3 | Admin đăng nhập và xem danh sách chờ duyệt | Tìm thấy bài đăng vừa tạo |
| 4 | Admin phê duyệt | Trạng thái Đã duyệt; công khai khi thỏa toàn bộ điều kiện |
| 5 | User chỉnh sửa nội dung bài được duyệt | Chuyển Chờ duyệt và ngừng công khai theo quy tắc |
| 6 | Admin từ chối với lý do | Hiển thị trạng thái Từ chối và lịch sử |
| 7 | User gửi kiểm duyệt lại | Chuyển Chờ duyệt |
| 8 | Admin phê duyệt rồi hạn chế trực tiếp với lý do | Bài bị hạn chế, không công khai |
| 9 | User chỉnh sửa/gửi lại, Admin phê duyệt khi đủ điều kiện | Theo dõi kết quả và việc gỡ hạn chế |
| 10 | User tạm ẩn, hiển thị lại, cập nhật cho thuê, xóa | Các nhóm trạng thái thay đổi đúng; giữ dữ liệu xóa mềm |
| 11 | Tạo nhiều bài chờ duyệt, Admin kiểm duyệt hàng loạt | Kết quả từng bài được xử lý độc lập |
| 12 | User/Admin đăng xuất | Không truy cập được chức năng yêu cầu xác thực |

Luồng trên là smoke test đề xuất, không thay thế bộ Test Case hay xác nhận kết quả nghiệm thu. Trạng thái khả năng công khai có thể được kiểm tra ở màn quản lý; chức năng SEARCH công khai chưa triển khai.

## 8. Kiểm tra build và unit test

Dừng tiến trình dev tương ứng bằng `Ctrl+C` trước khi build, đặc biệt là Frontend để tránh xung đột thư mục `.next`.

Backend (trong `backend/`):

```powershell
npm.cmd run build
npm.cmd run test -- --runInBand
npm.cmd run test -- --runInBand --coverage
```

Frontend (trong `frontend/`):

```powershell
npm.cmd run build
```

Để chạy bản Frontend đã build (thay cho dev):

```powershell
npm.cmd run start -- -p 3070
```

Nếu script `start` đã cấu hình cổng 3070, dùng `npm.cmd run start`. Chạy chỉ một tiến trình Frontend trên cổng này. Ghi nhận kết quả build/test thực tế và commit tương ứng trong tài liệu bàn giao kiểm thử.

## 9. Cập nhật khi có phiên bản mới

Dừng Frontend/Backend, mở PowerShell tại gốc repository:

```powershell
git status
git switch main
git pull --ff-only origin main
git rev-parse HEAD
```

Nếu Tester đang dùng tag/commit cố định, chỉ cập nhật sang phiên bản mới khi được bàn giao. Lưu lại thay đổi cục bộ trước khi chuyển nhánh hoặc pull. Giữ `.env` và `.env.local`; đối chiếu với file mẫu mới nếu có thêm biến.

```powershell
docker compose up -d
cd backend
npm.cmd ci
npm.cmd run migration:show
npm.cmd run migration:run
cd ../frontend
npm.cmd ci
```

Chỉ seed lại khi có yêu cầu cập nhật dữ liệu danh mục và đã xác nhận cơ chế seed phù hợp. Sau đó chạy Backend và Frontend ở hai terminal như Mục 5.

## 10. Dừng môi trường

Dùng `Ctrl+C` trong hai terminal đang chạy Backend/Frontend. Tại thư mục gốc:

```powershell
docker compose stop
```

Lần sau chạy `docker compose up -d` để tiếp tục sử dụng dữ liệu cũ. Không dùng `docker compose down -v` hoặc xóa volume nếu cần giữ dữ liệu kiểm thử.

## 11. Xử lý lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| PowerShell báo `npm.ps1 cannot be loaded` | Dùng `npm.cmd` thay `npm`. |
| `Cannot find module '@nestjs/jwt'` hoặc thiếu thư viện | Chạy `npm.cmd ci` tại đúng thư mục Backend/Frontend. |
| Docker Engine hoặc pipe không tồn tại | Mở Docker Desktop, đợi Linux Engine sẵn sàng; kiểm tra `docker compose ps`. |
| PostgreSQL `password authentication failed` | Kiểm tra DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD và cấu hình đang dùng; volume cũ có thể giữ mật khẩu trước đó. Không tự xóa volume. |
| `JWT_SECRET is required` | Tạo `.env` của Backend, cấu hình secret ngẫu nhiên, khởi động lại Backend. |
| Không có danh mục hoặc thiếu bảng | Kiểm tra migration đã thực thi và seed đã hoàn tất đúng database. |
| Frontend không gọi được API | Kiểm tra health check, URL trong `.env.local`, cổng 3070 và FRONTEND_URL của Backend. |
| HTTP 401 | Đăng nhập lại đúng vai trò và tài khoản của môi trường hiện tại. |
| CSS/JS `/_next/static` trả 404 sau build | Dừng dev server; trong `frontend/` chạy `if (Test-Path .next) { Remove-Item -Recurse -Force .next }`, sau đó khởi động lại dev và tải lại trang. Không xóa dữ liệu database. |
| Cổng bị chiếm | Kiểm tra tiến trình đang chiếm cổng bằng `Get-NetTCPConnection -LocalPort 3070,4070,5470,5070 -ErrorAction SilentlyContinue`; dừng tiến trình phù hợp hoặc đồng bộ lại cấu hình cổng. |

## 12. Lưu ý đối với bản bàn giao kiểm thử

- Bản build này phục vụ kiểm thử nội bộ theo phạm vi 22 FR đã chốt, không phải bản triển khai production.
- Mã nguồn, migration và seed cần được commit đầy đủ; file cấu hình mẫu không chứa bí mật có thể được commit để hỗ trợ cài đặt.
- Dữ liệu tạo trên mỗi máy kiểm thử độc lập; clone Git không tải database hay ảnh đã upload từ máy khác.
- Khi phát hiện lỗi, ghi mã FR/Test Case, commit, vai trò, bước tái hiện, kết quả mong đợi, kết quả thực tế và bằng chứng.

**Tài liệu liên quan:** BM-06 (Đặc tả yêu cầu phần mềm), BM-07 (Đặc tả Use Case), BM-09 (Thiết kế phần mềm), BM-13 (Bàn giao phiên bản kiểm thử).
