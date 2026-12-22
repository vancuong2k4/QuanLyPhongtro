"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  apiFetch,
  type AuthUserInfo,
  clearSession,
  getStoredUser,
  type PropertyItem,
} from "@/lib/api";

interface AdminContextValue {
  user: AuthUserInfo | null;
  authReady: boolean;
  properties: PropertyItem[];
  selectedPropertyId: string;
  setSelectedPropertyId: (id: string) => void;
  loadingProperties: boolean;
  propertiesError: string | null;
  refreshProperties: () => Promise<void>;
  logout: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUserInfo | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("all");
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [propertiesError, setPropertiesError] = useState<string | null>(null);

  const refreshProperties = useCallback(async () => {
    setLoadingProperties(true);
    setPropertiesError(null);
    try {
      const data = await apiFetch<PropertyItem[]>("/properties");
      setProperties(data);
    } catch (err) {
      setPropertiesError(
        err instanceof Error ? err.message : "Không tải được danh sách khu trọ",
      );
    } finally {
      setLoadingProperties(false);
    }
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      router.replace("/login");
    };
    window.addEventListener("skystay:unauthorized", onUnauthorized);

    let active = true;
    async function bootstrap() {
      const token = localStorage.getItem("access_token");
      const storedUser = getStoredUser();

      if (!token || !storedUser) {
        router.replace("/login");
        return;
      }
      if (storedUser.role === "TENANT") {
        router.replace("/tenant");
        return;
      }

      try {
        const data = await apiFetch<PropertyItem[]>("/properties");
        if (!active) return;
        setUser(storedUser);
        setAuthReady(true);
        setProperties(data);
        setPropertiesError(null);
      } catch (err) {
        if (!active) return;
        setUser(storedUser);
        setAuthReady(true);
        setPropertiesError(
          err instanceof Error
            ? err.message
            : "Không tải được danh sách khu trọ",
        );
      } finally {
        if (active) {
          setLoadingProperties(false);
        }
      }
    }

    void bootstrap();
    return () => {
      active = false;
      window.removeEventListener("skystay:unauthorized", onUnauthorized);
    };
  }, [router]);

  const logout = useCallback(() => {
    clearSession();
    router.push("/login");
  }, [router]);

  return (
    <AdminContext.Provider
      value={{
        user,
        authReady,
        properties,
        selectedPropertyId,
        setSelectedPropertyId,
        loadingProperties,
        propertiesError,
        refreshProperties,
        logout,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error("useAdmin must be used within AdminProvider");
  }
  return ctx;
}
