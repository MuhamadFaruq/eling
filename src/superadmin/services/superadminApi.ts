import { apiFetch } from '../../lib/apiClient';

const API_SUPERADMIN = '/api/superadmin';

export const superadminApi = {
  async getState() {
    const res = await apiFetch(`${API_SUPERADMIN}/state`);
    if (!res.ok) throw new Error('Failed to fetch superadmin state');
    return await res.json();
  },

  async saveCollection(key: string, data: unknown) {
    const res = await apiFetch(`${API_SUPERADMIN}/collections/${key}`, {
      method: 'PUT',
      body: JSON.stringify({ data }),
    });
    if (!res.ok) throw new Error(`Failed to save superadmin collection ${key}`);
    return await res.json();
  },

  async getHealthMetrics() {
    const res = await apiFetch(`${API_SUPERADMIN}/health-metrics`);
    if (!res.ok) throw new Error('Failed to fetch system health metrics');
    return await res.json();
  },
};
