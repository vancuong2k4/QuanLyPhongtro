"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Gauge,
  Save,
} from "lucide-react";
import { useAdmin } from "@/components/admin/AdminContext";
import {
  apiFetch,
  formatVnd,
  type MeterGridResponse,
  type MeterGridRow,
  resolveApiAssetUrl,
  uploadImage,
} from "@/lib/api";

function getCurrentMonthString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export default function AdminMetersPage() {
  const { authReady, properties, selectedPropertyId } = useAdmin();
  const [billingMonth, setBillingMonth] = useState(getCurrentMonthString);
  const [localPropertyId, setLocalPropertyId] = useState<string>("");

  const targetPropertyId = useMemo(() => {
    if (selectedPropertyId !== "all") return selectedPropertyId;
    if (localPropertyId) return localPropertyId;
    return properties[0]?.id ?? "";
  }, [selectedPropertyId, localPropertyId, properties]);

  const [grid, setGrid] = useState<MeterGridResponse | null>(null);
  const [rows, setRows] = useState<MeterGridRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !targetPropertyId) return;
    let active = true;

    apiFetch<MeterGridResponse>(
      `/billing/meters?propertyId=${encodeURIComponent(targetPropertyId)}&month=${encodeURIComponent(billingMonth)}`,
    )
      .then((data) => {
        if (!active) return;
        setGrid(data);
        setRows(data.rows);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không tải được bảng chỉ số điện nước",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, targetPropertyId, billingMonth]);

  function updateCell(
    roomId: string,
    serviceId: string,
    patch: Partial<{
      oldIndex: number;
      newIndex: number;
      isMeterReset: boolean;
      proofImageUrl: string | null;
    }>,
  ) {
    setSuccessMsg(null);
    setRows((prev) =>
      prev.map((row) => {
        if (row.roomId !== roomId) return row;
        return {
          ...row,
          cells: row.cells.map((cell) =>
            cell.serviceId === serviceId ? { ...cell, ...patch } : cell,
          ),
        };
      }),
    );
  }

  const invalidCount = useMemo(() => {
    let count = 0;
    for (const row of rows) {
      for (const cell of row.cells) {
        if (!cell.isMeterReset && cell.newIndex < cell.oldIndex) {
          count += 1;
        }
      }
    }
    return count;
  }, [rows]);

  async function handleSaveAll() {
    if (invalidCount > 0) {
      setError(
        "Có ô chỉ số mới nhỏ hơn chỉ số cũ. Vui lòng kiểm tra lại hoặc bật cờ Thay đồng hồ.",
      );
      return;
    }

    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const readings = rows.flatMap((row) =>
        row.cells.map((cell) => ({
          roomId: row.roomId,
          serviceId: cell.serviceId,
          oldIndex: Number(cell.oldIndex),
          newIndex: Number(cell.newIndex),
          isMeterReset: cell.isMeterReset,
          proofImageUrl: cell.proofImageUrl ?? undefined,
        })),
      );

      const res = await apiFetch<{ updatedCount: number }>(
        "/billing/meters/bulk",
        {
          method: "POST",
          body: JSON.stringify({ billingMonth, readings }),
        },
      );
      setSuccessMsg(
        `Đã lưu ${res.updatedCount} chỉ số cho kỳ ${billingMonth}.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể lưu chỉ số điện nước",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCellPhotoUpload(
    roomId: string,
    serviceId: string,
    file?: File,
  ) {
    if (!file) return;
    setError(null);
    try {
      const uploaded = await uploadImage(file);
      updateCell(roomId, serviceId, { proofImageUrl: uploaded.url });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không tải được ảnh đồng hồ",
      );
    }
  }

  function handleKeyEnter(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const inputs = Array.from(
      document.querySelectorAll<HTMLInputElement>("[data-meter-input='true']"),
    );
    const idx = inputs.indexOf(e.currentTarget);
    if (idx >= 0 && idx + 1 < inputs.length) {
      inputs[idx + 1].focus();
      inputs[idx + 1].select();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Chốt điện nước nhanh
          </h1>
          <p className="text-sm text-slate-500">
            Nhập nhanh theo bảng (nhấn Enter hoặc Tab để nhảy ô), tự lấy số cũ
            từ tháng trước và cảnh báo bất thường.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleSaveAll()}
            disabled={saving || rows.length === 0 || invalidCount > 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Đang lưu..." : "Lưu tất cả chỉ số"}
          </button>
          <Link
            href="/admin/invoices"
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-50"
          >
            Sinh hóa đơn
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {selectedPropertyId === "all" && properties.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">
              Khu trọ:
            </span>
            <select
              value={targetPropertyId}
              onChange={(e) => {
                setLoading(true);
                setLocalPropertyId(e.target.value);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-sky-500"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">
            Kỳ chốt sổ:
          </span>
          <input
            type="month"
            value={billingMonth}
            onChange={(e) => {
              setLoading(true);
              setSuccessMsg(null);
              setBillingMonth(e.target.value);
            }}
            className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-xs font-semibold text-sky-800 outline-none focus:border-sky-500"
          />
        </div>

        {grid && (
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Gauge className="h-3.5 w-3.5 text-sky-600" />
            Đối chiếu kỳ trước: {grid.prevMonth}
          </span>
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {successMsg}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Đang tải bảng chỉ số phòng...
          </div>
        ) : !grid || rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Khu trọ này chưa có phòng hoặc chưa cấu hình dịch vụ tính theo đồng
            hồ.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-sky-50/60 font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-3">Phòng / Khách</th>
                  {grid.services.map((svc) => (
                    <th key={svc.id} className="px-4 py-3">
                      {svc.name} ({svc.unit}) · {formatVnd(svc.unitPrice)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.roomId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 align-top">
                      <p className="text-sm font-bold text-slate-900">
                        {row.roomCode}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {row.tenantName ?? "Phòng trống"}
                      </p>
                    </td>

                    {row.cells.map((cell) => {
                      const usage = cell.isMeterReset
                        ? Math.max(0, cell.newIndex)
                        : Math.max(0, cell.newIndex - cell.oldIndex);
                      const isInvalid =
                        !cell.isMeterReset && cell.newIndex < cell.oldIndex;
                      const isSpike =
                        !isInvalid &&
                        cell.prevUsage !== null &&
                        cell.prevUsage > 0 &&
                        usage > cell.prevUsage * 2.5;

                      return (
                        <td key={cell.serviceId} className="px-4 py-3">
                          <div
                            className={`rounded-xl border p-2.5 ${
                              isInvalid
                                ? "border-rose-300 bg-rose-50/70"
                                : isSpike
                                  ? "border-amber-300 bg-amber-50/60"
                                  : "border-slate-200 bg-white"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <div>
                                <span className="block text-[10px] text-slate-400">
                                  Số cũ
                                </span>
                                <input
                                  type="number"
                                  step="0.1"
                                  min={0}
                                  value={cell.oldIndex}
                                  onChange={(e) =>
                                    updateCell(row.roomId, cell.serviceId, {
                                      oldIndex: Number(e.target.value),
                                    })
                                  }
                                  className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-sky-500"
                                />
                              </div>

                              <div>
                                <span className="block text-[10px] text-slate-400">
                                  Số mới
                                </span>
                                <input
                                  type="number"
                                  step="0.1"
                                  min={0}
                                  data-meter-input="true"
                                  onKeyDown={handleKeyEnter}
                                  value={cell.newIndex}
                                  onChange={(e) =>
                                    updateCell(row.roomId, cell.serviceId, {
                                      newIndex: Number(e.target.value),
                                    })
                                  }
                                  className="w-24 rounded-lg border border-sky-200 bg-white px-2 py-1 text-xs font-bold text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                                />
                              </div>
                            </div>

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="font-semibold text-sky-700">
                                Dùng: {usage} {cell.unit} (
                                {formatVnd(Math.round(usage * cell.unitPrice))})
                              </span>
                              <div className="flex items-center gap-2">
                                <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 hover:bg-sky-100">
                                  <Camera className="h-3 w-3" />
                                  {cell.proofImageUrl ? "Đổi ảnh" : "Ảnh ĐH"}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) =>
                                      void handleCellPhotoUpload(
                                        row.roomId,
                                        cell.serviceId,
                                        e.target.files?.[0],
                                      )
                                    }
                                  />
                                </label>
                                {cell.proofImageUrl && (
                                  <a
                                    href={
                                      resolveApiAssetUrl(cell.proofImageUrl) ??
                                      "#"
                                    }
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[10px] font-semibold text-emerald-700 underline"
                                  >
                                    Xem
                                  </a>
                                )}
                                <label className="inline-flex items-center gap-1 text-slate-500">
                                  <input
                                    type="checkbox"
                                    checked={cell.isMeterReset}
                                    onChange={(e) =>
                                      updateCell(row.roomId, cell.serviceId, {
                                        isMeterReset: e.target.checked,
                                      })
                                    }
                                  />
                                  Thay ĐH
                                </label>
                              </div>
                            </div>

                            {isInvalid && (
                              <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                                <AlertTriangle className="h-3 w-3" />
                                Số mới nhỏ hơn số cũ
                              </p>
                            )}
                            {isSpike && (
                              <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                                <AlertTriangle className="h-3 w-3" />
                                Tăng cao so với kỳ trước ({cell.prevUsage}{" "}
                                {cell.unit})
                              </p>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
