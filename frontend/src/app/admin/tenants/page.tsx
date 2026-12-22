"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  FileSignature,
  KeyRound,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAdmin } from "@/components/admin/AdminContext";
import {
  apiFetch,
  type ContractItem,
  type ContractStatus,
  formatDateVi,
  formatVnd,
  type RoomItem,
  type TenantItem,
} from "@/lib/api";

const CONTRACT_STATUS_BADGE: Record<
  ContractStatus,
  { label: string; cls: string }
> = {
  ACTIVE: {
    label: "Đang hiệu lực",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  EXPIRED: {
    label: "Hết hạn",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
  },
  TERMINATED: {
    label: "Đã thanh lý",
    cls: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

function isExpiringSoon(endDate?: string | null): boolean {
  if (!endDate) return false;
  const diffDays =
    (new Date(endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 30;
}

export default function AdminTenantsPage() {
  const { authReady, selectedPropertyId } = useAdmin();
  const [tab, setTab] = useState<"contracts" | "tenants">("contracts");

  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [availableRooms, setAvailableRooms] = useState<RoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [contractFilter, setContractFilter] = useState<"ALL" | ContractStatus>(
    "ACTIVE",
  );
  const [search, setSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Tenant Modal
  const [tenantModalOpen, setTenantModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<TenantItem | null>(null);
  const [tenantForm, setTenantForm] = useState({
    fullName: "",
    phone: "",
    idCardNumber: "",
    hometown: "",
    licensePlate: "",
    tempResidenceStatus: false,
    notes: "",
    createAccount: true,
  });

  // Contract Modal
  const [contractModalOpen, setContractModalOpen] = useState(false);
  const [contractForm, setContractForm] = useState({
    roomId: "",
    contractCode: "",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "",
    rentPrice: 3500000,
    depositAmount: 3500000,
    paymentCycle: 1,
    representativeTenantId: "",
    coTenantIds: [] as string[],
    notes: "",
  });

  // Co-tenants Modal
  const [managingContract, setManagingContract] = useState<ContractItem | null>(
    null,
  );
  const [coTenantPick, setCoTenantPick] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs =
        selectedPropertyId !== "all"
          ? `?propertyId=${encodeURIComponent(selectedPropertyId)}`
          : "";
      const [contractData, tenantData, roomData] = await Promise.all([
        apiFetch<ContractItem[]>(`/contracts${qs}`),
        apiFetch<TenantItem[]>(`/tenants`),
        apiFetch<RoomItem[]>(`/rooms${qs}`),
      ]);
      setContracts(contractData);
      setTenants(tenantData);
      setAvailableRooms(
        roomData.filter(
          (r) => r.status === "AVAILABLE" || r.status === "RESERVED",
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không tải được dữ liệu khách thuê",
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
      apiFetch<ContractItem[]>(`/contracts${qs}`),
      apiFetch<TenantItem[]>(`/tenants`),
      apiFetch<RoomItem[]>(`/rooms${qs}`),
    ])
      .then(([contractData, tenantData, roomData]) => {
        if (!active) return;
        setContracts(contractData);
        setTenants(tenantData);
        setAvailableRooms(
          roomData.filter(
            (r) => r.status === "AVAILABLE" || r.status === "RESERVED",
          ),
        );
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không tải được dữ liệu khách thuê",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, selectedPropertyId]);

  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      if (contractFilter !== "ALL" && c.status !== contractFilter) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      const names = c.tenants
        .map((t) => `${t.tenant.fullName} ${t.tenant.phone}`.toLowerCase())
        .join(" ");
      return (
        c.contractCode.toLowerCase().includes(q) ||
        c.room.code.toLowerCase().includes(q) ||
        names.includes(q)
      );
    });
  }, [contracts, contractFilter, search]);

  const filteredTenants = useMemo(() => {
    return tenants.filter((t) => {
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        t.fullName.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        (t.idCardNumber?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [tenants, search]);

  function openCreateTenant() {
    setEditingTenant(null);
    setTenantForm({
      fullName: "",
      phone: "",
      idCardNumber: "",
      hometown: "",
      licensePlate: "",
      tempResidenceStatus: false,
      notes: "",
      createAccount: true,
    });
    setTenantModalOpen(true);
  }

  function openEditTenant(t: TenantItem) {
    setEditingTenant(t);
    setTenantForm({
      fullName: t.fullName,
      phone: t.phone,
      idCardNumber: t.idCardNumber ?? "",
      hometown: t.hometown ?? "",
      licensePlate: t.licensePlate ?? "",
      tempResidenceStatus: t.tempResidenceStatus,
      notes: t.notes ?? "",
      createAccount: Boolean(t.userId),
    });
    setTenantModalOpen(true);
  }

  async function handleSaveTenant(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        fullName: tenantForm.fullName.trim(),
        phone: tenantForm.phone.trim(),
        idCardNumber: tenantForm.idCardNumber.trim() || undefined,
        hometown: tenantForm.hometown.trim() || undefined,
        licensePlate: tenantForm.licensePlate.trim() || undefined,
        tempResidenceStatus: tenantForm.tempResidenceStatus,
        notes: tenantForm.notes.trim() || undefined,
        createAccount: tenantForm.createAccount,
      };
      if (editingTenant) {
        await apiFetch(`/tenants/${editingTenant.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(`/tenants`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setTenantModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi lưu khách thuê");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteTenant(t: TenantItem) {
    if (!window.confirm(`Xác nhận xóa hồ sơ khách ${t.fullName}?`)) return;
    setError(null);
    try {
      await apiFetch(`/tenants/${t.id}`, { method: "DELETE" });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa khách thuê");
    }
  }

  function openCreateContract() {
    const firstRoom = availableRooms[0];
    setContractForm({
      roomId: firstRoom?.id ?? "",
      contractCode: "",
      startDate: new Date().toISOString().slice(0, 10),
      endDate: "",
      rentPrice: firstRoom?.baseRent ?? 3500000,
      depositAmount: firstRoom?.baseRent ?? 3500000,
      paymentCycle: 1,
      representativeTenantId: tenants[0]?.id ?? "",
      coTenantIds: [],
      notes: "",
    });
    setContractModalOpen(true);
  }

  async function handleSaveContract(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch("/contracts", {
        method: "POST",
        body: JSON.stringify({
          roomId: contractForm.roomId,
          contractCode: contractForm.contractCode.trim() || undefined,
          startDate: contractForm.startDate,
          endDate: contractForm.endDate || undefined,
          rentPrice: Number(contractForm.rentPrice),
          depositAmount: Number(contractForm.depositAmount),
          paymentCycle: Number(contractForm.paymentCycle),
          representativeTenantId: contractForm.representativeTenantId,
          coTenantIds: contractForm.coTenantIds,
          notes: contractForm.notes.trim() || undefined,
        }),
      });
      setContractModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tạo được hợp đồng");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTerminateContract(c: ContractItem) {
    if (
      !window.confirm(
        `Thanh lý hợp đồng ${c.contractCode} và trả phòng ${c.room.code} về Trống?`,
      )
    ) {
      return;
    }
    setError(null);
    try {
      await apiFetch(`/contracts/${c.id}/terminate`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể thanh lý hợp đồng",
      );
    }
  }

  async function handleAddCoTenant(e: React.FormEvent) {
    e.preventDefault();
    if (!managingContract || !coTenantPick) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch(`/contracts/${managingContract.id}/tenants`, {
        method: "POST",
        body: JSON.stringify({ tenantId: coTenantPick, isRepresentative: false }),
      });
      const updated = await apiFetch<ContractItem>(
        `/contracts/${managingContract.id}`,
      );
      setManagingContract(updated);
      setCoTenantPick("");
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thêm được người ở ghép",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemoveCoTenant(tenantId: string) {
    if (!managingContract) return;
    setError(null);
    try {
      await apiFetch(
        `/contracts/${managingContract.id}/tenants/${tenantId}`,
        { method: "DELETE" },
      );
      const updated = await apiFetch<ContractItem>(
        `/contracts/${managingContract.id}`,
      );
      setManagingContract(updated);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không gỡ được người ở ghép",
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Khách thuê & Hợp đồng
          </h1>
          <p className="text-sm text-slate-500">
            Quản lý hồ sơ khách, cấp tài khoản Cổng Người Thuê và theo dõi hợp
            đồng thuê phòng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openCreateTenant}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-50"
          >
            <UserPlus className="h-4 w-4" />
            + Thêm khách thuê
          </button>
          <button
            type="button"
            onClick={openCreateContract}
            disabled={availableRooms.length === 0 || tenants.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Lập hợp đồng mới
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("contracts")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === "contracts"
                ? "bg-sky-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <FileSignature className="h-4 w-4" />
            Hợp đồng ({contracts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("tenants")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === "tenants"
                ? "bg-sky-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Users className="h-4 w-4" />
            Hồ sơ khách thuê ({tenants.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {tab === "contracts" && (
            <select
              value={contractFilter}
              onChange={(e) =>
                setContractFilter(e.target.value as "ALL" | ContractStatus)
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-sky-500"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hiệu lực</option>
              <option value="TERMINATED">Đã thanh lý</option>
              <option value="EXPIRED">Hết hạn</option>
            </select>
          )}

          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, SĐT, CCCD, mã phòng..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : tab === "contracts" ? (
        <div className="space-y-3">
          {filteredContracts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Chưa có hợp đồng phù hợp.
            </div>
          ) : (
            filteredContracts.map((c) => {
              const badge = CONTRACT_STATUS_BADGE[c.status];
              const rep =
                c.tenants.find((t) => t.isRepresentative)?.tenant ??
                c.tenants[0]?.tenant;
              const expiring =
                c.status === "ACTIVE" && isExpiringSoon(c.endDate);

              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
                        {c.room.code} · {c.room.property?.code ?? "—"}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {c.contractCode}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      {expiring && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                          <AlertTriangle className="h-3 w-3" />
                          Sắp hết hạn
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-700">
                      Đại diện:{" "}
                      <span className="font-semibold">
                        {rep ? `${rep.fullName} (${rep.phone})` : "—"}
                      </span>{" "}
                      · Ở cùng: {c.tenants.length}/{c.room.maxOccupants} người
                    </p>
                    <p className="text-xs text-slate-500">
                      Giá thuê:{" "}
                      <span className="font-semibold text-sky-700">
                        {formatVnd(c.rentPrice)}
                      </span>{" "}
                      · Cọc: {formatVnd(c.depositAmount)} · Hiệu lực:{" "}
                      {formatDateVi(c.startDate)} → {formatDateVi(c.endDate)}
                    </p>
                  </div>

                  {c.status === "ACTIVE" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setManagingContract(c)}
                        className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                      >
                        Người ở ghép ({c.tenants.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTerminateContract(c)}
                        className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Thanh lý
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Khách thuê</th>
                  <th className="px-4 py-3">CCCD / Quê quán</th>
                  <th className="px-4 py-3">Phòng hiện tại</th>
                  <th className="px-4 py-3">Tạm trú</th>
                  <th className="px-4 py-3">Cổng Người Thuê</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTenants.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      Chưa có hồ sơ khách thuê nào.
                    </td>
                  </tr>
                ) : (
                  filteredTenants.map((t) => {
                    const activeContract = t.contracts?.[0]?.contract;
                    return (
                      <tr key={t.id} className="hover:bg-sky-50/30">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">
                            {t.fullName}
                          </p>
                          <p className="text-xs text-slate-500">{t.phone}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <p>{t.idCardNumber ?? "Chưa cập nhật CCCD"}</p>
                          <p className="text-slate-400">
                            {t.hometown ?? "—"}
                            {t.licensePlate ? ` · ${t.licensePlate}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {activeContract ? (
                            <span className="rounded-lg bg-sky-50 px-2.5 py-1 font-semibold text-sky-700">
                              {activeContract.room.code} (
                              {activeContract.room.property?.code})
                            </span>
                          ) : (
                            <span className="text-slate-400">Chưa thuê</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {t.tempResidenceStatus ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" />
                              Đã ĐK
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-700">
                              Chưa ĐK
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {t.userId ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 font-medium text-sky-700">
                              <UserCheck className="h-3 w-3" />
                              Đã cấp TK
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-400">
                              <KeyRound className="h-3 w-3" />
                              Chưa có TK
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditTenant(t)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                              title="Sửa hồ sơ"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteTenant(t)}
                              className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Xóa khách"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Khách Thuê */}
      {tenantModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingTenant ? "Cập nhật hồ sơ khách" : "Thêm khách thuê mới"}
              </h3>
              <button
                type="button"
                onClick={() => setTenantModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTenant} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Họ và tên *
                  </label>
                  <input
                    required
                    value={tenantForm.fullName}
                    onChange={(e) =>
                      setTenantForm({ ...tenantForm, fullName: e.target.value })
                    }
                    placeholder="Nguyễn Văn An"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Số điện thoại *
                  </label>
                  <input
                    required
                    value={tenantForm.phone}
                    onChange={(e) =>
                      setTenantForm({ ...tenantForm, phone: e.target.value })
                    }
                    placeholder="0901234567"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Số CCCD
                  </label>
                  <input
                    value={tenantForm.idCardNumber}
                    onChange={(e) =>
                      setTenantForm({
                        ...tenantForm,
                        idCardNumber: e.target.value,
                      })
                    }
                    placeholder="079099001234"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Biển số xe
                  </label>
                  <input
                    value={tenantForm.licensePlate}
                    onChange={(e) =>
                      setTenantForm({
                        ...tenantForm,
                        licensePlate: e.target.value,
                      })
                    }
                    placeholder="59C1-123.45"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Quê quán
                </label>
                <input
                  value={tenantForm.hometown}
                  onChange={(e) =>
                    setTenantForm({ ...tenantForm, hometown: e.target.value })
                  }
                  placeholder="Tỉnh / Thành phố"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-2 rounded-xl border border-sky-100 bg-sky-50/60 p-3 text-xs">
                <label className="flex items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={tenantForm.tempResidenceStatus}
                    onChange={(e) =>
                      setTenantForm({
                        ...tenantForm,
                        tempResidenceStatus: e.target.checked,
                      })
                    }
                  />
                  Đã hoàn tất khai báo tạm trú
                </label>

                {(!editingTenant || !editingTenant.userId) && (
                  <label className="flex items-center gap-2 font-medium text-sky-800">
                    <input
                      type="checkbox"
                      checked={tenantForm.createAccount}
                      onChange={(e) =>
                        setTenantForm({
                          ...tenantForm,
                          createAccount: e.target.checked,
                        })
                      }
                    />
                    Tự động cấp tài khoản Cổng Người Thuê (mật khẩu mặc định
                    Tenant@123)
                  </label>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTenantModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {submitting ? "Đang lưu..." : "Lưu hồ sơ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Lập Hợp Đồng */}
      {contractModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Lập hợp đồng thuê phòng
              </h3>
              <button
                type="button"
                onClick={() => setContractModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveContract} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Chọn phòng trống *
                  </label>
                  <select
                    required
                    value={contractForm.roomId}
                    onChange={(e) => {
                      const picked = availableRooms.find(
                        (r) => r.id === e.target.value,
                      );
                      setContractForm({
                        ...contractForm,
                        roomId: e.target.value,
                        rentPrice: picked?.baseRent ?? contractForm.rentPrice,
                        depositAmount:
                          picked?.baseRent ?? contractForm.depositAmount,
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  >
                    {availableRooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} ({r.property?.code}) — {formatVnd(r.baseRent)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Mã hợp đồng (tùy chọn)
                  </label>
                  <input
                    value={contractForm.contractCode}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        contractCode: e.target.value,
                      })
                    }
                    placeholder="Tự sinh nếu để trống"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Người đại diện ký hợp đồng *
                </label>
                <select
                  required
                  value={contractForm.representativeTenantId}
                  onChange={(e) =>
                    setContractForm({
                      ...contractForm,
                      representativeTenantId: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} — {t.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Ngày bắt đầu *
                  </label>
                  <input
                    type="date"
                    required
                    value={contractForm.startDate}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        startDate: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Ngày kết thúc
                  </label>
                  <input
                    type="date"
                    value={contractForm.endDate}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        endDate: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Giá thuê chốt (đ) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    required
                    value={contractForm.rentPrice}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        rentPrice: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tiền cọc (đ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={contractForm.depositAmount}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        depositAmount: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setContractModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  {submitting ? "Đang tạo..." : "Ký & kích hoạt hợp đồng"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Người ở ghép */}
      {managingContract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Thành viên phòng {managingContract.room.code}
              </h3>
              <button
                type="button"
                onClick={() => setManagingContract(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {managingContract.tenants.map((ct) => (
                <div
                  key={ct.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {ct.tenant.fullName}
                      {ct.isRepresentative && (
                        <span className="ml-2 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                          Đại diện
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">{ct.tenant.phone}</p>
                  </div>
                  {managingContract.tenants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => void handleRemoveCoTenant(ct.tenantId)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddCoTenant}
              className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4"
            >
              <select
                required
                value={coTenantPick}
                onChange={(e) => setCoTenantPick(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-sky-500"
              >
                <option value="">-- Chọn khách thêm vào phòng --</option>
                {tenants
                  .filter(
                    (t) =>
                      !managingContract.tenants.some(
                        (ct) => ct.tenantId === t.id,
                      ),
                  )
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} ({t.phone})
                    </option>
                  ))}
              </select>
              <button
                type="submit"
                disabled={submitting || !coTenantPick}
                className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
              >
                Thêm
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
