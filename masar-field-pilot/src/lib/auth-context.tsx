import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, getToken, setToken } from "./api";

export type UserRole = "superadmin" | "admin" | "supervisor" | "representative";

export interface AuthUser {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  role: UserRole | string;
  roleName?: string;
  branchId?: number | null;
  branchName?: string | null;
  profileImage?: string | null;
  permissions: string[];
  forceResetPassword?: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
  hasAnyPermission: (perms: string[]) => boolean;
  hasRole: (role: UserRole | UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface LoginResponse {
  data?: { token?: string; user?: unknown };
  token?: string;
  user?: unknown;
}

interface MeResponse {
  data?: unknown;
  user?: unknown;
}

function normalizeUser(raw: unknown): AuthUser | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const roleObj = (r.roleDetails ?? r.role) as Record<string, unknown> | string | undefined;
  const permsRaw = (r.permissions ??
    (typeof roleObj === "object" && roleObj ? roleObj.permissions : undefined)) as
    | unknown[]
    | undefined;
  const permissions = Array.isArray(permsRaw)
    ? permsRaw
        .map((p) =>
          typeof p === "string"
            ? p
            : (p as { key?: string; slug?: string; name?: string })?.key ??
              (p as { slug?: string; name?: string })?.slug ??
              (p as { name?: string })?.name
        )
        .filter((v): v is string => typeof v === "string")
    : [];
  const branch = (r.directBranch ?? r.branch) as Record<string, unknown> | undefined;
  return {
    id: Number(r.id ?? 0),
    name: String(r.name ?? r.fullName ?? "User"),
    email: r.email as string | undefined,
    phone: r.phone as string | undefined,
    role:
      typeof roleObj === "string"
        ? roleObj
        : ((roleObj?.slug as string | undefined) ??
          (roleObj?.name as string | undefined) ??
          "representative"),
    roleName:
      typeof roleObj === "object" && roleObj
        ? (roleObj.name as string | undefined)
        : undefined,
    branchId: (r.branchId as number | null | undefined) ?? (branch?.id as number | undefined) ?? null,
    branchName: (branch?.name as string | undefined) ?? null,
    profileImage: (r.profileImage as string | null | undefined) ?? null,
    permissions,
    forceResetPassword: Boolean(r.forceResetPassword ?? r.force_reset_password),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setTokenState] = useState<string | null>(getToken());
  const [loading, setLoading] = useState<boolean>(!!getToken());

  const refresh = useCallback(async () => {
    const t = getToken();
    if (!t) {
      setUser(null);
      setTokenState(null);
      setLoading(false);
      return;
    }
    try {
      // Attempt to fetch current user; endpoint name is a best-effort guess.
      const res = await api<MeResponse>("/auth/me");
      const raw = (res?.data ?? res?.user ?? res) as unknown;
      setUser(normalizeUser(raw));
      setTokenState(t);
    } catch {
      setToken(null);
      setUser(null);
      setTokenState(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await api<LoginResponse>("/auth/login", {
      method: "POST",
      auth: false,
      body: { identifier, password },
    });
    const t = res?.data?.token ?? res?.token;
    const u = res?.data?.user ?? res?.user;
    if (!t) throw new Error("No token in login response");
    setToken(t);
    setTokenState(t);
    setUser(normalizeUser(u));
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      /* ignore network error on logout */
    }
    setToken(null);
    setTokenState(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const permSet = new Set(user?.permissions ?? []);
    const isSuper = user?.role === "superadmin";
    return {
      user,
      token,
      loading,
      login,
      logout,
      refresh,
      hasPermission: (p) => isSuper || permSet.has(p),
      hasAnyPermission: (ps) => isSuper || ps.some((p) => permSet.has(p)),
      hasRole: (role) => {
        if (!user) return false;
        const roles = Array.isArray(role) ? role : [role];
        return roles.includes(user.role as UserRole);
      },
    };
  }, [user, token, loading, login, logout, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function hasPermission(user: AuthUser | null | undefined, permissionKey: string) {
  if (!user) return false;
  if (user.role === "superadmin") return true;
  return new Set(user.permissions ?? []).has(permissionKey);
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
