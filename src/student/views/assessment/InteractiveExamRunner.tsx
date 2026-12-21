import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  Play,
  RotateCcw,
  Save,
  Send,
  Eye,
  Shuffle,
  ListOrdered,
  AlertCircle,
} from 'lucide-react';
import { studentApi } from '../../services/studentApi';

interface ExamQuestion {
  id: string;
  questionOrder: number;
  questionType: string;
  skillCategory: string;
  difficulty: string;
  adaptiveTier?: 'Low' | 'Medium' | 'High';
  weight: number;
  prompt: string;
  options: string[];
}

interface AdaptiveSummary {
  tiers: {
    Low: { asked: number; correct: number };
    Medium: { asked: number; correct: number };
    High: { asked: number; correct: number };
  };
  weightedEarned: number;
  weightedPossible: number;
  score100: number;
  abilityLevel: string;
  path: { step: number; tier: 'Low' | 'Medium' | 'High'; correct: boolean; weight: number }[];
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
  adaptiveMode?: boolean;
  adaptiveQuestionLimit?: number;
  adaptiveCurrentQuestion?: ExamQuestion | null;
  adaptiveProgress?: {
    currentTier: 'Low' | 'Medium' | 'High';
    answeredCount: number;
    limit: number;
    finished: boolean;
  } | null;
  adaptiveSummary?: AdaptiveSummary | null;
  poolCount?: number;
  reviewPolicy?: 'full_review' | 'score_only' | 'after_deadline';
  questions: ExamQuestion[];
  draftStatus: 'draft' | 'submitted' | 'needs_grading' | 'graded';
  startedAt?: string | null;
  expiresAt?: string | null;
  savedAnswers: Record<string, string>;
  totalScore: number | null;
  attemptsUsed?: number;
  skillBreakdown: Record<string, { earned: number; possible: number }>;
}

