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

  async getUnits(courseId?: number) {
    const query = courseId ? `?courseId=${courseId}` : '';
    const res = await apiFetch(`${API_SUPERADMIN}/units${query}`);
    if (!res.ok) throw new Error('Failed to fetch units');
    return await res.json();
  },

  async createUnit(payload: {
    courseId: number;
    unitNumber?: number;
    title: string;
    learningObjectives?: string;
    skillFocus?: string;
  }) {
    const res = await apiFetch(`${API_SUPERADMIN}/units`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create unit');
    return await res.json();
  },

  async deleteUnit(id: string) {
    const res = await apiFetch(`${API_SUPERADMIN}/units/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete unit');
    return await res.json();
  },

  async getStudentPrograms() {
    const res = await apiFetch(`${API_SUPERADMIN}/student-programs`);
    if (!res.ok) throw new Error('Failed to fetch student programs');
    return await res.json();
  },

  async assignStudentProgram(payload: {
    studentEmail: string;
    studentName?: string;
    programCode: string;
    programName?: string;
  }) {
    const res = await apiFetch(`${API_SUPERADMIN}/student-programs`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to assign program to student');
    return await res.json();
  },

  async removeStudentProgram(id: string) {
    const res = await apiFetch(`${API_SUPERADMIN}/student-programs/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to remove student program assignment');
    return await res.json();
  },

  async getProposals() {
    const res = await apiFetch(`${API_SUPERADMIN}/proposals`);
    if (!res.ok) throw new Error('Failed to fetch teacher proposals');
    return await res.json();
  },

  async reviewProposal(id: string, payload: { status: 'Approved' | 'Rejected'; reviewNote?: string }) {
    const res = await apiFetch(`${API_SUPERADMIN}/proposals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to review teacher proposal');
    return await res.json();
  },
};
