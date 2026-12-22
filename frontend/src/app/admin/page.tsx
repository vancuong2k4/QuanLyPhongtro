"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  DoorOpen,
  Receipt,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { useAdmin } from "@/components/admin/AdminContext";
import {
  apiFetch,
  type BillingSummary,
  formatVnd,
  type RoomItem,
  type RoomStatus,
} from "@/lib/api";

const statusBadge: Record<RoomStatus, { label: string; className: string }> = {
  OCCUPIED: {
    label: "Đang thuê",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  AVAILABLE: {
    label: "Phòng trống",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  RESERVED: {
    label: "Đã cọc",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  MAINTENANCE: {
    label: "Bảo trì",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
};

export default function AdminDashboardPage() {
  const { authReady, selectedPropertyId, properties } = useAdmin();
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs =
        selectedPropertyId !== "all"
          ? `?propertyId=${encodeURIComponent(selectedPropertyId)}`
          : "";
      const [summaryData, roomsData] = await Promise.all([
        apiFetch<BillingSummary>(`/billing/summary${qs}`),
        apiFetch<RoomItem[]>(`/rooms${qs}`),
      ]);
      setSummary(summaryData);
      setRooms(roomsData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không tải được dữ liệu tổng quan từ máy chủ",
      );
    } finally {
      setLoading(false);
    }
  }, [selectedPropertyId]);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    const qs =
      selectedPropertyId !== "all"
        ? `?propertyId=${encodeURIComponent(selectedPropertyId)}`
        : "";

    Promise.all([
      apiFetch<BillingSummary>(`/billing/summary${qs}`),
      apiFetch<RoomItem[]>(`/rooms${qs}`),
    ])
      .then(([summaryData, roomsData]) => {
        if (!active) return;
        setSummary(summaryData);
        setRooms(roomsData);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không tải được dữ liệu tổng quan từ máy chủ",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, selectedPropertyId]);

  const activePropertyName =
    selectedPropertyId === "all"
      ? "Tất cả khu trọ"
      : properties.find((p) => p.id === selectedPropertyId)?.name ?? "Khu trọ";

  const stats = [
    {
      label: "Tỷ lệ lấp đầy",
      value: summary
        ? `${summary.occupiedRooms} / ${summary.totalRooms} phòng`
        : "—",
      sub: summary ? `${summary.occupancyRate}% đang có khách thuê` : "Đang tải",
      icon: DoorOpen,
      accent: "bg-sky-100 text-sky-700",
    },
    {
      label: "Phòng sẵn sàng cho thuê",
      value: summary ? `${summary.availableRooms} phòng` : "—",
      sub: "Trạng thái trống / chờ khách",
      icon: Building2,
      accent: "bg-emerald-100 text-emerald-700",
    },
    {
      label: "Công nợ chờ thu",
      value: summary ? formatVnd(summary.totalReceivable) : "—",
      sub: summary
        ? `${summary.unpaidInvoiceCount} hóa đơn chưa thu đủ`
        : "Đang tải",
      icon: Receipt,
      accent: "bg-amber-100 text-amber-700",
    },
    {
      label: "Số khu đang quản lý",
      value: `${properties.length} khu trọ`,
      sub: activePropertyName,
      icon: TrendingUp,
      accent: "bg-sky-100 text-sky-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Tổng quan vận hành — {activePropertyName}
          </h1>
          <p className="text-sm text-slate-500">
            Số liệu thực tế từ PostgreSQL API theo khu trọ đang chọn.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Làm mới
          </button>
          <Link
            href="/admin/rooms"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
          >
            Quản lý Khu & Phòng
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-rose-700 shadow-sm hover:bg-rose-100"
          >
            Thử lại
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {item.label}
                </span>
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.accent}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              {loading ? (
                <div className="mt-3 h-8 w-28 animate-pulse rounded-lg bg-sky-50" />
              ) : (
                <p className="mt-3 text-2xl font-bold text-slate-900">
                  {item.value}
                </p>
              )}
              <p className="mt-1 text-xs text-slate-500">{item.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Sơ đồ phòng ({rooms.length} phòng)
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Dữ liệu trực tiếp từ API
          </span>
        </div>

        {loading ? (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-xl border border-slate-100 bg-sky-50/40"
              />
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Chưa có phòng nào trong khu vực đang chọn.
            </p>
            <Link
              href="/admin/rooms"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
            >
              + Thêm khu trọ & phòng đầu tiên
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => {
              const badge = statusBadge[room.status];
              const repTenant =
                room.contracts?.[0]?.tenants?.find((t) => t.isRepresentative)
                  ?.tenant ?? room.contracts?.[0]?.tenants?.[0]?.tenant;

              return (
                <Link
                  key={room.id}
                  href={`/admin/rooms?highlight=${room.id}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 transition hover:border-sky-300 hover:bg-sky-50/30"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-base font-bold text-slate-900">
                        {room.code}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {room.property?.code ?? "—"} · Tầng {room.floor}
                      </span>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">
                    Khách:{" "}
                    <span className="font-medium">
                      {repTenant ? repTenant.fullName : "Chưa có khách"}
                    </span>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-sky-700">
                    Giá thuê: {formatVnd(room.baseRent)}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
