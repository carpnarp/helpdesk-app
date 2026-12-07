const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '';

export interface User { id: number; email: string; name: string; role: string; }
export interface Comment { id: number; body: string; user_name: string; created_at: string; }
export interface Ticket {
  id: number; title: string; description: string; status: string; priority: string;
  created_by_name?: string; assigned_to_name?: string | null; created_at?: string;
  comments?: Comment[];
}

function token(): string { return localStorage.getItem('hd_token') || ''; }

async function req(path: string, opts: RequestInit = {}): Promise<any> {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...(opts.headers || {}),
    },
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(msg.error || 'Request failed');
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  login: (email: string, password: string) =>
    req('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (email: string, name: string, password: string) =>
    req('/api/auth/register', { method: 'POST', body: JSON.stringify({ email, name, password }) }),
  me: (): Promise<User> => req('/api/me'),
  tickets: (): Promise<Ticket[]> => req('/api/tickets'),
  ticket: (id: number): Promise<Ticket> => req(`/api/tickets/${id}`),
  createTicket: (t: { title: string; description: string; priority: string }) =>
    req('/api/tickets', { method: 'POST', body: JSON.stringify(t) }),
  updateTicket: (id: number, patch: Partial<Ticket>) =>
    req(`/api/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  addComment: (id: number, body: string) =>
    req(`/api/tickets/${id}/comments`, { method: 'POST', body: JSON.stringify({ body }) }),
};
