"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  FileText,
  Gauge,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Receipt,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";
import { AdminProvider, useAdmin } from "@/components/admin/AdminContext";
import { ChangePasswordModal } from "@/components/ChangePasswordModal";

const navItems = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, ready: true },
  { href: "/admin/rooms", label: "Khu trọ & Phòng", icon: Building2, ready: true },
  { href: "/admin/tenants", label: "Khách thuê & HĐ", icon: Users, ready: true },
  { href: "/admin/meters", label: "Chốt điện nước", icon: Gauge, ready: true },
  { href: "/admin/invoices", label: "Hóa đơn & Thu tiền", icon: Receipt, ready: true },
  { href: "/admin/expenses", label: "Sổ thu chi & Lãi/Lỗ", icon: TrendingUp, ready: true },
  { href: "/admin/tickets", label: "Sự cố bảo trì", icon: Wrench, ready: true },
];

function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const {
    user,
    authReady,
    properties,
    selectedPropertyId,
    setSelectedPropertyId,
    loadingProperties,
    logout,
  } = useAdmin();

  const totalRoomsCount = properties.reduce(
    (sum, item) => sum + (item._count?.rooms ?? 0),
    0,
  );

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-3 rounded-2xl border border-sky-100 bg-white px-5 py-3.5 text-sm font-medium text-sky-700 shadow-sm">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" />
          Đang kiểm tra phiên đăng nhập...
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white md:flex md:flex-col">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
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
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            if (!item.ready) {
              return (
                <div
                  key={item.href}
                  title="Sắp triển khai ở module tiếp theo"
                  className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                    Sắp có
                  </span>
                </div>
              );
            }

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

      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:h-16 sm:px-6 sm:py-0">
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-semibold text-slate-700 sm:inline">
              Cơ sở:
            </span>
            <select
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              disabled={loadingProperties}
              className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-sm font-medium text-sky-800 outline-none focus:border-sky-500"
            >
              <option value="all">
                Tất cả khu trọ ({totalRoomsCount} phòng)
              </option>
              {properties.map((prop) => (
                <option key={prop.id} value={prop.id}>
                  {prop.name} ({prop._count?.rooms ?? 0} phòng)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 md:hidden">
              <Link
                href="/admin"
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  pathname === "/admin"
                    ? "bg-sky-100 text-sky-700"
                    : "text-slate-600"
                }`}
              >
                Tổng quan
              </Link>
              <Link
                href="/admin/rooms"
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  pathname.startsWith("/admin/rooms")
                    ? "bg-sky-100 text-sky-700"
                    : "text-slate-600"
                }`}
              >
                Phòng
              </Link>
              <Link
                href="/admin/tenants"
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  pathname.startsWith("/admin/tenants")
                    ? "bg-sky-100 text-sky-700"
                    : "text-slate-600"
                }`}
              >
                Khách & HĐ
              </Link>
              <Link
                href="/admin/meters"
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  pathname.startsWith("/admin/meters")
                    ? "bg-sky-100 text-sky-700"
                    : "text-slate-600"
                }`}
              >
                Điện nước
              </Link>
              <Link
                href="/admin/invoices"
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  pathname.startsWith("/admin/invoices")
                    ? "bg-sky-100 text-sky-700"
                    : "text-slate-600"
                }`}
              >
                Hóa đơn
              </Link>
              <Link
                href="/admin/expenses"
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  pathname.startsWith("/admin/expenses")
                    ? "bg-sky-100 text-sky-700"
                    : "text-slate-600"
                }`}
              >
                Thu chi
              </Link>
              <Link
                href="/admin/tickets"
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  pathname.startsWith("/admin/tickets")
                    ? "bg-sky-100 text-sky-700"
                    : "text-slate-600"
                }`}
              >
                Sự cố
              </Link>
            </div>

            <span className="hidden text-xs font-medium text-slate-600 sm:inline">
              {user?.fullName}
            </span>
            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50/70 px-2.5 py-1.5 text-xs font-medium text-sky-700 transition hover:bg-sky-100"
              title="Đổi mật khẩu"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Đổi MK</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Đăng xuất
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
        <ChangePasswordModal
          open={passwordModalOpen}
          onClose={() => setPasswordModalOpen(false)}
        />
      </div>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminProvider>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  );
}
