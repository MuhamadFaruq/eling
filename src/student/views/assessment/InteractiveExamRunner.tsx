import React, { useEffect, useState, useMemo } from 'react';
import { CheckCircle2, ClipboardCheck, Lock, Save, Send, Eye, Shuffle, ListOrdered } from 'lucide-react';
import { studentApi } from '../../services/studentApi';

interface ExamQuestion {
  id: string;
  questionOrder: number;
  questionType: string;
  skillCategory: string;
  difficulty: string;
  weight: number;
  prompt: string;
  options: string[];
}

interface ExamSection {
  id: string;
  title: string;
  sectionOrder: number;
  navigationMode: 'sequential' | 'flexible';
  programCode: string;
  timeLimitMinutes?: number;
  maxAttempts?: number;
  passingScore?: number;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  reviewPolicy?: 'full_review' | 'score_only' | 'after_deadline';
  questions: ExamQuestion[];
  draftStatus: 'draft' | 'submitted';
  savedAnswers: Record<string, string>;
  totalScore: number | null;
  attemptsUsed?: number;
  skillBreakdown: Record<string, { earned: number; possible: number }>;
}

export const InteractiveExamRunner: React.FC = () => {
  const [sections, setSections] = useState<ExamSection[]>([]);
  const [activeSecId, setActiveSecId] = useState<string | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [reviewMode, setReviewMode] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    studentApi
      .getExams()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setSections(res.data);
          if (res.data.length > 0 && !activeSecId) {
            const first = res.data[0];
            setActiveSecId(first.id);
            setAnswers(first.savedAnswers || {});
          }
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  if (sections.length === 0) return null;

  const activeSection = sections.find((s) => s.id === activeSecId) || sections[0]!;
  const questions = useMemo(() => {
    if (!activeSection) return [];
    const list = [...activeSection.questions];
    if (activeSection.shuffleQuestions) {
      // Deterministic shuffle for exam session
      return list.sort((a, b) => {
        const hashA = (Number(a.id || 1) * 9301 + 49297) % 233280;
        const hashB = (Number(b.id || 1) * 9301 + 49297) % 233280;
        return hashA - hashB;
      });
    }
    return list.sort((a, b) => a.questionOrder - b.questionOrder);
  }, [activeSection]);
  const activeQ = questions[currentIdx];

  const isSectionLocked = (sec: ExamSection, idx: number) => {
    if (sec.navigationMode !== 'sequential' || idx === 0) return false;
    const prev = sections[idx - 1];
    return prev && prev.draftStatus !== 'submitted';
  };

  const handleSelectSection = (sec: ExamSection) => {
    setActiveSecId(sec.id);
    setAnswers(sec.savedAnswers || {});
    setCurrentIdx(0);
    setReviewMode(false);
  };

  const handleSaveDraft = async () => {
    try {
      await studentApi.saveExamDraft(activeSection.id, answers);
      setSaveBanner('Draft answers auto-saved.');
      setTimeout(() => setSaveBanner(null), 2500);
    } catch {}
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await studentApi.submitExam(activeSection.id, answers);
      if (res?.success) {
        setReviewMode(false);
        setSaveBanner(`Exam submitted successfully! Score: ${res.data.totalScore}/100`);
        load();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = questions.filter((q) => String(answers[q.id] || '').trim().length > 0).length;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ClipboardCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Interactive Assessment & Test Sections (6-Skill Evaluated)
            </h3>
            <p className="text-[11px] text-slate-500">
              Navigate answered/unanswered items, save drafts, and review before submitting.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {activeSection.shuffleQuestions ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 text-[11px] font-bold border border-purple-200">
              <Shuffle className="w-3 h-3 text-purple-600" />
              <span>Soal Diacak</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold border border-indigo-200">
              <ListOrdered className="w-3 h-3 text-indigo-600" />
              <span>Soal Berurutan</span>
            </span>
          )}
          {saveBanner && (
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
              {saveBanner}
            </span>
          )}
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {sections.map((sec, idx) => {
          const locked = isSectionLocked(sec, idx);
          const isSelected = sec.id === activeSection.id;
          return (
            <button
              key={sec.id}
              type="button"
              disabled={locked}
              onClick={() => handleSelectSection(sec)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border shrink-0 flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                isSelected
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-300'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              {locked && <Lock className="w-3 h-3" />}
              <span>{sec.title}</span>
              {sec.draftStatus === 'submitted' && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              )}
            </button>
          );
        })}
      </div>

      {questions.length === 0 ? (
        <p className="text-xs text-slate-400 py-4 text-center">No questions in this section yet.</p>
      ) : activeSection.draftStatus === 'submitted' ? (
        <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/70 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-emerald-900">
              Section Completed — Final Score: {activeSection.totalScore ?? 0}/100
            </p>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                (activeSection.totalScore ?? 0) >= (activeSection.passingScore ?? 70)
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-100 text-rose-700'
              }`}
            >
              {(activeSection.totalScore ?? 0) >= (activeSection.passingScore ?? 70)
                ? `PASSED (Min ${activeSection.passingScore ?? 70})`
                : `NOT PASSED (Min ${activeSection.passingScore ?? 70})`}
            </span>
          </div>
          <p className="text-[11px] text-slate-600">
            Attempts: {activeSection.attemptsUsed ?? 1}/{activeSection.maxAttempts || '∞'} · Policy:{' '}
            {activeSection.reviewPolicy || 'full_review'}
          </p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(activeSection.skillBreakdown || {}).map(([skill, val]) => (
              <span key={skill} className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-xs font-bold text-slate-700">
                {skill}: {val.earned}/{val.possible}
              </span>
            ))}
          </div>
        </div>
      ) : reviewMode ? (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <h4 className="text-xs font-extrabold text-slate-800">
            Pre-Submit Review ({answeredCount}/{questions.length} Answered)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {questions.map((q, idx) => {
              const hasAns = String(answers[q.id] || '').trim().length > 0;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setReviewMode(false);
                  }}
                  className={`p-2.5 rounded-lg border text-left text-xs flex items-center justify-between cursor-pointer ${
                    hasAns ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  <span className="truncate font-semibold">
                    #{idx + 1}. {q.prompt}
                  </span>
                  <span className="text-[10px] font-bold shrink-0 ml-2">
                    {hasAns ? 'Answered' : 'Unanswered'}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReviewMode(false)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200 cursor-pointer"
            >
              Back to Review
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Submitting...' : 'Submit Final'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Question Navigator */}
          <div className="lg:col-span-3 p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
            <p className="text-[11px] font-bold text-slate-600">
              Question Navigator ({answeredCount}/{questions.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, idx) => {
                const isAnswered = String(answers[q.id] || '').trim().length > 0;
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold border cursor-pointer ${
                      isCurrent
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : isAnswered
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Question Body */}
          {activeQ && (
            <div className="lg:col-span-9 p-4 rounded-xl bg-slate-50/70 border border-slate-100 space-y-3">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-indigo-700">
                  Question {currentIdx + 1} of {questions.length} · {activeQ.questionType}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 font-bold text-slate-600">
                  Skill: {activeQ.skillCategory} · Weight {activeQ.weight}
                </span>
              </div>

              <p className="text-sm font-bold text-slate-800">{activeQ.prompt}</p>

              {activeQ.questionType === 'Multiple Choice' && activeQ.options.length > 0 ? (
                <div className="space-y-2">
                  {activeQ.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [activeQ.id]: opt }))}
                      className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        answers[activeQ.id] === opt
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : activeQ.questionType === 'Fill in the Blank' ? (
                <input
                  type="text"
                  value={answers[activeQ.id] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [activeQ.id]: e.target.value }))}
                  placeholder="Type the missing word or phrase..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <textarea
                  rows={3}
                  value={answers[activeQ.id] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [activeQ.id]: e.target.value }))}
                  placeholder="Write your direct answer here..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>
                <div className="flex items-center gap-2">
                  {currentIdx > 0 && (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => i - 1)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Previous
                    </button>
                  )}
                  {currentIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => i + 1)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Next
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReviewMode(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Review & Submit</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
