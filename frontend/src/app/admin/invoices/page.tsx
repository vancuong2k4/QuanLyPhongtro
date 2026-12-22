"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FilePlus2,
  QrCode,
  Send,
  X,
} from "lucide-react";
import { useAdmin } from "@/components/admin/AdminContext";
import {
  type AdminInvoiceItem,
  apiFetch,
  formatDateVi,
  formatVnd,
  type InvoiceStatus,
  type PaymentMethod,
} from "@/lib/api";

const STATUS_BADGE: Record<InvoiceStatus, { label: string; cls: string }> = {
  DRAFT: {
    label: "Bản nháp",
    cls: "bg-slate-100 text-slate-600 border-slate-200",
  },
  UNPAID: {
    label: "Chờ thu",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
  },
  PARTIAL: {
    label: "Thu 1 phần",
    cls: "bg-sky-50 text-sky-700 border-sky-200",
  },
  PAID: {
    label: "Đã thu đủ",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  OVERDUE: {
    label: "Quá hạn",
    cls: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

function getCurrentMonthString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function AdminInvoicesPage() {
  const { authReady, selectedPropertyId } = useAdmin();
  const [billingMonth, setBillingMonth] = useState(getCurrentMonthString);
  const [statusFilter, setStatusFilter] = useState<"ALL" | InvoiceStatus>("ALL");
  const [invoices, setInvoices] = useState<AdminInvoiceItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Payment modal
  const [payingInvoice, setPayingInvoice] = useState<AdminInvoiceItem | null>(
    null,
  );
  const [payForm, setPayForm] = useState({
    amount: 0,
    method: "BANK_TRANSFER" as PaymentMethod,
    note: "",
  });

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedPropertyId !== "all") {
        params.set("propertyId", selectedPropertyId);
      }
      if (billingMonth) {
        params.set("month", billingMonth);
      }
      if (statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }
      const data = await apiFetch<AdminInvoiceItem[]>(
        `/billing/invoices?${params.toString()}`,
      );
      setInvoices(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không tải được danh sách hóa đơn",
      );
    } finally {
      setLoading(false);
    }
  }, [selectedPropertyId, billingMonth, statusFilter]);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    const params = new URLSearchParams();
    if (selectedPropertyId !== "all") {
      params.set("propertyId", selectedPropertyId);
    }
    if (billingMonth) {
      params.set("month", billingMonth);
    }
    if (statusFilter !== "ALL") {
      params.set("status", statusFilter);
    }

    apiFetch<AdminInvoiceItem[]>(`/billing/invoices?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setInvoices(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không tải được danh sách hóa đơn",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, selectedPropertyId, billingMonth, statusFilter]);

  const totals = useMemo(() => {
    return invoices.reduce(
      (acc, inv) => {
        acc.total += inv.totalAmount;
        acc.paid += inv.paidAmount;
        if (inv.status === "DRAFT") acc.drafts += 1;
        return acc;
      },
      { total: 0, paid: 0, drafts: 0 },
    );
  }, [invoices]);

  async function handleGenerateDrafts() {
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ createdCount: number; skippedCount: number }>(
        "/billing/invoices/generate",
        {
          method: "POST",
          body: JSON.stringify({
            propertyId:
              selectedPropertyId !== "all" ? selectedPropertyId : undefined,
            billingMonth,
          }),
        },
      );
      setNotice(
        `Đã sinh ${res.createdCount} hóa đơn nháp (bỏ qua ${res.skippedCount} hợp đồng đã có hóa đơn kỳ ${billingMonth}).`,
      );
      await loadInvoices();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể sinh hóa đơn nháp",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePublishAll() {
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const params = new URLSearchParams();
      if (selectedPropertyId !== "all") {
        params.set("propertyId", selectedPropertyId);
      }
      if (billingMonth) {
        params.set("month", billingMonth);
      }
      const res = await apiFetch<{ publishedCount: number }>(
        `/billing/invoices/publish-all?${params.toString()}`,
        { method: "POST" },
      );
      setNotice(`Đã phát hành ${res.publishedCount} hóa đơn tới người thuê.`);
      await loadInvoices();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể phát hành hóa đơn",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePublishOne(id: string) {
    setError(null);
    try {
      await apiFetch(`/billing/invoices/${id}/publish`, { method: "PATCH" });
      await loadInvoices();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể phát hành hóa đơn",
      );
    }
  }

  function openPaymentModal(inv: AdminInvoiceItem) {
    setPayingInvoice(inv);
    setPayForm({
      amount: inv.remainingAmount,
      method: "BANK_TRANSFER",
      note: "",
    });
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payingInvoice) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch(`/billing/invoices/${payingInvoice.id}/payments`, {
        method: "POST",
        body: JSON.stringify({
          amount: Number(payForm.amount),
          method: payForm.method,
          note: payForm.note.trim() || undefined,
        }),
      });
      setPayingInvoice(null);
      setNotice("Đã ghi nhận thanh toán thành công.");
      await loadInvoices();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể ghi nhận thanh toán",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Hóa đơn & Thu tiền VietQR
          </h1>
          <p className="text-sm text-slate-500">
            Sinh hóa đơn nháp hàng loạt, rà soát trước khi phát hành và gạch nợ
            thanh toán.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleGenerateDrafts()}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-50 disabled:opacity-50"
          >
            <FilePlus2 className="h-4 w-4" />
            Sinh nháp tháng {billingMonth}
          </button>
          <button
            type="button"
            onClick={() => void handlePublishAll()}
            disabled={submitting || totals.drafts === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Phát hành tất cả ({totals.drafts})
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Tổng phát sinh kỳ {billingMonth}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatVnd(totals.total)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Đã thực thu</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-700">
            {formatVnd(totals.paid)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Còn phải thu</p>
          <p className="mt-1.5 text-2xl font-bold text-sky-700">
            {formatVnd(Math.max(0, totals.total - totals.paid))}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "DRAFT", "UNPAID", "PARTIAL", "PAID"] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setLoading(true);
                  setStatusFilter(st);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === st
                    ? "bg-sky-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {st === "ALL" ? "Tất cả" : STATUS_BADGE[st].label}
              </button>
            ),
          )}
        </div>

        <input
          type="month"
          value={billingMonth}
          onChange={(e) => {
            setLoading(true);
            setBillingMonth(e.target.value);
          }}
          className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-xs font-semibold text-sky-800 outline-none focus:border-sky-500"
        />
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {notice}
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Đang tải hóa đơn...
          </div>
        ) : invoices.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Chưa có hóa đơn nào trong kỳ {billingMonth}. Hãy bấm &ldquo;Sinh
            nháp&rdquo; sau khi chốt điện nước.
          </div>
        ) : (
          invoices.map((inv) => {
            const st = STATUS_BADGE[inv.status];
            const rep = inv.contract.tenants[0]?.tenant;
            const expanded = expandedId === inv.id;

            return (
              <div
                key={inv.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
                        {inv.contract.room.code} ·{" "}
                        {inv.contract.room.property.code}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {inv.invoiceCode}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${st.cls}`}
                      >
                        {st.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Khách:{" "}
                      <span className="font-semibold">
                        {rep ? `${rep.fullName} (${rep.phone})` : "—"}
                      </span>{" "}
                      · Hạn đóng: {formatDateVi(inv.dueDate)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      <p className="text-base font-bold text-slate-900">
                        {formatVnd(inv.totalAmount)}
                      </p>
                      <p className="text-xs text-slate-500">
                        Đã thu: {formatVnd(inv.paidAmount)}
                      </p>
                    </div>

                    {inv.status === "DRAFT" && (
                      <button
                        type="button"
                        onClick={() => void handlePublishOne(inv.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Phát hành
                      </button>
                    )}

                    {inv.status !== "DRAFT" && inv.status !== "PAID" && (
                      <button
                        type="button"
                        onClick={() => openPaymentModal(inv)}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Banknote className="h-3.5 w-3.5" />
                        Thu tiền
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(expanded ? null : inv.id)
                      }
                      className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                      title="Xem chi tiết khoản thu"
                    >
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                    <div className="space-y-2 sm:col-span-2">
                      {inv.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-medium text-slate-800">
                              {item.itemName}
                            </p>
                            {item.description && (
                              <p className="text-slate-400">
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

                    <div className="flex flex-col items-center justify-center rounded-xl border border-sky-100 bg-sky-50/50 p-3 text-center">
                      {inv.vietQrUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={inv.vietQrUrl}
                          alt="VietQR"
                          className="h-28 w-28 rounded-lg bg-white p-1 shadow-sm"
                        />
                      ) : (
                        <QrCode className="h-10 w-10 text-sky-600" />
                      )}
                      <p className="mt-2 text-[11px] font-medium text-slate-600">
                        CK: {inv.transferNote ?? inv.invoiceCode}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal Thu tiền */}
      {payingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Thu tiền {payingInvoice.invoiceCode}
              </h3>
              <button
                type="button"
                onClick={() => setPayingInvoice(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="mt-4 space-y-3">
              <div className="rounded-xl bg-sky-50/70 p-3 text-xs text-slate-700">
                Còn thiếu:{" "}
                <span className="font-bold text-sky-700">
                  {formatVnd(payingInvoice.remainingAmount)}
                </span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Số tiền thu (đ) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={payForm.amount}
                  onChange={(e) =>
                    setPayForm({ ...payForm, amount: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Hình thức thanh toán
                </label>
                <select
                  value={payForm.method}
                  onChange={(e) =>
                    setPayForm({
                      ...payForm,
                      method: e.target.value as PaymentMethod,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                >
                  <option value="BANK_TRANSFER">Chuyển khoản / VietQR</option>
                  <option value="CASH">Tiền mặt</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ghi chú
                </label>
                <input
                  value={payForm.note}
                  onChange={(e) =>
                    setPayForm({ ...payForm, note: e.target.value })
                  }
                  placeholder="Mã giao dịch hoặc người nộp..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingInvoice(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submitting ? "Đang lưu..." : "Xác nhận đã thu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
