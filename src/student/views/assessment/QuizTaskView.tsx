import React, { useEffect, useMemo, useState } from 'react';
import {
  Gamepad2,
  ChevronRight,
  ChevronLeft,
  Clock,
  RotateCcw,
  Trophy,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Send,
  Eye,
  Flag,
  AlertTriangle,
  Play,
  XCircle,
} from 'lucide-react';
import { QuizQuestionData } from '../../models/assessmentTaskModel';

interface QuizTaskViewProps {
  quiz: QuizQuestionData;
  onSelectOption: (key: string) => void;
  onNext: () => void;
  onPrev: () => void;
}

interface QuizBankItem {
  number: number;
  skill: string;
  prompt: string;
  options: { key: string; text: string }[];
  correctKey: string;
}

const QUIZ_STORAGE_KEY = 'elingway_quiz_session_unit3_vocab_v1';
const QUIZ_DURATION_SECONDS = 15 * 60;

const QUIZ_QUESTION_BANK: QuizBankItem[] = [
  {
    number: 1,
    skill: 'Vocabulary',
    prompt: 'Which of the following is the best meaning of the word "facility" in the context of a university?',
    options: [
      { key: 'A', text: 'A person who works at a university' },
      { key: 'B', text: 'A building or service provided for a particular purpose' },
      { key: 'C', text: 'A type of academic subject' },
      { key: 'D', text: 'A university admission requirement' },
    ],
    correctKey: 'B',
  },
  {
    number: 2,
    skill: 'Vocabulary',
    prompt: 'Where do students usually go on campus to borrow academic books and study quietly?',
    options: [
      { key: 'A', text: 'The cafeteria' },
      { key: 'B', text: 'The gymnasium' },
      { key: 'C', text: 'The university library' },
      { key: 'D', text: 'The parking lot' },
    ],
    correctKey: 'C',
  },
  {
    number: 3,
    skill: 'Grammar',
    prompt: 'Choose the correct sentence to ask for directions politely on campus:',
    options: [
      { key: 'A', text: 'Tell me where is the registrar office.' },
      { key: 'B', text: 'Could you tell me where the registrar office is?' },
      { key: 'C', text: 'Where the registrar office is located?' },
      { key: 'D', text: 'You show me registrar office now.' },
    ],
    correctKey: 'B',
  },
  {
    number: 4,
    skill: 'Vocabulary',
    prompt: 'What does the term "syllabus" refer to in a university course?',
    options: [
      { key: 'A', text: 'An outline of topics, schedule, and grading criteria for a course' },
      { key: 'B', text: 'A student identification card' },
      { key: 'C', text: 'A laboratory safety manual' },
      { key: 'D', text: 'A tuition payment receipt' },
    ],
    correctKey: 'A',
  },
  {
    number: 5,
    skill: 'Vocabulary',
    prompt: 'A "lecture hall" is primarily designed for:',
    options: [
      { key: 'A', text: 'Preparing meals for students' },
      { key: 'B', text: 'Large classes where a professor delivers presentations' },
      { key: 'C', text: 'Overnight student accommodation' },
      { key: 'D', text: 'Sports competitions' },
    ],
    correctKey: 'B',
  },
  {
    number: 6,
    skill: 'Grammar',
    prompt: 'The language laboratory ___ open until 8:00 PM on weekdays.',
    options: [
      { key: 'A', text: 'are' },
      { key: 'B', text: 'were' },
      { key: 'C', text: 'is' },
      { key: 'D', text: 'be' },
    ],
    correctKey: 'C',
  },
  {
    number: 7,
    skill: 'Reading',
    prompt: 'If a campus announcement states "Attendance is mandatory", it means students:',
    options: [
      { key: 'A', text: 'May skip the session freely' },
      { key: 'B', text: 'Are required to attend' },
      { key: 'C', text: 'Only attend if invited' },
      { key: 'D', text: 'Should attend online only' },
    ],
    correctKey: 'B',
  },
  {
    number: 8,
    skill: 'Vocabulary',
    prompt: 'Which office helps students with course registration and official academic transcripts?',
    options: [
      { key: 'A', text: 'The Registrar Office' },
      { key: 'B', text: 'The Athletics Department' },
      { key: 'C', text: 'The Campus Bookstore' },
      { key: 'D', text: 'The Maintenance Unit' },
    ],
    correctKey: 'A',
  },
  {
    number: 9,
    skill: 'Grammar',
    prompt: 'Students ___ submit their assignments before the deadline to avoid penalties.',
    options: [
      { key: 'A', text: 'must' },
      { key: 'B', text: 'must to' },
      { key: 'C', text: 'musts' },
      { key: 'D', text: 'musting' },
    ],
    correctKey: 'A',
  },
  {
    number: 10,
    skill: 'Vocabulary',
    prompt: 'What is a "dormitory" (dorm) at a university?',
    options: [
      { key: 'A', text: 'A computer science research lab' },
      { key: 'B', text: 'A residential building where students live on campus' },
      { key: 'C', text: 'A place to buy textbooks' },
      { key: 'D', text: 'An administrative meeting room' },
    ],
    correctKey: 'B',
  },
];

