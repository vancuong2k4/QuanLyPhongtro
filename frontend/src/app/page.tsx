import Link from "next/link";
import { Building2, ShieldCheck, Smartphone, Zap } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-slate-50">
      <header className="border-b border-sky-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                SkyStay
              </span>
              <span className="ml-2 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-700">
                v1.0
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg border border-sky-200 bg-white px-4 py-2 text-sm font-medium text-sky-700 transition hover:bg-sky-50"
            >
              Đăng nhập
            </Link>
            <Link
              href="/admin"
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-sky-700"
            >
              Vào quản lý
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1 text-xs font-semibold text-sky-700">
            <Zap className="h-3.5 w-3.5" />
            Thiết kế cho quy mô nhiều khu trọ & 50+ phòng
          </span>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Quản lý phòng trọ{" "}
            <span className="text-sky-600">gọn nhẹ & minh bạch</span>
          </h1>
          <p className="mt-4 text-base text-slate-600 sm:text-lg">
            Theo dõi phòng trống, chốt chỉ số điện nước hàng tháng, phát hành
            hóa đơn VietQR và kết nối trực tiếp với người thuê trên cùng một nền
            tảng.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
            >
              <ShieldCheck className="h-4 w-4" />
              Cổng Chủ Trọ (Admin)
            </Link>
            <Link
              href="/tenant"
              className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-white px-6 py-3 text-sm font-semibold text-sky-700 shadow-sm transition hover:bg-sky-50"
            >
              <Smartphone className="h-4 w-4" />
              Cổng Người Thuê (Tenant)
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
              <Building2 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Đa khu trọ tập trung
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Lọc nhanh từng cơ sở, theo dõi tình trạng từng phòng, tài sản bàn
              giao và hợp đồng sắp hết hạn.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
              <Zap className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Chốt điện nước & VietQR
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Sinh hóa đơn hàng loạt theo tháng kèm ảnh đồng hồ đối chiếu và mã
              QR chuyển khoản đúng số tiền.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
              <Smartphone className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Cổng người thuê Mobile-first
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Người thuê đăng nhập bằng SĐT để xem hóa đơn, chỉ số tiêu thụ qua
              các tháng và gửi báo hỏng sự cố.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
