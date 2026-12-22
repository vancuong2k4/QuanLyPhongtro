"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Wrench,
  X,
} from "lucide-react";
import { useAdmin } from "@/components/admin/AdminContext";
import {
  apiFetch,
  formatDateVi,
  formatVnd,
  type MaintenanceTicketItem,
  type RoomItem,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/api";

const STATUS_META: Record<TicketStatus, { label: string; cls: string }> = {
  OPEN: {
    label: "Mới tiếp nhận",
    cls: "bg-rose-50 text-rose-700 border-rose-200",
  },
  IN_PROGRESS: {
    label: "Đang xử lý",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
  },
  RESOLVED: {
    label: "Đã sửa xong",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  CLOSED: {
    label: "Đã đóng",
    cls: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

const PRIORITY_META: Record<TicketPriority, { label: string; cls: string }> = {
  LOW: { label: "Thấp", cls: "bg-slate-100 text-slate-600" },
  MEDIUM: { label: "Trung bình", cls: "bg-sky-50 text-sky-700" },
  HIGH: { label: "Cao", cls: "bg-amber-100 text-amber-800" },
  URGENT: { label: "Khẩn cấp", cls: "bg-rose-100 text-rose-700" },
};

export default function AdminTicketsPage() {
  const { authReady, selectedPropertyId } = useAdmin();
  const [tickets, setTickets] = useState<MaintenanceTicketItem[]>([]);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | TicketStatus>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Create Ticket modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    roomId: "",
    title: "",
    description: "",
    priority: "MEDIUM" as TicketPriority,
  });

  // Update Ticket modal
  const [editingTicket, setEditingTicket] =
    useState<MaintenanceTicketItem | null>(null);
  const [updateForm, setUpdateForm] = useState({
    status: "IN_PROGRESS" as TicketStatus,
    priority: "MEDIUM" as TicketPriority,
    repairCost: 0,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs =
        selectedPropertyId !== "all"
          ? `?propertyId=${encodeURIComponent(selectedPropertyId)}`
          : "";
      const [ticketData, roomData] = await Promise.all([
        apiFetch<MaintenanceTicketItem[]>(`/tickets${qs}`),
        apiFetch<RoomItem[]>(`/rooms${qs}`),
      ]);
      setTickets(ticketData);
      setRooms(roomData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không tải được danh sách sự cố",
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
      apiFetch<MaintenanceTicketItem[]>(`/tickets${qs}`),
      apiFetch<RoomItem[]>(`/rooms${qs}`),
    ])
      .then(([ticketData, roomData]) => {
        if (!active) return;
        setTickets(ticketData);
        setRooms(roomData);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không tải được danh sách sự cố",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, selectedPropertyId]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) =>
      statusFilter === "ALL" ? true : t.status === statusFilter,
    );
  }, [tickets, statusFilter]);

  const summaryCounts = useMemo(() => {
    return tickets.reduce(
      (acc, t) => {
        if (t.status === "OPEN") acc.open += 1;
        if (t.status === "IN_PROGRESS") acc.inProgress += 1;
        if (t.status === "RESOLVED" || t.status === "CLOSED") acc.done += 1;
        acc.totalCost += t.repairCost;
        return acc;
      },
      { open: 0, inProgress: 0, done: 0, totalCost: 0 },
    );
  }, [tickets]);

  function openCreateModal() {
    setCreateForm({
      roomId: rooms[0]?.id ?? "",
      title: "",
      description: "",
      priority: "MEDIUM",
    });
    setCreateOpen(true);
  }

  function openEditModal(ticket: MaintenanceTicketItem) {
    setEditingTicket(ticket);
    setUpdateForm({
      status: ticket.status,
      priority: ticket.priority,
      repairCost: ticket.repairCost,
    });
  }

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch("/tickets", {
        method: "POST",
        body: JSON.stringify({
          roomId: createForm.roomId,
          title: createForm.title.trim(),
          description: createForm.description.trim(),
          priority: createForm.priority,
        }),
      });
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tạo được phiếu");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTicket) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch(`/tickets/${editingTicket.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: updateForm.status,
          priority: updateForm.priority,
          repairCost: Number(updateForm.repairCost),
        }),
      });
      setEditingTicket(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không cập nhật được phiếu",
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
            Sự cố & Bảo trì phòng
          </h1>
          <p className="text-sm text-slate-500">
            Tiếp nhận báo hỏng từ người thuê, điều phối thợ và ghi nhận chi phí
            sửa chữa vào báo cáo lãi/lỗ.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          disabled={rooms.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Tạo phiếu sửa chữa
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Mới tiếp nhận</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {summaryCounts.open}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Đang xử lý</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {summaryCounts.inProgress}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Đã hoàn tất</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {summaryCounts.done}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Tổng chi sửa chữa</span>
            <Wrench className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-sky-700">
            {formatVnd(summaryCounts.totalCost)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {(["ALL", "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const).map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? "bg-sky-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {st === "ALL" ? "Tất cả" : STATUS_META[st].label}
            </button>
          ),
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Đang tải phiếu sự cố...
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Chưa có phiếu sự cố nào phù hợp.
          </div>
        ) : (
          filteredTickets.map((t) => {
            const st = STATUS_META[t.status];
            const prio = PRIORITY_META[t.priority];

            return (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
                      {t.room?.code ?? "—"} · {t.room?.property?.code ?? "—"}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${st.cls}`}
                    >
                      {st.label}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${prio.cls}`}
                    >
                      Ưu tiên: {prio.label}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">
                    {t.title}
                  </h3>
                  <p className="text-xs text-slate-600">{t.description}</p>
                  <p className="text-[11px] text-slate-400">
                    Người gửi: {t.tenant ? `${t.tenant.fullName} (${t.tenant.phone})` : "Quản lý"} · Ngày gửi: {formatDateVi(t.createdAt)}
                    {t.resolvedAt ? ` · Hoàn tất: ${formatDateVi(t.resolvedAt)}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Chi phí sửa</p>
                    <p className="text-sm font-bold text-sky-700">
                      {formatVnd(t.repairCost)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditModal(t)}
                    className="rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                  >
                    Cập nhật
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal tạo phiếu */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Tạo phiếu sửa chữa mới
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Phòng *
                  </label>
                  <select
                    required
                    value={createForm.roomId}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, roomId: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  >
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} ({r.property?.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Mức độ ưu tiên
                  </label>
                  <select
                    value={createForm.priority}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        priority: e.target.value as TicketPriority,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  >
                    <option value="LOW">Thấp</option>
                    <option value="MEDIUM">Trung bình</option>
                    <option value="HIGH">Cao</option>
                    <option value="URGENT">Khẩn cấp</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tiêu đề sự cố *
                </label>
                <input
                  required
                  value={createForm.title}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, title: e.target.value })
                  }
                  placeholder="Hỏng vòi sen / Chập bóng đèn..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Mô tả chi tiết *
                </label>
                <textarea
                  rows={3}
                  required
                  value={createForm.description}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Tình trạng hiện tại và hướng xử lý..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {submitting ? "Đang gửi..." : "Tạo phiếu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal cập nhật phiếu */}
      {editingTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Xử lý sự cố — {editingTicket.room?.code}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTicket(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateTicket} className="mt-4 space-y-3">
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                <strong>{editingTicket.title}</strong>
                <span className="mt-1 block text-slate-500">
                  {editingTicket.description}
                </span>
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Trạng thái
                  </label>
                  <select
                    value={updateForm.status}
                    onChange={(e) =>
                      setUpdateForm({
                        ...updateForm,
                        status: e.target.value as TicketStatus,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  >
                    <option value="OPEN">Mới tiếp nhận</option>
                    <option value="IN_PROGRESS">Đang xử lý</option>
                    <option value="RESOLVED">Đã sửa xong</option>
                    <option value="CLOSED">Đã đóng</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Mức độ ưu tiên
                  </label>
                  <select
                    value={updateForm.priority}
                    onChange={(e) =>
                      setUpdateForm({
                        ...updateForm,
                        priority: e.target.value as TicketPriority,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  >
                    <option value="LOW">Thấp</option>
                    <option value="MEDIUM">Trung bình</option>
                    <option value="HIGH">Cao</option>
                    <option value="URGENT">Khẩn cấp</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Chi phí sửa chữa thực tế (đ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={updateForm.repairCost}
                  onChange={(e) =>
                    setUpdateForm({
                      ...updateForm,
                      repairCost: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTicket(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {submitting ? "Đang lưu..." : "Lưu cập nhật"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
