/**
 * Elingways Enterprise Admin API Client
 * Uses apiFetch for automatic JWT Bearer attachment & seamless refresh-token retry.
 */
import { apiFetch, getAuthHeaders, REFRESH_TOKEN_KEY, TOKEN_KEY } from '../../lib/apiClient';

const API_ROOT = '/api';
const API_ADMIN = '/api/admin';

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
    const res = await apiFetch(`${API_ROOT}/auth/me`);
    return await res.json();
  },

  async getCatalogCategories() {
    const res = await apiFetch(`${API_ROOT}/catalog/categories`);
    return await res.json();
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const res = await apiFetch(`${API_ROOT}/auth/change-password`, {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to update password');
    }
    if (json.data?.token) {
      this.setToken(json.data.token);
    }
    if (json.data?.refreshToken) {
      this.setRefreshToken(json.data.refreshToken);
    }
    return json;
  },

  async forgotPassword(email: string) {
    const res = await fetch(`${API_ROOT}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to request password reset');
    }
    return json;
  },

  async resetPassword(token: string, newPassword: string) {
    const res = await fetch(`${API_ROOT}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to reset password');
    }
    return json;
  },

  async logout() {
    const headers = getAuthHeaders();
    const refreshToken = this.getRefreshToken();
    this.clearToken();
    try {
      await fetch(`${API_ROOT}/auth/logout`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Ignored
    }
  },

  // --- 1. OVERVIEW & PROGRAMS ---
  async getOverview() {
    const res = await apiFetch(`${API_ADMIN}/overview`);
    if (!res.ok) throw new Error('Failed to fetch admin overview');
    return await res.json();
  },

  async getPrograms() {
    const res = await apiFetch(`${API_ADMIN}/programs`);
    if (!res.ok) throw new Error('Failed to fetch programs');
    return await res.json();
  },

  async createProgram(data: any) {
    const res = await apiFetch(`${API_ADMIN}/programs`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // --- 2. COURSES ---
  async getCourses() {
    const res = await apiFetch(`${API_ADMIN}/courses`);
    if (!res.ok) throw new Error('Failed to fetch courses');
    return await res.json();
  },

  async createCourse(data: any) {
    const res = await apiFetch(`${API_ADMIN}/courses`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async updateCourseStatus(id: string, status: string) {
    const res = await apiFetch(`${API_ADMIN}/courses/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return await res.json();
  },

  async deleteCourse(id: string) {
    const res = await apiFetch(`${API_ADMIN}/courses/${id}`, {
      method: 'DELETE',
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
    const res = await apiFetch(`${API_ADMIN}/learners${query ? `?${query}` : ''}`);
    if (!res.ok) throw new Error('Failed to fetch learners');
    return await res.json();
  },

  async createLearner(data: any) {
    const res = await apiFetch(`${API_ADMIN}/learners`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async updateLearner(id: string, data: any) {
    const res = await apiFetch(`${API_ADMIN}/learners/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async deleteLearner(id: string) {
    const res = await apiFetch(`${API_ADMIN}/learners/${id}`, {
      method: 'DELETE',
    });
    return await res.json();
  },

  async bulkAssignLearners(learnerIds: string[], targetClass: string) {
    const res = await apiFetch(`${API_ADMIN}/learners/bulk-assign`, {
      method: 'POST',
      body: JSON.stringify({ learnerIds, targetClass }),
    });
    return await res.json();
  },

  async downloadLearnersCsv() {
    const res = await apiFetch(`${API_ADMIN}/learners/export/csv`);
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
    const res = await apiFetch(`${API_ADMIN}/tutors`);
    if (!res.ok) throw new Error('Failed to fetch tutors');
    return await res.json();
  },

  async createTutor(data: any) {
    const res = await apiFetch(`${API_ADMIN}/tutors`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async updateTutorStatus(id: string, status: string) {
    const res = await apiFetch(`${API_ADMIN}/tutors/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return await res.json();
  },

  async deleteTutor(id: string) {
    const res = await apiFetch(`${API_ADMIN}/tutors/${id}`, {
      method: 'DELETE',
    });
    return await res.json();
  },

  async assignTutorToClass(id: string, payload: { classId?: string; className?: string; note?: string }) {
    const res = await apiFetch(`${API_ADMIN}/tutors/${id}/assign-class`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return await res.json();
  },

  // --- 5. CLASSES & SCHEDULING ---
  async getClasses() {
    const res = await apiFetch(`${API_ADMIN}/classes`);
    if (!res.ok) throw new Error('Failed to fetch classes');
    return await res.json();
  },

  async getClassSchedulingOptions() {
    const res = await apiFetch(`${API_ADMIN}/classes/options`);
    if (!res.ok) throw new Error('Failed to fetch class scheduling options');
    return await res.json();
  },

  async createClass(data: any) {
    const res = await apiFetch(`${API_ADMIN}/classes`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async updateClass(id: string, data: any) {
    const res = await apiFetch(`${API_ADMIN}/classes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async updateClassStatus(id: string, status: string) {
    const res = await apiFetch(`${API_ADMIN}/classes/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return await res.json();
  },

  async deleteClass(id: string) {
    const res = await apiFetch(`${API_ADMIN}/classes/${id}`, {
      method: 'DELETE',
    });
    return await res.json();
  },

  async getRecurringRules() {
    const res = await apiFetch(`${API_ADMIN}/classes/recurring`);
    if (!res.ok) throw new Error('Failed to fetch recurring rules');
    return await res.json();
  },

  async createRecurringRule(data: {
    className: string;
    program: string;
    tutor: string;
    pattern: string;
    timeRange: string;
  }) {
    const res = await apiFetch(`${API_ADMIN}/classes/recurring`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async toggleRecurringRule(id: string) {
    const res = await apiFetch(`${API_ADMIN}/classes/recurring/${id}/toggle`, {
      method: 'PATCH',
    });
    return await res.json();
  },

  // --- 6. ASSESSMENTS ---
  async getAssessments() {
    const res = await apiFetch(`${API_ADMIN}/assessments`);
    if (!res.ok) throw new Error('Failed to fetch assessments');
    return await res.json();
  },

  async createAssessment(data: any) {
    const res = await apiFetch(`${API_ADMIN}/assessments`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async updateAssessmentStatus(id: string, status: string, dueDate?: string) {
    const res = await apiFetch(`${API_ADMIN}/assessments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...(dueDate ? { dueDate } : {}) }),
    });
    return await res.json();
  },

  async deleteAssessment(id: string) {
    const res = await apiFetch(`${API_ADMIN}/assessments/${id}`, {
      method: 'DELETE',
    });
    return await res.json();
  },

  // --- 7. MASTERFEEDBACK ---
  async getFeedbacks() {
    const res = await apiFetch(`${API_ADMIN}/feedbacks`);
    if (!res.ok) throw new Error('Failed to fetch feedbacks');
    return await res.json();
  },

  async createFeedback(data: any) {
    const res = await apiFetch(`${API_ADMIN}/feedbacks`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async updateFeedback(id: string, data: any) {
    const res = await apiFetch(`${API_ADMIN}/feedbacks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async deleteFeedback(id: string) {
    const res = await apiFetch(`${API_ADMIN}/feedbacks/${id}`, {
      method: 'DELETE',
    });
    return await res.json();
  },

  // --- 8. SMF MONITORING ---
  async getSmf() {
    const res = await apiFetch(`${API_ADMIN}/smf`);
    if (!res.ok) throw new Error('Failed to fetch SMF monitoring');
    return await res.json();
  },

  async getSmfLive() {
    const res = await apiFetch(`${API_ADMIN}/smf/live`);
    if (!res.ok) throw new Error('Failed to fetch live SMF analytics');
    return await res.json();
  },

  async createSmfIntervention(data: { title: string; targetGroup: string; phase: string }) {
    const res = await apiFetch(`${API_ADMIN}/smf/interventions`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // --- 9. REPORTS & ANALYTICS ---
  async getGradeReports() {
    const res = await apiFetch(`${API_ADMIN}/grade-reports`);
    if (!res.ok) throw new Error('Failed to fetch grade report');
    return await res.json();
  },

  async getAnalyticsSummary() {
    const res = await apiFetch(`${API_ADMIN}/analytics-summary`);
    if (!res.ok) throw new Error('Failed to fetch analytics summary');
    return await res.json();
  },

  async getReportDownloads() {
    const res = await apiFetch(`${API_ADMIN}/report-downloads`);
    if (!res.ok) throw new Error('Failed to fetch report history');
    return await res.json();
  },

  async logReportDownload(payload: { title: string; format: 'PDF' | 'CSV' | 'XLSX' }) {
    const res = await apiFetch(`${API_ADMIN}/report-downloads`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to record report download');
    return await res.json();
  },

  async downloadGradeReportCsv() {
    const res = await apiFetch(`${API_ADMIN}/grade-reports/export`);
    if (!res.ok) throw new Error('Failed to download grade report');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student-grade-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },

  async getAcademicCalendar() {
    const res = await apiFetch(`${API_ADMIN}/academic-calendar`);
    if (!res.ok) throw new Error('Failed to fetch academic calendar');
    return await res.json();
  },

  async createAcademicEvent(payload: {
    title: string;
    eventType: 'term_start' | 'term_end' | 'holiday' | 'academic';
    startDate: string;
    endDate?: string;
    notes?: string;
  }) {
    const res = await apiFetch(`${API_ADMIN}/academic-calendar`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to save academic calendar event');
    return await res.json();
  },

  async deleteAcademicEvent(id: string) {
    const res = await apiFetch(`${API_ADMIN}/academic-calendar/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete academic calendar event');
    return await res.json();
  },

  async getZoomSchedules() {
    const res = await apiFetch(`${API_ADMIN}/zoom-schedules`);
    if (!res.ok) throw new Error('Failed to fetch Zoom schedules');
    return await res.json();
  },

  async createZoomSchedule(payload: {
    title: string;
    classCode?: string;
    hostName: string;
    meetingUrl: string;
    startAt: string;
    durationMinutes: number;
    notes?: string;
  }) {
    const res = await apiFetch(`${API_ADMIN}/zoom-schedules`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to save Zoom schedule');
    return await res.json();
  },

  async deleteZoomSchedule(id: string) {
    const res = await apiFetch(`${API_ADMIN}/zoom-schedules/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete Zoom schedule');
    return await res.json();
  },

  async getReports() {
    const res = await apiFetch(`${API_ADMIN}/reports`);
    if (!res.ok) throw new Error('Failed to fetch reports');
    return await res.json();
  },

  // --- 10. ANNOUNCEMENTS ---
  async getAnnouncements() {
    const res = await apiFetch(`${API_ADMIN}/announcements`);
    if (!res.ok) throw new Error('Failed to fetch announcements');
    return await res.json();
  },

  async createAnnouncement(data: any) {
    const res = await apiFetch(`${API_ADMIN}/announcements`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async updateAnnouncementStatus(id: string, status: string) {
    const res = await apiFetch(`${API_ADMIN}/announcements/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return await res.json();
  },

  async deleteAnnouncement(id: string) {
    const res = await apiFetch(`${API_ADMIN}/announcements/${id}`, {
      method: 'DELETE',
    });
    return await res.json();
  },

  // --- 11. SETTINGS ---
  async getSettings() {
    const res = await apiFetch(`${API_ADMIN}/settings`);
    if (!res.ok) throw new Error('Failed to fetch settings');
    return await res.json();
  },

  async updateSettings(data: any) {
    const res = await apiFetch(`${API_ADMIN}/settings`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  async getAdminUsers() {
    const res = await apiFetch(`${API_ADMIN}/users`);
    if (!res.ok) throw new Error('Failed to fetch admin users');
    return await res.json();
  },

  async inviteAdminUser(data: { name: string; email: string; role: string; password: string }) {
    const res = await apiFetch(`${API_ADMIN}/users`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // --- 12. AUDIT LOGS ---
  async getAuditLogs() {
    const res = await apiFetch(`${API_ADMIN}/audit-logs`);
    if (!res.ok) throw new Error('Failed to fetch audit logs');
    return await res.json();
  },

  // --- 13. HELP & SUPPORT ---
  async getSupport() {
    const res = await apiFetch(`${API_ADMIN}/support`);
    if (!res.ok) throw new Error('Failed to fetch support data');
    return await res.json();
  },

  async createSupportTicket(data: any) {
    const res = await apiFetch(`${API_ADMIN}/support/tickets`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // --- 14. PAYMENT STATUS & BATCH / CLASS ENROLLMENT ---
  async getPayments() {
    const res = await apiFetch(`${API_ADMIN}/payments`);
    if (!res.ok) throw new Error('Failed to fetch payments');
    return await res.json();
  },

  async submitPayment(payload: {
    programCode: string;
    className: string;
    institutionName?: string;
    studentCount: number;
    studentName?: string;
    studentEmail?: string;
    paymentMethod?: string;
    paymentProofNote?: string;
    proofFileId?: string;
  }) {
    const res = await apiFetch(`${API_ADMIN}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to submit payment');
    return await res.json();
  },

  async updatePaymentProof(
    id: string,
    payload: {
      className?: string;
      institutionName?: string;
      paymentMethod?: string;
      paymentProofNote?: string;
      proofFileId?: string;
    }
  ) {
    const res = await apiFetch(`${API_ADMIN}/payments/${encodeURIComponent(id)}/proof`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to update payment proof');
    return await res.json();
  },

  async bulkImportLearners(payload: {
    batchClassName?: string;
    rows: Array<{
      name: string;
      email: string;
      program: string;
      classCode: string;
      status?: string;
      batchClassName?: string;
    }>;
  }) {
    const res = await apiFetch(`${API_ADMIN}/learners/bulk-import`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to import learners');
    return await res.json();
  },

  async resetLearnerPassword(payload: { email: string; name?: string; newPassword?: string }) {
    const res = await apiFetch(`${API_ADMIN}/learners/reset-password`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to reset learner password');
    return await res.json();
  },

  // --- 16. INSTITUTION CLASS NAMES CRUD ---
  async getInstitutionClasses() {
    const res = await apiFetch(`${API_ADMIN}/institution-classes`);
    if (!res.ok) throw new Error('Failed to load institution classes');
    return await res.json();
  },

  async createInstitutionClass(payload: { name: string; program?: string; description?: string }) {
    const res = await apiFetch(`${API_ADMIN}/institution-classes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create institution class');
    return await res.json();
  },

  async updateInstitutionClass(id: string, payload: { name: string; program?: string; description?: string }) {
    const res = await apiFetch(`${API_ADMIN}/institution-classes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to update institution class');
    return await res.json();
  },

  async deleteInstitutionClass(id: string) {
    const res = await apiFetch(`${API_ADMIN}/institution-classes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete institution class');
    return await res.json();
  },
};
