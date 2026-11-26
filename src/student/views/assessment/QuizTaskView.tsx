import React from 'react';
import {
  Gamepad2,
  ChevronRight,
  ChevronLeft,
  Clock,
  RotateCcw,
  Trophy,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { QuizQuestionData } from '../../models/assessmentTaskModel';

interface QuizTaskViewProps {
  quiz: QuizQuestionData;
  onSelectOption: (key: string) => void;
  onNext: () => void;
  onPrev: () => void;
}

export const QuizTaskView: React.FC<QuizTaskViewProps> = ({
  quiz,
  onSelectOption,
  onNext,
  onPrev,
}) => {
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

      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <span>Assessment Tasks</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Quiz</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Unit 3. Campus Life</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-indigo-600 font-bold">Quiz 1: Vocabulary in Context</span>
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
              10 Questions
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-50 text-emerald-700">
              Auto-graded
            </span>
          </div>
        </div>

        {/* Right Stats & Start button */}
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
              <span className="font-bold text-slate-800">{quiz.attemptsUsed} / {quiz.maxAttempts}</span>
            </div>
            <div className="flex items-center lg:justify-end gap-1.5 text-emerald-600 font-bold">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span>Best Score:</span>
              <span>{quiz.bestScore}</span>
            </div>
          </div>

          <button className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer">
            <span>Start Quiz</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Question Runner Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-5">
        {/* Progress & Timer Header */}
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

          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-full border border-rose-100/70 self-start sm:self-auto">
            <Clock className="w-3.5 h-3.5" />
            <span>{quiz.timeRemaining}</span>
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
            onClick={onPrev}
            disabled={quiz.currentQuestion <= 1}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <button
            onClick={onNext}
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
