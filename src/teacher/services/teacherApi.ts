const API_TEACHER = '/api/teacher';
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

export const teacherApi = {
  async getDashboard() {
    const res = await fetch(`${API_TEACHER}/dashboard`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch teacher dashboard');
    return await res.json();
  },

  async getClasses() {
    const res = await fetch(`${API_TEACHER}/classes`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch teacher classes');
    return await res.json();
  },

  async updateClassProgress(id: string, syllabusProgress: number) {
    const res = await fetch(`${API_TEACHER}/classes/${id}/progress`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ syllabusProgress }),
    });
    if (!res.ok) throw new Error('Failed to update class progress');
    return await res.json();
  },

  async getSchedules() {
    const res = await fetch(`${API_TEACHER}/schedules`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch teaching schedules');
    return await res.json();
  },

  async getSubmissions() {
    const res = await fetch(`${API_TEACHER}/submissions`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch student submissions');
    return await res.json();
  },

  async gradeSubmission(
    id: string,
    payload: { score: number; notes?: string; status?: 'Graded' | 'Needs Revision' | 'Pending' }
  ) {
    const res = await fetch(`${API_TEACHER}/submissions/${id}/grade`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to save grade');
    return await res.json();
  },

  async getFeedbacks() {
    const res = await fetch(`${API_TEACHER}/feedbacks`, { headers: getAuthHeaders() });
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
    const res = await fetch(`${API_TEACHER}/feedbacks`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to send MasterFeedback');
    return await res.json();
  },

  async getStudents() {
    const res = await fetch(`${API_TEACHER}/students`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch student roster');
    return await res.json();
  },

  async getMaterials() {
    const res = await fetch(`${API_TEACHER}/materials`, { headers: getAuthHeaders() });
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
  }) {
    const res = await fetch(`${API_TEACHER}/materials`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to upload material');
    return await res.json();
  },

  async trackDownload(id: string) {
    const res = await fetch(`${API_TEACHER}/materials/${id}/download`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to track material download');
    return await res.json();
  },
};
