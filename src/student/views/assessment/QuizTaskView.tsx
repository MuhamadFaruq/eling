import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { QuizQuestionData } from '../../models/assessmentTaskModel';

interface QuizTaskViewProps {
  quiz: QuizQuestionData;
  onSelectOption: (key: string) => void;
  onNext: () => void;
  onPrev: () => void;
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
  onNext,
  onPrev,
}) => {
  const [phase, setPhase] = useState<'idle' | 'in-progress' | 'submitted'>('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
  const [showReview, setShowReview] = useState<boolean>(false);

  useEffect(() => {
    if (phase !== 'in-progress') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setPhase('submitted');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const handleStartQuiz = () => {
    setSecondsLeft(15 * 60);
    setShowReview(false);
    setPhase('in-progress');
  };

  const handleSubmitQuiz = () => {
    setPhase('submitted');
  };

  const computedScore = quiz.selectedOptionKey === 'B' ? 100 : quiz.selectedOptionKey ? 60 : 0;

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
              Vocabulary
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 text-slate-600">
              Multiple Choice
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 text-slate-600">
              {quiz.totalQuestions} Questions
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-50 text-emerald-700">
              Auto-graded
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
                {quiz.attemptsUsed} / {quiz.maxAttempts}
              </span>
            </div>
            <div className="flex items-center lg:justify-end gap-1.5 text-emerald-600 font-bold">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span>Best Score:</span>
              <span>{quiz.bestScore}</span>
            </div>
          </div>

          {phase === 'idle' && (
            <button
              type="button"
              onClick={handleStartQuiz}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <span>Start Quiz</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          {phase === 'in-progress' && (
            <span className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-extrabold">
              Quiz in Progress
            </span>
          )}

          {phase === 'submitted' && quiz.attemptsUsed < quiz.maxAttempts && (
            <button
              type="button"
              onClick={handleStartQuiz}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake Quiz</span>
            </button>
          )}
        </div>
      </div>

      {/* STATE 1: BEFORE START — Questions are strictly hidden */}
      {phase === 'idle' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-2xs text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h4 className="text-sm sm:text-base font-extrabold text-slate-800">
              Siap Memulai Quiz?
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Soal kuis akan terbuka setelah Anda menekan tombol <strong>Start Quiz</strong>.
              Timer <strong>15 menit</strong> akan langsung berjalan dan jawaban tersimpan otomatis.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-slate-600 pt-1">
            <span className="px-3 py-1 rounded-full bg-slate-50 border border-slate-200/80">
              • {quiz.totalQuestions} Soal Pilihan Ganda
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-50 border border-slate-200/80">
              • Timer otomatis saat mulai
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-50 border border-slate-200/80">
              • Review jawaban setelah submit
            </span>
          </div>
          <div>
            <button
              type="button"
              onClick={handleStartQuiz}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <span>Mulai Mengerjakan Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STATE 2: IN PROGRESS — Active Interactive Question Runner */}
      {phase === 'in-progress' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-5">
          {/* Progress & Live Countdown Timer Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <span className="text-xs font-extrabold text-slate-700">
                Question {quiz.currentQuestion} of {quiz.totalQuestions}
              </span>
              <div className="w-36 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-300"
                  style={{ width: `${quiz.progressPercent}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-slate-400">
                {quiz.progressPercent}%
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-full border border-rose-100/70 self-start sm:self-auto tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>{formatSeconds(secondsLeft)}</span>
            </div>
          </div>

          {/* Question Prompt */}
          <div>
            <h4 className="text-sm sm:text-base font-extrabold text-slate-800 leading-snug">
              {quiz.prompt}
            </h4>
          </div>

          {/* Options List */}
          <div className="space-y-2.5">
            {quiz.options.map((opt) => {
              const isSelected = quiz.selectedOptionKey === opt.key;

              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onSelectOption(opt.key)}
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
                    <span className="text-xs leading-relaxed truncate">{opt.text}</span>
                  </div>

                  {isSelected && (
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Bottom Navigation Buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onPrev}
              disabled={quiz.currentQuestion <= 1}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-2">
              {quiz.currentQuestion < quiz.totalQuestions && (
                <button
                  type="button"
                  onClick={onNext}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleSubmitQuiz}
                className="px-5 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Quiz</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STATE 3: SUBMITTED — Result Summary + Optional Read-Only Answer Review */}
      {phase === 'submitted' && (
        <div className="bg-white rounded-2xl border border-emerald-200/70 p-5 shadow-2xs space-y-4">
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
                  Skor percobaan ini: <strong className="text-emerald-700">{computedScore} / 100</strong> · Sisa waktu: {formatSeconds(secondsLeft)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowReview((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer self-start sm:self-auto"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showReview ? 'Sembunyikan Review' : 'Review Jawaban'}</span>
            </button>
          </div>

          {showReview && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-xs">
              <p className="font-extrabold text-slate-800">
                Q{quiz.currentQuestion}. {quiz.prompt}
              </p>
              <p className="text-slate-600">
                Jawaban Anda:{' '}
                <strong className="text-indigo-700">
                  {quiz.selectedOptionKey
                    ? `${quiz.selectedOptionKey}. ${quiz.options.find((o) => o.key === quiz.selectedOptionKey)?.text ?? ''}`
                    : 'Tidak dijawab'}
                </strong>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
