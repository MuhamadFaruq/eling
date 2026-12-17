import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Layers,
  ListChecks,
  Plus,
  Search,
  Settings2,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi } from '../../admin/services/adminApi';
import { superadminApi } from '../services/superadminApi';

interface ExamQuestion {
  id: string;
  questionOrder: number;
  questionType: string;
  skillCategory: string;
  difficulty: string;
  weight: number;
  prompt: string;
  options: string[];
  correctAnswer: string;
}

interface ExamSection {
  id: string;
  title: string;
  sectionOrder: number;
  navigationMode: 'sequential' | 'flexible';
  programCode: string;
  timeLimitMinutes: number;
  maxAttempts: number;
  passingScore: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  adaptiveMode?: boolean;
  adaptiveQuestionLimit?: number;
  reviewPolicy: 'full_review' | 'score_only' | 'after_deadline';
  status: 'Published' | 'Draft' | 'Archived';
  questions: ExamQuestion[];
}

type WorkspaceTab = 'questions' | 'add-question' | 'settings';

const SIX_SKILLS = ['Listening', 'Reading', 'Speaking', 'Writing', 'Vocabulary', 'Grammar'];
const FIVE_TYPES = [
  'Multiple Choice',
  'Fill in the Blank',
  'Individual Assignment',
  'Group Assignment',
  'Assessment Test / Task',
];
const PROGRAMS = ['SHINE', 'GLORY', 'TRIUMPH', 'EXCLUSIVE'];
const QUESTIONS_PER_PAGE = 8;

