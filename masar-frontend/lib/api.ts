import { ApiResponse } from './types';

export class ApiError extends Error {
  constructor(
    public status: number,
    public message: string,
    public context?: Record<string, any>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Query = Record<string, any>;

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api/v1';
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('auth_token');
    }
  }

  setToken(token: string | null) {
    this.token = token;
    if (typeof window === 'undefined') return;

    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
  }

  getToken(): string | null {
    if (typeof window !== 'undefined' && !this.token) {
      this.token = localStorage.getItem('auth_token');
    }
    return this.token;
  }

  private getHeaders(body?: any): Record<string, string> {
    const headers: Record<string, string> = {};

    if (!(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const token = this.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return headers;
  }

  private buildUrl(endpoint: string, query?: Query) {
    const url = new URL(`${this.baseUrl}${endpoint}`);
    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') return;
        url.searchParams.append(key, String(value));
      });
    }
    return url.toString();
  }

  private buildBody(body?: any) {
    if (body === undefined || body === null) return undefined;
    return body instanceof FormData ? body : JSON.stringify(body);
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    let envelope: ApiResponse<T> | null = null;
    try {
      envelope = await response.json();
    } catch {
      envelope = null;
    }

    if (response.status === 401) {
      this.setToken(null);
    }

    if (!response.ok) {
      throw new ApiError(
        envelope?.meta?.status || response.status,
        envelope?.error?.message || envelope?.message || 'An error occurred',
        envelope?.error?.context
      );
    }

    return (envelope?.data ?? (envelope as T)) as T;
  }

  async get<T = any>(endpoint: string, query?: Query): Promise<T> {
    const response = await fetch(this.buildUrl(endpoint, query), {
      method: 'GET',
      headers: this.getHeaders(),
    });
    return this.handleResponse<T>(response);
  }

  async post<T = any>(endpoint: string, body?: any): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: this.getHeaders(body),
      body: this.buildBody(body),
    });
    return this.handleResponse<T>(response);
  }

  async patch<T = any>(endpoint: string, body?: any): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'PATCH',
      headers: this.getHeaders(body),
      body: this.buildBody(body),
    });
    return this.handleResponse<T>(response);
  }

  async put<T = any>(endpoint: string, body?: any): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'PUT',
      headers: this.getHeaders(body),
      body: this.buildBody(body),
    });
    return this.handleResponse<T>(response);
  }

  async delete<T = any>(endpoint: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse<T>(response);
  }
}

export const apiClient = new ApiClient();

export const authApi = {
  register: (data: any) => apiClient.post('/auth/register', data),
  login: (identifier: string, password: string) => apiClient.post('/auth/login', { identifier, password }),
  me: () => apiClient.get('/auth/me'),
  getMe: () => apiClient.get('/auth/me'),
  logout: () => apiClient.post('/auth/logout', {}),
  changePassword: (currentPassword: string, newPassword: string, confirmPassword: string) =>
    apiClient.patch('/auth/change-password', { currentPassword, newPassword, confirmPassword }),
  forgotPassword: (identifier: string) => apiClient.post('/auth/forgot-password', { identifier }),
  verifyResetCode: (code: string) => apiClient.post('/auth/verify-reset-code', { code }),
  resetPassword: (code: string, newPassword: string, confirmPassword: string) =>
    apiClient.post('/auth/reset-password', { code, newPassword, confirmPassword }),
};

export const dashboardApi = {
  summary: () => apiClient.get('/dashboard/summary'),
};

export const usersApi = {
  list: (query?: Query) => apiClient.get('/users', query),
  create: (data: any) => apiClient.post('/users', data),
  get: (id: string | number) => apiClient.get(`/users/${id}`),
  update: (id: string | number, data: any) => apiClient.patch(`/users/${id}`, data),
  replace: (id: string | number, data: any) => apiClient.put(`/users/${id}`, data),
  delete: (id: string | number) => apiClient.delete(`/users/${id}`),
  softDelete: (id: string | number) => apiClient.delete(`/users/${id}/soft`),
  hardDelete: (id: string | number) => apiClient.delete(`/users/${id}/hard`),
  supervisedBranches: (id: string | number) => apiClient.get(`/users/${id}/supervised-branches`),
  branches: (id: string | number) => apiClient.get(`/users/${id}/branches`),
  uploadImage: (id: string | number, data: FormData) => apiClient.patch(`/users/${id}/image`, data),
  uploadProfileImage: (id: string | number, data: FormData) => apiClient.patch(`/users/${id}/profile-image`, data),
};

