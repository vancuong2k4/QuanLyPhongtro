"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Camera,
  Droplets,
  FileText,
  KeyRound,
  LogOut,
  QrCode,
  Users,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { ChangePasswordModal } from "@/components/ChangePasswordModal";
import {
  apiFetch,
  type AuthUserInfo,
  clearSession,
  type ContractItem,
  formatDateVi,
  formatVnd,
  getStoredUser,
  type MaintenanceTicketItem,
  resolveApiAssetUrl,
  type TenantInvoiceItem,
  type TicketPriority,
  type TicketStatus,
  uploadImage,
} from "@/lib/api";

const TICKET_STATUS_LABEL: Record<
  TicketStatus,
  { label: string; cls: string }
> = {
  OPEN: { label: "Đã gửi", cls: "bg-rose-50 text-rose-700" },
  IN_PROGRESS: { label: "Đang xử lý", cls: "bg-amber-50 text-amber-700" },
  RESOLVED: { label: "Đã sửa xong", cls: "bg-emerald-50 text-emerald-700" },
  CLOSED: { label: "Đã đóng", cls: "bg-slate-100 text-slate-600" },
};

export default function TenantPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUserInfo | null>(null);
  const [contract, setContract] = useState<ContractItem | null>(null);
  const [invoices, setInvoices] = useState<TenantInvoiceItem[]>([]);
  const [tickets, setTickets] = useState<MaintenanceTicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    title: "",
    description: "",
    priority: "MEDIUM" as TicketPriority,
    imageUrls: [] as string[],
  });

  const refreshTickets = useCallback(async () => {
    try {
      const data = await apiFetch<MaintenanceTicketItem[]>(
        "/tickets/my-tickets",
      );
      setTickets(data);
    } catch {
      // Keep existing state if background refresh fails
    }
  }, []);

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
        const [myContract, myInvoices, myTickets] = await Promise.all([
          apiFetch<ContractItem | null>("/contracts/my-contract"),
          apiFetch<TenantInvoiceItem[]>("/billing/my-invoices"),
          apiFetch<MaintenanceTicketItem[]>("/tickets/my-tickets"),
        ]);
        if (!active) return;
        setUser(stored);
        setContract(myContract);
        setInvoices(myInvoices);
        setTickets(myTickets);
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

  async function handleTicketPhotoUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files).slice(0, 3)) {
        const res = await uploadImage(file);
        uploadedUrls.push(res.url);
      }
      setTicketForm((prev) => ({
        ...prev,
        imageUrls: [...prev.imageUrls, ...uploadedUrls].slice(0, 3),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được ảnh sự cố");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmitTicket(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingTicket(true);
    setError(null);
    try {
      await apiFetch("/tickets", {
        method: "POST",
        body: JSON.stringify({
          roomId: contract?.room.id,
          title: ticketForm.title.trim(),
          description: ticketForm.description.trim(),
          priority: ticketForm.priority,
          imageUrls: ticketForm.imageUrls,
        }),
      });
      setTicketModalOpen(false);
      setTicketForm({
        title: "",
        description: "",
        priority: "MEDIUM",
        imageUrls: [],
      });
      await refreshTickets();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không gửi được báo cáo sự cố",
      );
    } finally {
      setSubmittingTicket(false);
    }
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

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur hover:bg-white/25"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Đổi MK
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur hover:bg-white/25"
            >
              <LogOut className="h-3.5 w-3.5" />
              Đăng xuất
            </button>
          </div>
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
              <button
                type="button"
                disabled={user?.role !== "TENANT" || !contract}
                onClick={() => setTicketModalOpen(true)}
                className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-center shadow-sm transition hover:bg-sky-100 disabled:opacity-50"
              >
                <Wrench className="mx-auto h-5 w-5 text-sky-700" />
                <p className="mt-2 text-xs font-semibold text-sky-800">
                  Báo sự cố
                </p>
              </button>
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

            {tickets.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-900">
                  Phiếu báo sự cố đã gửi
                </h2>
                <div className="mt-3 divide-y divide-slate-100">
                  {tickets.map((tk) => {
                    const meta = TICKET_STATUS_LABEL[tk.status];
                    return (
                      <div
                        key={tk.id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-800">
                            {tk.title}
                          </p>
                          <p className="text-slate-500">
                            {formatDateVi(tk.createdAt)} · {tk.description}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 font-semibold ${meta.cls}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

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

      {ticketModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Gửi báo cáo sự cố phòng {contract?.room.code}
              </h3>
              <button
                type="button"
                onClick={() => setTicketModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitTicket} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Vấn đề gặp phải *
                </label>
                <input
                  required
                  value={ticketForm.title}
                  onChange={(e) =>
                    setTicketForm({ ...ticketForm, title: e.target.value })
                  }
                  placeholder="VD: Vòi nước bị rỉ / Mất wifi..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Mức độ cần xử lý
                </label>
                <select
                  value={ticketForm.priority}
                  onChange={(e) =>
                    setTicketForm({
                      ...ticketForm,
                      priority: e.target.value as TicketPriority,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                >
                  <option value="LOW">Không gấp</option>
                  <option value="MEDIUM">Bình thường</option>
                  <option value="HIGH">Cần sớm</option>
                  <option value="URGENT">Khẩn cấp (mất điện/nước)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Mô tả chi tiết *
                </label>
                <textarea
                  rows={3}
                  required
                  value={ticketForm.description}
                  onChange={(e) =>
                    setTicketForm({
                      ...ticketForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Mô tả vị trí hỏng và khung giờ thuận tiện để thợ qua..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ảnh minh họa (tối đa 3 ảnh)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100">
                  <Camera className="h-3.5 w-3.5" />
                  {uploadingPhoto ? "Đang tải ảnh..." : "Chọn ảnh đính kèm"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => void handleTicketPhotoUpload(e.target.files)}
                  />
                </label>
                {ticketForm.imageUrls.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ticketForm.imageUrls.map((url) => (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        key={url}
                        src={resolveApiAssetUrl(url) ?? ""}
                        alt="Ảnh sự cố"
                        className="h-14 w-14 rounded-lg border border-slate-200 object-cover"
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTicketModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingTicket}
                  className="rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {submittingTicket ? "Đang gửi..." : "Gửi yêu cầu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ChangePasswordModal
        open={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
      />
    </div>
  );
}
