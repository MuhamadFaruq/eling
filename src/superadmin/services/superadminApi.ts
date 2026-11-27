import { apiFetch } from '../../lib/apiClient';

const API_SUPERADMIN = '/api/superadmin';

export const superadminApi = {
  async getState() {
    const res = await apiFetch(`${API_SUPERADMIN}/state`);
    if (!res.ok) throw new Error('Failed to fetch superadmin state');
    return await res.json();
  },

  async saveCollection(key: string, data: unknown, expectedVersion?: number) {
    const res = await apiFetch(`${API_SUPERADMIN}/collections/${key}`, {
      method: 'PUT',
      body: JSON.stringify(
        expectedVersion !== undefined ? { data, expectedVersion } : { data }
      ),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const err: any = new Error(
        json?.message || `Failed to save superadmin collection ${key}`
      );
      err.status = res.status;
      throw err;
    }
    return json;
  },

  async getHealthMetrics() {
    const res = await apiFetch(`${API_SUPERADMIN}/health-metrics`);
    if (!res.ok) throw new Error('Failed to fetch system health metrics');
    return await res.json();
  },

  async getSecurityLogs() {
    const res = await apiFetch(`${API_SUPERADMIN}/security-logs`);
    if (!res.ok) throw new Error('Failed to fetch security logs');
    return await res.json();
  },
};
