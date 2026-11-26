const API_SUPERADMIN = '/api/superadmin';
const TOKEN_KEY = 'elingway_auth_token';

function getAuthHeaders(): HeadersInit {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export const superadminApi = {
  async getState() {
    const res = await fetch(`${API_SUPERADMIN}/state`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch superadmin state');
    return await res.json();
  },

  async saveCollection(key: string, data: unknown) {
    const res = await fetch(`${API_SUPERADMIN}/collections/${key}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ data }),
    });
    if (!res.ok) throw new Error(`Failed to save superadmin collection ${key}`);
    return await res.json();
  },

  async getHealthMetrics() {
    const res = await fetch(`${API_SUPERADMIN}/health-metrics`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch system health metrics');
    return await res.json();
  },
};
