"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  FileText,
  Gauge,
  LayoutDashboard,
  Receipt,
  Users,
  Wrench,
} from "lucide-react";

const navItems = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/admin#rooms", label: "Khu trọ & Phòng", icon: Building2 },
  { href: "/admin#tenants", label: "Khách thuê & HĐ", icon: Users },
  { href: "/admin#meters", label: "Chốt điện nước", icon: Gauge },
  { href: "/admin#invoices", label: "Hóa đơn & Thu chi", icon: Receipt },
  { href: "/admin#tickets", label: "Sự cố bảo trì", icon: Wrench },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white md:flex md:flex-col">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">SkyStay Admin</p>
            <p className="text-[11px] text-slate-500">Quản lý đa khu trọ</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-sky-50 text-sky-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <Link
            href="/tenant"
            className="flex items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50/60 px-3 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
          >
            <FileText className="h-3.5 w-3.5" />
            Xem Cổng Người Thuê
          </Link>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-slate-800">
              Cơ sở đang chọn:
            </span>
            <select className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-sm font-medium text-sky-800 outline-none focus:border-sky-500">
              <option value="all">Tất cả khu trọ (50 phòng)</option>
              <option value="khu-a">Khu trọ Bầu Trời - Bình Thạnh</option>
              <option value="khu-b">Khu trọ Nắng Mai - Thủ Đức</option>
            </select>
          </div>

          <Link
            href="/login"
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Tài khoản
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
