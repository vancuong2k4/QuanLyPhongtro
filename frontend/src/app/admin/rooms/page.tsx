"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Edit3,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useAdmin } from "@/components/admin/AdminContext";
import {
  apiFetch,
  formatVnd,
  type PropertyItem,
  type RoomItem,
  type RoomStatus,
} from "@/lib/api";

const STATUS_OPTIONS: Array<{ value: "ALL" | RoomStatus; label: string }> = [
  { value: "ALL", label: "Tất cả" },
  { value: "AVAILABLE", label: "Phòng trống" },
  { value: "OCCUPIED", label: "Đang thuê" },
  { value: "RESERVED", label: "Đã cọc" },
  { value: "MAINTENANCE", label: "Bảo trì" },
];

const STATUS_STYLES: Record<RoomStatus, { label: string; cls: string }> = {
  AVAILABLE: {
    label: "Phòng trống",
    cls: "bg-sky-50 text-sky-700 border-sky-200",
  },
  OCCUPIED: {
    label: "Đang thuê",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  RESERVED: {
    label: "Đã cọc",
    cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  MAINTENANCE: {
    label: "Bảo trì",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
  },
};

export default function AdminRoomsPage() {
  const {
    authReady,
    properties,
    selectedPropertyId,
    setSelectedPropertyId,
    refreshProperties,
  } = useAdmin();

  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"ALL" | RoomStatus>("ALL");
  const [search, setSearch] = useState("");

  // Property Modal State
  const [propertyModalOpen, setPropertyModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<PropertyItem | null>(
    null,
  );
  const [propForm, setPropForm] = useState({
    name: "",
    code: "",
    address: "",
    totalFloors: 3,
    billingDay: 1,
    dueDays: 5,
    bankBin: "",
    bankAccountNo: "",
    bankAccountName: "",
  });

  // Room Modal State
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null);
  const [roomForm, setRoomForm] = useState({
    propertyId: "",
    code: "",
    floor: 1,
    areaSqm: 22,
    baseRent: 3500000,
    maxOccupants: 2,
    status: "AVAILABLE" as RoomStatus,
    description: "",
  });

  // Room Assets Modal State
  const [assetRoom, setAssetRoom] = useState<RoomItem | null>(null);
  const [assetForm, setAssetForm] = useState({
    name: "",
    quantity: 1,
    condition: "Tốt",
    notes: "",
  });

  const [submitting, setSubmitting] = useState(false);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs =
        selectedPropertyId !== "all"
          ? `?propertyId=${encodeURIComponent(selectedPropertyId)}`
          : "";
      const data = await apiFetch<RoomItem[]>(`/rooms${qs}`);
      setRooms(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không tải được danh sách phòng",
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

    apiFetch<RoomItem[]>(`/rooms${qs}`)
      .then((data) => {
        if (!active) return;
        setRooms(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không tải được danh sách phòng",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, selectedPropertyId]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      if (statusFilter !== "ALL" && room.status !== statusFilter) {
        return false;
      }
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      const tenantName =
        room.contracts?.[0]?.tenants
          ?.map((t) => t.tenant.fullName.toLowerCase())
          .join(" ") ?? "";
      return (
        room.code.toLowerCase().includes(q) ||
        (room.property?.name.toLowerCase().includes(q) ?? false) ||
        tenantName.includes(q)
      );
    });
  }, [rooms, statusFilter, search]);

  const activeProperty = useMemo(
    () => properties.find((p) => p.id === selectedPropertyId) ?? null,
    [properties, selectedPropertyId],
  );

  function openCreateProperty() {
    setEditingProperty(null);
    setPropForm({
      name: "",
      code: "",
      address: "",
      totalFloors: 3,
      billingDay: 1,
      dueDays: 5,
      bankBin: "",
      bankAccountNo: "",
      bankAccountName: "",
    });
    setPropertyModalOpen(true);
  }

  function openEditProperty(prop: PropertyItem) {
    setEditingProperty(prop);
    setPropForm({
      name: prop.name,
      code: prop.code,
      address: prop.address,
      totalFloors: prop.totalFloors,
      billingDay: prop.billingDay,
      dueDays: prop.dueDays,
      bankBin: prop.bankBin ?? "",
      bankAccountNo: prop.bankAccountNo ?? "",
      bankAccountName: prop.bankAccountName ?? "",
    });
    setPropertyModalOpen(true);
  }

  async function handleSaveProperty(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        name: propForm.name.trim(),
        address: propForm.address.trim(),
        totalFloors: Number(propForm.totalFloors),
        billingDay: Number(propForm.billingDay),
        dueDays: Number(propForm.dueDays),
        bankBin: propForm.bankBin.trim() || undefined,
        bankAccountNo: propForm.bankAccountNo.trim() || undefined,
        bankAccountName: propForm.bankAccountName.trim() || undefined,
      };
      if (editingProperty) {
        await apiFetch(`/properties/${editingProperty.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        const created = await apiFetch<PropertyItem>("/properties", {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            code: propForm.code.trim().toUpperCase(),
          }),
        });
        setSelectedPropertyId(created.id);
      }
      setPropertyModalOpen(false);
      await refreshProperties();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi lưu khu trọ");
    } finally {
      setSubmitting(false);
    }
  }

  function openCreateRoom() {
    setEditingRoom(null);
    setRoomForm({
      propertyId:
        selectedPropertyId !== "all"
          ? selectedPropertyId
          : properties[0]?.id ?? "",
      code: "",
      floor: 1,
      areaSqm: 22,
      baseRent: 3500000,
      maxOccupants: 2,
      status: "AVAILABLE",
      description: "",
    });
    setRoomModalOpen(true);
  }

  function openEditRoom(room: RoomItem) {
    setEditingRoom(room);
    setRoomForm({
      propertyId: room.propertyId,
      code: room.code,
      floor: room.floor,
      areaSqm: room.areaSqm ?? 22,
      baseRent: room.baseRent,
      maxOccupants: room.maxOccupants,
      status: room.status,
      description: room.description ?? "",
    });
    setRoomModalOpen(true);
  }

  async function handleSaveRoom(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (editingRoom) {
        await apiFetch(`/rooms/${editingRoom.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            code: roomForm.code.trim().toUpperCase(),
            floor: Number(roomForm.floor),
            areaSqm: Number(roomForm.areaSqm),
            baseRent: Number(roomForm.baseRent),
            maxOccupants: Number(roomForm.maxOccupants),
            status: roomForm.status,
            description: roomForm.description.trim() || undefined,
          }),
        });
      } else {
        await apiFetch("/rooms", {
          method: "POST",
          body: JSON.stringify({
            propertyId: roomForm.propertyId,
            code: roomForm.code.trim().toUpperCase(),
            floor: Number(roomForm.floor),
            areaSqm: Number(roomForm.areaSqm),
            baseRent: Number(roomForm.baseRent),
            maxOccupants: Number(roomForm.maxOccupants),
            status: roomForm.status,
            description: roomForm.description.trim() || undefined,
          }),
        });
      }
      setRoomModalOpen(false);
      await Promise.all([loadRooms(), refreshProperties()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi lưu phòng");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteRoom(room: RoomItem) {
    if (!window.confirm(`Xác nhận xóa phòng ${room.code}?`)) return;
    setError(null);
    try {
      await apiFetch(`/rooms/${room.id}`, { method: "DELETE" });
      await Promise.all([loadRooms(), refreshProperties()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa phòng");
    }
  }

  async function openAssetsModal(roomId: string) {
    setError(null);
    try {
      const detail = await apiFetch<RoomItem>(`/rooms/${roomId}`);
      setAssetRoom(detail);
      setAssetForm({ name: "", quantity: 1, condition: "Tốt", notes: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được tài sản");
    }
  }

  async function handleAddAsset(e: React.FormEvent) {
    e.preventDefault();
    if (!assetRoom) return;
    setSubmitting(true);
    try {
      await apiFetch(`/rooms/${assetRoom.id}/assets`, {
        method: "POST",
        body: JSON.stringify({
          name: assetForm.name.trim(),
          quantity: Number(assetForm.quantity),
          condition: assetForm.condition.trim(),
          notes: assetForm.notes.trim() || undefined,
        }),
      });
      await openAssetsModal(assetRoom.id);
      await loadRooms();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thêm được tài sản");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteAsset(assetId: string) {
    if (!assetRoom) return;
    try {
      await apiFetch(`/rooms/${assetRoom.id}/assets/${assetId}`, {
        method: "DELETE",
      });
      await openAssetsModal(assetRoom.id);
      await loadRooms();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không xóa được tài sản");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Quản lý Khu trọ & Phòng
          </h1>
          <p className="text-sm text-slate-500">
            Thiết lập khu trọ, đơn giá dịch vụ mặc định, thêm phòng và bàn giao
            tài sản.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openCreateProperty}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-50"
          >
            <Building2 className="h-4 w-4" />
            + Thêm khu trọ
          </button>
          <button
            type="button"
            onClick={openCreateRoom}
            disabled={properties.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Thêm phòng mới
          </button>
        </div>
      </div>

      {activeProperty && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-sky-600 px-2 py-0.5 text-xs font-bold text-white">
                {activeProperty.code}
              </span>
              <h2 className="text-base font-bold text-slate-900">
                {activeProperty.name}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {activeProperty.address} · Chốt số ngày {activeProperty.billingDay} ·
              Hạn đóng {activeProperty.dueDays} ngày
              {activeProperty.bankAccountNo
                ? ` · VietQR: ${activeProperty.bankAccountNo}`
                : " · Chưa cấu hình STK VietQR"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openEditProperty(activeProperty)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3.5 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Sửa khu trọ / VietQR
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === opt.value
                  ? "bg-sky-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã phòng, tên khách..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          [1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))
        ) : filteredRooms.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Không tìm thấy phòng phù hợp bộ lọc.
          </div>
        ) : (
          filteredRooms.map((room) => {
            const st = STATUS_STYLES[room.status];
            const repTenant =
              room.contracts?.[0]?.tenants?.find((t) => t.isRepresentative)
                ?.tenant ?? room.contracts?.[0]?.tenants?.[0]?.tenant;

            return (
              <div
                key={room.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-sky-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-lg font-bold text-slate-900">
                        {room.code}
                      </span>
                      <p className="text-xs text-slate-500">
                        {room.property?.name ?? "—"} · Tầng {room.floor}
                        {room.areaSqm ? ` · ${room.areaSqm}m²` : ""}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}
                    >
                      {st.label}
                    </span>
                  </div>

                  <p className="mt-3 text-base font-bold text-sky-700">
                    {formatVnd(room.baseRent)}
                    <span className="text-xs font-normal text-slate-500">
                      {" "}
                      / tháng
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Khách hiện tại:{" "}
                    <span className="font-medium text-slate-800">
                      {repTenant
                        ? `${repTenant.fullName} (${repTenant.phone})`
                        : "Chưa có khách"}
                    </span>
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => void openAssetsModal(room.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"
                  >
                    <Package className="h-3.5 w-3.5" />
                    Tài sản ({room._count?.assets ?? 0})
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditRoom(room)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                      title="Sửa phòng"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteRoom(room)}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Xóa phòng"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal Khu Trọ */}
      {propertyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingProperty ? "Cập nhật khu trọ" : "Thêm khu trọ mới"}
              </h3>
              <button
                type="button"
                onClick={() => setPropertyModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProperty} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tên khu trọ *
                  </label>
                  <input
                    required
                    value={propForm.name}
                    onChange={(e) =>
                      setPropForm({ ...propForm, name: e.target.value })
                    }
                    placeholder="Khu trọ Bầu Trời - Quận 7"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Mã khu *
                  </label>
                  <input
                    required
                    disabled={Boolean(editingProperty)}
                    value={propForm.code}
                    onChange={(e) =>
                      setPropForm({ ...propForm, code: e.target.value })
                    }
                    placeholder="KHU-C"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-sky-500 disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Địa chỉ *
                </label>
                <input
                  required
                  value={propForm.address}
                  onChange={(e) =>
                    setPropForm({ ...propForm, address: e.target.value })
                  }
                  placeholder="Số nhà, đường, quận/huyện..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Số tầng
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={propForm.totalFloors}
                    onChange={(e) =>
                      setPropForm({
                        ...propForm,
                        totalFloors: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Ngày chốt số
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={propForm.billingDay}
                    onChange={(e) =>
                      setPropForm({
                        ...propForm,
                        billingDay: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Hạn đóng (ngày)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={propForm.dueDays}
                    onChange={(e) =>
                      setPropForm({
                        ...propForm,
                        dueDays: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Mã BIN NH
                  </label>
                  <input
                    value={propForm.bankBin}
                    onChange={(e) =>
                      setPropForm({ ...propForm, bankBin: e.target.value })
                    }
                    placeholder="970436"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Số tài khoản
                  </label>
                  <input
                    value={propForm.bankAccountNo}
                    onChange={(e) =>
                      setPropForm({
                        ...propForm,
                        bankAccountNo: e.target.value,
                      })
                    }
                    placeholder="0123456789"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Chủ TK
                  </label>
                  <input
                    value={propForm.bankAccountName}
                    onChange={(e) =>
                      setPropForm({
                        ...propForm,
                        bankAccountName: e.target.value,
                      })
                    }
                    placeholder="TRAN VAN CUONG"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setPropertyModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {submitting ? "Đang lưu..." : "Lưu khu trọ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Phòng */}
      {roomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingRoom ? `Sửa phòng ${editingRoom.code}` : "Thêm phòng mới"}
              </h3>
              <button
                type="button"
                onClick={() => setRoomModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRoom} className="mt-4 space-y-3">
              {!editingRoom && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Thuộc khu trọ *
                  </label>
                  <select
                    required
                    value={roomForm.propertyId}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, propertyId: e.target.value })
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
                    Mã phòng *
                  </label>
                  <input
                    required
                    value={roomForm.code}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, code: e.target.value })
                    }
                    placeholder="P103"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tầng
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={roomForm.floor}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, floor: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Giá thuê mặc định (đ) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    required
                    value={roomForm.baseRent}
                    onChange={(e) =>
                      setRoomForm({
                        ...roomForm,
                        baseRent: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Diện tích (m²)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={roomForm.areaSqm}
                    onChange={(e) =>
                      setRoomForm({
                        ...roomForm,
                        areaSqm: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Số người tối đa
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={roomForm.maxOccupants}
                    onChange={(e) =>
                      setRoomForm({
                        ...roomForm,
                        maxOccupants: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Trạng thái
                  </label>
                  <select
                    value={roomForm.status}
                    onChange={(e) =>
                      setRoomForm({
                        ...roomForm,
                        status: e.target.value as RoomStatus,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  >
                    <option value="AVAILABLE">Phòng trống</option>
                    <option value="OCCUPIED">Đang thuê</option>
                    <option value="RESERVED">Đã cọc</option>
                    <option value="MAINTENANCE">Bảo trì</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Mô tả phòng
                </label>
                <textarea
                  rows={2}
                  value={roomForm.description}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, description: e.target.value })
                  }
                  placeholder="Có ban công, cửa sổ thoáng, máy lạnh..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setRoomModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {submitting ? "Đang lưu..." : "Lưu phòng"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tài sản phòng */}
      {assetRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Tài sản bàn giao — {assetRoom.code}
              </h3>
              <button
                type="button"
                onClick={() => setAssetRoom(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-56 space-y-2 overflow-y-auto">
              {(assetRoom.assets?.length ?? 0) === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  Chưa ghi nhận tài sản nào trong phòng này.
                </p>
              ) : (
                assetRoom.assets?.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {asset.name} (x{asset.quantity})
                      </p>
                      <p className="text-xs text-slate-500">
                        Tình trạng: {asset.condition}
                        {asset.notes ? ` · ${asset.notes}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAsset(asset.id)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddAsset}
              className="mt-4 space-y-3 border-t border-slate-100 pt-4"
            >
              <p className="text-xs font-bold text-slate-700">
                Thêm tài sản mới
              </p>
              <div className="grid grid-cols-4 gap-2">
                <input
                  required
                  value={assetForm.name}
                  onChange={(e) =>
                    setAssetForm({ ...assetForm, name: e.target.value })
                  }
                  placeholder="Tên thiết bị (VD: Máy lạnh)"
                  className="col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-sky-500"
                />
                <input
                  type="number"
                  min={1}
                  value={assetForm.quantity}
                  onChange={(e) =>
                    setAssetForm({
                      ...assetForm,
                      quantity: Number(e.target.value),
                    })
                  }
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-sky-500"
                />
                <input
                  value={assetForm.condition}
                  onChange={(e) =>
                    setAssetForm({ ...assetForm, condition: e.target.value })
                  }
                  placeholder="Tình trạng"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-sky-500"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  + Thêm vào phòng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
