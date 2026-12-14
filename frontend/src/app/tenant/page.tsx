import Link from "next/link";
import {
  Building2,
  Droplets,
  FileText,
  QrCode,
  Wrench,
  Zap,
} from "lucide-react";

const invoiceItems = [
  { name: "Tiền phòng P101", detail: "Tháng 12/2026", amount: "3.500.000 đ" },
  { name: "Tiền điện", detail: "120 kWh × 3.500 đ", amount: "420.000 đ" },
  { name: "Tiền nước", detail: "6 m³ × 18.000 đ", amount: "108.000 đ" },
  { name: "Internet Wifi", detail: "Cố định/phòng", amount: "100.000 đ" },
  { name: "Vệ sinh & Rác", detail: "1 người", amount: "32.000 đ" },
];

export default function TenantPortalPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      <header className="bg-sky-600 px-4 pb-16 pt-6 text-white">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5" />
            <div>
              <p className="text-sm font-bold">Phòng P101 · Khu A</p>
              <p className="text-xs text-sky-100">Xin chào, Nguyễn Văn An</p>
            </div>
          </div>
          <Link
            href="/login"
            className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur hover:bg-white/25"
          >
            Đăng xuất
          </Link>
        </div>
      </header>

      <main className="mx-auto -mt-10 max-w-xl space-y-5 px-4">
        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
              Chờ thanh toán · Tháng 12/2026
            </span>
            <span className="text-xs text-slate-500">Hạn: 20/12/2026</span>
          </div>

          <p className="mt-3 text-3xl font-bold text-slate-900">4.160.000 đ</p>
          <p className="mt-1 text-xs text-slate-500">
            Nội dung CK: <span className="font-mono font-semibold text-sky-700">P101 T12</span>
          </p>

          <div className="mt-4 flex items-center gap-4 rounded-xl border border-sky-100 bg-sky-50/70 p-3.5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm">
              <QrCode className="h-9 w-9" />
            </div>
            <div className="text-xs text-slate-600">
              <p className="font-semibold text-slate-900">
                Quét mã VietQR để thanh toán nhanh
              </p>
              <p className="mt-1">
                Hệ thống tự động điền đúng số tiền và nội dung chuyển khoản.
              </p>
            </div>
          </div>

          <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100 pt-2">
            {invoiceItems.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-800">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.detail}</p>
                </div>
                <span className="font-semibold text-slate-900">
                  {item.amount}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
            <Zap className="mx-auto h-5 w-5 text-sky-600" />
            <p className="mt-2 text-xs font-medium text-slate-700">
              Điện: 120 kWh
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
            <Droplets className="mx-auto h-5 w-5 text-sky-600" />
            <p className="mt-2 text-xs font-medium text-slate-700">
              Nước: 6 m³
            </p>
          </div>
          <button className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-center shadow-sm transition hover:bg-sky-100">
            <Wrench className="mx-auto h-5 w-5 text-sky-700" />
            <p className="mt-2 text-xs font-semibold text-sky-800">
              Báo sự cố
            </p>
          </button>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileText className="h-4 w-4 text-sky-600" />
            Hợp đồng hiện tại (HD-KHU-A-P101)
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Hiệu lực: 01/01/2026 – 01/01/2027 · Tiền cọc: 3.500.000 đ
          </p>
        </section>
      </main>
    </div>
  );
}