function formatSeconds(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface InteractiveExamRunnerProps {
  showEmptyState?: boolean;
}

export const InteractiveExamRunner: React.FC<InteractiveExamRunnerProps> = ({
  showEmptyState = false,
}) => {
  const [sections, setSections] = useState<ExamSection[]>([]);
  const [activeSecId, setActiveSecId] = useState<string | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [reviewMode, setReviewMode] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [starting, setStarting] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [adaptiveAnswer, setAdaptiveAnswer] = useState('');
  const [adaptiveFeedback, setAdaptiveFeedback] = useState<string | null>(null);
  const [adaptiveSubmitting, setAdaptiveSubmitting] = useState(false);
  const autoSubmittedRef = useRef<string | null>(null);
  const dirtyRef = useRef(false);

  const load = useCallback((preferredId?: string) => {
    studentApi
      .getExams()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setSections(res.data);
          if (res.data.length > 0) {
            const targetId = preferredId || activeSecId;
            const matched = res.data.find((s: ExamSection) => s.id === targetId) || res.data[0];
            setActiveSecId(matched.id);
            setAnswers(matched.savedAnswers || {});
            dirtyRef.current = false;
          }
        }
      })
      .catch(() => {});
  }, [activeSecId]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeSection = useMemo(
    () => sections.find((s) => s.id === activeSecId) || sections[0] || null,
    [sections, activeSecId]
  );

  // Questions & options are already ordered/shuffled authoritatively on the server per attempt seed
  const questions = useMemo(() => activeSection?.questions || [], [activeSection]);

  const isCompleted = Boolean(
    activeSection &&
      (activeSection.draftStatus === 'submitted' ||
        activeSection.draftStatus === 'needs_grading' ||
        activeSection.draftStatus === 'graded')
  );

  const isAdaptiveMode = Boolean(activeSection?.adaptiveMode);
  const needsStart = Boolean(
    activeSection &&
      !isCompleted &&
      !activeSection.startedAt &&
      (isAdaptiveMode || Number(activeSection.timeLimitMinutes ?? 0) > 0)
  );

  const canRetake = Boolean(
    activeSection &&
      isCompleted &&
      (Number(activeSection.maxAttempts ?? 3) === 0 ||
        Number(activeSection.attemptsUsed ?? 0) < Number(activeSection.maxAttempts ?? 3))
  );

  // Guard against accidental tab close or refresh during an active timed/adaptive exam
  const isExamInProgress = Boolean(activeSection && !isCompleted && !needsStart);
  useEffect(() => {
    if (!isExamInProgress) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isExamInProgress]);

  const handleSubmit = useCallback(async () => {
    if (!activeSection || submitting) return;
    setSubmitting(true);
    setErrorBanner(null);
    try {
      const res = await studentApi.submitExam(activeSection.id, answers);
      if (res?.success) {
        setReviewMode(false);
        dirtyRef.current = false;
        const msg =
          res.data.status === 'needs_grading'
            ? 'Exam submitted! Subjective answers sent to your teacher for grading.'
            : `Exam submitted successfully! Score: ${res.data.totalScore ?? 0}/100`;
        setSaveBanner(msg);
        load(activeSection.id);
      }
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to submit exam.');
    } finally {
      setSubmitting(false);
    }
  }, [activeSection, answers, submitting, load]);

  // Live server-synced countdown timer + auto-submit on expiry
  useEffect(() => {
    if (!activeSection || isCompleted || !activeSection.expiresAt) {
      setRemainingSeconds(null);
      return;
    }
    const expiresMs = new Date(activeSection.expiresAt).getTime();
    if (Number.isNaN(expiresMs)) {
      setRemainingSeconds(null);
      return;
    }
    const tick = () => {
      const diff = Math.ceil((expiresMs - Date.now()) / 1000);
      setRemainingSeconds(Math.max(0, diff));
      if (diff <= 0 && autoSubmittedRef.current !== `${activeSection.id}:${activeSection.expiresAt}`) {
        autoSubmittedRef.current = `${activeSection.id}:${activeSection.expiresAt}`;
        void handleSubmit();
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [activeSection, isCompleted, handleSubmit]);

  // Debounced auto-save draft every 5s when answers change
  useEffect(() => {
    if (!activeSection || isCompleted || needsStart || !dirtyRef.current) return;
    const timeout = window.setTimeout(() => {
      studentApi
        .saveExamDraft(activeSection.id, answers)
        .then(() => {
          dirtyRef.current = false;
          setSaveBanner('Draft auto-saved.');
          window.setTimeout(() => setSaveBanner(null), 2000);
        })
        .catch(() => {});
    }, 5000);
    return () => window.clearTimeout(timeout);
  }, [answers, activeSection, isCompleted, needsStart]);

  if (!activeSection || sections.length === 0) {
    if (!showEmptyState) return null;
    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center space-y-2 shadow-xs">
        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
          <ClipboardCheck className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Belum Ada Paket Kuis / Ujian Aktif
        </h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Paket soal resmi dari database untuk program Anda akan tampil di sini setelah diterbitkan oleh Superadmin.
        </p>
      </div>
    );
  }

  const activeQ = questions[currentIdx];

  const isSectionLocked = (sec: ExamSection, idx: number) => {
    if (sec.navigationMode !== 'sequential' || idx === 0) return false;
    const prev = sections[idx - 1];
    return (
      prev &&
      prev.draftStatus !== 'submitted' &&
      prev.draftStatus !== 'needs_grading' &&
      prev.draftStatus !== 'graded'
    );
  };

  const handleSelectSection = (sec: ExamSection) => {
    setActiveSecId(sec.id);
    setAnswers(sec.savedAnswers || {});
    dirtyRef.current = false;
    setCurrentIdx(0);
    setReviewMode(false);
    setErrorBanner(null);
  };

  const handleStartOrRetake = async () => {
    setStarting(true);
    setErrorBanner(null);
    try {
      await studentApi.startExam(activeSection.id);
      setAnswers({});
      setAdaptiveAnswer('');
      setAdaptiveFeedback(null);
      setCurrentIdx(0);
      setReviewMode(false);
      dirtyRef.current = false;
      setSaveBanner(
        activeSection.adaptiveMode
          ? 'Adaptive CAT dimulai dari level Medium.'
          : 'Exam attempt started. Timer is running.'
      );
      window.setTimeout(() => setSaveBanner(null), 2500);
      load(activeSection.id);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Unable to start exam attempt.');
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitAdaptiveAnswer = async () => {
    if (!activeSection?.adaptiveCurrentQuestion || !adaptiveAnswer.trim() || adaptiveSubmitting) return;
    setAdaptiveSubmitting(true);
    setErrorBanner(null);
    try {
      const res = await studentApi.answerAdaptiveQuestion(
        activeSection.id,
        activeSection.adaptiveCurrentQuestion.id,
        adaptiveAnswer.trim()
      );
      if (res?.success && res.data) {
        const last = res.data.lastResult;
        setAdaptiveAnswer('');
        if (res.data.finished) {
          setAdaptiveFeedback(
            `Adaptive CAT selesai! Skor Akhir: ${res.data.totalScore}/100 (${res.data.adaptiveSummary?.abilityLevel || ''})`
          );
          setSaveBanner(`Adaptive CAT selesai! Skor: ${res.data.totalScore}/100`);
        } else if (last) {
          setAdaptiveFeedback(
            last.correct
              ? `Jawaban benar (${last.previousTier}) -> lanjut ke bobot ${last.nextTier}`
              : `Jawaban kurang tepat (${last.previousTier}) -> disesuaikan ke bobot ${last.nextTier}`
          );
        }
        load(activeSection.id);
      }
    } catch (err: any) {
      setErrorBanner(err?.message || 'Gagal mengirim jawaban adaptif.');
    } finally {
      setAdaptiveSubmitting(false);
    }
  };

  const handleSaveDraft = async () => {
    setErrorBanner(null);
    try {
      await studentApi.saveExamDraft(activeSection.id, answers);
      dirtyRef.current = false;
      setSaveBanner('Draft answers saved.');
      setTimeout(() => setSaveBanner(null), 2500);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to save draft.');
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
              Navigate answered/unanswered items, auto-save drafts, and review before submitting.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {remainingSeconds !== null && !isCompleted && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${
                remainingSeconds <= 120
                  ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{formatSeconds(remainingSeconds)}</span>
            </span>
          )}
          {activeSection.adaptiveMode ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 text-[11px] font-bold border border-violet-200">
              <span>Adaptive CAT (Low / Med / High)</span>
            </span>
          ) : activeSection.shuffleQuestions ? (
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

      {errorBanner && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {sections.map((sec, idx) => {
          const locked = isSectionLocked(sec, idx);
          const isSelected = sec.id === activeSection.id;
          const secDone =
            sec.draftStatus === 'submitted' ||
            sec.draftStatus === 'needs_grading' ||
            sec.draftStatus === 'graded';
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
              {secDone && (
                <CheckCircle2
                  className={`w-3.5 h-3.5 ${
                    sec.draftStatus === 'needs_grading' ? 'text-amber-500' : 'text-emerald-600'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {!isAdaptiveMode && questions.length === 0 ? (
        <p className="text-xs text-slate-400 py-4 text-center">No questions in this section yet.</p>
      ) : isAdaptiveMode && (activeSection.poolCount ?? 0) === 0 ? (
        <p className="text-xs text-slate-400 py-4 text-center">No questions in this adaptive bank yet.</p>
      ) : isCompleted ? (
        <div
          className={`p-4 rounded-xl border space-y-2.5 ${
            activeSection.draftStatus === 'needs_grading'
              ? 'bg-amber-50/70 border-amber-200/80'
              : 'bg-emerald-50/70 border-emerald-200/70'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-slate-900">
              {activeSection.draftStatus === 'needs_grading'
                ? activeSection.totalScore !== null
                  ? `Menunggu Penilaian Guru — Skor Objektif Sementara: ${activeSection.totalScore}/100`
                  : 'Menunggu Penilaian Guru (Subjective Responses Submitted)'
                : `Section Completed — Final Score: ${activeSection.totalScore ?? 0}/100`}
            </p>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                activeSection.draftStatus === 'needs_grading'
                  ? 'bg-amber-500 text-white'
                  : (activeSection.totalScore ?? 0) >= (activeSection.passingScore ?? 70)
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-100 text-rose-700'
              }`}
            >
              {activeSection.draftStatus === 'needs_grading'
                ? 'NEEDS GRADING'
                : (activeSection.totalScore ?? 0) >= (activeSection.passingScore ?? 70)
                ? `PASSED (Min ${activeSection.passingScore ?? 70})`
                : `NOT PASSED (Min ${activeSection.passingScore ?? 70})`}
            </span>
          </div>
          {activeSection.adaptiveMode && activeSection.adaptiveSummary && (
            <div className="rounded-xl bg-white/90 border border-violet-200/80 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-violet-900">
                  Adaptive CAT Breakdown · {activeSection.adaptiveSummary.abilityLevel}
                </span>
                <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                  Weighted Points: {activeSection.adaptiveSummary.weightedEarned} /{' '}
                  {activeSection.adaptiveSummary.weightedPossible}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px] tabular-nums">
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2">
                  <p className="font-bold text-slate-700">Low (10 pts)</p>
                  <p className="text-slate-600 mt-0.5">
                    {activeSection.adaptiveSummary.tiers.Low.correct}/
                    {activeSection.adaptiveSummary.tiers.Low.asked} benar
                  </p>
                </div>
                <div className="rounded-lg bg-amber-50/70 border border-amber-200/80 p-2">
                  <p className="font-bold text-amber-800">Medium (20 pts)</p>
                  <p className="text-amber-700 mt-0.5">
                    {activeSection.adaptiveSummary.tiers.Medium.correct}/
                    {activeSection.adaptiveSummary.tiers.Medium.asked} benar
                  </p>
                </div>
                <div className="rounded-lg bg-violet-50/80 border border-violet-200/80 p-2">
                  <p className="font-bold text-violet-800">High (30 pts)</p>
                  <p className="text-violet-700 mt-0.5">
                    {activeSection.adaptiveSummary.tiers.High.correct}/
                    {activeSection.adaptiveSummary.tiers.High.asked} benar
                  </p>
                </div>
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-slate-600">
              Attempts: {activeSection.attemptsUsed ?? 1}/{activeSection.maxAttempts || '∞'} · Policy:{' '}
              {activeSection.reviewPolicy || 'full_review'}
            </p>
            {canRetake && (
              <button
                type="button"
                disabled={starting}
                onClick={handleStartOrRetake}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{starting ? 'Starting...' : 'Retake Section'}</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(activeSection.skillBreakdown || {}).map(([skill, val]) => (
              <span key={skill} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700">
                {skill}: {val.earned}/{val.possible}
              </span>
            ))}
          </div>
        </div>
      ) : needsStart ? (
        <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-slate-800">{activeSection.title}</p>
            <p className="text-xs text-slate-500">
              {questions.length} soal · Batas waktu {activeSection.timeLimitMinutes} menit · Maksimal{' '}
              {activeSection.maxAttempts || '∞'} percobaan (Passing Score: {activeSection.passingScore ?? 70})
            </p>
          </div>
          <button
            type="button"
            disabled={starting}
            onClick={handleStartOrRetake}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-xs cursor-pointer disabled:opacity-60"
          >
            <Play className="w-3.5 h-3.5" />
            <span>
              {starting
                ? 'Memulai Ujian...'
                : isAdaptiveMode
                  ? 'Mulai Adaptive CAT (Start di Medium)'
                  : 'Mulai Ujian (Start Attempt)'}
            </span>
          </button>
        </div>
      ) : isAdaptiveMode && activeSection.adaptiveCurrentQuestion ? (
        <div className="p-4 sm:p-5 rounded-2xl border border-violet-200/80 bg-violet-50/20 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/70">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold tabular-nums">
                Soal {(activeSection.adaptiveProgress?.answeredCount ?? 0) + 1} /{' '}
                {activeSection.adaptiveProgress?.limit ?? activeSection.adaptiveQuestionLimit ?? 10}
              </span>
              <span
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                  activeSection.adaptiveCurrentQuestion.adaptiveTier === 'High'
                    ? 'bg-violet-100 text-violet-800 border-violet-300'
                    : activeSection.adaptiveCurrentQuestion.adaptiveTier === 'Low'
                      ? 'bg-slate-100 text-slate-700 border-slate-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}
              >
                Bobot: {activeSection.adaptiveCurrentQuestion.adaptiveTier || 'Medium'} (
                {activeSection.adaptiveCurrentQuestion.weight} pts)
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                {activeSection.adaptiveCurrentQuestion.skillCategory}
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              Mode Adaptif · Tanpa Backtracking
            </span>
          </div>

          {adaptiveFeedback && (
            <div className="rounded-xl bg-white border border-violet-200 px-3 py-2 text-xs font-semibold text-violet-800">
              {adaptiveFeedback}
            </div>
          )}

          <p className="text-sm font-bold text-slate-900 leading-relaxed">
            {activeSection.adaptiveCurrentQuestion.prompt}
          </p>

          {activeSection.adaptiveCurrentQuestion.options.length > 0 ? (
            <div className="space-y-2">
              {activeSection.adaptiveCurrentQuestion.options.map((opt, idx) => {
                const selected = adaptiveAnswer === opt;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAdaptiveAnswer(opt)}
                    className={`w-full text-left p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      selected
                        ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-violet-300 hover:bg-violet-50/40'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <textarea
              rows={3}
              value={adaptiveAnswer}
              onChange={(e) => setAdaptiveAnswer(e.target.value)}
              placeholder="Ketik jawaban Anda di sini..."
              className="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
            <p className="text-[11px] text-slate-500">
              Jawaban akan langsung dikunci untuk menentukan bobot soal berikutnya.
            </p>
            <button
              type="button"
              disabled={!adaptiveAnswer.trim() || adaptiveSubmitting}
              onClick={() => void handleSubmitAdaptiveAnswer()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{adaptiveSubmitting ? 'Menilai...' : 'Kunci & Soal Berikutnya'}</span>
            </button>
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
                      onClick={() => {
                        dirtyRef.current = true;
                        setAnswers((prev) => ({ ...prev, [activeQ.id]: opt }));
                      }}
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
                  onChange={(e) => {
                    dirtyRef.current = true;
                    setAnswers((prev) => ({ ...prev, [activeQ.id]: e.target.value }));
                  }}
                  placeholder="Type the missing word or phrase..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <textarea
                  rows={3}
                  value={answers[activeQ.id] || ''}
                  onChange={(e) => {
                    dirtyRef.current = true;
                    setAnswers((prev) => ({ ...prev, [activeQ.id]: e.target.value }));
                  }}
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
