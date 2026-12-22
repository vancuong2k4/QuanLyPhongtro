"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Droplets,
  FileText,
  LogOut,
  QrCode,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import {
  apiFetch,
  type AuthUserInfo,
  clearSession,
  type ContractItem,
  formatDateVi,
  formatVnd,
  getStoredUser,
  type TenantInvoiceItem,
} from "@/lib/api";

export default function TenantPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUserInfo | null>(null);
  const [contract, setContract] = useState<ContractItem | null>(null);
  const [invoices, setInvoices] = useState<TenantInvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onUnauthorized = () => router.replace("/login");
    window.addEventListener("skystay:unauthorized", onUnauthorized);

    let active = true;
    async function loadPortal() {
      const token = localStorage.getItem("access_token");
      const stored = getStoredUser();

      if (!token || !stored) {
        router.replace("/login");
        return;
      }

      if (stored.role !== "TENANT") {
        if (!active) return;
        setUser(stored);
        setLoading(false);
        return;
      }

      try {
        const [myContract, myInvoices] = await Promise.all([
          apiFetch<ContractItem | null>("/contracts/my-contract"),
          apiFetch<TenantInvoiceItem[]>("/billing/my-invoices"),
        ]);
        if (!active) return;
        setUser(stored);
        setContract(myContract);
        setInvoices(myInvoices);
        setError(null);
      } catch (err) {
        if (!active) return;
        setUser(stored);
        setError(
          err instanceof Error
            ? err.message
            : "Không tải được thông tin phòng trọ",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadPortal();
    return () => {
      active = false;
      window.removeEventListener("skystay:unauthorized", onUnauthorized);
    };
  }, [router]);

  function handleLogout() {
    clearSession();
    router.push("/login");
  }

  const latestInvoice = invoices[0] ?? null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      <header className="bg-sky-600 px-4 pb-16 pt-6 text-white">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5" />
            <div>
              <p className="text-sm font-bold">
                {contract
                  ? `Phòng ${contract.room.code} · ${contract.room.property?.name ?? ""}`
                  : "Cổng Người Thuê SkyStay"}
              </p>
              <p className="text-xs text-sky-100">
                Xin chào, {user?.fullName ?? "Quý khách"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur hover:bg-white/25"
          >
            <LogOut className="h-3.5 w-3.5" />
            Đăng xuất
          </button>
        </div>
      </header>

      <main className="mx-auto -mt-10 max-w-xl space-y-5 px-4">
        {user && user.role !== "TENANT" && (
          <div className="flex items-center justify-between rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-800 shadow-sm">
            <span>
              Bạn đang đăng nhập với quyền <strong>{user.role}</strong> (chế độ
              xem trước).
            </span>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Về trang Admin
            </Link>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            <div className="h-56 animate-pulse rounded-2xl bg-white shadow-sm" />
            <div className="h-28 animate-pulse rounded-2xl bg-white shadow-sm" />
          </div>
        ) : (
          <>
            {latestInvoice ? (
              <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      latestInvoice.status === "PAID"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {latestInvoice.status === "PAID"
                      ? "Đã thanh toán"
                      : "Chờ thanh toán"}{" "}
                    · Tháng {latestInvoice.billingMonth}
                  </span>
                  <span className="text-xs text-slate-500">
                    Hạn: {formatDateVi(latestInvoice.dueDate)}
                  </span>
                </div>

                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {formatVnd(latestInvoice.remainingAmount)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Nội dung CK:{" "}
                  <span className="font-mono font-semibold text-sky-700">
                    {latestInvoice.transferNote ?? latestInvoice.invoiceCode}
                  </span>
                </p>

                {latestInvoice.remainingAmount > 0 && (
                  <div className="mt-4 flex items-center gap-4 rounded-xl border border-sky-100 bg-sky-50/70 p-3.5">
                    {latestInvoice.vietQrUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={latestInvoice.vietQrUrl}
                        alt="Mã thanh toán VietQR"
                        className="h-24 w-24 shrink-0 rounded-xl bg-white p-1 shadow-sm"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm">
                        <QrCode className="h-9 w-9" />
                      </div>
                    )}
                    <div className="text-xs text-slate-600">
                      <p className="font-semibold text-slate-900">
                        Quét mã VietQR để thanh toán nhanh
                      </p>
                      <p className="mt-1">
                        Hệ thống tự động điền đúng số tiền và nội dung chuyển
                        khoản.
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100 pt-2">
                  {latestInvoice.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-800">
                          {item.itemName}
                        </p>
                        {item.description && (
                          <p className="text-xs text-slate-500">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <span className="font-semibold text-slate-900">
                        {formatVnd(item.totalPrice)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
                <p className="text-sm font-semibold text-slate-800">
                  Chưa có hóa đơn nào được phát hành
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Hóa đơn tiền phòng và điện nước hàng tháng sẽ hiển thị tại đây.
                </p>
              </section>
            )}

            <section className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
                <Zap className="mx-auto h-5 w-5 text-sky-600" />
                <p className="mt-2 text-xs font-medium text-slate-700">
                  Hóa đơn: {invoices.length} kỳ
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
                <Droplets className="mx-auto h-5 w-5 text-sky-600" />
                <p className="mt-2 text-xs font-medium text-slate-700">
                  {contract ? formatVnd(contract.rentPrice) : "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-center shadow-sm">
                <Wrench className="mx-auto h-5 w-5 text-sky-700" />
                <p className="mt-2 text-xs font-semibold text-sky-800">
                  Báo sự cố
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FileText className="h-4 w-4 text-sky-600" />
                {contract
                  ? `Hợp đồng ${contract.contractCode}`
                  : "Thông tin hợp đồng"}
              </div>
              {contract ? (
                <div className="mt-2 space-y-2 text-xs text-slate-600">
                  <p>
                    Hiệu lực: {formatDateVi(contract.startDate)} –{" "}
                    {formatDateVi(contract.endDate)} · Tiền cọc:{" "}
                    <span className="font-semibold text-slate-800">
                      {formatVnd(contract.depositAmount)}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5 text-slate-500">
                    <Users className="h-3.5 w-3.5 text-sky-600" />
                    Thành viên:{" "}
                    {contract.tenants
                      .map((t) =>
                        t.isRepresentative
                          ? `${t.tenant.fullName} (Đại diện)`
                          : t.tenant.fullName,
                      )
                      .join(", ")}
                  </p>
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500">
                  Tài khoản chưa gắn với hợp đồng thuê phòng nào.
                </p>
              )}
            </section>

            {invoices.length > 1 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-900">
                  Lịch sử hóa đơn các kỳ trước
                </h2>
                <div className="mt-3 divide-y divide-slate-100">
                  {invoices.slice(1).map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">
                          Kỳ {inv.billingMonth} · {inv.invoiceCode}
                        </p>
                        <p className="text-slate-500">
                          Hạn: {formatDateVi(inv.dueDate)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-slate-900">
                          {formatVnd(inv.totalAmount)}
                        </p>
                        <span
                          className={`text-[11px] font-semibold ${
                            inv.status === "PAID"
                              ? "text-emerald-700"
                              : "text-amber-700"
                          }`}
                        >
                          {inv.status === "PAID"
                            ? "Đã thanh toán"
                            : `Còn ${formatVnd(inv.remainingAmount)}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
