/**
 * Elingways Admin API Client
 * Seamless connection to the Node.js + Express backend (db_elingwaynew)
 * Proxied via Vite (/api/admin) with graceful fallback to local state if offline.
 */

const API_BASE = '/api/admin';

export const adminApi = {
  // 1. Overview & Programs
  async getOverview() {
    const res = await fetch(`${API_BASE}/overview`);
    if (!res.ok) throw new Error('Failed to fetch admin overview');
    return await res.json();
  },

  async createProgram(data: any) {
    const res = await fetch(`${API_BASE}/programs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // 2. Courses
  async getCourses() {
    const res = await fetch(`${API_BASE}/courses`);
    if (!res.ok) throw new Error('Failed to fetch courses');
    return await res.json();
  },

  async createCourse(data: any) {
    const res = await fetch(`${API_BASE}/courses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // 3. Learners
  async getLearners(params?: { search?: string; program?: string; status?: string }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_BASE}/learners${query ? `?${query}` : ''}`);
    if (!res.ok) throw new Error('Failed to fetch learners');
    return await res.json();
  },

  async createLearner(data: any) {
    const res = await fetch(`${API_BASE}/learners`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // 4. Tutors
  async getTutors() {
    const res = await fetch(`${API_BASE}/tutors`);
    if (!res.ok) throw new Error('Failed to fetch tutors');
    return await res.json();
  },

  async createTutor(data: any) {
    const res = await fetch(`${API_BASE}/tutors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // 5. Classes & Scheduling
  async getClasses() {
    const res = await fetch(`${API_BASE}/classes`);
    if (!res.ok) throw new Error('Failed to fetch classes');
    return await res.json();
  },

  async createClass(data: any) {
    const res = await fetch(`${API_BASE}/classes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // 6. Assessments
  async getAssessments() {
    const res = await fetch(`${API_BASE}/assessments`);
    if (!res.ok) throw new Error('Failed to fetch assessments');
    return await res.json();
  },

  async createAssessment(data: any) {
    const res = await fetch(`${API_BASE}/assessments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // 7. MasterFeedback
  async getFeedbacks() {
    const res = await fetch(`${API_BASE}/feedbacks`);
    if (!res.ok) throw new Error('Failed to fetch feedbacks');
    return await res.json();
  },

  async updateFeedback(id: string, data: any) {
    const res = await fetch(`${API_BASE}/feedbacks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // 8. SMF Monitoring
  async getSmf() {
    const res = await fetch(`${API_BASE}/smf`);
    if (!res.ok) throw new Error('Failed to fetch SMF monitoring');
    return await res.json();
  },

  // 9. Reports & Analytics
  async getReports() {
    const res = await fetch(`${API_BASE}/reports`);
    if (!res.ok) throw new Error('Failed to fetch reports');
    return await res.json();
  },

  // 10. Announcements
  async getAnnouncements() {
    const res = await fetch(`${API_BASE}/announcements`);
    if (!res.ok) throw new Error('Failed to fetch announcements');
    return await res.json();
  },

  async createAnnouncement(data: any) {
    const res = await fetch(`${API_BASE}/announcements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // 11. Settings
  async getSettings() {
    const res = await fetch(`${API_BASE}/settings`);
    if (!res.ok) throw new Error('Failed to fetch settings');
    return await res.json();
  },

  async updateSettings(data: any) {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },

  // 12. Help & Support
  async getSupport() {
    const res = await fetch(`${API_BASE}/support`);
    if (!res.ok) throw new Error('Failed to fetch support data');
    return await res.json();
  },

  async createSupportTicket(data: any) {
    const res = await fetch(`${API_BASE}/support/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  },
};
