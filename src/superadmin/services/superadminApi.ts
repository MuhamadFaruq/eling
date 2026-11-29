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

  async createUser(payload: {
    name: string;
    email: string;
    password: string;
    role: 'Learner' | 'Tutor' | 'Program Manager' | 'Institution Admin' | 'System Admin';
    phone?: string;
    institutionId: number;
    gender?: string;
    dateOfBirth?: string;
    avatarUrl?: string;
  }) {
    const res = await apiFetch(`${API_SUPERADMIN}/users`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const detail = Array.isArray(json?.errors) ? json.errors[0]?.message : '';
      const err: any = new Error(detail || json?.message || 'Failed to create user');
      err.status = res.status;
      throw err;
    }
    return json;
  },

  async updateUser(
    id: string | number,
    payload: {
      name?: string;
      phone?: string;
      gender?: string;
      dateOfBirth?: string;
      role?: 'Learner' | 'Tutor' | 'Program Manager' | 'Institution Admin' | 'System Admin';
      status?: 'Active' | 'Inactive';
      avatarUrl?: string | null;
    }
  ) {
    const res = await apiFetch(`${API_SUPERADMIN}/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const detail = Array.isArray(json?.errors) ? json.errors[0]?.message : '';
      const err: any = new Error(detail || json?.message || 'Failed to update user');
      err.status = res.status;
      throw err;
    }
    return json;
  },

  async clearSystemCache() {
    const res = await apiFetch(`${API_SUPERADMIN}/system/cache/clear`, { method: 'POST' });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to clear the system cache');
    return json;
  },

  async rebuildSearchIndex() {
    const res = await apiFetch(`${API_SUPERADMIN}/system/search/rebuild`, { method: 'POST' });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to rebuild the search index');
    return json;
  },

  async searchIndex(query: string) {
    const res = await apiFetch(`${API_SUPERADMIN}/system/search?q=${encodeURIComponent(query)}`);
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Search failed');
    return json;
  },

  async issuePasswordReset(email: string) {
    const res = await apiFetch(`${API_SUPERADMIN}/users/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Could not create a reset code');
    return json;
  },

  async createTicket(payload: { subject: string; category: string; description?: string; userName?: string }) {
    const res = await apiFetch(`${API_SUPERADMIN}/tickets`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Could not create the ticket');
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

  async getLearningContents(params?: { programCode?: string; contentType?: string }) {
    const query = params
      ? new URLSearchParams(
          Object.entries(params)
            .filter(([, v]) => Boolean(v))
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';
    const res = await apiFetch(`${API_SUPERADMIN}/learning-contents${query ? `?${query}` : ''}`);
    if (!res.ok) throw new Error('Failed to fetch learning contents');
    return await res.json();
  },

  async createLearningContent(payload: {
    programCode: string;
    unitNumber: number;
    unitTitle: string;
    contentType: 'watch_explore' | 'gamified' | 'smartbook';
    title: string;
    description?: string;
    learningObjectives?: string;
    bodyText?: string;
    videoUrl?: string;
    audioUrl?: string;
    pptUrl?: string;
    embeddedQuiz?: { question: string; options: string[]; answerIndex: number }[];
    durationLabel?: string;
    status?: 'Published' | 'Draft';
  }) {
    const res = await apiFetch(`${API_SUPERADMIN}/learning-contents`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create learning content');
    return await res.json();
  },

  async deleteLearningContent(id: string) {
    const res = await apiFetch(`${API_SUPERADMIN}/learning-contents/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete learning content');
    return await res.json();
  },

  async getExamSections() {
    const res = await apiFetch(`${API_SUPERADMIN}/exam-sections`);
    if (!res.ok) throw new Error('Failed to fetch exam sections');
    return await res.json();
  },

  async createExamSection(payload: {
    title: string;
    sectionOrder?: number;
    navigationMode?: 'sequential' | 'flexible';
    programCode?: string;
    timeLimitMinutes?: number;
    maxAttempts?: number;
    passingScore?: number;
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
    reviewPolicy?: 'full_review' | 'score_only' | 'after_deadline';
    status?: 'Published' | 'Draft' | 'Archived';
  }) {
    const res = await apiFetch(`${API_SUPERADMIN}/exam-sections`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create exam section');
    return await res.json();
  },

  async updateExamSectionSettings(
    id: string,
    payload: {
      timeLimitMinutes?: number;
      maxAttempts?: number;
      passingScore?: number;
      shuffleQuestions?: boolean;
      shuffleOptions?: boolean;
      reviewPolicy?: 'full_review' | 'score_only' | 'after_deadline';
      navigationMode?: 'sequential' | 'flexible';
      status?: 'Published' | 'Draft' | 'Archived';
    }
  ) {
    const res = await apiFetch(`${API_SUPERADMIN}/exam-sections/${id}/settings`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to update exam section settings');
    return await res.json();
  },

  async deleteExamSection(id: string) {
    const res = await apiFetch(`${API_SUPERADMIN}/exam-sections/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete exam section');
    return await res.json();
  },

  async createExamQuestion(payload: {
    sectionId: number;
    questionOrder?: number;
    questionType: string;
    skillCategory: string;
    difficulty?: string;
    weight?: number;
    prompt: string;
    options?: string[];
    correctAnswer?: string;
  }) {
    const res = await apiFetch(`${API_SUPERADMIN}/exam-questions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create exam question');
    return await res.json();
  },

  async deleteExamQuestion(id: string) {
    const res = await apiFetch(`${API_SUPERADMIN}/exam-questions/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete exam question');
    return await res.json();
  },

  // Program Payments & Course Access ACC
  async getPayments(status?: 'Pending' | 'Approved' | 'Rejected') {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    const res = await apiFetch(`${API_SUPERADMIN}/payments${query}`);
    if (!res.ok) throw new Error('Failed to load payments');
    return await res.json();
  },

  async createPayment(payload: {
    studentEmail: string;
    studentName: string;
    programCode: string;
    programName?: string;
    amount?: number;
    currency?: string;
    paymentMethod?: string;
    paymentProofNote?: string;
  }) {
    const res = await apiFetch(`${API_SUPERADMIN}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create payment');
    return await res.json();
  },

  async approvePayment(id: string) {
    const res = await apiFetch(`${API_SUPERADMIN}/payments/${encodeURIComponent(id)}/approve`, {
      method: 'PATCH',
    });
    if (!res.ok) throw new Error('Failed to approve payment');
    return await res.json();
  },

  async rejectPayment(id: string) {
    const res = await apiFetch(`${API_SUPERADMIN}/payments/${encodeURIComponent(id)}/reject`, {
      method: 'PATCH',
    });
    if (!res.ok) throw new Error('Failed to reject payment');
    return await res.json();
  },

  async getPaymentMethods() {
    const res = await apiFetch(`${API_SUPERADMIN}/payment-methods`);
    if (!res.ok) throw new Error('Failed to load payment methods');
    return await res.json();
  },

  async createPaymentMethod(payload: {
    name: string;
    accountNumber?: string;
    accountHolder?: string;
    instructions?: string;
  }) {
    const res = await apiFetch(`${API_SUPERADMIN}/payment-methods`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create payment method');
    return await res.json();
  },

  async togglePaymentMethod(id: string) {
    const res = await apiFetch(`${API_SUPERADMIN}/payment-methods/${encodeURIComponent(id)}/toggle`, {
      method: 'PATCH',
    });
    if (!res.ok) throw new Error('Failed to update payment method');
    return await res.json();
  },

  async deletePaymentMethod(id: string) {
    const res = await apiFetch(`${API_SUPERADMIN}/payment-methods/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete payment method');
    return await res.json();
  },

  async getCurrencies() {
    const res = await apiFetch(`${API_SUPERADMIN}/currencies`);
    if (!res.ok) throw new Error('Failed to fetch currencies');
    return await res.json();
  },

  async createCurrency(data: { code: string; label: string; symbol?: string; stepValue?: number }) {
    const res = await apiFetch(`${API_SUPERADMIN}/currencies`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await res.json();
  },

};
