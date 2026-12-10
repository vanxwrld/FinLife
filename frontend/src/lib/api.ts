import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { API_BASE_URL } from '@/config/api';
import type { Group, InvitationPreview, Notice, Tx, UserProfile } from '@/types/finlife';

const SESSION_STORAGE_KEY = 'finlife-api-session';
const REQUEST_TIMEOUT_MS = 15000;

export type ApiSession = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number | null;
  user: {
    id: string;
    email: string;
  };
};

type ApiResponse<T> = ({ ok: true } & T) | { ok: false; error: string };

let memorySession: ApiSession | null = null;
let refreshInFlight: Promise<ApiSession | null> | null = null;
const sessionListeners = new Set<(session: ApiSession | null) => void>();

function isWebServer(): boolean {
  return Platform.OS === 'web' && typeof window === 'undefined';
}

function notifySessionListeners(session: ApiSession | null) {
  for (const listener of sessionListeners) {
    listener(session);
  }
}

export function subscribeApiSession(listener: (session: ApiSession | null) => void) {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

export async function loadStoredSession(): Promise<ApiSession | null> {
  if (isWebServer()) return null;
  try {
    const raw = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      memorySession = null;
      return null;
    }
    const parsed = JSON.parse(raw) as ApiSession;
    if (!parsed?.accessToken || !parsed?.user?.id) {
      memorySession = null;
      return null;
    }
    memorySession = parsed;
    return parsed;
  } catch {
    memorySession = null;
    return null;
  }
}

export async function saveStoredSession(session: ApiSession | null): Promise<void> {
  memorySession = session;
  notifySessionListeners(session);
  if (isWebServer()) return;
  try {
    if (session) {
      await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage write failure
  }
}

async function rawFetch<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string;
  } = {}
): Promise<{ status: number; data: ApiResponse<T> }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    : null;

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller?.signal,
    });

    const text = await res.text();
    let parsed: ApiResponse<T>;
    try {
      parsed = (text ? JSON.parse(text) : { ok: res.ok }) as ApiResponse<T>;
    } catch {
      parsed = {
        ok: false,
        error: res.ok ? 'Respons server tidak valid.' : `Server error (${res.status}).`,
      };
    }

    if (!res.ok && parsed.ok !== false) {
      return {
        status: res.status,
        data: { ok: false, error: `Permintaan gagal (${res.status}).` },
      };
    }

    return { status: res.status, data: parsed };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        status: 408,
        data: {
          ok: false,
          error: __DEV__
            ? `Permintaan timeout ke ${API_BASE_URL}. Pastikan backend aktif.`
            : 'Permintaan waktu habis (timeout). Periksa koneksi atau server backend.',
        },
      };
    }
    return {
      status: 0,
      data: {
        ok: false,
        error: __DEV__
          ? `Gagal terhubung ke server (${API_BASE_URL}). Pastikan backend aktif di port 3000 dan satu jaringan Wi-Fi.`
          : 'Gagal terhubung ke server. Periksa koneksi internetmu.',
      },
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

async function refreshSession(): Promise<ApiSession | null> {
  if (refreshInFlight) return refreshInFlight;

  const current = memorySession ?? (await loadStoredSession());
  if (!current?.refreshToken) {
    await saveStoredSession(null);
    return null;
  }

  refreshInFlight = (async () => {
    const { status, data } = await rawFetch<{
      session: { accessToken: string; refreshToken: string; expiresAt: number | null };
      user: { id: string; email: string };
    }>('/api/auth/refresh', {
      method: 'POST',
      body: { refreshToken: current.refreshToken },
    });

    if (status === 200 && data.ok && data.session && data.user) {
      const nextSession: ApiSession = {
        accessToken: data.session.accessToken,
        refreshToken: data.session.refreshToken,
        expiresAt: data.session.expiresAt ?? null,
        user: data.user,
      };
      await saveStoredSession(nextSession);
      return nextSession;
    }

    if (status === 401 || status === 400) {
      await saveStoredSession(null);
    }
    return null;
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    auth?: boolean;
  } = {}
): Promise<ApiResponse<T>> {
  const needsAuth = options.auth ?? true;
  let token = memorySession?.accessToken;

  if (needsAuth && !token) {
    const stored = await loadStoredSession();
    token = stored?.accessToken;
  }

  if (needsAuth && !token) {
    return { ok: false, error: 'Sesi belum aktif. Silakan masuk ulang.' };
  }

  const first = await rawFetch<T>(path, {
    method: options.method,
    body: options.body,
    token: needsAuth ? token : undefined,
  });

  if (needsAuth && first.status === 401) {
    const refreshed = await refreshSession();
    if (!refreshed?.accessToken) {
      return first.data;
    }
    const retry = await rawFetch<T>(path, {
      method: options.method,
      body: options.body,
      token: refreshed.accessToken,
    });
    return retry.data;
  }

  return first.data;
}

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<{
      session: { accessToken: string; refreshToken: string; expiresAt: number | null };
      user: { id: string; email: string };
      profile: UserProfile;
    }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    }),

  signup: (payload: { name: string; username: string; email: string; password: string }) =>
    apiRequest<{
      needsConfirmation: boolean;
      session: { accessToken: string; refreshToken: string; expiresAt: number | null } | null;
      user: { id: string; email: string } | null;
      profile: UserProfile | null;
    }>('/api/auth/signup', {
      method: 'POST',
      body: payload,
      auth: false,
    }),

  forgotPassword: (email: string) =>
    apiRequest<Record<string, never>>('/api/auth/forgot-password', {
      method: 'POST',
      body: { email },
      auth: false,
    }),

  resetPassword: (payload: { email: string; otp: string; password: string; confirm: string }) =>
    apiRequest<Record<string, never>>('/api/auth/reset-password', {
      method: 'POST',
      body: payload,
      auth: false,
    }),

  logout: () =>
    apiRequest<Record<string, never>>('/api/auth/logout', {
      method: 'POST',
      auth: false,
    }),

  updateProfile: (payload: { name: string; username: string }) =>
    apiRequest<{ profile: UserProfile }>('/api/auth/profile', {
      method: 'PATCH',
      body: payload,
    }),

  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    apiRequest<Record<string, never>>('/api/auth/change-password', {
      method: 'POST',
      body: payload,
    }),
};