export const rolesApi = {
  list: () => apiClient.get('/roles-permissions/roles'),
  create: (data: any) => apiClient.post('/roles-permissions/roles', data),
  get: (id: string | number) => apiClient.get(`/roles-permissions/roles/${id}`),
  update: (id: string | number, data: any) => apiClient.patch(`/roles-permissions/roles/${id}`, data),
  delete: (id: string | number) => apiClient.delete(`/roles-permissions/roles/${id}`),
  permissions: (id: string | number) => apiClient.get(`/roles-permissions/roles/${id}/permissions`),
  updatePermissions: (id: string | number, permissionIds: number[]) =>
    apiClient.put(`/roles-permissions/roles/${id}/permissions`, { permissionIds }),
};

export const permissionsApi = {
  list: () => apiClient.get('/roles-permissions/permissions'),
};

export const organizationApi = {
  get: () => apiClient.get('/organization'),
  create: (data: any) => apiClient.post('/organization', data),
  update: (data: any) => apiClient.patch('/organization', data),
  replace: (data: any) => apiClient.put('/organization', data),
};

export const branchesApi = {
  list: (query?: Query) => apiClient.get('/branches', query),
  create: (data: any) => apiClient.post('/branches', data),
  get: (id: string | number) => apiClient.get(`/branches/${id}`),
  update: (id: string | number, data: any) => apiClient.patch(`/branches/${id}`, data),
  members: (id: string | number) => apiClient.get(`/branches/${id}/members`),
  addMember: (id: string | number, userId: number) => apiClient.post(`/branches/${id}/members`, { userId }),
  removeMember: (id: string | number, userId: string | number) => apiClient.delete(`/branches/${id}/members/${userId}`),
  supervisors: (id: string | number) => apiClient.get(`/branches/${id}/supervisors`),
  addSupervisor: (id: string | number, userId: number) => apiClient.post(`/branches/${id}/supervisors`, { userId }),
  removeSupervisor: (id: string | number, userId: string | number) =>
    apiClient.delete(`/branches/${id}/supervisors/${userId}`),
};

export const tasksApi = {
  list: (query?: Query) => apiClient.get('/tasks', query),
  create: (data: any) => apiClient.post('/tasks', data),
  get: (id: string | number) => apiClient.get(`/tasks/${id}`),
  update: (id: string | number, data: any) => apiClient.patch(`/tasks/${id}`, data),
  updateStatus: (id: string | number, status: string, note?: string) =>
    apiClient.patch(`/tasks/${id}/status`, { status, note }),
  reassign: (id: string | number, assignedToId: number) => apiClient.patch(`/tasks/${id}/reassign`, { assignedToId }),
  addComment: (id: string | number, comment: string, attachment?: string) =>
    apiClient.post(`/tasks/${id}/comments`, { comment, attachment }),
  updateComment: (taskId: string | number, commentId: string | number, data: any) =>
    apiClient.patch(`/tasks/${taskId}/comments/${commentId}`, data),
  deleteComment: (taskId: string | number, commentId: string | number) =>
    apiClient.delete(`/tasks/${taskId}/comments/${commentId}`),
  cancel: (id: string | number) => apiClient.patch(`/tasks/${id}/cancel`, {}),
  delete: (id: string | number) => apiClient.delete(`/tasks/${id}`),
};

export const assetsApi = {
  list: (query?: Query) => apiClient.get('/assets', query),
  create: (data: any) => apiClient.post('/assets', data),
  get: (id: string | number) => apiClient.get(`/assets/${id}`),
  update: (id: string | number, data: any) => apiClient.patch(`/assets/${id}`, data),
  replace: (id: string | number, data: any) => apiClient.put(`/assets/${id}`, data),
  delete: (id: string | number) => apiClient.delete(`/assets/${id}`),
  assign: (id: string | number, data: any) => apiClient.post(`/assets/${id}/assign`, data),
  assignments: (id: string | number) => apiClient.get(`/assets/${id}/assignments`),
  returnAsset: (id: string | number, data: any) => apiClient.patch(`/assets/${id}/return`, data),
};

