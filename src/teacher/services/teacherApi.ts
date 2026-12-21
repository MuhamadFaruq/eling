import { apiFetch } from '../../lib/apiClient';

const API_TEACHER = '/api/teacher';

export const teacherApi = {
  async getDashboard() {
    const res = await apiFetch(`${API_TEACHER}/dashboard`);
    if (!res.ok) throw new Error('Failed to fetch teacher dashboard');
    return await res.json();
  },

  async getClasses() {
    const res = await apiFetch(`${API_TEACHER}/classes`);
    if (!res.ok) throw new Error('Failed to fetch teacher classes');
    return await res.json();
  },

  async updateClassProgress(id: string, syllabusProgress: number) {
    const res = await apiFetch(`${API_TEACHER}/classes/${id}/progress`, {
      method: 'PATCH',
      body: JSON.stringify({ syllabusProgress }),
    });
    if (!res.ok) throw new Error('Failed to update class progress');
    return await res.json();
  },

  async getSchedules() {
    const res = await apiFetch(`${API_TEACHER}/schedules`);
    if (!res.ok) throw new Error('Failed to fetch teaching schedules');
    return await res.json();
  },

  async getSubmissions(params?: { page?: number; limit?: number; status?: string; classCode?: string; search?: string }) {
    const query = params
      ? new URLSearchParams(
          Object.entries(params)
            .filter(([, v]) => v !== undefined && v !== '')
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';
    const res = await apiFetch(`${API_TEACHER}/submissions${query ? `?${query}` : ''}`);
    if (!res.ok) throw new Error('Failed to fetch student submissions');
    return await res.json();
  },

  async getRubrics() {
    const res = await apiFetch(`${API_TEACHER}/rubrics`);
    if (!res.ok) throw new Error('Failed to fetch rubrics');
    return await res.json();
  },

  async gradeSubmission(
    id: string,
    payload: {
      score: number;
      notes?: string;
      status?: 'Graded' | 'Needs Revision' | 'Pending';
      rubricId?: number | null;
      rubricScores?: Record<string, number> | null;
    }
  ) {
    const res = await apiFetch(`${API_TEACHER}/submissions/${id}/grade`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to save grade');
    return await res.json();
  },

  async getFeedbacks() {
    const res = await apiFetch(`${API_TEACHER}/feedbacks`);
    if (!res.ok) throw new Error('Failed to fetch teacher feedbacks');
    return await res.json();
  },

  async createFeedback(payload: {
    studentName: string;
    studentEmail?: string;
    studentAvatar?: string;
    classCode: string;
    category: string;
    text: string;
  }) {
    const res = await apiFetch(`${API_TEACHER}/feedbacks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to send MasterFeedback');
    return await res.json();
  },

  async getStudents(params?: { page?: number; limit?: number; classCode?: string; search?: string }) {
    const query = params
      ? new URLSearchParams(
          Object.entries(params)
            .filter(([, v]) => v !== undefined && v !== '')
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';
    const res = await apiFetch(`${API_TEACHER}/students${query ? `?${query}` : ''}`);
    if (!res.ok) throw new Error('Failed to fetch student roster');
    return await res.json();
  },

  async getMaterials() {
    const res = await apiFetch(`${API_TEACHER}/materials`);
    if (!res.ok) throw new Error('Failed to fetch teaching materials');
    return await res.json();
  },

  async createMaterial(payload: {
    title: string;
    classCode: string;
    program?: string;
    type?: string;
    size?: string;
    iconType?: 'pdf' | 'audio' | 'worksheet' | 'rubric';
    fileId?: string;
  }) {
    const res = await apiFetch(`${API_TEACHER}/materials`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to upload material');
    return await res.json();
  },

  async trackDownload(id: string) {
    const res = await apiFetch(`${API_TEACHER}/materials/${id}/download`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to track material download');
    return await res.json();
  },

  async getProposals() {
    const res = await apiFetch(`${API_TEACHER}/proposals`);
    if (!res.ok) throw new Error('Failed to fetch proposals');
    return await res.json();
  },

  async createProposal(payload: {
    title: string;
    proposalType: 'Material' | 'Course Change' | 'Assessment';
    programCode: string;
    description: string;
  }) {
    const res = await apiFetch(`${API_TEACHER}/proposals`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to submit proposal');
    return await res.json();
  },

  async generateAiFeedbackDraft(submissionId: string) {
    const res = await apiFetch(`${API_TEACHER}/submissions/${submissionId}/ai-draft`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to generate AI feedback draft');
    return await res.json();
  },

  async getSkillProgress() {
    const res = await apiFetch(`${API_TEACHER}/skill-progress`);
    if (!res.ok) throw new Error('Failed to fetch student skill progress');
    return await res.json();
  },

  async getGroups() {
    const res = await apiFetch(`${API_TEACHER}/groups`);
    if (!res.ok) throw new Error('Failed to fetch student groups');
    return await res.json();
  },

  async createGroup(payload: {
    classCode: string;
    groupName: string;
    members: { name: string; email: string }[];
  }) {
    const res = await apiFetch(`${API_TEACHER}/groups`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create student group');
    return await res.json();
  },

  async deleteGroup(id: string) {
    const res = await apiFetch(`${API_TEACHER}/groups/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete student group');
    return await res.json();
  },

  async getAttendance(params?: { classCode?: string; sessionDate?: string }) {
    const query = params
      ? new URLSearchParams(
          Object.entries(params)
            .filter(([, v]) => v !== undefined && v !== '')
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';
    const res = await apiFetch(`${API_TEACHER}/attendance${query ? `?${query}` : ''}`);
    if (!res.ok) throw new Error('Failed to fetch attendance');
    return await res.json();
  },

  async saveAttendance(payload: {
    classCode: string;
    className: string;
    sessionDate: string;
    records: { studentEmail: string; studentName: string; status: 'Present' | 'Absent' | 'Late' | 'Excused'; notes?: string }[];
  }) {
    const res = await apiFetch(`${API_TEACHER}/attendance`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to save attendance');
    return await res.json();
  },

  async getDiscussions(classCode?: string) {
    const query = classCode ? `?classCode=${encodeURIComponent(classCode)}` : '';
    const res = await apiFetch(`${API_TEACHER}/discussions${query}`);
    if (!res.ok) throw new Error('Failed to fetch discussions');
    return await res.json();
  },

  async createDiscussion(payload: {
    program?: string;
    classCode?: string;
    unitTitle?: string;
    title?: string;
    content: string;
    parentId?: string | null;
  }) {
    const res = await apiFetch(`${API_TEACHER}/discussions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to post discussion');
    return await res.json();
  },

  async getAnnouncements() {
    const res = await apiFetch(`${API_TEACHER}/announcements`);
    if (!res.ok) throw new Error('Failed to fetch teacher announcements');
    return await res.json();
  },

  async getAnnouncementUnreadCount() {
    const res = await apiFetch(`${API_TEACHER}/announcements/unread-count`);
    if (!res.ok) throw new Error('Failed to fetch unread announcements count');
    return await res.json();
  },

  async createAnnouncement(payload: {
    title: string;
    content: string;
    targetClass: string;
    type?: string;
    status?: 'Published' | 'Scheduled' | 'Draft';
    publishDate?: string;
    publishTime?: string;
    isPinned?: boolean;
  }) {
    const res = await apiFetch(`${API_TEACHER}/announcements`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return await res.json();
  },

  async updateAnnouncement(
    id: string,
    payload: {
      title?: string;
      content?: string;
      targetClass?: string;
      type?: string;
      status?: 'Published' | 'Scheduled' | 'Draft' | 'Archived';
      publishDate?: string;
      publishTime?: string;
      isPinned?: boolean;
    }
  ) {
    const res = await apiFetch(`${API_TEACHER}/announcements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return await res.json();
  },

  async deleteAnnouncement(id: string) {
    const res = await apiFetch(`${API_TEACHER}/announcements/${id}`, {
      method: 'DELETE',
    });
    return await res.json();
  },

  async markAnnouncementRead(id: string) {
    const res = await apiFetch(`${API_TEACHER}/announcements/${id}/read`, {
      method: 'POST',
    });
    return await res.json();
  },

  async getBookings() {
    const res = await apiFetch(`${API_TEACHER}/bookings`);
    if (!res.ok) throw new Error('Failed to fetch 1-on-1 mentoring bookings');
    return await res.json();
  },

  async updateBookingStatus(
    id: string,
    status: 'Requested' | 'Confirmed' | 'Completed' | 'Cancelled'
  ) {
    const res = await apiFetch(`${API_TEACHER}/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to update booking status');
    return json;
  },
};