export const dataApi = {
  getBootstrap: () =>
    apiRequest<{
      profile: UserProfile;
      groups: Group[];
      tx: Tx[];
      notices: Notice[];
    }>('/api/data'),
};

export const groupsApi = {
  create: (name: string, description: string) =>
    apiRequest<{ group: Group }>('/api/groups', {
      method: 'POST',
      body: { name, description },
    }),

  update: (groupId: string, name: string, description: string) =>
    apiRequest<{
      group: { id: string; name: string; description: string; inviteCode: string };
    }>(`/api/groups/${encodeURIComponent(groupId)}`, {
      method: 'PATCH',
      body: { name, description },
    }),

  remove: (groupId: string) =>
    apiRequest<{ groupId: string }>(`/api/groups/${encodeURIComponent(groupId)}`, {
      method: 'DELETE',
    }),

  removeMember: (groupId: string, memberId: string) =>
    apiRequest<{ groupId: string; memberId: string }>(
      `/api/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(memberId)}`,
      { method: 'DELETE' }
    ),

  previewInvitation: (payload: { code?: string; groupId?: string }) =>
    apiRequest<{ preview: InvitationPreview }>('/api/groups/invitations/preview', {
      method: 'POST',
      body: payload,
    }),

  acceptInvitation: (groupId: string, noticeId?: string) =>
    apiRequest<{ groupId: string }>(`/api/groups/${encodeURIComponent(groupId)}/invitations/accept`, {
      method: 'POST',
      body: { noticeId: noticeId ?? null },
    }),

  searchInviteUsers: (groupId: string, query: string) =>
    apiRequest<{ users: UserProfile[] }>(
      `/api/groups/${encodeURIComponent(groupId)}/invite-candidates?q=${encodeURIComponent(query)}`
    ),

  inviteUser: (groupId: string, targetUserId: string) =>
    apiRequest<{ noticeId: string }>(`/api/groups/${encodeURIComponent(groupId)}/invite`, {
      method: 'POST',
      body: { targetUserId },
    }),
};

export const transactionsApi = {
  create: (payload: Tx & { splitById?: Record<string, number> }) =>
    apiRequest<{ id: string }>('/api/transactions', {
      method: 'POST',
      body: payload,
    }),

  update: (id: string, payload: Tx & { splitById?: Record<string, number> }) =>
    apiRequest<{ id: string }>(`/api/transactions/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    }),

  remove: (id: string, kind: 'Setoran' | 'Pengeluaran') =>
    apiRequest<{ id: string }>(
      `/api/transactions/${encodeURIComponent(id)}?kind=${encodeURIComponent(kind)}`,
      {
        method: 'DELETE',
      }
    ),
};

export const notificationsApi = {
  markRead: (noticeId: string) =>
    apiRequest<Record<string, never>>(`/api/notifications/${encodeURIComponent(noticeId)}/read`, {
      method: 'PATCH',
    }),

  sendReminder: (payload: {
    groupId: string;
    groupName: string;
    targetUserId: string;
    memberName: string;
    dueAmount: number;
  }) =>
    apiRequest<Record<string, never>>('/api/notifications/remind', {
      method: 'POST',
      body: payload,
    }),

  registerPushToken: (pushToken: string) =>
    apiRequest<Record<string, never>>('/api/notifications/push-token', {
      method: 'POST',
      body: { pushToken },
    }),

  unregisterPushToken: () =>
    apiRequest<Record<string, never>>('/api/notifications/push-token', {
      method: 'DELETE',
    }),
};
