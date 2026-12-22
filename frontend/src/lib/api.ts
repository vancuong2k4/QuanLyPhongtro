const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export type UserRole = "ADMIN" | "STAFF" | "TENANT";
export type RoomStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "MAINTENANCE";
export type ServiceCalcType = "METER" | "FIXED_ROOM" | "PER_PERSON";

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
