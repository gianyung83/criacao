import { getSession, clearSession } from './storage';

const baseUrl = import.meta.env.VITE_API_URL || 'http://127.0.0.1:3001';

export async function apiFetch(path, options = {}) {
  const session = getSession();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (session?.tenantId) {
    headers['x-tenant-id'] = session.tenantId;
  }
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers
  });

  if (response.status === 401) {
    clearSession();
  }

  const data = await response.json().catch(() => ({ ok: false, error: 'INVALID_JSON' }));
  if (!response.ok) {
    throw data;
  }
  return data;
}