interface PersistedQuizSession {
  phase: 'in-progress' | 'submitted';
  currentIdx: number;
  answers: Record<number, string>;
  flagged: number[];
  endsAt: number;
  attemptsUsed: number;
  autoSubmittedByTimeout?: boolean;
}

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const QuizTaskView: React.FC<QuizTaskViewProps> = ({
  quiz,
  onSelectOption,
}) => {
  const [phase, setPhase] = useState<'idle' | 'in-progress' | 'submitted'>('idle');
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [flagged, setFlagged] = useState<number[]>([]);
  const [endsAt, setEndsAt] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(QUIZ_DURATION_SECONDS);
  const [attemptsUsed, setAttemptsUsed] = useState<number>(quiz.attemptsUsed);
  const [hasSavedSession, setHasSavedSession] = useState<boolean>(false);
  const [showSubmitModal, setShowSubmitModal] = useState<boolean>(false);
  const [showReview, setShowReview] = useState<boolean>(false);
  const [autoSubmittedByTimeout, setAutoSubmittedByTimeout] = useState<boolean>(false);

  // 1. Recover interrupted session from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(QUIZ_STORAGE_KEY);
      if (!raw) return;
      const saved: PersistedQuizSession = JSON.parse(raw);
      if (saved.phase === 'in-progress' && saved.endsAt) {
        const remaining = Math.floor((saved.endsAt - Date.now()) / 1000);
        setAnswers(saved.answers || {});
        setFlagged(Array.isArray(saved.flagged) ? saved.flagged : []);
        setCurrentIdx(saved.currentIdx || 0);
        setAttemptsUsed(saved.attemptsUsed || quiz.attemptsUsed);
        if (remaining <= 0) {
          // Time expired while user was away -> auto-submit
          setSecondsLeft(0);
          setAutoSubmittedByTimeout(true);
          setPhase('submitted');
          localStorage.setItem(
            QUIZ_STORAGE_KEY,
            JSON.stringify({ ...saved, phase: 'submitted', autoSubmittedByTimeout: true })
          );
        } else {
          setEndsAt(saved.endsAt);
          setSecondsLeft(remaining);
          setHasSavedSession(true);
        }
      }
    } catch {
      // Ignore corrupt storage
    }
  }, [quiz.attemptsUsed]);

  // 2. Auto-save session on every answer/flag/navigation change while in-progress
  useEffect(() => {
    if (phase !== 'in-progress' || !endsAt) return;
    const payload: PersistedQuizSession = {
      phase: 'in-progress',
      currentIdx,
      answers,
      flagged,
      endsAt,
      attemptsUsed,
    };
    try {
      localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(payload));
    } catch {}
  }, [phase, currentIdx, answers, flagged, endsAt, attemptsUsed]);

  // 3. Warn user before closing/refreshing tab while quiz is in progress
  useEffect(() => {
    if (phase !== 'in-progress') return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [phase]);

  // 4. Real-time countdown synced to wall-clock endsAt (accurate even if tab sleeps)
  useEffect(() => {
    if (phase !== 'in-progress' || !endsAt) return;
    const tick = () => {
      const remaining = Math.floor((endsAt - Date.now()) / 1000);
      if (remaining <= 0) {
        setSecondsLeft(0);
        setShowSubmitModal(false);
        setAutoSubmittedByTimeout(true);
        setPhase('submitted');
        try {
          localStorage.removeItem(QUIZ_STORAGE_KEY);
        } catch {}
      } else {
        setSecondsLeft(remaining);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [phase, endsAt]);

  const totalQuestions = QUIZ_QUESTION_BANK.length;
  const activeQuestion = QUIZ_QUESTION_BANK[currentIdx]!;

  const summary = useMemo(() => {
    const answeredNums: number[] = [];
    const unansweredNums: number[] = [];
    for (const q of QUIZ_QUESTION_BANK) {
      if (answers[q.number]) answeredNums.push(q.number);
      else unansweredNums.push(q.number);
    }
    return {
      answeredCount: answeredNums.length,
      unansweredCount: unansweredNums.length,
      unansweredNums,
      flaggedCount: flagged.length,
      progressPercent: Math.round((answeredNums.length / totalQuestions) * 100),
    };
  }, [answers, flagged, totalQuestions]);

  const finalScore = useMemo(() => {
    let correct = 0;
    for (const q of QUIZ_QUESTION_BANK) {
      if (answers[q.number] === q.correctKey) correct += 1;
    }
    return {
      correct,
      score: Math.round((correct / totalQuestions) * 100),
    };
  }, [answers, totalQuestions]);

  const handleStartFresh = () => {
    if (attemptsUsed >= quiz.maxAttempts) return;
    const nextEndsAt = Date.now() + QUIZ_DURATION_SECONDS * 1000;
    setAnswers({});
    setFlagged([]);
    setCurrentIdx(0);
    setEndsAt(nextEndsAt);
    setSecondsLeft(QUIZ_DURATION_SECONDS);
    setShowReview(false);
    setShowSubmitModal(false);
    setAutoSubmittedByTimeout(false);
    setHasSavedSession(false);
    setAttemptsUsed((a) => Math.min(quiz.maxAttempts, a + 1));
    setPhase('in-progress');
  };

  const handleResumeSession = () => {
    setHasSavedSession(false);
    setPhase('in-progress');
  };

  const handleChooseOption = (key: string) => {
    setAnswers((prev) => ({ ...prev, [activeQuestion.number]: key }));
    if (activeQuestion.number === 1) {
      onSelectOption(key);
    }
  };

  const toggleFlagCurrent = () => {
    const num = activeQuestion.number;
    setFlagged((prev) => (prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num]));
  };

  const handleConfirmSubmit = () => {
    setShowSubmitModal(false);
    setAutoSubmittedByTimeout(false);
    setPhase('submitted');
    try {
      localStorage.removeItem(QUIZ_STORAGE_KEY);
    } catch {}
  };

  const isCriticalTime = phase === 'in-progress' && secondsLeft <= 120;
  const maxAttemptsReached = attemptsUsed >= quiz.maxAttempts;

  return (
    <div className="space-y-4">
      {/* Quiz Hero Banner */}
      <div className="bg-gradient-to-r from-[#EFF4FF] via-[#EAE8FE] to-[#F3E8FF] rounded-2xl border border-indigo-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#6366F1] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Quiz
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Check your understanding through interactive quizzes.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/gamified-hero-art.png"
              alt="Quiz Challenge"
              className="h-full object-contain drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* Quiz Header Info Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
              Unit 3
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
              Quiz 1: Vocabulary in Context
            </h3>
          </div>

          <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
            Test your understanding of key vocabulary related to campus life.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
              Vocabulary & Grammar
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 text-slate-600">
              Multiple Choice
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 text-slate-600">
              {totalQuestions} Questions
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-50 text-emerald-700">
              Auto-save & Auto-graded
            </span>
          </div>
        </div>

        {/* Right Stats & Action */}
        <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between w-full lg:w-auto gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
          <div className="space-y-1 text-left lg:text-right text-xs">
            <div className="flex items-center lg:justify-end gap-1.5 text-slate-500 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Time Limit:</span>
              <span className="font-bold text-slate-800">15 minutes</span>
            </div>
            <div className="flex items-center lg:justify-end gap-1.5 text-slate-500 font-medium">
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              <span>Attempts:</span>
              <span className="font-bold text-slate-800">
                {attemptsUsed} / {quiz.maxAttempts}
              </span>
            </div>
            <div className="flex items-center lg:justify-end gap-1.5 text-emerald-600 font-bold">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span>Best Score:</span>
              <span>{phase === 'submitted' ? `${Math.max(80, finalScore.score)} / 100` : quiz.bestScore}</span>
            </div>
          </div>

          {phase === 'idle' && (
            hasSavedSession ? (
              <button
                type="button"
                onClick={handleResumeSession}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Lanjutkan Quiz ({formatSeconds(secondsLeft)})</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={maxAttemptsReached}
                onClick={handleStartFresh}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>{maxAttemptsReached ? 'Batas Attempt Tercapai' : 'Start Quiz'}</span>
                {!maxAttemptsReached && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            )
          )}

          {phase === 'in-progress' && (
            <span className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-extrabold">
              Quiz in Progress
            </span>
          )}

          {phase === 'submitted' && (
            <button
              type="button"
              disabled={maxAttemptsReached}
              onClick={handleStartFresh}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{maxAttemptsReached ? `Batas Attempt (${attemptsUsed}/${quiz.maxAttempts})` : 'Retake Quiz'}</span>
            </button>
          )}
        </div>
      </div>

      {/* STATE 1: BEFORE START (or Interrupted Session Recovery Banner) */}
      {phase === 'idle' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-2xs text-center space-y-4">
          {hasSavedSession ? (
            <>
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h4 className="text-sm sm:text-base font-extrabold text-slate-800">
                  Sesi Quiz Sebelumnya Terhenti di Tengah Jalan
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Tenang, <strong>{summary.answeredCount} dari {totalQuestions} jawaban</strong> Anda tersimpan otomatis.
                  Sisa waktu Anda saat ini: <strong className="text-rose-600">{formatSeconds(secondsLeft)}</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResumeSession}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Lanjutkan Pengerjaan Sekarang</span>
              </button>
            </>
          ) : (
            <>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h4 className="text-sm sm:text-base font-extrabold text-slate-800">
                  Siap Memulai Quiz?
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Soal kuis akan terbuka setelah Anda menekan <strong>Start Quiz</strong>.
                  Timer <strong>15 menit</strong> langsung berjalan, seluruh jawaban tersimpan otomatis jika koneksi terputus, dan waktu habis akan otomatis mengumpulkan jawaban Anda.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 text-[11px] font-semibold text-slate-600">
                <span className="px-3 py-1 rounded-full bg-slate-50 border border-slate-200/80">
                  • {totalQuestions} Soal Pilihan Ganda
                </span>
                <span className="px-3 py-1 rounded-full bg-slate-50 border border-slate-200/80">
                  • Navigasi Nomor & Tandai Ragu-ragu
                </span>
                <span className="px-3 py-1 rounded-full bg-slate-50 border border-slate-200/80">
                  • Auto-Save & Resume jika Terhenti
                </span>
              </div>
              <button
                type="button"
                disabled={maxAttemptsReached}
                onClick={handleStartFresh}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <span>{maxAttemptsReached ? 'Kesempatan Mengerjakan Habis' : 'Mulai Mengerjakan Sekarang'}</span>
                {!maxAttemptsReached && <ArrowRight className="w-4 h-4" />}
              </button>
            </>
          )}
        </div>
      )}

      {/* STATE 2: IN PROGRESS — 2-Column Layout (Question Runner + Question Number Summary Navigator) */}
      {phase === 'in-progress' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left 8 Cols: Active Question Card */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-5">
            {/* Progress & Live Timer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-extrabold text-slate-700">
                  Question {activeQuestion.number} of {totalQuestions}
                </span>
                <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-300"
                    style={{ width: `${summary.progressPercent}%` }}
                  />
                </div>
                <span className="text-[11px] font-bold text-slate-400">
                  {summary.answeredCount}/{totalQuestions} terjawab
                </span>
              </div>

              <div
                className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border self-start sm:self-auto tabular-nums ${
                  isCriticalTime
                    ? 'text-white bg-rose-600 border-rose-600 animate-pulse'
                    : 'text-rose-600 bg-rose-50 border-rose-100/70'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{formatSeconds(secondsLeft)}</span>
              </div>
            </div>

            {/* Skill badge + Flag button */}
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10.5px] font-bold">
                Skill: {activeQuestion.skill}
              </span>
              <button
                type="button"
                onClick={toggleFlagCurrent}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                  flagged.includes(activeQuestion.number)
                    ? 'bg-amber-50 text-amber-700 border-amber-300'
                    : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Flag className="w-3 h-3" />
                <span>
                  {flagged.includes(activeQuestion.number) ? 'Ditandai Ragu-ragu' : 'Tandai Ragu-ragu'}
                </span>
              </button>
            </div>

            {/* Question Prompt */}
            <h4 className="text-sm sm:text-base font-extrabold text-slate-800 leading-snug">
              {activeQuestion.number}. {activeQuestion.prompt}
            </h4>

            {/* Options List */}
            <div className="space-y-2.5">
              {activeQuestion.options.map((opt) => {
                const isSelected = answers[activeQuestion.number] === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleChooseOption(opt.key)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/60 ring-1 ring-blue-500/40 text-blue-900 font-bold shadow-2xs'
                        : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span className="text-xs leading-relaxed">{opt.text}</span>
                    </div>

                    {isSelected && (
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bottom Prev / Next / Submit */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx <= 0}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-2">
                {currentIdx < totalQuestions - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(totalQuestions - 1, i + 1))}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(true)}
                    className="px-5 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Review & Submit</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Question Number Summary Navigator */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold text-slate-800">
                Ringkasan Nomor Soal ({totalQuestions})
              </h4>
              <span className="text-[10.5px] font-bold text-emerald-600">
                Auto-saved
              </span>
            </div>

            {/* Stats Summary Pills */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100">
                <p className="text-sm font-black text-emerald-700">{summary.answeredCount}</p>
                <p className="text-[10px] font-semibold text-emerald-600">Terjawab</p>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-sm font-black text-slate-700">{summary.unansweredCount}</p>
                <p className="text-[10px] font-semibold text-slate-500">Belum</p>
              </div>
              <div className="p-2 rounded-xl bg-amber-50 border border-amber-100">
                <p className="text-sm font-black text-amber-700">{summary.flaggedCount}</p>
                <p className="text-[10px] font-semibold text-amber-600">Ragu-ragu</p>
              </div>
            </div>

            {/* Number Grid */}
            <div className="grid grid-cols-5 gap-2">
              {QUIZ_QUESTION_BANK.map((q, idx) => {
                const isCurrent = idx === currentIdx;
                const isAnswered = Boolean(answers[q.number]);
                const isFlagged = flagged.includes(q.number);

                return (
                  <button
                    key={q.number}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`relative h-9 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-blue-600 text-white border-blue-600 ring-2 ring-blue-300'
                        : isFlagged
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : isAnswered
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {q.number}
                    {isFlagged && (
                      <span className="w-2 h-2 rounded-full bg-amber-500 absolute -top-0.5 -right-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold text-slate-500 pt-1 border-t border-slate-100">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-blue-600 inline-block" /> Aktif
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-emerald-200 border border-emerald-400 inline-block" /> Terjawab
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-amber-200 border border-amber-400 inline-block" /> Ragu-ragu
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-white border border-slate-300 inline-block" /> Belum
              </span>
            </div>

            {/* Always-accessible Submit Quiz button with incomplete guard */}
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="w-full py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kumpulkan Quiz ({summary.answeredCount}/{totalQuestions})</span>
            </button>
          </div>
        </div>
      )}

      {/* PRE-SUBMIT CONFIRMATION MODAL (Handles Unanswered / Flagged Warnings) */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  summary.unansweredCount > 0 || summary.flaggedCount > 0
                    ? 'bg-amber-50 text-amber-600'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                {summary.unansweredCount > 0 || summary.flaggedCount > 0 ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  Konfirmasi Pengumpulan Quiz
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Terjawab: <strong>{summary.answeredCount}/{totalQuestions}</strong> · Sisa waktu:{' '}
                  <strong>{formatSeconds(secondsLeft)}</strong>
                </p>
              </div>
            </div>

            {summary.unansweredCount > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 space-y-2">
                <p className="text-xs font-bold text-amber-800">
                  Perhatian: Masih ada {summary.unansweredCount} soal yang BELUM dijawab!
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {summary.unansweredNums.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        setCurrentIdx(num - 1);
                        setShowSubmitModal(false);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-800 text-[11px] font-bold hover:bg-amber-100 cursor-pointer"
                    >
                      Soal #{num}
                    </button>
                  ))}
                </div>
                <p className="text-[10.5px] text-amber-700">
                  Klik nomor di atas untuk langsung melengkapi soal yang kosong.
                </p>
              </div>
            )}

            {summary.flaggedCount > 0 && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                Ada <strong>{summary.flaggedCount} soal ditandai ragu-ragu</strong>:{' '}
                {flagged.sort((a, b) => a - b).map((n) => `#${n}`).join(', ')}.
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Kembali Periksa
              </button>
              <button
                type="button"
                onClick={handleConfirmSubmit}
                className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                Ya, Kumpulkan Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STATE 3: SUBMITTED — Score Summary + Full 10-Question Read-Only Review */}
      {phase === 'submitted' && (
        <div className="bg-white rounded-2xl border border-emerald-200/70 p-5 shadow-2xs space-y-4">
          {autoSubmittedByTimeout && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0" />
              <span>Waktu habis (00:00) — seluruh jawaban yang sudah terisi otomatis dikumpulkan.</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-slate-800">
                  Quiz Selesai Dikumpulkan!
                </h4>
                <p className="text-xs text-slate-500">
                  Skor: <strong className="text-emerald-700">{finalScore.score} / 100</strong> (Benar{' '}
                  {finalScore.correct} dari {totalQuestions} soal) · Terjawab {summary.answeredCount}/{totalQuestions}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowReview((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer self-start sm:self-auto"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showReview ? 'Sembunyikan Review' : 'Review Semua Jawaban'}</span>
            </button>
          </div>

          {showReview && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              {QUIZ_QUESTION_BANK.map((q) => {
                const userAns = answers[q.number];
                const isCorrect = userAns === q.correctKey;
                const chosenObj = q.options.find((o) => o.key === userAns);
                const correctObj = q.options.find((o) => o.key === q.correctKey);
                return (
                  <div
                    key={q.number}
                    className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                      isCorrect
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-rose-50/50 border-rose-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-extrabold text-slate-800">
                        {q.number}. {q.prompt}
                      </p>
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-slate-600">
                      Jawaban Anda:{' '}
                      <strong className={isCorrect ? 'text-emerald-700' : 'text-rose-700'}>
                        {chosenObj ? `${chosenObj.key}. ${chosenObj.text}` : 'Tidak dijawab'}
                      </strong>
                    </p>
                    {!isCorrect && correctObj && (
                      <p className="text-emerald-700 font-semibold">
                        Jawaban Benar: {correctObj.key}. {correctObj.text}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
