import { apiFetch } from '../../lib/apiClient';

const API_STUDENT = '/api/student';

export const studentApi = {
  async getDashboard() {
    const res = await apiFetch(`${API_STUDENT}/dashboard`);
    if (!res.ok) throw new Error('Failed to fetch student dashboard');
    return await res.json();
  },

  async getLearningProgress() {
    const res = await apiFetch(`${API_STUDENT}/learning-progress`);
    if (!res.ok) throw new Error('Failed to fetch learning progress');
    return await res.json();
  },

  async updateStepProgress(
    stepId: number,
    payload: { status: 'Completed' | 'In Progress' | 'Not Started'; progress: number }
  ) {
    const res = await apiFetch(`${API_STUDENT}/learning-progress/${stepId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to update learning progress');
    return await res.json();
  },

  async getSubmissions() {
    const res = await apiFetch(`${API_STUDENT}/submissions`);
    if (!res.ok) throw new Error('Failed to fetch submissions');
    return await res.json();
  },

  async submitAssignment(payload: {
    taskTitle: string;
    classCode?: string;
    taskType?:
      | 'Writing Essay'
      | 'Speaking Audio'
      | 'Grammar Quiz'
      | 'Final Project'
      | 'Individual Assignment'
      | 'Group Assignment'
      | 'Assessment Test / Task';
    fileAttachment?: string;
    directAnswer?: string;
    notes?: string;
    fileId?: string;
    groupId?: number;
    groupName?: string;
  }) {
    const res = await apiFetch(`${API_STUDENT}/submissions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to submit assignment');
    return await res.json();
  },

  async getQuizProgress(quizKey: string) {
    const res = await apiFetch(`${API_STUDENT}/quiz/${quizKey}`);
    if (!res.ok) throw new Error('Failed to fetch quiz progress');
    return await res.json();
  },

  async saveQuizProgress(
    quizKey: string,
    payload: { selectedOption?: string | null; currentQuestion: number; score?: number | null; attemptsUsed?: number }
  ) {
    const res = await apiFetch(`${API_STUDENT}/quiz/${quizKey}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to save quiz progress');
    return await res.json();
  },

  async getFeedbacks() {
    const res = await apiFetch(`${API_STUDENT}/feedbacks`);
    if (!res.ok) throw new Error('Failed to fetch student feedbacks');
    return await res.json();
  },

  async getSupportTickets() {
    const res = await apiFetch(`${API_STUDENT}/support-tickets`);
    if (!res.ok) throw new Error('Failed to fetch student support tickets');
    return await res.json();
  },

  async createSupportTicket(payload: {
    subject: string;
    category: string;
    description?: string;
  }) {
    const res = await apiFetch(`${API_STUDENT}/support-tickets`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to submit support ticket');
    return await res.json();
  },

  async getCalendar() {
    const res = await apiFetch(`${API_STUDENT}/calendar`);
    if (!res.ok) throw new Error('Failed to fetch student calendar');
    return await res.json();
  },

  async getProgress() {
    const res = await apiFetch(`${API_STUDENT}/progress`);
    if (!res.ok) throw new Error('Failed to fetch student progress');
    return await res.json();
  },

  async createGoal(payload: { title: string; subtitle?: string; targetDate?: string }) {
    const res = await apiFetch(`${API_STUDENT}/goals`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create student goal');
    return await res.json();
  },

  async getLearnSpace() {
    const res = await apiFetch(`${API_STUDENT}/learnspace`);
    if (!res.ok) throw new Error('Failed to fetch learnspace content');
    return await res.json();
  },

  async updateUnitContentProgress(
    contentId: string,
    payload: { status: 'not-started' | 'in-progress' | 'completed'; quizScore?: number | null }
  ) {
    const res = await apiFetch(`${API_STUDENT}/learnspace/content-progress/${contentId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to update unit content progress');
    return await res.json();
  },

  async getAiChats(contextModule = 'meet-eling') {
    const res = await apiFetch(`${API_STUDENT}/ai-chat?contextModule=${encodeURIComponent(contextModule)}`);
    if (!res.ok) throw new Error('Failed to fetch AI chat history');
    return await res.json();
  },

  async sendAiChat(payload: {
    message: string;
    contextModule?: 'meet-eling' | 'learnspace' | 'support' | 'assessment' | 'masterfeedback';
    unitTitle?: string;
  }) {
    const res = await apiFetch(`${API_STUDENT}/ai-chat`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to send AI chat message');
    return await res.json();
  },

  async getExams() {
    const res = await apiFetch(`${API_STUDENT}/exams`);
    if (!res.ok) throw new Error('Failed to fetch student exams');
    return await res.json();
  },

  async startExam(sectionId: string) {
    const res = await apiFetch(`${API_STUDENT}/exams/${sectionId}/start`, {
      method: 'POST',
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to start exam attempt');
    return json;
  },

  async saveExamDraft(sectionId: string, answers: Record<string, string>) {
    const res = await apiFetch(`${API_STUDENT}/exams/${sectionId}/draft`, {
      method: 'PUT',
      body: JSON.stringify({ answers }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to auto-save exam draft');
    return json;
  },

  async answerAdaptiveQuestion(sectionId: string, questionId: string, answer: string) {
    const res = await apiFetch(`${API_STUDENT}/exams/${sectionId}/adaptive-answer`, {
      method: 'POST',
      body: JSON.stringify({ questionId, answer }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to submit adaptive answer');
    return json;
  },

  async submitExam(sectionId: string, answers: Record<string, string>) {
    const res = await apiFetch(`${API_STUDENT}/exams/${sectionId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to submit exam');
    return json;
  },

  async getSkillProgress() {
    const res = await apiFetch(`${API_STUDENT}/skill-progress`);
    if (!res.ok) throw new Error('Failed to fetch 6-skill progress');
    return await res.json();
  },

  async getAnnouncements() {
    const res = await apiFetch(`${API_STUDENT}/announcements`);
    if (!res.ok) throw new Error('Failed to fetch student announcements');
    return await res.json();
  },

  async getAnnouncementUnreadCount() {
    const res = await apiFetch(`${API_STUDENT}/announcements/unread-count`);
    if (!res.ok) throw new Error('Failed to fetch unread announcements count');
    return await res.json();
  },

  async markAnnouncementRead(id: string) {
    const res = await apiFetch(`${API_STUDENT}/announcements/${id}/read`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to mark announcement as read');
    return await res.json();
  },

  async markAllAnnouncementsRead(ids?: string[]) {
    const res = await apiFetch(`${API_STUDENT}/announcements/read-all`, {
      method: 'POST',
      body: JSON.stringify(ids && ids.length > 0 ? { ids } : {}),
    });
    if (!res.ok) throw new Error('Failed to mark all announcements as read');
    return await res.json();
  },

  async getSmfSurveys() {
    const res = await apiFetch(`${API_STUDENT}/smf-surveys`);
    if (!res.ok) throw new Error('Failed to fetch student SMF surveys');
    return await res.json();
  },

  async submitSmfSurvey(payload: {
    instrument: 'FUSPOEL' | 'OSEL_OSE';
    programCode?: string;
    scores: Record<string, number>;
    reflectionNote?: string;
  }) {
    const res = await apiFetch(`${API_STUDENT}/smf-surveys`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to submit SMF survey');
    return await res.json();
  },

  async getSmfRequirements() {
    const res = await apiFetch(`${API_STUDENT}/smf-requirements`);
    if (!res.ok) throw new Error('Failed to load SMF requirements');
    return await res.json();
  },

  async getLogbooks() {
    const res = await apiFetch(`${API_STUDENT}/logbooks`);
    if (!res.ok) throw new Error('Failed to load logbooks');
    return await res.json();
  },

  async createLogbook(payload: {
    classCode?: string;
    program?: string;
    sessionDate: string;
    topic: string;
    reflection: string;
    durationMinutes?: number;
  }) {
    const res = await apiFetch(`${API_STUDENT}/logbooks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to save logbook');
    return json;
  },

  async getLiveClassProofs() {
    const res = await apiFetch(`${API_STUDENT}/live-proofs`);
    if (!res.ok) throw new Error('Failed to load live class proofs');
    return await res.json();
  },

  async createLiveClassProof(payload: {
    classCode: string;
    className?: string;
    sessionDate: string;
    proofType?: 'auto_join' | 'upload';
    fileId?: number | null;
    proofUrl?: string | null;
    note?: string;
  }) {
    const res = await apiFetch(`${API_STUDENT}/live-proofs`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to submit live class proof');
    return json;
  },

  async getAttendance() {
    const res = await apiFetch(`${API_STUDENT}/attendance`);
    if (!res.ok) throw new Error('Failed to fetch attendance');
    return await res.json();
  },

  async getDiscussions() {
    const res = await apiFetch(`${API_STUDENT}/discussions`);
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
    const res = await apiFetch(`${API_STUDENT}/discussions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to post discussion');
    return await res.json();
  },

  async getEtalksActivity() {
    const res = await apiFetch(`${API_STUDENT}/etalks/activity`);
    if (!res.ok) throw new Error('Failed to fetch E-Talks activity');
    return await res.json();
  },

  async recordEtalksActivity(payload: {
    sessionId: string;
    sessionTitle: string;
    actionType: 'join' | 'register' | 'chat' | 'vote' | 'attend';
    note?: string;
  }) {
    const res = await apiFetch(`${API_STUDENT}/etalks/activity`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to record E-Talks activity');
    return json;
  },

  async getCredentials() {
    const res = await apiFetch(`${API_STUDENT}/credentials`);
    if (!res.ok) throw new Error('Failed to fetch student credentials');
    return await res.json();
  },

  async selfIssueCredential(payload: {
    documentType: 'certificate' | 'raport';
    periodLabel?: string;
  }) {
    const res = await apiFetch(`${API_STUDENT}/credentials/self-issue`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to generate official document');
    return json;
  },

  async getGamifiedStats() {
    const res = await apiFetch(`${API_STUDENT}/gamified`);
    if (!res.ok) throw new Error('Failed to load gamified progress');
    return await res.json();
  },

  async saveGamifiedScore(payload: { gameKey: string; unitTitle?: string; score: number }) {
    const res = await apiFetch(`${API_STUDENT}/gamified/score`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to save game score');
    return json;
  },

  async getTutorBookings() {
    const res = await apiFetch(`${API_STUDENT}/tutor-bookings`);
    if (!res.ok) throw new Error('Failed to load tutor bookings');
    return await res.json();
  },

  async createTutorBooking(payload: {
    tutorName: string;
    tutorEmail?: string;
    preferredDate: string;
    preferredTime: string;
    topic: string;
    notes?: string;
  }) {
    const res = await apiFetch(`${API_STUDENT}/tutor-bookings`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to book session');
    return json;
  },

  async getPeerEvaluations(assignmentKey = 'group-unit3') {
    const res = await apiFetch(
      `${API_STUDENT}/peer-evaluations?assignmentKey=${encodeURIComponent(assignmentKey)}`
    );
    if (!res.ok) throw new Error('Failed to load peer evaluations');
    return await res.json();
  },

  async submitPeerEvaluation(payload: {
    peerName: string;
    assignmentKey?: string;
    collaborationScore: number;
    qualityScore: number;
    timelinessScore: number;
    comment?: string;
  }) {
    const res = await apiFetch(`${API_STUDENT}/peer-evaluations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || 'Failed to save peer evaluation');
    return json;
  },
};
