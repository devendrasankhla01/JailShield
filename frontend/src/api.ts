import type {
  AlertItem,
  AuditLogItem,
  DashboardStats,
  PrivilegedNumber,
  Recording,
  RecordingDetail,
  User,
} from './types';

const TOKEN_KEY = 'jailshield_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Request failed');
  }
  return res.json();
}

export const api = {
  async login(username: string, password: string): Promise<{ access_token: string; user: User }> {
    const body = new URLSearchParams({ username, password });
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Login failed' }));
      throw new Error(err.detail || 'Login failed');
    }
    return res.json();
  },

  me: () => apiFetch<User>('/api/auth/me'),
  getStats: () => apiFetch<DashboardStats>('/api/dashboard/stats'),
  getAuditLogs: (limit = 30) => apiFetch<AuditLogItem[]>(`/api/dashboard/audit-logs?limit=${limit}`),

  listRecordings: (q?: string) =>
    apiFetch<Recording[]>(`/api/recordings${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  getRecording: (id: number) => apiFetch<RecordingDetail>(`/api/recordings/${id}`),
  uploadRecording: (formData: FormData) =>
    apiFetch<Recording>('/api/recordings', { method: 'POST', body: formData }),
  retryRecording: (id: number) =>
    apiFetch<Recording>(`/api/recordings/${id}/retry`, { method: 'POST' }),
  updateSegmentSpeaker: (recordingId: number, segmentId: number, speaker: string) =>
    apiFetch(`/api/recordings/${recordingId}/segments/${segmentId}`, {
      method: 'PATCH',
      body: JSON.stringify({ speaker }),
    }),

  listAlerts: (params?: { status?: string; priority?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.priority) qs.set('priority', params.priority);
    if (params?.category) qs.set('category', params.category);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<AlertItem[]>(`/api/alerts${suffix}`);
  },
  updateAlert: (
    id: number,
    payload: { status?: string; feedback?: string; officer_remarks?: string }
  ) =>
    apiFetch<AlertItem>(`/api/alerts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listUsers: () => apiFetch<User[]>('/api/admin/users'),
  createUser: (payload: {
    username: string;
    full_name: string;
    password: string;
    role: string;
    jail_name: string;
  }) => apiFetch<User>('/api/admin/users', { method: 'POST', body: JSON.stringify(payload) }),

  listPrivilegedNumbers: () => apiFetch<PrivilegedNumber[]>('/api/admin/privileged-numbers'),
  addPrivilegedNumber: (phone_number: string, label: string) =>
    apiFetch<PrivilegedNumber>('/api/admin/privileged-numbers', {
      method: 'POST',
      body: JSON.stringify({ phone_number, label }),
    }),
  deletePrivilegedNumber: (id: number) =>
    apiFetch(`/api/admin/privileged-numbers/${id}`, { method: 'DELETE' }),

  triggerSimulatedCall: (callId: string) =>
    apiFetch(`/api/live/${encodeURIComponent(callId)}/simulate`, { method: 'POST' }),
};
