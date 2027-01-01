import React from 'react';
import {
  CheckCircle2,
  Clock,
  ChevronRight,
  Play,
  Gamepad2,
  BookOpen,
  Send,
} from 'lucide-react';
import { navigateTo } from '../../../lib/navigate';
import { LearnSpaceTab } from '../../models/learnSpaceModel';

interface UnitLane {
  id: LearnSpaceTab;
  label: string;
  done: number;
  total: number;
}

interface LearnSpaceRightSidebarProps {
  onSwitchTab?: (tab: LearnSpaceTab) => void;
  onNextAction?: () => void;
  chatInput: string;
  setChatInput: (val: string) => void;
  chatReplies: string[];
  handleSendChat: (e?: React.FormEvent) => void;
  completed: number;
  inProgress: number;
  total: number;
  lanes: UnitLane[];
  nextTitle: string;
}

export const LearnSpaceRightSidebar: React.FC<LearnSpaceRightSidebarProps> = ({
  onSwitchTab,
  onNextAction,
  chatInput,
  setChatInput,
  chatReplies,
  handleSendChat,
  completed,
  inProgress,
  total,
  lanes,
  nextTitle,
}) => {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const progressOffset = circumference - (percent / 100) * circumference;
  const notStarted = Math.max(0, total - completed - inProgress);
  const laneIcon = (id: LearnSpaceTab) => {
    if (id === 'gamified') return <Gamepad2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    if (id === 'smartbook') return <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    return <Play className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600 shrink-0" />;
  };

  return (
    <div className="space-y-4">
      {/* 1. My Learning Progress */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3.5">
          <h4 className="text-sm font-extrabold text-slate-800">
            My Learning Progress
          </h4>
          <button type="button" onClick={() => navigateTo('progress')} className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer">
            View Details <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          {/* Donut Chart */}
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                className="text-slate-100"
                strokeWidth="10"
                stroke="currentColor"
                fill="transparent"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                stroke="#10B981"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={progressOffset}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-lg font-black text-slate-800 leading-none">{percent}%</span>
            </div>
          </div>

          {/* Progress Stats Column */}
          <div className="flex-1 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500 font-medium">Completed</p>
                <p className="text-xs font-bold text-slate-800 leading-tight">{completed} / {total}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500 font-medium">In progress</p>
                <p className="text-xs font-bold text-slate-800 leading-tight">{inProgress}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500 font-medium">Not started</p>
                <p className="text-xs font-bold text-slate-800 leading-tight">{notStarted}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. In This Unit */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs">
        <h4 className="text-sm font-extrabold text-slate-800 mb-3">
          In This Unit
        </h4>

        <div className="space-y-2">
          {lanes.map((lane) => {
            const status = lane.total === 0 ? 'Empty' : lane.done === lane.total ? 'Done' : lane.done > 0 ? 'In progress' : 'Not started';
            return (
              <div
                key={lane.id}
                onClick={() => onSwitchTab?.(lane.id)}
                className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-100 hover:bg-slate-50 transition-colors text-xs cursor-pointer"
              >
                <div className="flex items-center gap-2 text-slate-700 font-semibold truncate">
                  {laneIcon(lane.id)}
                  <span className="truncate">{lane.label}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 shrink-0">
                  {lane.total === 0 ? status : `${lane.done}/${lane.total}`}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Next Activity Card */}
      <div
        onClick={() => (onNextAction ? onNextAction() : onSwitchTab?.('gamified'))}
        className="group bg-white rounded-2xl border border-slate-100 p-3 shadow-2xs hover:shadow-xs transition-all cursor-pointer"
      >
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
          Next Activity
        </p>

        <div className="flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <h5 className="text-xs font-extrabold text-slate-800 group-hover:text-emerald-600 transition-colors leading-snug">
              {nextTitle || 'No unit is waiting'}
            </h5>
            <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-tight">
              {nextTitle ? 'The next published item that is not completed yet.' : 'Published units show up here.'}
            </p>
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
          Ask about the unit you are studying. Answers come from Eling when the assistant is available.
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
