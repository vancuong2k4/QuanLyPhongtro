# SkyStay — Hệ Thống Quản Lý Phòng Trọ Đa Khu Trọ

Ứng dụng web phục vụ vận hành nhà trọ thực tế với quy mô nhiều cơ sở (50+ phòng), tách biệt **Cổng Quản lý** cho chủ trọ/nhân viên và **Cổng Người thuê** tối ưu cho điện thoại.

---

## Tổng quan hệ thống

Hệ thống được xây dựng theo kiến trúc tách rời Backend API và Frontend Web App:

| Thành phần | Công nghệ sử dụng | Vai trò |
| :--- | :--- | :--- |
| **Frontend** | Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons | Giao diện Cổng Quản lý (`/admin`) và Cổng Người thuê (`/tenant`) |
| **Backend** | NestJS, TypeScript, Prisma ORM, Passport JWT, Swagger | REST API, phân quyền theo vai trò (`ADMIN`, `STAFF`, `TENANT`), xử lý nghiệp vụ |
| **Database** | PostgreSQL 16 (Docker Compose) | Lưu trữ 14 bảng dữ liệu nghiệp vụ |
| **Thanh toán** | VietQR (`img.vietqr.io`) | Sinh mã QR theo từng hóa đơn kèm số tiền và nội dung chuyển khoản |

---

## Chức năng theo tiến độ module

### Đã hoàn thiện
- [x] **Xác thực & Phân quyền (JWT + Role Guard):** Đăng nhập theo số điện thoại và mật khẩu, tự động điều hướng theo vai trò.
- [x] **Quản lý Khu trọ & Dịch vụ mặc định:** CRUD nhiều khu trọ, cấu hình ngày chốt sổ, hạn thanh toán, thông tin tài khoản VietQR và 4 dịch vụ mặc định (Điện, Nước, Wifi, Rác).
- [x] **Quản lý Phòng & Tài sản bàn giao:** Lọc phòng theo khu trọ/trạng thái (`AVAILABLE`, `OCCUPIED`, `RESERVED`, `MAINTENANCE`), chặn xóa phòng đang có khách, quản lý danh mục tài sản từng phòng.
- [x] **Quản lý Khách thuê & Hợp đồng:** Lưu hồ sơ khách (CCCD, tạm trú, biển số xe), tùy chọn tự động cấp tài khoản đăng nhập Cổng Người Thuê; lập hợp đồng mới tự động chuyển trạng thái phòng sang `OCCUPIED`, thêm/gỡ người ở ghép theo giới hạn phòng, thanh lý hợp đồng trả phòng về `AVAILABLE`.
- [x] **Dashboard & Cổng Người thuê:** Theo dõi tỷ lệ lấp đầy, công nợ chờ thu theo khu trọ; người thuê xem hợp đồng hiện tại, thành viên cùng phòng, hóa đơn, lịch sử các kỳ trước và mã VietQR.
- [x] **Chốt Điện Nước & Hóa Đơn VietQR:** Bảng nhập nhanh chỉ số điện/nước hàng tháng cho toàn bộ phòng (tự lấy số cũ từ kỳ trước, hỗ trợ cờ thay đồng hồ, cảnh báo tăng đột biến), sinh hóa đơn nháp hàng loạt, rà soát phát hành và ghi nhận thu tiền mặt/chuyển khoản (hỗ trợ trả một phần hoặc đủ).
- [x] **Sự Cố Bảo Trì & Sổ Thu Chi Lãi/Lỗ:** Người thuê gửi phiếu báo hỏng trực tiếp trên Cổng Người Thuê; chủ trọ cập nhật tiến độ xử lý, chi phí sửa chữa, ghi nhận chi phí vận hành khu trọ (điện/nước tổng, internet, vệ sinh...) và xem báo cáo lợi nhuận ròng theo tháng.
- [x] **Hoàn Thiện Vận Hành & Production:** Đổi mật khẩu tài khoản (`PATCH /auth/change-password`), tải ảnh minh chứng đồng hồ điện nước và ảnh sự cố (`POST /uploads/image`, giới hạn 5MB, kiểm tra MIME & chống path traversal), bộ kiểm thử E2E HTTP và cấu hình Docker đa giai đoạn (`docker-compose.prod.yml`).

---

## Cấu trúc thư mục

