const API_STUDENT = '/api/student';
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

export const studentApi = {
  async getDashboard() {
    const res = await fetch(`${API_STUDENT}/dashboard`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch student dashboard');
    return await res.json();
  },

  async getLearningProgress() {
    const res = await fetch(`${API_STUDENT}/learning-progress`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch learning progress');
    return await res.json();
  },

  async updateStepProgress(
    stepId: number,
    payload: { status: 'Completed' | 'In Progress' | 'Not Started'; progress: number }
  ) {
    const res = await fetch(`${API_STUDENT}/learning-progress/${stepId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to update learning progress');
    return await res.json();
  },

  async getSubmissions() {
    const res = await fetch(`${API_STUDENT}/submissions`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch submissions');
    return await res.json();
  },

  async submitAssignment(payload: {
    taskTitle: string;
    classCode?: string;
    taskType?: 'Writing Essay' | 'Speaking Audio' | 'Grammar Quiz' | 'Final Project' | 'Individual Assignment';
    fileAttachment: string;
    notes?: string;
  }) {
    const res = await fetch(`${API_STUDENT}/submissions`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to submit assignment');
    return await res.json();
  },

  async getQuizProgress(quizKey: string) {
    const res = await fetch(`${API_STUDENT}/quiz/${quizKey}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch quiz progress');
    return await res.json();
  },

  async saveQuizProgress(
    quizKey: string,
    payload: { selectedOption?: string | null; currentQuestion: number; score?: number | null; attemptsUsed?: number }
  ) {
    const res = await fetch(`${API_STUDENT}/quiz/${quizKey}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to save quiz progress');
    return await res.json();
  },

  async getFeedbacks() {
    const res = await fetch(`${API_STUDENT}/feedbacks`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to fetch student feedbacks');
    return await res.json();
  },
};
