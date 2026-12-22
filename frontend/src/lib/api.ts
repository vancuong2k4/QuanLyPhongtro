const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, "");

export function resolveApiAssetUrl(pathOrUrl?: string | null): string | null {
  if (!pathOrUrl) return null;
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }
  return `${API_ORIGIN}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

export type UserRole = "ADMIN" | "STAFF" | "TENANT";
export type RoomStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "MAINTENANCE";
export type ServiceCalcType = "METER" | "FIXED_ROOM" | "PER_PERSON";
export type ContractStatus = "ACTIVE" | "EXPIRED" | "TERMINATED";
export type InvoiceStatus = "DRAFT" | "UNPAID" | "PARTIAL" | "PAID" | "OVERDUE";
export type PaymentMethod = "CASH" | "BANK_TRANSFER";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export interface AuthUserInfo {
  id: string;
  phone?: string;
  email?: string | null;
  fullName: string;
  role: UserRole;
  tenantId?: string | null;
}

export interface ServiceConfigItem {
  id: string;
  propertyId: string;
  code: string;
  name: string;
  unit: string;
  calcType: ServiceCalcType;
  unitPrice: number;
  isActive: boolean;
}

export interface PropertyItem {
  id: string;
  name: string;
  code: string;
  address: string;
  totalFloors: number;
  billingDay: number;
  dueDays: number;
  bankBin?: string | null;
  bankAccountNo?: string | null;
  bankAccountName?: string | null;
  notes?: string | null;
  _count?: { rooms: number };
  serviceConfigs?: ServiceConfigItem[];
}

export interface RoomAssetItem {
  id: string;
  roomId: string;
  name: string;
  quantity: number;
  condition: string;
  notes?: string | null;
}

export interface RoomItem {
  id: string;
  propertyId: string;
  code: string;
  floor: number;
  areaSqm?: number | null;
  baseRent: number;
  maxOccupants: number;
  status: RoomStatus;
  description?: string | null;
  property?: { id: string; name: string; code: string };
  _count?: { assets: number };
  assets?: RoomAssetItem[];
  contracts?: Array<{
    id: string;
    contractCode: string;
    tenants: Array<{
      isRepresentative: boolean;
      tenant: { id: string; fullName: string; phone: string };
    }>;
  }>;
}

export interface BillingSummary {
  totalRooms: number;
  occupiedRooms: number;
  availableRooms: number;
  occupancyRate: number;
  unpaidInvoiceCount: number;
  totalReceivable: number;
}

export interface TenantItem {
  id: string;
  userId?: string | null;
  fullName: string;
  phone: string;
  idCardNumber?: string | null;
  hometown?: string | null;
  licensePlate?: string | null;
  tempResidenceStatus: boolean;
  notes?: string | null;
  user?: { id: string; phone: string; isActive: boolean } | null;
  contracts?: Array<{
    isRepresentative: boolean;
    contract: {
      id: string;
      contractCode: string;
      status: ContractStatus;
      room: {
        id: string;
        code: string;
        property?: { id: string; name: string; code: string };
      };
    };
  }>;
}

export interface ContractItem {
  id: string;
  roomId: string;
  contractCode: string;
  startDate: string;
  endDate?: string | null;
  rentPrice: number;
  depositAmount: number;
  paymentCycle: number;
  status: ContractStatus;
  notes?: string | null;
  terminatedAt?: string | null;
  room: {
    id: string;
    code: string;
    floor: number;
    maxOccupants: number;
    property?: {
      id: string;
      name: string;
      code: string;
      address?: string;
    };
    assets?: RoomAssetItem[];
  };
  tenants: Array<{
    id: string;
    tenantId: string;
    isRepresentative: boolean;
    tenant: {
      id: string;
      fullName: string;
      phone: string;
      idCardNumber?: string | null;
    };
  }>;
}

export interface TenantInvoiceItem {
  id: string;
  invoiceCode: string;
  billingMonth: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate: string;
  status: InvoiceStatus;
  transferNote?: string | null;
  vietQrUrl?: string | null;
  items: Array<{
    id: string;
    itemName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    description?: string | null;
  }>;
  contract: {
    contractCode: string;
    room: {
      code: string;
      property: { name: string; code: string };
    };
  };
}

export interface MeterCellItem {
  serviceId: string;
  serviceCode: string;
  serviceName: string;
  unit: string;
  unitPrice: number;
  oldIndex: number;
  newIndex: number;
  isMeterReset: boolean;
  proofImageUrl?: string | null;
  recorded: boolean;
  prevUsage: number | null;
}

export interface MeterGridRow {
  roomId: string;
  roomCode: string;
  floor: number;
  status: RoomStatus;
  tenantName: string | null;
  cells: MeterCellItem[];
}

export interface MeterGridResponse {
  propertyId: string;
  propertyName: string;
  billingMonth: string;
  prevMonth: string;
  services: ServiceConfigItem[];
  rows: MeterGridRow[];
}

export interface AdminInvoiceItem extends TenantInvoiceItem {
  payments: Array<{
    id: string;
    amount: number;
    method: PaymentMethod;
    paidAt: string;
    note?: string | null;
  }>;
  contract: {
    contractCode: string;
    room: {
      code: string;
      property: { id: string; name: string; code: string };
    };
    tenants: Array<{
      isRepresentative: boolean;
      tenant: { id: string; fullName: string; phone: string };
    }>;
  };
}

export interface MaintenanceTicketItem {
  id: string;
  roomId: string;
  tenantId?: string | null;
  title: string;
  description: string;
  imageUrls: string[];
  priority: TicketPriority;
  status: TicketStatus;
  repairCost: number;
  resolvedAt?: string | null;
  createdAt: string;
  room?: {
    id: string;
    code: string;
    property?: { id: string; name: string; code: string };
  };
  tenant?: { id: string; fullName: string; phone: string } | null;
}

export interface ExpenseItem {
  id: string;
  propertyId: string;
  category: string;
  title: string;
  amount: number;
  expenseDate: string;
  note?: string | null;
  property?: { id: string; name: string; code: string };
}

export interface ProfitReport {
  month: string;
  billedAmount: number;
  collectedRevenue: number;
  operatingExpenses: number;
  repairCosts: number;
  netProfit: number;
  byCategory: Array<{ category: string; amount: number }>;
}

export function getStoredUser(): AuthUserInfo | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("user_info");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUserInfo;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("access_token");
  localStorage.removeItem("user_info");
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("access_token") : null;

  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && typeof window !== "undefined") {
    clearSession();
    if (!window.location.pathname.startsWith("/login")) {
      window.dispatchEvent(new CustomEvent("skystay:unauthorized"));
    }
    throw new Error("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại");
  }

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    const rawMsg = (errorBody as { message?: string | string[] }).message;
    const message = Array.isArray(rawMsg) ? rawMsg.join(", ") : rawMsg;
    throw new Error(message ?? `Request failed (${res.status})`);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount) + " đ";
}

export function formatDateVi(value?: string | null): string {
  if (!value) return "Không xác định";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("vi-VN");
}

export async function uploadImage(
  file: File,
): Promise<{ filename: string; url: string }> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/uploads/image`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });

  if (res.status === 401 && typeof window !== "undefined") {
    clearSession();
    if (!window.location.pathname.startsWith("/login")) {
      window.dispatchEvent(new CustomEvent("skystay:unauthorized"));
    }
    throw new Error("Phiên đăng nhập đã hết hạn");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const rawMsg = (body as { message?: string | string[] }).message;
    const message = Array.isArray(rawMsg) ? rawMsg.join(", ") : rawMsg;
    throw new Error(message ?? "Không thể tải ảnh lên");
  }

  return res.json() as Promise<{ filename: string; url: string }>;
}
