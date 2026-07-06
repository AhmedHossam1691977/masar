import { ApiResponse } from './types';

const BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  "http://localhost:5000/api/v1";

const TOKEN_KEY = "masar_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export type Query = Record<string, any>;

type ApiOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  auth?: boolean;
  query?: Query;
};

export async function api<T = unknown>(
  path: string,
  { body, auth = true, headers, query, ...init }: ApiOptions = {},
): Promise<T> {
  let url = path.startsWith("http") ? path : `${BASE_URL}${path}`;

  if (query) {
    const urlObj = new URL(url);
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return;
      urlObj.searchParams.append(key, String(value));
    });
    url = urlObj.toString();
  }

  const finalHeaders: Record<string, string> = {
    Accept: "application/json",
    ...(headers as Record<string, string> | undefined),
  };

  let finalBody: BodyInit | undefined;
  if (body !== undefined) {
    if (body instanceof FormData) {
      finalBody = body;
    } else {
      finalHeaders["Content-Type"] = "application/json";
      finalBody = JSON.stringify(body);
    }
  }

  if (auth) {
    const token = getToken();
    if (token) finalHeaders["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...init, headers: finalHeaders, body: finalBody });

  if (res.status === 401) {
    setToken(null);
  }

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json().catch(() => null) : await res.text();

  if (!res.ok) {
    let message = res.statusText;
    if (isJson && data && typeof data === "object" && data !== null) {
      const obj = data as Record<string, any>;
      if (obj.error && typeof obj.error === "object" && "message" in obj.error) {
        message = String(obj.error.message);
      } else if ("message" in obj) {
        message = String(obj.message);
      }
    }
    throw new ApiError(message, res.status, data);
  }

  // Unwrap envelope data like the Next.js API client does
  if (data && typeof data === 'object' && ('data' in data || 'error' in data)) {
    const env = data as { data?: unknown; error?: unknown; message?: string };
    if ('data' in env) {
      const result = env.data;
      if (result && (typeof result === 'object' || typeof result === 'function') && 'meta' in data) {
        Object.defineProperty(result, '_meta', {
          value: (data as any).meta,
          writable: true,
          enumerable: false,
          configurable: true,
        });
      }
      return result as T;
    }
  }

  return data as T;
}

export const API_BASE_URL = BASE_URL;

// Endpoint wrappers
export const authApi = {
  register: (data: any) => api('/auth/register', { method: 'POST', auth: false, body: data }),
  login: (identifier: string, password: string) => api<any>('/auth/login', { method: 'POST', auth: false, body: { identifier, password } }),
  me: () => api('/auth/me'),
  getMe: () => api('/auth/me'),
  logout: () => api('/auth/logout', { method: 'POST' }),
  changePassword: (currentPassword: string, newPassword: string, confirmPassword: string) =>
    api('/auth/change-password', { method: 'PATCH', body: { currentPassword, newPassword, confirmPassword } }),
  forgotPassword: (identifier: string) => api('/auth/forgot-password', { method: 'POST', auth: false, body: { identifier } }),
  verifyResetCode: (code: string) => api('/auth/verify-reset-code', { method: 'POST', auth: false, body: { code } }),
  resetPassword: (code: string, newPassword: string, confirmPassword: string) =>
    api('/auth/reset-password', { method: 'POST', auth: false, body: { code, newPassword, confirmPassword } }),
};

export const dashboardApi = {
  summary: () => api('/dashboard/summary'),
};

export const usersApi = {
  list: (query?: Query) => api('/users', { query }),
  create: (data: any) => api('/users', { method: 'POST', body: data }),
  get: (id: string | number) => api(`/users/${id}`),
  update: (id: string | number, data: any) => api(`/users/${id}`, { method: 'PATCH', body: data }),
  replace: (id: string | number, data: any) => api(`/users/${id}`, { method: 'PUT', body: data }),
  delete: (id: string | number) => api(`/users/${id}`, { method: 'DELETE' }),
  softDelete: (id: string | number) => api(`/users/${id}/soft`, { method: 'DELETE' }),
  hardDelete: (id: string | number) => api(`/users/${id}/hard`, { method: 'DELETE' }),
  supervisedBranches: (id: string | number) => api(`/users/${id}/supervised-branches`),
  branches: (id: string | number) => api(`/users/${id}/branches`),
  uploadImage: (id: string | number, data: FormData) => api(`/users/${id}/image`, { method: 'PATCH', body: data }),
  uploadProfileImage: (id: string | number, data: FormData) => api(`/users/${id}/profile-image`, { method: 'PATCH', body: data }),
};

export const rolesApi = {
  list: (query?: Query) => api('/roles-permissions/roles', { query }),
  create: (data: any) => api('/roles-permissions/roles', { method: 'POST', body: data }),
  get: (id: string | number) => api(`/roles-permissions/roles/${id}`),
  permissions: (id: string | number) => api(`/roles-permissions/roles/${id}/permissions`),
  update: (id: string | number, data: any) => api(`/roles-permissions/roles/${id}`, { method: 'PATCH', body: data }),
  delete: (id: string | number) => api(`/roles-permissions/roles/${id}`, { method: 'DELETE' }),
  updatePermissions: (id: string | number, permissionIds: number[]) =>
    api(`/roles-permissions/roles/${id}/permissions`, { method: 'PUT', body: { permissionIds } }),
};

export const permissionsApi = {
  list: (query?: Query) => api('/roles-permissions/permissions', { query }),
};

export const organizationApi = {
  get: () => api('/organization'),
  create: (data: any) => api('/organization', { method: 'POST', body: data }),
  update: (data: any) => api('/organization', { method: 'PATCH', body: data }),
  replace: (data: any) => api('/organization', { method: 'PUT', body: data }),
};

export const branchesApi = {
  list: (query?: Query) => api('/branches', { query }),
  create: (data: any) => api('/branches', { method: 'POST', body: data }),
  get: (id: string | number) => api(`/branches/${id}`),
  update: (id: string | number, data: any) => api(`/branches/${id}`, { method: 'PATCH', body: data }),
  members: (id: string | number) => api(`/branches/${id}/members`),
  addMember: (id: string | number, userId: number) => api(`/branches/${id}/members`, { method: 'POST', body: { userId } }),
  removeMember: (id: string | number, userId: string | number) => api(`/branches/${id}/members/${userId}`, { method: 'DELETE' }),
  supervisors: (id: string | number) => api(`/branches/${id}/supervisors`),
  addSupervisor: (id: string | number, userId: number) => api(`/branches/${id}/supervisors`, { method: 'POST', body: { userId } }),
  removeSupervisor: (id: string | number, userId: string | number) =>
    api(`/branches/${id}/supervisors/${userId}`, { method: 'DELETE' }),
};

export const tasksApi = {
  list: (query?: Query) => api('/tasks', { query }),
  create: (data: any) => api('/tasks', { method: 'POST', body: data }),
  get: (id: string | number) => api(`/tasks/${id}`),
  update: (id: string | number, data: any) => api(`/tasks/${id}`, { method: 'PATCH', body: data }),
  updateStatus: (id: string | number, status: string, note?: string, attachmentUrl?: string) =>
    api(`/tasks/${id}/status`, { method: 'PATCH', body: { status, note, attachmentUrl } }),
  reassign: (id: string | number, assignedToId: number) => api(`/tasks/${id}/reassign`, { method: 'PATCH', body: { assignedToId } }),
  addComment: (id: string | number, comment: string, attachment?: string) =>
    api(`/tasks/${id}/comments`, { method: 'POST', body: { comment, attachment } }),
  updateComment: (taskId: string | number, commentId: string | number, data: any) =>
    api(`/tasks/${taskId}/comments/${commentId}`, { method: 'PATCH', body: data }),
  deleteComment: (taskId: string | number, commentId: string | number) =>
    api(`/tasks/${taskId}/comments/${commentId}`, { method: 'DELETE' }),
  cancel: (id: string | number) => api(`/tasks/${id}/cancel`, { method: 'PATCH', body: {} }),
  delete: (id: string | number) => api(`/tasks/${id}`, { method: 'DELETE' }),
};

export const ordersApi = {
  list: (query?: Query) => api('/orders', { query }),
  mine: (query?: Query) => api('/orders', { query: { ...query, delegateId: 'me' } }),
  get: (id: string | number) => api(`/orders/${id}`),
  updateStatus: (id: string | number, status: string, note?: string) =>
    api(`/orders/${id}/status`, { method: 'PATCH', body: { status, note } }),
};

export const assetsApi = {
  list: (query?: Query) => api('/assets', { query }),
  create: (data: any) => api('/assets', { method: 'POST', body: data }),
  get: (id: string | number) => api(`/assets/${id}`),
  update: (id: string | number, data: any) => api(`/assets/${id}`, { method: 'PATCH', body: data }),
  replace: (id: string | number, data: any) => api(`/assets/${id}`, { method: 'PUT', body: data }),
  delete: (id: string | number) => api(`/assets/${id}`, { method: 'DELETE' }),
  assign: (id: string | number, data: any) => api(`/assets/${id}/assign`, { method: 'POST', body: data }),
  assignments: (id: string | number, query?: Query) => api(`/assets/${id}/assignments`, { query }),
  returnAsset: (id: string | number, data: any) => api(`/assets/${id}/return`, { method: 'PATCH', body: data }),
};

export const vehiclesApi = {
  list: (query?: Query) => api('/vehicles', { query }),
  create: (data: any) => api('/vehicles', { method: 'POST', body: data }),
  get: (id: string | number) => api(`/vehicles/${id}`),
  update: (id: string | number, data: any) => api(`/vehicles/${id}`, { method: 'PATCH', body: data }),
  replace: (id: string | number, data: any) => api(`/vehicles/${id}`, { method: 'PUT', body: data }),
  delete: (id: string | number) => api(`/vehicles/${id}`, { method: 'DELETE' }),
  currentHolder: (id: string | number) => api(`/vehicles/${id}/current-holder`),
  handovers: (id: string | number) => api(`/vehicles/${id}/handovers`),
  assignments: (id: string | number) => api(`/vehicles/${id}/assignments`),
  checks: (id: string | number) => api(`/vehicles/${id}/checks`),
  createCheck: (id: string | number, data: any) => api(`/vehicles/${id}/checks`, { method: 'POST', body: data }),
  statusLogs: (id: string | number) => api(`/vehicles/${id}/status-logs`),
  createStatusLog: (id: string | number, data: any) => api(`/vehicles/${id}/status-logs`, { method: 'POST', body: data }),
  handover: (id: string | number, data: any) => api(`/vehicles/${id}/handover`, { method: 'POST', body: data }),
  listPendingHandovers: () => api('/vehicles/handovers/pending'),
  acceptHandover: (handoverId: string | number, data: FormData) => api(`/vehicles/handovers/${handoverId}/accept`, { method: 'PATCH', body: data }),
  rejectHandover: (handoverId: string | number, data: any) => api(`/vehicles/handovers/${handoverId}/reject`, { method: 'PATCH', body: data }),
  getMyVehicle: () => api('/vehicles/my-vehicle'),
};

export const fuelApi = {
  list: (query?: Query) => api('/fuel-logs', { query }),
  create: (data: any) => api('/fuel-logs', { method: 'POST', body: data }),
  get: (id: string | number) => api(`/fuel-logs/${id}`),
  update: (id: string | number, data: any) => api(`/fuel-logs/${id}`, { method: 'PATCH', body: data }),
  delete: (id: string | number) => api(`/fuel-logs/${id}`, { method: 'DELETE' }),
  approve: (id: string | number) => api(`/fuel-logs/${id}/approve`, { method: 'PATCH', body: {} }),
  reject: (id: string | number, rejectionReason?: string) =>
    api(`/fuel-logs/${id}/reject`, { method: 'PATCH', body: { rejectionReason } }),
};

export const supervisorDelegatesApi = {
  list: (query?: Query) => api('/supervisor-delegates', { query }),
  create: (data: any) => api('/supervisor-delegates', { method: 'POST', body: data }),
  get: (id: string | number) => api(`/supervisor-delegates/${id}`),
  update: (id: string | number, data: any) => api(`/supervisor-delegates/${id}`, { method: 'PATCH', body: data }),
  delete: (id: string | number) => api(`/supervisor-delegates/${id}`, { method: 'DELETE' }),
  delegatesForSupervisor: (id: string | number) => api(`/supervisor-delegates/supervisors/${id}/delegates`),
  supervisorsForDelegate: (id: string | number) => api(`/supervisor-delegates/delegates/${id}/supervisors`),
};

export const trackingApi = {
  submitLocation: (data: any) => api('/tracking/location', { method: 'POST', body: data }),
  latest: (query?: Query) => api('/tracking/latest', { query }),
  latestDelegates: (query?: Query) => api('/tracking/delegates/latest', { query }),
  delegateLatest: (delegateId: string | number) => api(`/tracking/delegates/${delegateId}/latest`),
  delegateHistory: (delegateId: string | number, query?: Query) =>
    api(`/tracking/delegates/${delegateId}/history`, { query }),
  startRoute: (data: any) => api('/tracking/routes/start', { method: 'POST', body: data }),
  appendRoutePoints: (id: string | number, data: any) => api(`/tracking/routes/${id}/points`, { method: 'POST', body: data }),
  endRoute: (id: string | number, data: any) => api(`/tracking/routes/${id}/end`, { method: 'PATCH', body: data }),
  routeHistory: (query?: Query) => api('/tracking/routes/history', { query }),
};

export const chatApi = {
  getOrCreate: (data: any) => api('/chat', { method: 'POST', body: data }),
  conversations: (query?: Query) => api('/chat/conversations', { query }),
  eligibleUsers: () => api('/chat/eligible-users'),
  directMessages: (query?: Query) => api('/chat/direct/messages', { query }),
  sendDirectMessage: (data: any) => api('/chat/direct/messages', { method: 'POST', body: data }),
  markDirectRead: (id: string | number) => api(`/chat/direct/messages/${id}/read`, { method: 'PATCH', body: {} }),
  messages: (id: string | number, query?: Query) => api(`/chat/${id}/messages`, { query }),
  sendMessage: (id: string | number, data: any) => api(`/chat/${id}/messages`, { method: 'POST', body: data }),
  markRead: (id: string | number, messageIds?: number[]) => api(`/chat/${id}/read`, { method: 'PATCH', body: { messageIds } }),
};

export const notificationsApi = {
  list: (query?: Query) => api('/notifications', { query }),
  markRead: (id: string | number) => api(`/notifications/${id}/read`, { method: 'PATCH', body: {} }),
  markAsRead: (id: string | number) => api(`/notifications/${id}/read`, { method: 'PATCH', body: {} }),
  markAllRead: () => api('/notifications/read-all', { method: 'PATCH', body: {} }),
  markAllAsRead: () => api('/notifications/read-all', { method: 'PATCH', body: {} }),
};

export const auditApi = {
  logs: (query?: Query) => api('/audit/logs', { query }),
  list: (query?: Query) => api('/audit/logs', { query }),
};
