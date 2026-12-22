export const API_BASE = import.meta.env.VITE_ADMIN_API_URL || 'http://localhost:8070/api';
const KEY = 'admin_hub_session';

export interface Session { access_token: string; expires_at: string }

export const readSession = (): Session | null => {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  const session: Session = JSON.parse(raw);
  return new Date(session.expires_at) > new Date() ? session : null;
};
export const saveSession = (s: Session) => localStorage.setItem(KEY, JSON.stringify(s));
export const endSession = () => {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event('admin-signed-out'));
};

export async function api<T>(path: string, body?: unknown, method?: 'POST' | 'PATCH' | 'PUT' | 'DELETE'): Promise<T> {
  const session = readSession();
  let response: Response;
  try {
    response = await fetch(API_BASE + path, {
      method: method ?? (body ? 'POST' : 'GET'),
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('The admin API is not running. Start it with scripts/start_admin.sh.');
  }
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && session) endSession();
    throw new Error(typeof json.detail === 'string' ? json.detail : `Request failed (${response.status})`);
  }
  return json.data as T;
}