export const vehiclesApi = {
  list: (query?: Query) => apiClient.get('/vehicles', query),
  create: (data: any) => apiClient.post('/vehicles', data),
  get: (id: string | number) => apiClient.get(`/vehicles/${id}`),
  update: (id: string | number, data: any) => apiClient.patch(`/vehicles/${id}`, data),
  replace: (id: string | number, data: any) => apiClient.put(`/vehicles/${id}`, data),
  delete: (id: string | number) => apiClient.delete(`/vehicles/${id}`),
  currentHolder: (id: string | number) => apiClient.get(`/vehicles/${id}/current-holder`),
  handovers: (id: string | number) => apiClient.get(`/vehicles/${id}/handovers`),
  assignments: (id: string | number) => apiClient.get(`/vehicles/${id}/assignments`),
  checks: (id: string | number) => apiClient.get(`/vehicles/${id}/checks`),
  createCheck: (id: string | number, data: any) => apiClient.post(`/vehicles/${id}/checks`, data),
  statusLogs: (id: string | number) => apiClient.get(`/vehicles/${id}/status-logs`),
  createStatusLog: (id: string | number, data: any) => apiClient.post(`/vehicles/${id}/status-logs`, data),
  handover: (id: string | number, data: any) => apiClient.post(`/vehicles/${id}/handover`, data),
};

export const fuelApi = {
  list: (query?: Query) => apiClient.get('/fuel-logs', query),
  create: (data: any) => apiClient.post('/fuel-logs', data),
  get: (id: string | number) => apiClient.get(`/fuel-logs/${id}`),
  update: (id: string | number, data: any) => apiClient.patch(`/fuel-logs/${id}`, data),
  delete: (id: string | number) => apiClient.delete(`/fuel-logs/${id}`),
  approve: (id: string | number) => apiClient.patch(`/fuel-logs/${id}/approve`, {}),
  reject: (id: string | number, rejectionReason?: string) =>
    apiClient.patch(`/fuel-logs/${id}/reject`, { rejectionReason }),
};

export const supervisorDelegatesApi = {
  list: (query?: Query) => apiClient.get('/supervisor-delegates', query),
  create: (data: any) => apiClient.post('/supervisor-delegates', data),
  get: (id: string | number) => apiClient.get(`/supervisor-delegates/${id}`),
  update: (id: string | number, data: any) => apiClient.patch(`/supervisor-delegates/${id}`, data),
  delete: (id: string | number) => apiClient.delete(`/supervisor-delegates/${id}`),
  delegatesForSupervisor: (id: string | number) => apiClient.get(`/supervisor-delegates/supervisors/${id}/delegates`),
  supervisorsForDelegate: (id: string | number) => apiClient.get(`/supervisor-delegates/delegates/${id}/supervisors`),
};

export const trackingApi = {
  submitLocation: (data: any) => apiClient.post('/tracking/location', data),
  latest: (query?: Query) => apiClient.get('/tracking/latest', query),
  latestDelegates: (query?: Query) => apiClient.get('/tracking/delegates/latest', query),
  delegateLatest: (delegateId: string | number) => apiClient.get(`/tracking/delegates/${delegateId}/latest`),
  delegateHistory: (delegateId: string | number, query?: Query) =>
    apiClient.get(`/tracking/delegates/${delegateId}/history`, query),
  startRoute: (data: any) => apiClient.post('/tracking/routes/start', data),
  appendRoutePoints: (id: string | number, data: any) => apiClient.post(`/tracking/routes/${id}/points`, data),
  endRoute: (id: string | number, data: any) => apiClient.patch(`/tracking/routes/${id}/end`, data),
  routeHistory: (query?: Query) => apiClient.get('/tracking/routes/history', query),
};

export const chatApi = {
  getOrCreate: (data: any) => apiClient.post('/chat', data),
  conversations: (query?: Query) => apiClient.get('/chat/conversations', query),
  directMessages: (query?: Query) => apiClient.get('/chat/direct/messages', query),
  sendDirectMessage: (data: any) => apiClient.post('/chat/direct/messages', data),
  markDirectRead: (id: string | number) => apiClient.patch(`/chat/direct/messages/${id}/read`, {}),
  messages: (id: string | number, query?: Query) => apiClient.get(`/chat/${id}/messages`, query),
  sendMessage: (id: string | number, data: any) => apiClient.post(`/chat/${id}/messages`, data),
  markRead: (id: string | number) => apiClient.patch(`/chat/${id}/read`, {}),
};

export const notificationsApi = {
  list: (query?: Query) => apiClient.get('/notifications', query),
  markRead: (id: string | number) => apiClient.patch(`/notifications/${id}/read`, {}),
  markAsRead: (id: string | number) => apiClient.patch(`/notifications/${id}/read`, {}),
  markAllRead: () => apiClient.patch('/notifications/read-all', {}),
  markAllAsRead: () => apiClient.patch('/notifications/read-all', {}),
};

export const auditApi = {
  logs: (query?: Query) => apiClient.get('/audit/logs', query),
  list: (query?: Query) => apiClient.get('/audit/logs', query),
};
