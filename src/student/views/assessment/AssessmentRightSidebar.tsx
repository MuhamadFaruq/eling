import React from 'react';
import {
  CheckCircle2,
  Hourglass,
  Bookmark,
  ChevronRight,
  Send,
} from 'lucide-react';
import { navigateTo } from '../../../lib/navigate';
import { DeadlineItem, FormFocusedTaskItem } from '../../models/assessmentTaskModel';

interface AssessmentRightSidebarProps {
  deadlines: DeadlineItem[];
  tasks?: FormFocusedTaskItem[];
  chatInput: string;
  setChatInput: (val: string) => void;
  chatReplies: string[];
  handleSendChat: (e?: React.FormEvent) => void;
}

export const AssessmentRightSidebar: React.FC<AssessmentRightSidebarProps> = ({
  deadlines,
  tasks = [],
  chatInput,
  setChatInput,
  chatReplies,
  handleSendChat,
}) => {
  const formFocusedTotal = tasks.length || 0;
  const formFocusedInProgress = tasks.filter((t) => t.status === 'in-progress').length;
  const countByType = (keyword: string) => {
    const matching = deadlines.filter((d) =>
      `${d.title} ${d.subtitle}`.toLowerCase().includes(keyword)
    );
    const done = matching.filter((d) => d.status === 'in-progress').length;
    return { total: matching.length, done };
  };
  const quizStats = countByType('quiz');
  const indStats = countByType('individual');
  const grpStats = countByType('group');
  const achStats = countByType('achievement');
  const pctWidth = (done: number, total: number) =>
    total > 0 ? `${Math.round((done / total) * 100)}%` : '0%';
  return (
    <div className="space-y-4">
      {/* 1. My Progress in Assessment Tasks */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3.5">
          <h4 className="text-sm font-extrabold text-slate-800">
            My Progress in Assessment Tasks
          </h4>
          <button type="button" onClick={() => navigateTo('progress')} className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer">
            View Details <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed mb-3">
          This card does not invent a completion percentage. Open My Progress for stored results.
        </p>
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3 h-3" />
              </div>
              <span className="text-slate-600 font-medium">Completed Tasks</span>
            </div>
            <span className="font-extrabold text-slate-800">Not set</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Hourglass className="w-3 h-3" />
              </div>
              <span className="text-slate-600 font-medium">In Progress</span>
            </div>
            <span className="font-extrabold text-slate-800">Not set</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Bookmark className="w-3 h-3" />
              </div>
              <span className="text-slate-600 font-medium">Not Started</span>
            </div>
            <span className="font-extrabold text-slate-800">Not set</span>
          </div>
        </div>
      </div>

      {/* 2. Upcoming Deadlines */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-extrabold text-slate-800">
            Upcoming Deadlines
          </h4>
          <button type="button" onClick={() => navigateTo('calendar')} className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer">
            View Calendar <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {deadlines.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-2 rounded-xl bg-slate-50/70 border border-slate-100 hover:bg-slate-50 transition-colors text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {/* Date Pill */}
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 flex flex-col items-center justify-center shrink-0 shadow-2xs">
                  <span className="text-[11px] font-black text-slate-800 leading-none">
                    {item.day}
                  </span>
                  <span className="text-[9px] font-bold text-rose-500 uppercase leading-none mt-0.5">
                    {item.month}
                  </span>
                </div>

                {/* Text Info */}
                <div className="truncate min-w-0">
                  <h5 className="font-bold text-slate-800 truncate leading-snug">
                    {item.title}
                  </h5>
                  <p className="text-[10.5px] text-slate-500 truncate leading-tight">
                    {item.subtitle}
                  </p>
                </div>
              </div>

              {/* Status Badge */}
              <div className="shrink-0">
                {item.status === 'in-progress' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                    In Progress
                  </span>
                )}
                {item.status === 'not-started' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                    Not Started
                  </span>
                )}
                {item.status === 'locked' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-400">
                    Locked
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Task Completion Summary */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
        <h4 className="text-sm font-extrabold text-slate-800">
          Task Completion Summary
        </h4>

        <div className="space-y-2.5 text-xs">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-slate-600 font-medium text-[11.5px]">
              <span>Form-focused Task</span>
              <span className="font-bold text-slate-800">{formFocusedInProgress} / {formFocusedTotal}</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-teal-500 rounded-full" style={{ width: pctWidth(formFocusedInProgress, formFocusedTotal) }} />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-slate-600 font-medium text-[11.5px]">
              <span>Quiz</span>
              <span className="font-bold text-slate-800">{quizStats.done} / {quizStats.total}</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 rounded-full" style={{ width: pctWidth(quizStats.done, quizStats.total) }} />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-slate-600 font-medium text-[11.5px]">
              <span>Individual Assignment</span>
              <span className="font-bold text-slate-800">{indStats.done} / {indStats.total}</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-purple-500 rounded-full" style={{ width: pctWidth(indStats.done, indStats.total) }} />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-slate-600 font-medium text-[11.5px]">
              <span>Group Assignment</span>
              <span className="font-bold text-slate-800">{grpStats.done} / {grpStats.total}</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-rose-500 rounded-full" style={{ width: pctWidth(grpStats.done, grpStats.total) }} />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-slate-600 font-medium text-[11.5px]">
              <span>Achievement Test</span>
              <span className="font-bold text-slate-800">{achStats.done} / {achStats.total}</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-amber-500 rounded-full" style={{ width: pctWidth(achStats.done, achStats.total) }} />
            </div>
          </div>
        </div>
      </div>

      {/* 4. Meet Eling AI Co-Facilitator */}
      <div className="bg-gradient-to-br from-blue-50/70 via-sky-50/40 to-emerald-50/50 rounded-2xl border border-blue-100/70 p-4 shadow-2xs space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white shadow-2xs border border-blue-100 overflow-hidden flex items-center justify-center shrink-0">
            <img
              src="/image/brand/mascot-pose-01.webp"
              alt="Eling AI"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-800 leading-tight">
              Meet Eling
            </h4>
            <p className="text-[10px] text-blue-600 font-bold">
              Your AI Co-Facilitator
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-700 leading-relaxed bg-white/80 backdrop-blur-xs p-2.5 rounded-xl border border-blue-100/50">
          Need help with this task? Ask Eling for hints, explanations, or additional practice.
        </p>

        {chatReplies.length > 0 && (
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 text-xs">
            {chatReplies.map((reply, i) => (
              <div
                key={i}
                className="bg-emerald-50 border border-emerald-200/60 rounded-xl p-2 text-emerald-900 text-[11.5px] leading-relaxed"
              >
                {reply}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSendChat} className="relative">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Ask Eling anything..."
            className="w-full rounded-xl bg-white border border-blue-200/80 px-3 py-2 pr-9 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 shadow-2xs"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Send message"
          >
            <Send className="w-3 h-3" />
          </button>
        </form>
      </div>
    </div>
  );
};
