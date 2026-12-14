import {
  AlertCircle,
  CheckCircle2,
  DoorOpen,
  Receipt,
  TrendingUp,
} from "lucide-react";

const stats = [
  {
    label: "Tỷ lệ lấp đầy",
    value: "46 / 50 phòng",
    sub: "92% đang có khách thuê",
    icon: DoorOpen,
    accent: "bg-sky-100 text-sky-700",
  },
  {
    label: "Doanh thu tháng 12",
    value: "172.500.000 đ",
    sub: "Đã thu 148.200.000 đ",
    icon: TrendingUp,
    accent: "bg-emerald-100 text-emerald-700",
  },
  {
    label: "Công nợ chờ thu",
    value: "24.300.000 đ",
    sub: "6 phòng chưa thanh toán",
    icon: Receipt,
    accent: "bg-amber-100 text-amber-700",
  },
  {
    label: "Sự cố đang mở",
    value: "3 phiếu",
    sub: "1 phiếu ưu tiên cao",
    icon: AlertCircle,
    accent: "bg-rose-100 text-rose-700",
  },
];

const sampleRooms = [
  { code: "P101", property: "Khu A", tenant: "Nguyễn Văn An", rent: "3.500.000 đ", status: "OCCUPIED" },
  { code: "P102", property: "Khu A", tenant: "Trống", rent: "3.200.000 đ", status: "AVAILABLE" },
  { code: "P103", property: "Khu A", tenant: "Lê Minh Tuấn", rent: "3.600.000 đ", status: "OVERDUE" },
  { code: "P201", property: "Khu B", tenant: "Phạm Thị Hoa", rent: "3.400.000 đ", status: "OCCUPIED" },
  { code: "P202", property: "Khu B", tenant: "Đang bảo trì", rent: "3.400.000 đ", status: "MAINTENANCE" },
  { code: "P203", property: "Khu B", tenant: "Trần Quốc Bảo", rent: "3.800.000 đ", status: "OCCUPIED" },
];

const statusBadge: Record<string, { label: string; className: string }> = {
  OCCUPIED: { label: "Đang thuê", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  AVAILABLE: { label: "Phòng trống", className: "bg-sky-50 text-sky-700 border-sky-200" },
  OVERDUE: { label: "Nợ tiền phòng", className: "bg-rose-50 text-rose-700 border-rose-200" },
  MAINTENANCE: { label: "Bảo trì", className: "bg-amber-50 text-amber-700 border-amber-200" },
};

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Tổng quan vận hành tháng 12/2026
          </h1>
          <p className="text-sm text-slate-500">
            Theo dõi nhanh tình trạng phòng, hóa đơn và yêu cầu từ người thuê.
          </p>
        </div>

        <button className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700">
          + Chốt điện nước nhanh
        </button>
      </div>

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
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{item.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Sơ đồ phòng tiêu biểu
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Kết nối API `/api/v1/rooms`
          </span>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {sampleRooms.map((room) => {
            const badge = statusBadge[room.status];
            return (
              <div
                key={`${room.property}-${room.code}`}
                className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 transition hover:border-sky-300 hover:bg-sky-50/30"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-base font-bold text-slate-900">
                      {room.code}
                    </span>
                    <span className="ml-2 text-xs text-slate-500">
                      {room.property}
                    </span>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">
                  Khách: <span className="font-medium">{room.tenant}</span>
                </p>
                <p className="mt-1 text-xs font-semibold text-sky-700">
                  Giá thuê: {room.rent}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