export const QuestionSectionBuilderModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}> = ({ isOpen, onClose, onNotify }) => {
  const [sections, setSections] = useState<ExamSection[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [isCreatingSection, setIsCreatingSection] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('questions');
  const [loading, setLoading] = useState(false);

  // Left pane section filters
  const [sectionSearch, setSectionSearch] = useState('');
  const [sectionProgramFilter, setSectionProgramFilter] = useState('All');

  // Right pane question filters & pagination
  const [qSearch, setQSearch] = useState('');
  const [qSkillFilter, setQSkillFilter] = useState('All');
  const [qTypeFilter, setQTypeFilter] = useState('All');
  const [qPage, setQPage] = useState(1);
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);

  // Create Section form
  const [secTitle, setSecTitle] = useState('');
  const [secProgram, setSecProgram] = useState('SHINE');
  const [secOrder, setSecOrder] = useState(1);
  const [secMode, setSecMode] = useState<'sequential' | 'flexible'>('flexible');
  const [secTimeLimit, setSecTimeLimit] = useState(15);
  const [secMaxAttempts, setSecMaxAttempts] = useState(3);
  const [secPassingScore, setSecPassingScore] = useState(70);
  const [secShuffleQ, setSecShuffleQ] = useState(false);
  const [secShuffleO, setSecShuffleO] = useState(false);
  const [secAdaptive, setSecAdaptive] = useState(false);
  const [secAdaptiveLimit, setSecAdaptiveLimit] = useState(10);
  const [secReviewPolicy, setSecReviewPolicy] = useState<'full_review' | 'score_only' | 'after_deadline'>('full_review');
  const [secStatus, setSecStatus] = useState<'Published' | 'Draft' | 'Archived'>('Published');

  // Edit Active Section Settings state
  const [editMode, setEditMode] = useState<'sequential' | 'flexible'>('flexible');
  const [editTimeLimit, setEditTimeLimit] = useState(15);
  const [editMaxAttempts, setEditMaxAttempts] = useState(3);
  const [editPassingScore, setEditPassingScore] = useState(70);
  const [editShuffleQ, setEditShuffleQ] = useState(false);
  const [editShuffleO, setEditShuffleO] = useState(false);
  const [editAdaptive, setEditAdaptive] = useState(false);
  const [editAdaptiveLimit, setEditAdaptiveLimit] = useState(10);
  const [editReviewPolicy, setEditReviewPolicy] = useState<'full_review' | 'score_only' | 'after_deadline'>('full_review');
  const [editStatus, setEditStatus] = useState<'Published' | 'Draft' | 'Archived'>('Published');
  const [savingSettings, setSavingSettings] = useState(false);
  const [confirmDeleteSection, setConfirmDeleteSection] = useState(false);

  // Add Question form
  const [qType, setQType] = useState(FIVE_TYPES[0]!);
  const [qSkill, setQSkill] = useState('Grammar');
  const [classFocusHint, setClassFocusHint] = useState('');
  const [classFocuses, setClassFocuses] = useState<{ program: string; skillFocus: string }[]>([]);
  const [qDifficulty, setQDifficulty] = useState('Intermediate');
  const [qWeight, setQWeight] = useState(20);
  const [qOrder, setQOrder] = useState(1);
  const [qPrompt, setQPrompt] = useState('');
  const [qOptions, setQOptions] = useState<string[]>(['', '', '', '']);
  const [qCorrectIdx, setQCorrectIdx] = useState<number>(0);
  const [qAnswer, setQAnswer] = useState('');
  const [savingQuestion, setSavingQuestion] = useState(false);

  const handleDifficultyChange = (nextDiff: string) => {
    setQDifficulty(nextDiff);
    if (nextDiff === 'Beginner') setQWeight(10);
    else if (nextDiff === 'Advanced') setQWeight(30);
    else setQWeight(20);
  };

  const load = (preferredId?: string) => {
    setLoading(true);
    superadminApi
      .getExamSections()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setSections(res.data);
          if (preferredId) {
            setSelectedSectionId(preferredId);
          } else if (res.data.length > 0 && !res.data.some((s: ExamSection) => s.id === selectedSectionId)) {
            setSelectedSectionId(res.data[0].id);
          }
          setSecOrder(res.data.length + 1);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isOpen) {
      load();
      setIsCreatingSection(false);
      setWorkspaceTab('questions');
      adminApi
        .getClasses()
        .then((res) => {
          if (res?.success && Array.isArray(res.data)) {
            setClassFocuses(
              res.data.map((c: { program?: string; skillFocus?: string }) => ({
                program: c.program || '',
                skillFocus: c.skillFocus || '',
              }))
            );
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  const activeSection = useMemo(
    () => sections.find((s) => s.id === selectedSectionId) || sections[0] || null,
    [sections, selectedSectionId],
  );

  // Sync edit settings & next question order when activeSection changes
  useEffect(() => {
    if (!activeSection) return;
    const code = String(activeSection.programCode || '').toUpperCase();
    const match = classFocuses.find((item) => item.program.toUpperCase().includes(code));
    if (match?.skillFocus) {
      setQSkill(match.skillFocus);
      setClassFocusHint(`Taken from the ${match.program} class focus. You can still change it per question.`);
    } else {
      setClassFocusHint('No class focus found for this program. Choose the skill for this question.');
    }
  }, [activeSection?.id, activeSection?.programCode, classFocuses]);

  useEffect(() => {
    if (!activeSection) return;
    setEditMode(activeSection.navigationMode || 'flexible');
    setEditTimeLimit(activeSection.timeLimitMinutes ?? 15);
    setEditMaxAttempts(activeSection.maxAttempts ?? 3);
    setEditPassingScore(activeSection.passingScore ?? 70);
    setEditShuffleQ(Boolean(activeSection.shuffleQuestions));
    setEditShuffleO(Boolean(activeSection.shuffleOptions));
    setEditAdaptive(Boolean(activeSection.adaptiveMode));
    setEditAdaptiveLimit(Number(activeSection.adaptiveQuestionLimit ?? 10));
    setEditReviewPolicy(activeSection.reviewPolicy || 'full_review');
    setEditStatus(activeSection.status || 'Published');
    setConfirmDeleteSection(false);
    setQOrder((activeSection.questions?.length || 0) + 1);
    setQPage(1);
  }, [activeSection?.id, activeSection?.questions?.length]);

  const filteredSections = useMemo(() => {
    const q = sectionSearch.trim().toLowerCase();
    return sections.filter((s) => {
      if (sectionProgramFilter !== 'All' && s.programCode !== sectionProgramFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.programCode.toLowerCase().includes(q) ||
        s.navigationMode.toLowerCase().includes(q)
      );
    });
  }, [sections, sectionSearch, sectionProgramFilter]);

  const filteredQuestions = useMemo(() => {
    if (!activeSection) return [];
    const q = qSearch.trim().toLowerCase();
    return activeSection.questions.filter((item) => {
      if (qSkillFilter !== 'All' && item.skillCategory !== qSkillFilter) return false;
      if (qTypeFilter !== 'All' && item.questionType !== qTypeFilter) return false;
      if (!q) return true;
      return (
        item.prompt.toLowerCase().includes(q) ||
        item.skillCategory.toLowerCase().includes(q) ||
        item.questionType.toLowerCase().includes(q) ||
        (item.correctAnswer || '').toLowerCase().includes(q)
      );
    });
  }, [activeSection, qSearch, qSkillFilter, qTypeFilter]);

  const totalQuestionPages = Math.max(1, Math.ceil(filteredQuestions.length / QUESTIONS_PER_PAGE));
  const safeQPage = Math.min(qPage, totalQuestionPages);
  const paginatedQuestions = useMemo(() => {
    const start = (safeQPage - 1) * QUESTIONS_PER_PAGE;
    return filteredQuestions.slice(start, start + QUESTIONS_PER_PAGE);
  }, [filteredQuestions, safeQPage]);

  const totalWeight = useMemo(
    () => (activeSection?.questions || []).reduce((sum, q) => sum + (Number(q.weight) || 0), 0),
    [activeSection],
  );

  if (!isOpen) return null;

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secTitle.trim()) return;
    try {
      const res = await superadminApi.createExamSection({
        title: secTitle.trim(),
        programCode: secProgram,
        sectionOrder: secOrder,
        navigationMode: secMode,
        timeLimitMinutes: secTimeLimit,
        maxAttempts: secMaxAttempts,
        passingScore: secPassingScore,
        shuffleQuestions: secShuffleQ,
        shuffleOptions: secShuffleO,
        adaptiveMode: secAdaptive,
        adaptiveQuestionLimit: secAdaptiveLimit,
        reviewPolicy: secReviewPolicy,
        status: secStatus,
      });
      if (res?.success) {
        onNotify(`Test Section "${secTitle.trim()}" created successfully.`, 'success');
        setSecTitle('');
        setIsCreatingSection(false);
        setWorkspaceTab('questions');
        load(String(res.data.id));
      }
    } catch {
      onNotify('Failed to create Test Section.', 'info');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSection) return;
    setSavingSettings(true);
    try {
      const res = await superadminApi.updateExamSectionSettings(activeSection.id, {
        navigationMode: editMode,
        timeLimitMinutes: editTimeLimit,
        maxAttempts: editMaxAttempts,
        passingScore: editPassingScore,
        shuffleQuestions: editShuffleQ,
        shuffleOptions: editShuffleO,
        adaptiveMode: editAdaptive,
        adaptiveQuestionLimit: editAdaptiveLimit,
        reviewPolicy: editReviewPolicy,
        status: editStatus,
      });
      if (res?.success) {
        onNotify(`Settings for "${activeSection.title}" saved successfully.`, 'success');
        load(activeSection.id);
      }
    } catch {
      onNotify('Failed to save section settings.', 'info');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteSection = async () => {
    if (!activeSection) return;
    try {
      await superadminApi.deleteExamSection(activeSection.id);
      onNotify(`Section "${activeSection.title}" deleted.`, 'success');
      setConfirmDeleteSection(false);
      setSelectedSectionId('');
      setWorkspaceTab('questions');
      load();
    } catch {
      onNotify('Failed to delete section.', 'info');
    }
  };

  const handleCreateQuestion = async (stayOnForm: boolean) => {
    if (!activeSection || !qPrompt.trim()) return;
    const isMc = qType === 'Multiple Choice';
    const cleanedOptions = isMc ? qOptions.map((s) => s.trim()).filter(Boolean) : [];
    if (isMc && cleanedOptions.length < 2) {
      onNotify('Isi minimal 2 pilihan jawaban untuk soal Multiple Choice.', 'info');
      return;
    }
    const chosenMcAnswer = isMc ? (qOptions[qCorrectIdx] || '').trim() : '';
    if (isMc && !chosenMcAnswer) {
      onNotify('Pilih salah satu opsi yang terisi sebagai Jawaban Benar.', 'info');
      return;
    }
    setSavingQuestion(true);
    try {
      const res = await superadminApi.createExamQuestion({
        sectionId: Number(activeSection.id),
        questionOrder: qOrder,
        questionType: qType,
        skillCategory: qSkill,
        difficulty: qDifficulty,
        weight: qWeight,
        prompt: qPrompt.trim(),
        options: cleanedOptions,
        correctAnswer: isMc ? chosenMcAnswer : qAnswer.trim(),
      });
      if (res?.success) {
        onNotify(`Question #${qOrder} (${qType} · ${qSkill}) added.`, 'success');
        setQPrompt('');
        setQOptions(['', '', '', '']);
        setQCorrectIdx(0);
        setQAnswer('');
        setQOrder((o) => o + 1);
        load(activeSection.id);
        if (!stayOnForm) {
          setWorkspaceTab('questions');
        }
      }
    } catch {
      onNotify('Failed to add question.', 'info');
    } finally {
      setSavingQuestion(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 shrink-0 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-[#111C4E] truncate">
                Test Sections & 5-Type / 6-Skill Question Builder
              </h3>
              <p className="text-[11px] text-slate-500 truncate">
                Manage multiple sections and dozens of questions cleanly — filter by skill/type, paginate, and configure quiz settings.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer shrink-0"
            aria-label="Close builder"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Pane Split Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* LEFT PANE: Section List */}
          <aside className="w-full md:w-72 lg:w-80 shrink-0 border-b md:border-b-0 md:border-r border-slate-100 bg-slate-50/60 flex flex-col max-h-56 md:max-h-none">
            <div className="p-3 border-b border-slate-100 space-y-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsCreatingSection(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Test Section</span>
              </button>

              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={sectionSearch}
                    onChange={(e) => setSectionSearch(e.target.value)}
                    placeholder="Search sections..."
                    className="w-full pl-8 pr-2.5 py-1.5 text-[11px] rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-purple-400"
                  />
                </div>
                <select
                  value={sectionProgramFilter}
                  onChange={(e) => setSectionProgramFilter(e.target.value)}
                  className="px-2 py-1.5 text-[11px] rounded-lg border border-slate-200 bg-white font-semibold text-slate-600"
                >
                  <option value="All">All</option>
                  {PROGRAMS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
              <p className="px-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Test Sections ({filteredSections.length})
              </p>
              {loading && sections.length === 0 ? (
                <p className="text-xs text-slate-400 px-2 py-4 text-center">Loading sections...</p>
              ) : filteredSections.length === 0 ? (
                <div className="p-4 text-center bg-white rounded-xl border border-dashed border-slate-200">
                  <p className="text-xs font-semibold text-slate-600">No sections yet</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Click &ldquo;New Test Section&rdquo; to get started.
                  </p>
                </div>
              ) : (
                filteredSections.map((s) => {
                  const isActive = !isCreatingSection && activeSection?.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setIsCreatingSection(false);
                        setSelectedSectionId(s.id);
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white border-purple-400 shadow-xs ring-1 ring-purple-100'
                          : 'bg-white/70 border-slate-200/70 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-xs font-extrabold leading-snug line-clamp-2 ${isActive ? 'text-purple-800' : 'text-slate-800'}`}>
                          #{s.sectionOrder} {s.title}
                        </p>
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-bold shrink-0 ${
                            s.status === 'Published'
                              ? 'bg-emerald-50 text-emerald-700'
                              : s.status === 'Draft'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {s.status}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          {s.programCode}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                          {s.questions.length} items
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          {s.timeLimitMinutes}m
                        </span>
                        <span className="capitalize">{s.navigationMode}</span>
                        {s.adaptiveMode && (
                          <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200 font-bold">
                            Adaptive CAT
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT PANE: Create Section OR Active Section Workspace */}
          <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-white">
            {isCreatingSection || !activeSection ? (
              <div className="flex-1 overflow-y-auto p-5">
                <form onSubmit={handleCreateSection} className="max-w-2xl mx-auto space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-extrabold text-[#111C4E]">
                        Create New Test Section
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Configure program, order, timer, max attempts, passing score, and review policy before adding questions.
                      </p>
                    </div>
                    {activeSection && (
                      <button
                        type="button"
                        onClick={() => setIsCreatingSection(false)}
                        className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        Back
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Section Name
                      </label>
                      <input
                        type="text"
                        required
                        value={secTitle}
                        onChange={(e) => setSecTitle(e.target.value)}
                        placeholder="e.g. Unit 3 Quiz: Vocabulary & Reading"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Program</label>
                      <select
                        value={secProgram}
                        onChange={(e) => setSecProgram(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                      >
                        {PROGRAMS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Navigation Mode</label>
                      <select
                        value={secMode}
                        onChange={(e) => setSecMode(e.target.value as 'sequential' | 'flexible')}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="flexible">Flexible (Jump to any question)</option>
                        <option value="sequential">Sequential (Strict section order)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Order (#)</label>
                      <input
                        type="number"
                        min={1}
                        value={secOrder}
                        onChange={(e) => setSecOrder(Number(e.target.value) || 1)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Time Limit (min)</label>
                      <input
                        type="number"
                        min={0}
                        max={300}
                        value={secTimeLimit}
                        onChange={(e) => setSecTimeLimit(Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Max Attempts</label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={secMaxAttempts}
                        onChange={(e) => setSecMaxAttempts(Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Passing Score (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={secPassingScore}
                        onChange={(e) => setSecPassingScore(Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Review Policy</label>
                      <select
                        value={secReviewPolicy}
                        onChange={(e) => setSecReviewPolicy(e.target.value as ExamSection['reviewPolicy'])}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="full_review">Show Score + Answer Key</option>
                        <option value="score_only">Score Only (Hide Answer Key)</option>
                        <option value="after_deadline">Review After Deadline</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Publish Status</label>
                      <select
                        value={secStatus}
                        onChange={(e) => setSecStatus(e.target.value as ExamSection['status'])}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="Published">Published (Visible to Students)</option>
                        <option value="Draft">Draft (Hidden)</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={secShuffleQ}
                        onChange={(e) => setSecShuffleQ(e.target.checked)}
                        className="w-4 h-4 accent-purple-600"
                      />
                      <span>Shuffle Questions</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={secShuffleO}
                        onChange={(e) => setSecShuffleO(e.target.checked)}
                        className="w-4 h-4 accent-purple-600"
                      />
                      <span>Shuffle Options</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-violet-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={secAdaptive}
                        onChange={(e) => setSecAdaptive(e.target.checked)}
                        className="w-4 h-4 accent-violet-600"
                      />
                      <span>Adaptive CAT (Low / Medium / High)</span>
                    </label>
                  </div>
                  {secAdaptive && (
                    <div className="rounded-xl bg-violet-50/70 border border-violet-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <p className="text-violet-900">
                        Mulai dari <strong>Medium</strong>: benar naik <strong>High (30 pts)</strong>, salah turun <strong>Low (10 pts)</strong>. Tanpa backtracking.
                      </p>
                      <label className="inline-flex items-center gap-1.5 font-semibold text-violet-900">
                        <span>Target Soal:</span>
                        <input
                          type="number"
                          min={3}
                          max={50}
                          value={secAdaptiveLimit}
                          onChange={(e) => setSecAdaptiveLimit(Number(e.target.value) || 10)}
                          className="w-16 px-2 py-1 rounded-lg border border-violet-300 bg-white text-xs font-bold"
                        />
                      </label>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                    {activeSection && (
                      <button
                        type="button"
                        onClick={() => setIsCreatingSection(false)}
                        className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Save Test Section</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <>
                {/* Active Section Header + Tabs */}
                <div className="px-5 pt-4 pb-0 border-b border-slate-100 shrink-0 bg-white">
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-extrabold text-[#111C4E]">
                          #{activeSection.sectionOrder} {activeSection.title}
                        </h4>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {activeSection.programCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            activeSection.status === 'Published'
                              ? 'bg-emerald-50 text-emerald-700'
                              : activeSection.status === 'Draft'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {activeSection.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {activeSection.questions.length} Questions · Total Weight: <strong>{totalWeight}</strong> · Time Limit: {activeSection.timeLimitMinutes} min · Max Attempts: {activeSection.maxAttempts === 0 ? 'Unlimited' : activeSection.maxAttempts} · Passing Score: {activeSection.passingScore}%
                      </p>
                    </div>
                    {workspaceTab !== 'add-question' && (
                      <button
                        type="button"
                        onClick={() => setWorkspaceTab('add-question')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Question</span>
                      </button>
                    )}
                  </div>

                  {/* 3 Focused Tabs */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setWorkspaceTab('questions')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                        workspaceTab === 'questions'
                          ? 'border-purple-600 text-purple-700'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <ListChecks className="w-3.5 h-3.5" />
                      <span>Question List ({activeSection.questions.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWorkspaceTab('add-question')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                        workspaceTab === 'add-question'
                          ? 'border-emerald-600 text-emerald-700'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Question</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWorkspaceTab('settings')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                        workspaceTab === 'settings'
                          ? 'border-indigo-600 text-indigo-700'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>Quiz &amp; Section Settings</span>
                    </button>
                  </div>
                </div>

                {/* TAB 1: SCALABLE QUESTION LIST */}
                {workspaceTab === 'questions' && (
                  <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                    {/* Search & Filter Toolbar */}
                    <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center gap-2 shrink-0">
                      <div className="relative flex-1 min-w-[180px]">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={qSearch}
                          onChange={(e) => {
                            setQSearch(e.target.value);
                            setQPage(1);
                          }}
                          placeholder="Search question, skill, or answer key..."
                          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-purple-400"
                        />
                      </div>
                      <select
                        value={qSkillFilter}
                        onChange={(e) => {
                          setQSkillFilter(e.target.value);
                          setQPage(1);
                        }}
                        className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-slate-600"
                      >
                        <option value="All">All Skills (6)</option>
                        {SIX_SKILLS.map((sk) => (
                          <option key={sk} value={sk}>{sk}</option>
                        ))}
                      </select>
                      <select
                        value={qTypeFilter}
                        onChange={(e) => {
                          setQTypeFilter(e.target.value);
                          setQPage(1);
                        }}
                        className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-slate-600"
                      >
                        <option value="All">All Types (5)</option>
                        {FIVE_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                      {(qSearch || qSkillFilter !== 'All' || qTypeFilter !== 'All') && (
                        <button
                          type="button"
                          onClick={() => {
                            setQSearch('');
                            setQSkillFilter('All');
                            setQTypeFilter('All');
                            setQPage(1);
                          }}
                          className="text-[11px] font-bold text-purple-600 hover:underline cursor-pointer px-1"
                        >
                          Reset
                        </button>
                      )}
                    </div>

                    {/* Scrollable Paginated List */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                      {paginatedQuestions.length === 0 ? (
                        <div className="py-12 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
                          <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-xs font-bold text-slate-700">
                            {activeSection.questions.length === 0
                              ? 'This section has no questions yet.'
                              : 'No questions match your current filters.'}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1">
                            {activeSection.questions.length === 0
                              ? 'Click "Add Question" to start building your question bank.'
                              : 'Try adjusting your search query or resetting filters.'}
                          </p>
                          {activeSection.questions.length === 0 && (
                            <button
                              type="button"
                              onClick={() => setWorkspaceTab('add-question')}
                              className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add First Question</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        paginatedQuestions.map((q) => {
                          const isExpanded = expandedQuestionId === q.id;
                          return (
                            <div
                              key={q.id}
                              className="rounded-xl border border-slate-200/80 bg-white hover:border-purple-200 transition-colors overflow-hidden"
                            >
                              <div
                                className="px-3.5 py-2.5 flex items-start justify-between gap-3 cursor-pointer"
                                onClick={() => setExpandedQuestionId(isExpanded ? null : q.id)}
                              >
                                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                  <span className="w-6 h-6 rounded-lg bg-purple-50 text-purple-700 text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                                    {q.questionOrder}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <p className={`text-xs font-bold text-slate-800 ${isExpanded ? '' : 'line-clamp-2'}`}>
                                      {q.prompt}
                                    </p>
                                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-bold">
                                        {q.questionType}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">
                                        Skill: {q.skillCategory}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold">
                                        {q.difficulty}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 font-bold">
                                        Weight: {q.weight}
                                      </span>
                                      {q.correctAnswer && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50/80 text-emerald-700 font-semibold">
                                          <CheckCircle2 className="w-3 h-3" />
                                          Key: {q.correctAnswer}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    await superadminApi.deleteExamQuestion(q.id);
                                    onNotify(`Question #${q.questionOrder} deleted.`, 'info');
                                    load(activeSection.id);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer shrink-0"
                                  title="Delete question"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {isExpanded && q.options && q.options.length > 0 && (
                                <div className="px-4 pb-3 pt-2 border-t border-slate-100 bg-slate-50/50 space-y-1">
                                  <p className="text-[10px] font-bold uppercase text-slate-400">
                                    Answer Options
                                  </p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                    {q.options.map((opt, idx) => {
                                      const isCorrect =
                                        q.correctAnswer &&
                                        opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                                      return (
                                        <div
                                          key={`${q.id}-opt-${idx}`}
                                          className={`px-2.5 py-1.5 rounded-lg text-[11px] border flex items-center justify-between ${
                                            isCorrect
                                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold'
                                              : 'bg-white border-slate-200 text-slate-600'
                                          }`}
                                        >
                                          <span>
                                            {String.fromCharCode(65 + idx)}. {opt}
                                          </span>
                                          {isCorrect && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Pagination Footer */}
                    {filteredQuestions.length > 0 && (
                      <div className="px-5 py-2.5 border-t border-slate-100 bg-white flex items-center justify-between text-[11px] text-slate-500 shrink-0">
                        <span>
                          Showing {(safeQPage - 1) * QUESTIONS_PER_PAGE + 1}–
                          {Math.min(safeQPage * QUESTIONS_PER_PAGE, filteredQuestions.length)} of{' '}
                          <strong>{filteredQuestions.length}</strong> questions
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={safeQPage <= 1}
                            onClick={() => setQPage((p) => Math.max(1, p - 1))}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 font-bold text-slate-700">
                            Page {safeQPage} / {totalQuestionPages}
                          </span>
                          <button
                            type="button"
                            disabled={safeQPage >= totalQuestionPages}
                            onClick={() => setQPage((p) => Math.min(totalQuestionPages, p + 1))}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: ADD QUESTION FORM */}
                {workspaceTab === 'add-question' && (() => {
                  const lowCount = activeSection.questions.filter((q) => q.difficulty === 'Beginner').length;
                  const medCount = activeSection.questions.filter((q) => q.difficulty === 'Intermediate').length;
                  const highCount = activeSection.questions.filter((q) => q.difficulty === 'Advanced').length;
                  const isMc = qType === 'Multiple Choice';
                  const isFillBlank = qType === 'Fill in the Blank';
                  const mcReady =
                    !isMc ||
                    (qOptions.filter((o) => o.trim().length > 0).length >= 2 &&
                      Boolean((qOptions[qCorrectIdx] || '').trim()));

                  return (
                  <div className="flex-1 overflow-y-auto p-5">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleCreateQuestion(false);
                      }}
                      className="max-w-2xl mx-auto space-y-4"
                    >
                      {/* Adaptive CAT Pool Balance Bar */}
                      {activeSection.adaptiveMode && (
                        <div className="rounded-xl bg-violet-50/70 border border-violet-200 p-3 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-violet-900">
                              Stok Bank Soal Adaptive CAT (Target: {activeSection.adaptiveQuestionLimit ?? 10} soal)
                            </span>
                            <span className="text-[11px] text-violet-700">
                              Klik bobot di bawah untuk memilih level soal
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                            {[
                              { diff: 'Beginner', label: 'Low · 10 pts', count: lowCount },
                              { diff: 'Intermediate', label: 'Medium · 20 pts', count: medCount },
                              { diff: 'Advanced', label: 'High · 30 pts', count: highCount },
                            ].map((tier) => {
                              const selected = qDifficulty === tier.diff;
                              return (
                                <button
                                  key={tier.diff}
                                  type="button"
                                  onClick={() => handleDifficultyChange(tier.diff)}
                                  className={`px-3 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                                    selected
                                      ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                                      : 'bg-white text-slate-700 border-violet-200/80 hover:border-violet-400'
                                  }`}
                                >
                                  <p className="text-[10.5px] font-bold">{tier.label}</p>
                                  <p className={`text-xs font-extrabold mt-0.5 ${selected ? 'text-violet-100' : 'text-slate-900'}`}>
                                    {tier.count} soal
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Clean 2-Row Metadata Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Question Type
                          </label>
                          <select
                            value={qType}
                            onChange={(e) => setQType(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-800"
                          >
                            {FIVE_TYPES.map((t) => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Skill Focus
                          </label>
                          <select
                            value={qSkill}
                            onChange={(e) => setQSkill(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-800"
                          >
                            {SIX_SKILLS.map((sk) => (
                              <option key={sk} value={sk}>{sk}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Difficulty Level
                          </label>
                          <select
                            value={qDifficulty}
                            onChange={(e) => handleDifficultyChange(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-800"
                          >
                            <option value="Beginner">Low (Beginner · 10 pts)</option>
                            <option value="Intermediate">Medium (Intermediate · 20 pts)</option>
                            <option value="Advanced">High (Advanced · 30 pts)</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Points (Auto-sync dengan Level)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={qWeight}
                            onChange={(e) => setQWeight(Number(e.target.value) || 10)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Question Order (#)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={qOrder}
                            onChange={(e) => setQOrder(Number(e.target.value) || 1)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white tabular-nums"
                          />
                        </div>
                      </div>

                      {activeSection.adaptiveMode && !isMc && !isFillBlank && (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-800 font-medium">
                          Mode Adaptive CAT memerlukan auto-grading real-time. Gunakan <strong>Multiple Choice</strong> atau <strong>Fill in the Blank</strong> agar bobot soal otomatis naik/turun.
                        </div>
                      )}

                      {classFocusHint && !classFocusHint.startsWith('No class focus') && (
                        <p className="text-[11px] text-slate-500">{classFocusHint}</p>
                      )}

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Question Prompt / Instructions *
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={qPrompt}
                          onChange={(e) => setQPrompt(e.target.value)}
                          placeholder="Tulis pertanyaan, kalimat rumpang, atau instruksi soal..."
                          className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      {isMc ? (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <label className="block text-[11px] font-bold text-slate-700">
                              Answer Choices — klik lingkaran di kiri untuk memilih Jawaban Benar *
                            </label>
                            {qOptions.length < 6 && (
                              <button
                                type="button"
                                onClick={() => setQOptions((prev) => [...prev, ''])}
                                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                              >
                                + Tambah Opsi
                              </button>
                            )}
                          </div>

                          <div className="space-y-2">
                            {qOptions.map((opt, idx) => {
                              const letter = String.fromCharCode(65 + idx);
                              const isCorrect = qCorrectIdx === idx;
                              return (
                                <div
                                  key={idx}
                                  className={`flex items-center gap-2 p-2 rounded-xl border transition-colors ${
                                    isCorrect
                                      ? 'bg-emerald-50/70 border-emerald-300'
                                      : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setQCorrectIdx(idx)}
                                    title="Tandai sebagai jawaban benar"
                                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-extrabold shrink-0 cursor-pointer transition-colors ${
                                      isCorrect
                                        ? 'bg-emerald-600 border-emerald-600 text-white'
                                        : 'border-slate-300 text-slate-500 hover:border-emerald-400'
                                    }`}
                                  >
                                    {letter}
                                  </button>
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setQOptions((prev) =>
                                        prev.map((item, i) => (i === idx ? val : item))
                                      );
                                    }}
                                    placeholder={`Tulis teks pilihan ${letter}...`}
                                    className="flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                                  />
                                  {isCorrect && (
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold shrink-0">
                                      Benar
                                    </span>
                                  )}
                                  {qOptions.length > 2 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setQOptions((prev) => prev.filter((_, i) => i !== idx));
                                        if (qCorrectIdx === idx) setQCorrectIdx(0);
                                        else if (qCorrectIdx > idx) setQCorrectIdx((c) => c - 1);
                                      }}
                                      aria-label={`Remove option ${letter}`}
                                      className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            {isFillBlank
                              ? 'Exact Answer Key (Auto-Graded) *'
                              : 'Reference Answer / Grading Rubric (Optional)'}
                          </label>
                          <input
                            type="text"
                            required={isFillBlank}
                            value={qAnswer}
                            onChange={(e) => setQAnswer(e.target.value)}
                            placeholder={
                              isFillBlank
                                ? 'Masukkan kata/frasa jawaban yang benar...'
                                : 'Panduan penilaian untuk tutor (opsional)...'
                            }
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      )}

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] text-slate-500">
                          {isMc && !mcReady
                            ? 'Isi minimal 2 opsi dan pastikan opsi bertanda "Benar" sudah terisi.'
                            : 'Siap disimpan ke bank soal.'}
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={savingQuestion || !qPrompt.trim() || !mcReady}
                            onClick={() => void handleCreateQuestion(true)}
                            className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            Save &amp; Add Another
                          </button>
                          <button
                            type="submit"
                            disabled={savingQuestion || !qPrompt.trim() || !mcReady}
                            className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            {savingQuestion ? 'Saving...' : 'Save & View List'}
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                  );
                })()}

                {/* TAB 3: SECTION & QUIZ SETTINGS */}
                {workspaceTab === 'settings' && (
                  <div className="flex-1 overflow-y-auto p-5">
                    <form onSubmit={handleSaveSettings} className="max-w-2xl mx-auto space-y-4">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-[#111C4E]">
                        <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                        <span>Quiz &amp; Section Rules ({activeSection.title})</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Time Limit (minutes)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={300}
                            value={editTimeLimit}
                            onChange={(e) => setEditTimeLimit(Number(e.target.value) || 0)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                          />
                          <p className="text-[10px] text-slate-400 mt-0.5">0 = no time limit</p>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Max Attempts
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={50}
                            value={editMaxAttempts}
                            onChange={(e) => setEditMaxAttempts(Number(e.target.value) || 0)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                          />
                          <p className="text-[10px] text-slate-400 mt-0.5">0 = unlimited attempts</p>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Passing Score (%)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={editPassingScore}
                            onChange={(e) => setEditPassingScore(Number(e.target.value) || 0)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Navigation Mode
                          </label>
                          <select
                            value={editMode}
                            onChange={(e) => setEditMode(e.target.value as 'sequential' | 'flexible')}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                          >
                            <option value="flexible">Flexible (Free Navigation)</option>
                            <option value="sequential">Sequential (Ordered)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Review Policy
                          </label>
                          <select
                            value={editReviewPolicy}
                            onChange={(e) => setEditReviewPolicy(e.target.value as ExamSection['reviewPolicy'])}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                          >
                            <option value="full_review">Score + Answer Key</option>
                            <option value="score_only">Score Only</option>
                            <option value="after_deadline">After Deadline</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Status
                          </label>
                          <select
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value as ExamSection['status'])}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                          >
                            <option value="Published">Published</option>
                            <option value="Draft">Draft</option>
                            <option value="Archived">Archived</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-5 pt-1">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editShuffleQ}
                            onChange={(e) => setEditShuffleQ(e.target.checked)}
                            className="w-4 h-4 accent-indigo-600"
                          />
                          <span>Shuffle Questions</span>
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editShuffleO}
                            onChange={(e) => setEditShuffleO(e.target.checked)}
                            className="w-4 h-4 accent-indigo-600"
                          />
                          <span>Shuffle Options</span>
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-violet-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editAdaptive}
                            onChange={(e) => setEditAdaptive(e.target.checked)}
                            className="w-4 h-4 accent-violet-600"
                          />
                          <span>Adaptive CAT (Low / Medium / High)</span>
                        </label>
                      </div>
                      {editAdaptive && (
                        <div className="rounded-xl bg-violet-50/70 border border-violet-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <p className="text-violet-900">
                            Mode Adaptif aktif: No. 1 mulai <strong>Medium</strong>, benar -&gt; <strong>High</strong>, salah -&gt; <strong>Low</strong>. Pastikan bank soal punya variasi Low/Medium/High.
                          </p>
                          <label className="inline-flex items-center gap-1.5 font-semibold text-violet-900">
                            <span>Target Soal:</span>
                            <input
                              type="number"
                              min={3}
                              max={50}
                              value={editAdaptiveLimit}
                              onChange={(e) => setEditAdaptiveLimit(Number(e.target.value) || 10)}
                              className="w-16 px-2 py-1 rounded-lg border border-violet-300 bg-white text-xs font-bold"
                            />
                          </label>
                        </div>
                      )}

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        {!confirmDeleteSection ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSection(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete This Section</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-rose-600">Delete section &amp; all its questions?</span>
                            <button
                              type="button"
                              onClick={handleDeleteSection}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                            >
                              Yes, Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSection(false)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={savingSettings}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          {savingSettings ? 'Saving...' : 'Save Settings'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
