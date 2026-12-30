import { apiFetch } from './apiClient';

export type UnlockRuleType = 'complete_prev' | 'min_score_70' | 'min_2_stars' | 'unlocked';

export type GamifiedTemplateKey =
  | 'listening_quest'
  | 'reading_challenge'
  | 'grammar_match'
  | 'vocabulary_game'
  | 'real_life_scenario'
  | 'quick_quiz';

export type SmartBookTabKey = 'content' | 'key_points' | 'examples' | 'practice' | 'reflection';

export type SmartBookBlockType =
  | 'text'
  | 'callout'
  | 'flashcards'
  | 'accordion'
  | 'table'
  | 'image'
  | 'video'
  | 'audio'
  | 'vocab_popup'
  | 'inline_quiz';

export type GamifiedQuestionType =
  | 'multiple_choice'
  | 'matching'
  | 'word_order'
  | 'fill_blank';

export interface StudentBookAnnotation {
  id: string;
  chapterId: string;
  tab: SmartBookTabKey;
  blockId?: string;
  quote: string;
  note: string;
  color: 'yellow' | 'green' | 'sky' | 'pink';
  createdAt: string;
}

export interface UnitVocabItem {
  id: string;
  word: string;
  definition: string;
  example: string;
}

export interface WatchVideoItem {
  id: string;
  title: string;
  videoUrl: string;
  thumbnail: string;
  duration: string;
  isMain: boolean;
  subtitleLang: 'en' | 'en_id' | 'none';
  overview: string;
  keyTakeaways: string[];
  transcript: string;
}

export interface GamifiedQuestionItem {
  id: string;
  questionType?: GamifiedQuestionType;
  prompt: string;
  options: string[];
  answerIndex: number;
  feedback: string;
  pairs?: Array<{ left: string; right: string }>;
  sentence?: string;
  acceptedAnswers?: string[];
}

export interface GamifiedActivityItem {
  id: string;
  template: GamifiedTemplateKey;
  title: string;
  instruction: string;
  context?: string;
  audioUrl?: string;
  audioScript?: string;
  maxScore: number;
  star3MinScore: number;
  questions: GamifiedQuestionItem[];
}

export interface SmartBookBlock {
  id: string;
  type: SmartBookBlockType;
  format?: 'paragraph' | 'bullets' | 'numbered' | 'dialogue' | 'quote';
  calloutVariant?: 'tip' | 'grammar' | 'important' | 'culture';
  heading?: string;
  text?: string;
  mediaUrl?: string;
  caption?: string;
  vocabWord?: string;
  question?: string;
  options?: string[];
  answerIndex?: number;
  feedback?: string;
  cards?: Array<{ id: string; front: string; back: string; example?: string }>;
  items?: Array<{ id: string; title: string; content: string }>;
  headers?: string[];
  rows?: string[][];
}

export interface SmartBookChapter {
  id: string;
  number: string;
  title: string;
  tabs: Record<SmartBookTabKey, SmartBookBlock[]>;
}

export interface ChecklistCheckItem {
  key: string;
  mode: 'unit' | 'watch' | 'gamified' | 'smartbook';
  label: string;
  passed: boolean;
  detail: string;
}

export interface UnitChecklistResult {
  readyToPublish: boolean;
  passedCount: number;
  totalCount: number;
  items: ChecklistCheckItem[];
}

export interface UnitAccessConfig {
  allowPdfExport: boolean;
  allowedClasses: string[];
}

export interface LearnSpaceUnitRecord {
  id: string;
  institutionId: number;
  programCode: string;
  courseTitle: string;
  unitNumber: number;
  unitTitle: string;
  cefrLevel: string;
  status: 'Draft' | 'In Review' | 'Published';
  unlockRule: UnlockRuleType;
  reviewNote?: string;
  accessConfig?: UnitAccessConfig;
  objectives: string[];
  vocabulary: UnitVocabItem[];
  watchVideos: WatchVideoItem[];
  gamifiedActivities: GamifiedActivityItem[];
  smartbookChapters: SmartBookChapter[];
  version: number;
  updatedBy: string;
  updatedAt: string;
  checklist: UnitChecklistResult;
}

export interface StudentUnitProgress {
  watchCompleted: boolean;
  watchedVideoIds: string[];
  gamifiedCompleted: boolean;
  gamifiedScore: number;
  gamifiedStars: number;
  activityScores: Record<string, { score: number; stars: number; attempts: number }>;
  smartbookCompleted: boolean;
  bookmarkedChapterIds: string[];
  readChapterIds?: string[];
  reflectionAnswers?: Record<string, string>;
  annotations?: StudentBookAnnotation[];
}

export interface StudentUnitLocks {
  watchLocked: boolean;
  gamifiedLocked: boolean;
  smartbookLocked: boolean;
  assessmentLocked: boolean;
  gamifiedLockReason: string;
  smartbookLockReason: string;
  assessmentLockReason: string;
}

