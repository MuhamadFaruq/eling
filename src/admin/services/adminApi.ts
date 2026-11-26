/**
 * Elingways Enterprise Admin API Client
 * Connects to the Node.js + Express backend (elingways)
 * Supports JWT authentication, query filtering, pagination, file export, and audit logging.
 */

const API_ROOT = '/api';
const API_ADMIN = '/api/admin';
const TOKEN_KEY = 'elingway_auth_token';
const REFRESH_TOKEN_KEY = 'elingway_refresh_token';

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

export const adminApi = {
  // --- AUTHENTICATION ---
  setToken(token: string) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TOKEN_KEY, token);
    }
  },

  setRefreshToken(refreshToken: string) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  },

  getToken(): string | null {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  },

  getRefreshToken(): string | null {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(REFRESH_TOKEN_KEY) : null;
  },

  clearToken() {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  },

  async login(email: string, pass: string) {
    const res = await fetch(`${API_ROOT}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass }),
    });
    const json = await res.json();
    if (json.success && json.data?.token) {
      this.setToken(json.data.token);
      if (json.data?.refreshToken) {
        this.setRefreshToken(json.data.refreshToken);
      }
    }
    return json;
  },

  async refreshSession() {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return null;
    const res = await fetch(`${API_ROOT}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    const json = await res.json();
    if (json.success && json.data?.token) {
      this.setToken(json.data.token);
    }
    return json;
  },

  async getMe() {
    const res = await fetch(`${API_ROOT}/auth/me`, {
      headers: getAuthHeaders(),
    });
    return await res.json();
  },

  async logout() {
    this.clearToken();
    try {
      await fetch(`${API_ROOT}/auth/logout`, { method: 'POST', headers: getAuthHeaders() });
    } catch {
      // Ignored
    }
  },

  // --- 1. OVERVIEW & PROGRAMS ---
  async getOverview() {
    const res = await fetch(`${API_ADMIN}/overview`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch admin overview');
    return await res.json();
  },

  async getPrograms() {
    const res = await fetch(`${API_ADMIN}/programs`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch programs');
    return await res.json();
  },

  async createProgram(data: any) {
    const res = await fetch(`${API_ADMIN}/programs`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // --- 2. COURSES ---
  async getCourses() {
    const res = await fetch(`${API_ADMIN}/courses`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch courses');
    return await res.json();
  },

  async createCourse(data: any) {
    const res = await fetch(`${API_ADMIN}/courses`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // --- 3. LEARNERS ---
  async getLearners(params?: { page?: number; limit?: number; search?: string; program?: string; status?: string; sortBy?: string; sortOrder?: string }) {
    const cleanParams: Record<string, string> = {};
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          cleanParams[k] = String(v);
        }
      });
    }
    const query = new URLSearchParams(cleanParams).toString();
    const res = await fetch(`${API_ADMIN}/learners${query ? `?${query}` : ''}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch learners');
    return await res.json();
  },

  async createLearner(data: any) {
    const res = await fetch(`${API_ADMIN}/learners`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async updateLearner(id: string, data: any) {
    const res = await fetch(`${API_ADMIN}/learners/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async deleteLearner(id: string) {
    const res = await fetch(`${API_ADMIN}/learners/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return await res.json();
  },

  async bulkAssignLearners(learnerIds: string[], targetClass: string) {
    const res = await fetch(`${API_ADMIN}/learners/bulk-assign`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ learnerIds, targetClass }),
    });
    return await res.json();
  },

  async downloadLearnersCsv() {
    const res = await fetch(`${API_ADMIN}/learners/export/csv`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to download CSV');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learners-export-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },

  // --- 4. TUTORS ---
  async getTutors() {
    const res = await fetch(`${API_ADMIN}/tutors`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch tutors');
    return await res.json();
  },

  async createTutor(data: any) {
    const res = await fetch(`${API_ADMIN}/tutors`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // --- 5. CLASSES & SCHEDULING ---
  async getClasses() {
    const res = await fetch(`${API_ADMIN}/classes`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch classes');
    return await res.json();
  },

  async createClass(data: any) {
    const res = await fetch(`${API_ADMIN}/classes`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async deleteClass(id: string) {
    const res = await fetch(`${API_ADMIN}/classes/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return await res.json();
  },

  // --- 6. ASSESSMENTS ---
  async getAssessments() {
    const res = await fetch(`${API_ADMIN}/assessments`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch assessments');
    return await res.json();
  },

  async createAssessment(data: any) {
    const res = await fetch(`${API_ADMIN}/assessments`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // --- 7. MASTERFEEDBACK ---
  async getFeedbacks() {
    const res = await fetch(`${API_ADMIN}/feedbacks`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch feedbacks');
    return await res.json();
  },

  async createFeedback(data: any) {
    const res = await fetch(`${API_ADMIN}/feedbacks`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async updateFeedback(id: string, data: any) {
    const res = await fetch(`${API_ADMIN}/feedbacks/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // --- 8. SMF MONITORING ---
  async getSmf() {
    const res = await fetch(`${API_ADMIN}/smf`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch SMF monitoring');
    return await res.json();
  },

  // --- 9. REPORTS & ANALYTICS ---
  async getReports() {
    const res = await fetch(`${API_ADMIN}/reports`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch reports');
    return await res.json();
  },

  // --- 10. ANNOUNCEMENTS ---
  async getAnnouncements() {
    const res = await fetch(`${API_ADMIN}/announcements`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch announcements');
    return await res.json();
  },

  async createAnnouncement(data: any) {
    const res = await fetch(`${API_ADMIN}/announcements`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async deleteAnnouncement(id: string) {
    const res = await fetch(`${API_ADMIN}/announcements/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return await res.json();
  },

  // --- 11. SETTINGS ---
  async getSettings() {
    const res = await fetch(`${API_ADMIN}/settings`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch settings');
    return await res.json();
  },

  async updateSettings(data: any) {
    const res = await fetch(`${API_ADMIN}/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // --- 12. AUDIT LOGS ---
  async getAuditLogs() {
    const res = await fetch(`${API_ADMIN}/audit-logs`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch audit logs');
    return await res.json();
  },

  // --- 13. HELP & SUPPORT ---
  async getSupport() {
    const res = await fetch(`${API_ADMIN}/support`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch support data');
    return await res.json();
  },

  async createSupportTicket(data: any) {
    const res = await fetch(`${API_ADMIN}/support/tickets`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return await res.json();
  },
};
