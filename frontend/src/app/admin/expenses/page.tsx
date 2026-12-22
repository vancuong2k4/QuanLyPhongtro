"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Edit3,
  Plus,
  Trash2,
  TrendingUp,
  Wrench,
  X,
} from "lucide-react";
import { useAdmin } from "@/components/admin/AdminContext";
import {
  apiFetch,
  type ExpenseItem,
  formatDateVi,
  formatVnd,
  type ProfitReport,
} from "@/lib/api";

const EXPENSE_CATEGORIES = [
  { code: "ELECTRIC_MAIN", label: "Điện tổng nhà nước" },
  { code: "WATER_MAIN", label: "Nước tổng nhà nước" },
  { code: "INTERNET", label: "Cước Internet / Truyền hình" },
  { code: "CLEANING", label: "Vệ sinh / Rác" },
  { code: "MAINTENANCE", label: "Bảo trì / Mua sắm chung" },
  { code: "OTHER", label: "Chi phí khác" },
];

function getCategoryLabel(code: string): string {
  return EXPENSE_CATEGORIES.find((c) => c.code === code)?.label ?? code;
}

function getCurrentMonthString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function AdminExpensesPage() {
  const { authReady, properties, selectedPropertyId } = useAdmin();
  const [month, setMonth] = useState(getCurrentMonthString);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [report, setReport] = useState<ProfitReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(
    null,
  );
  const [form, setForm] = useState({
    propertyId: "",
    category: "ELECTRIC_MAIN",
    title: "",
    amount: 0,
    expenseDate: new Date().toISOString().slice(0, 10),
    note: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ month });
      if (selectedPropertyId !== "all") {
        params.set("propertyId", selectedPropertyId);
      }
      const [expData, reportData] = await Promise.all([
        apiFetch<ExpenseItem[]>(`/expenses?${params.toString()}`),
        apiFetch<ProfitReport>(`/expenses/profit-report?${params.toString()}`),
      ]);
      setExpenses(expData);
      setReport(reportData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không tải được sổ thu chi",
      );
    } finally {
      setLoading(false);
    }
  }, [month, selectedPropertyId]);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    const params = new URLSearchParams({ month });
    if (selectedPropertyId !== "all") {
      params.set("propertyId", selectedPropertyId);
    }

    Promise.all([
      apiFetch<ExpenseItem[]>(`/expenses?${params.toString()}`),
      apiFetch<ProfitReport>(`/expenses/profit-report?${params.toString()}`),
    ])
      .then(([expData, reportData]) => {
        if (!active) return;
        setExpenses(expData);
        setReport(reportData);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Không tải được sổ thu chi",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, month, selectedPropertyId]);

  function openCreateModal() {
    setEditingExpense(null);
    setForm({
      propertyId:
        selectedPropertyId !== "all"
          ? selectedPropertyId
          : properties[0]?.id ?? "",
      category: "ELECTRIC_MAIN",
      title: "",
      amount: 0,
      expenseDate: new Date().toISOString().slice(0, 10),
      note: "",
    });
    setModalOpen(true);
  }

  function openEditModal(exp: ExpenseItem) {
    setEditingExpense(exp);
    setForm({
      propertyId: exp.propertyId,
      category: exp.category,
      title: exp.title,
      amount: exp.amount,
      expenseDate: exp.expenseDate.slice(0, 10),
      note: exp.note ?? "",
    });
    setModalOpen(true);
  }

  async function handleSaveExpense(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (editingExpense) {
        await apiFetch(`/expenses/${editingExpense.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            category: form.category,
            title: form.title.trim(),
            amount: Number(form.amount),
            expenseDate: form.expenseDate,
            note: form.note.trim() || undefined,
          }),
        });
      } else {
        await apiFetch("/expenses", {
          method: "POST",
          body: JSON.stringify({
            propertyId: form.propertyId,
            category: form.category,
            title: form.title.trim(),
            amount: Number(form.amount),
            expenseDate: form.expenseDate,
            note: form.note.trim() || undefined,
          }),
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi lưu khoản chi");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteExpense(exp: ExpenseItem) {
    if (!window.confirm(`Xác nhận xóa khoản chi "${exp.title}"?`)) return;
    setError(null);
    try {
      await apiFetch(`/expenses/${exp.id}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa khoản chi");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Sổ thu chi & Báo cáo lãi ròng
          </h1>
          <p className="text-sm text-slate-500">
            Đối soát thực thu tiền phòng trừ chi phí vận hành và sửa chữa theo
            từng tháng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="month"
            value={month}
            onChange={(e) => {
              setLoading(true);
              setMonth(e.target.value);
            }}
            className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs font-semibold text-sky-800 outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={openCreateModal}
            disabled={properties.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Ghi nhận khoản chi
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Thực thu trong tháng</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {report ? formatVnd(report.collectedRevenue) : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Tổng phát hành kỳ: {report ? formatVnd(report.billedAmount) : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Chi phí vận hành</span>
            <ArrowDownRight className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {report ? formatVnd(report.operatingExpenses) : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {expenses.length} khoản chi ghi nhận
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Chi phí sửa chữa (Tickets)</span>
            <Wrench className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {report ? formatVnd(report.repairCosts) : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Tổng hợp từ phiếu bảo trì
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-sky-800">
            <span>Lợi nhuận ròng (Net)</span>
            <TrendingUp className="h-4 w-4 text-sky-600" />
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              (report?.netProfit ?? 0) >= 0
                ? "text-sky-700"
                : "text-rose-700"
            }`}
          >
            {report ? formatVnd(report.netProfit) : "—"}
          </p>
          <p className="mt-1 text-xs text-sky-700/80">Kỳ {month}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">
            Chi tiết các khoản chi tháng {month}
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Đang tải dữ liệu thu chi...
          </div>
        ) : expenses.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Chưa có khoản chi nào trong tháng {month}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Ngày chi</th>
                  <th className="px-4 py-3">Khu trọ</th>
                  <th className="px-4 py-3">Hạng mục</th>
                  <th className="px-4 py-3">Nội dung</th>
                  <th className="px-4 py-3 text-right">Số tiền</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-sky-50/30">
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDateVi(exp.expenseDate)}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-sky-700">
                      {exp.property?.code ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                        {getCategoryLabel(exp.category)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-800">
                      <p className="font-semibold">{exp.title}</p>
                      {exp.note && (
                        <p className="text-slate-400">{exp.note}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-slate-900">
                      {formatVnd(exp.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(exp)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteExpense(exp)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal thêm/sửa khoản chi */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingExpense ? "Cập nhật khoản chi" : "Ghi nhận khoản chi"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="mt-4 space-y-3">
              {!editingExpense && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Khu trọ *
                  </label>
                  <select
                    required
                    value={form.propertyId}
                    onChange={(e) =>
                      setForm({ ...form, propertyId: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Hạng mục
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Ngày chi *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.expenseDate}
                    onChange={(e) =>
                      setForm({ ...form, expenseDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nội dung chi *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Tiền điện tổng EVN tháng 12"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Số tiền (đ) *
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  required
                  value={form.amount}
                  onChange={(e) =>
                    setForm({ ...form, amount: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ghi chú
                </label>
                <input
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="Mã hóa đơn nhà cung cấp..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {submitting ? "Đang lưu..." : "Lưu khoản chi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