```text
QuanLyPhongtro/
├── docker-compose.yml               # PostgreSQL 16 cho môi trường dev
├── docker-compose.prod.yml          # Full-stack Docker Compose cho production
├── README.md
├── backend/                         # NestJS API + Prisma
│   ├── Dockerfile
│   ├── prisma/
│   │   ├── schema.prisma            # Thiết kế 14 bảng PostgreSQL
│   │   └── seed.ts                  # Dữ liệu mẫu phục vụ phát triển local
│   ├── test/
│   │   └── app.e2e-spec.ts          # Kiểm thử E2E HTTP, ValidationPipe & RolesGuard
│   └── src/
│       ├── auth/                    # Đăng nhập JWT, đổi mật khẩu, AuthGuard
│       ├── common/                  # Decorators & RolesGuard
│       ├── prisma/                  # PrismaService kết nối toàn cục
│       ├── properties/              # CRUD khu trọ & cấu hình dịch vụ
│       ├── rooms/                   # CRUD phòng & tài sản bàn giao
│       ├── tenants/                 # Hồ sơ khách thuê & cấp tài khoản portal
│       ├── contracts/               # Hợp đồng thuê, người ở ghép, thanh lý
│       ├── billing/                 # Chốt điện nước, sinh hóa đơn nháp, thu tiền & VietQR
│       ├── tickets/                 # Phiếu báo sự cố bảo trì & chi phí sửa chữa
│       ├── expenses/                # Sổ chi phí vận hành & báo cáo lãi ròng tháng
│       └── uploads/                 # Tải và phục vụ ảnh đồng hồ / sự cố
└── frontend/                        # Next.js App Router (Sky Blue & White)
    ├── Dockerfile
    └── src/
        ├── lib/api.ts               # Fetch wrapper, upload ảnh, xử lý 401 & formatters
        ├── components/
        │   ├── ChangePasswordModal.tsx
        │   └── admin/               # AdminContext đồng bộ bộ lọc khu trọ
        └── app/
            ├── page.tsx             # Trang giới thiệu & chọn cổng truy cập
            ├── login/page.tsx       # Trang đăng nhập
            ├── admin/
            │   ├── layout.tsx       # Khung giao diện quản trị & chọn khu trọ
            │   ├── page.tsx         # Dashboard tổng quan dữ liệu thật
            │   ├── rooms/page.tsx   # Quản lý khu trọ, phòng & tài sản
            │   ├── tenants/page.tsx # Quản lý khách thuê & hợp đồng
            │   ├── meters/page.tsx  # Bảng chốt chỉ số điện nước nhanh
            │   ├── invoices/page.tsx# Duyệt nháp, phát hành hóa đơn & thu tiền
            │   ├── expenses/page.tsx# Sổ thu chi & báo cáo lợi nhuận ròng
            │   └── tickets/page.tsx # Xử lý sự cố bảo trì phòng
            └── tenant/page.tsx      # Cổng người thuê (Mobile-first)
```

---

## Hướng dẫn khởi động dự án (Local)

### Yêu cầu môi trường
- Node.js `>= 20` (khuyến nghị LTS)
- Docker & Docker Compose (để chạy PostgreSQL)

### Bước 1: Khởi chạy PostgreSQL
Tại thư mục gốc của dự án:
```bash
docker compose up -d
```

### Bước 2: Cài đặt & chạy Backend (`http://localhost:4000`)
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run start:dev
```
- Tài liệu API tương tác (Swagger): `http://localhost:4000/api/docs`
- Healthcheck endpoint: `GET http://localhost:4000/api/v1/health`

### Bước 3: Cài đặt & chạy Frontend (`http://localhost:3000`)
Mở terminal mới:
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

*(Tài khoản thử nghiệm trong môi trường dev được khởi tạo bởi script `backend/prisma/seed.ts`; hãy đổi toàn bộ mật khẩu mặc định và `JWT_SECRET` trước khi đưa lên môi trường thật.)*

### Chạy trọn bộ bằng Docker (Production)
```bash
JWT_SECRET="chuoi-bi-mat-dai-ngau-nhien" POSTGRES_PASSWORD="mat-khau-db-manh" docker compose -f docker-compose.prod.yml up -d --build
```

---

## Kiểm thử & Chất lượng mã nguồn

```bash
# Kiểm tra Backend (schema, build, unit test, e2e test)
cd backend
npx prisma validate
npm run build
npm test
npm run test:e2e

# Kiểm tra Frontend (lint, production build)
cd frontend
npm run lint
npm run build
```

## Lưu ý bảo mật
- Không commit file `.env`, `.env.local` hoặc khóa bí mật lên repository (đã cấu hình chặn trong `.gitignore`).
- Khi triển khai production, bắt buộc thay đổi chuỗi `JWT_SECRET`, thông tin kết nối `DATABASE_URL` và bật HTTPS để bảo vệ dữ liệu cá nhân của khách thuê.
