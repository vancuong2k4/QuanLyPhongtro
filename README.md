# Hệ Thống Quản Lý Phòng Trọ (Boarding House Management System)

Hệ thống quản lý nhà trọ thực tế quy mô ~50 phòng trên nhiều khu trọ, tích hợp **Cổng Quản Lý (Admin)** và **Cổng Người Thuê (Tenant Portal)** với giao diện Sky Blue & White tối giản, hiện đại.

## Kiến trúc & Công nghệ

- **Frontend (`frontend/`):** Next.js (App Router) + TypeScript + Tailwind CSS (Tone màu chủ đạo: Xanh bầu trời `#0284C7` & Trắng `#F8FAFC`)
- **Backend (`backend/`):** NestJS + TypeScript + Prisma ORM + Swagger + JWT Auth
- **Database:** PostgreSQL 16 (qua Docker Compose)

## Cấu trúc dự án

```text
QuanLyPhongtro/
├── docker-compose.yml       # PostgreSQL container
├── backend/                 # NestJS API + Prisma Schema
│   ├── prisma/
│   │   ├── schema.prisma    # 13 bảng nghiệp vụ cốt lõi
│   │   └── seed.ts          # Dữ liệu mẫu khởi tạo
│   └── src/
│       ├── auth/            # JWT Authentication & Role Guard
│       ├── properties/      # Quản lý nhiều khu trọ
│       ├── rooms/           # Quản lý phòng & tài sản
│       ├── tenants/         # Hồ sơ khách thuê
│       ├── contracts/       # Hợp đồng thuê phòng
│       ├── billing/         # Chốt điện nước & hóa đơn VietQR
│       ├── tickets/         # Phiếu báo sự cố
│       └── prisma/          # Prisma service toàn cục
└── frontend/                # Next.js App Router
    └── src/app/
        ├── (auth)/login/    # Trang đăng nhập chung
        ├── admin/           # Cổng chủ trọ / quản lý
        └── tenant/          # Cổng người thuê (Mobile-first)
```

## Hướng dẫn chạy local

### 1. Khởi chạy PostgreSQL
```bash
docker compose up -d
```

### 2. Chạy Backend (NestJS)
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```
Swagger API Docs: `http://localhost:4000/api/docs`

### 3. Chạy Frontend (Next.js)
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Web App: `http://localhost:3000`