export interface StudentLearnSpaceUnit extends LearnSpaceUnitRecord {
  progress: StudentUnitProgress;
  locks: StudentUnitLocks;
}

export interface LearnSpaceAnalyticsData {
  unit: {
    id: string;
    unitNumber: number;
    unitTitle: string;
    courseTitle: string;
    programCode: string;
  } | null;
  activeLearners: number;
  watchCompletionPct: number;
  gamifiedCompletionPct: number;
  smartbookCompletionPct: number;
  avgGamifiedScore: number;
  activityBreakdown: Array<{
    id: string;
    title: string;
    template: string;
    attempts: number;
    avgScore: number;
  }>;
  topVocabLookups: Array<{ word: string; clicks: number }>;
  adminReviewAlerts: string[];
  leaderboard: Array<{
    studentEmail: string;
    studentName: string;
    score: number;
    stars: number;
  }>;
  reflections?: Array<{
    studentName: string;
    studentEmail: string;
    chapterId: string;
    chapterLabel: string;
    answer: string;
    updatedAt: string;
  }>;
}

export interface StudentProgressPatch {
  watchCompleted?: boolean;
  watchedVideoId?: string;
  activityResult?: { activityId: string; score: number };
  smartbookCompleted?: boolean;
  toggleBookmarkChapterId?: string;
  vocabWordClicked?: string;
  addAnnotation?: {
    chapterId: string;
    tab: SmartBookTabKey;
    blockId?: string;
    quote: string;
    note: string;
    color: 'yellow' | 'green' | 'sky' | 'pink';
  };
  updateAnnotation?: {
    id: string;
    note: string;
    color?: 'yellow' | 'green' | 'sky' | 'pink';
  };
  deleteAnnotationId?: string;
  markChapterReadId?: string;
  saveReflection?: {
    chapterId: string;
    answer: string;
  };
}

export const learnspaceUnitApi = {
  async getCatalogMeta(institutionId?: number) {
    const suffix = institutionId ? `?institutionId=${encodeURIComponent(String(institutionId))}` : '';
    const res = await apiFetch(`/api/learnspace-units/catalog${suffix}`);
    return res.json();
  },

  async listUnits(params?: { programCode?: string; status?: string; institutionId?: number }) {
    const qs = new URLSearchParams();
    if (params?.programCode) qs.set('programCode', params.programCode);
    if (params?.status) qs.set('status', params.status);
    if (params?.institutionId) qs.set('institutionId', String(params.institutionId));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiFetch(`/api/learnspace-units${suffix}`);
    return res.json();
  },

  async createUnit(
    payload: Partial<LearnSpaceUnitRecord> & { useTemplate?: boolean; institutionId?: number }
  ) {
    const res = await apiFetch('/api/learnspace-units', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || 'Gagal membuat unit baru');
    return json;
  },

  async updateUnit(
    id: string,
    payload: Partial<LearnSpaceUnitRecord> & { institutionId?: number }
  ) {
    const res = await apiFetch(`/api/learnspace-units/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || 'Gagal menyimpan unit');
    return json;
  },

  async duplicateUnit(id: string, institutionId?: number) {
    const suffix = institutionId ? `?institutionId=${encodeURIComponent(String(institutionId))}` : '';
    const res = await apiFetch(`/api/learnspace-units/${id}/duplicate${suffix}`, {
      method: 'POST',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || 'Gagal menduplikasi unit');
    return json;
  },

  async copyToInstitution(id: string, targetInstitutionId: number, sourceInstitutionId?: number) {
    const suffix = sourceInstitutionId
      ? `?institutionId=${encodeURIComponent(String(sourceInstitutionId))}`
      : '';
    const res = await apiFetch(`/api/learnspace-units/${id}/copy-to-institution${suffix}`, {
      method: 'POST',
      body: JSON.stringify({ targetInstitutionId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || 'Gagal menyalin unit ke institusi tujuan');
    return json;
  },

  async deleteUnit(id: string, institutionId?: number) {
    const suffix = institutionId ? `?institutionId=${encodeURIComponent(String(institutionId))}` : '';
    const res = await apiFetch(`/api/learnspace-units/${id}${suffix}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || 'Gagal menghapus unit');
    return json;
  },

  async getAnalytics(unitId?: string, institutionId?: number) {
    const qs = new URLSearchParams();
    if (unitId) qs.set('unitId', unitId);
    if (institutionId) qs.set('institutionId', String(institutionId));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiFetch(`/api/learnspace-units/analytics${suffix}`);
    return res.json();
  },

  async getStudentUnits(programCode?: string) {
    const suffix = programCode ? `?programCode=${encodeURIComponent(programCode)}` : '';
    const res = await apiFetch(`/api/learnspace-units/student${suffix}`);
    return res.json();
  },

  async saveStudentProgress(
    unitId: string,
    patch: StudentProgressPatch
  ) {
    const res = await apiFetch(`/api/learnspace-units/student/${unitId}/progress`, {
      method: 'POST',
      body: JSON.stringify(patch),
    });
    return res.json();
  },
};
