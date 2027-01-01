import React from 'react';
import {
  ChevronDown,
  Send,
} from 'lucide-react';
import { SkillScore } from '../../models/masterFeedbackModel';

interface MasterFeedbackRightSidebarProps {
  skillScores: SkillScore[];
  chatInput: string;
  setChatInput: (val: string) => void;
  chatReplies: string[];
  handleSendChat: (e?: React.FormEvent) => void;
}

export const MasterFeedbackRightSidebar: React.FC<MasterFeedbackRightSidebarProps> = ({
  skillScores,
  chatInput,
  setChatInput,
  chatReplies,
  handleSendChat,
}) => {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const overall =
    skillScores.length > 0
      ? Math.round(skillScores.reduce((sum, item) => sum + (Number(item.score) || 0), 0) / skillScores.length)
      : 0;
  const progressOffset = circumference - (overall / 100) * circumference;

  return (
    <div className="space-y-4">
      {/* 1. Overall Feedback Summary */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-extrabold text-slate-800">
            Overall Feedback Summary
          </h4>
          <div className="relative">
            <select className="appearance-none bg-slate-50 border border-slate-200 rounded-lg px-2 py-0.5 pr-5 text-[11px] font-bold text-slate-600 cursor-pointer focus:outline-none">
              <option>Last 4 Weeks</option>
              <option>Last 3 Months</option>
            </select>
            <ChevronDown className="w-3 h-3 text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Donut & Overall Performance */}
        <div className="flex items-center gap-3.5">
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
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
                stroke="#00B4D8"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={progressOffset}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-base font-black text-slate-800">
              {overall}%
            </span>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-800">Overall Performance</p>
            <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
              {skillScores.length > 0 ? 'Average of the skill bars below.' : 'No skill scores stored yet.'}
            </p>
          </div>
        </div>

        {/* 6 Skill Bars */}
        <div className="space-y-2 pt-1">
          {skillScores.map((item, idx) => (
            <div key={idx} className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                <span>{item.name}</span>
                <span className="font-bold text-slate-800">{item.score}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${item.color} rounded-full`}
                  style={{ width: `${item.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Feedback Trend (SVG Line Chart) */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-extrabold text-slate-800">
            Feedback Trend
          </h4>
          <div className="relative">
            <select className="appearance-none bg-slate-50 border border-slate-200 rounded-lg px-2 py-0.5 pr-5 text-[11px] font-bold text-slate-600 cursor-pointer focus:outline-none">
              <option>Last 3 Months</option>
              <option>Last 6 Months</option>
            </select>
            <ChevronDown className="w-3 h-3 text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Chart Canvas */}
        <div className="h-28 flex flex-col justify-end">
          <svg className="w-full h-full" viewBox="0 0 200 80">
            {/* Grid lines */}
            <line x1="20" y1="10" x2="195" y2="10" stroke="#F1F5F9" strokeWidth="1" />
            <line x1="20" y1="35" x2="195" y2="35" stroke="#F1F5F9" strokeWidth="1" />
            <line x1="20" y1="60" x2="195" y2="60" stroke="#F1F5F9" strokeWidth="1" />

            {/* Line 1 (Grammar - teal) */}
            <polyline
              fill="none"
              stroke="#0D9488"
              strokeWidth="2"
              points="30,55 95,30 175,20"
            />
            {/* Line 2 (Writing - pink) */}
            <polyline
              fill="none"
              stroke="#EC4899"
              strokeWidth="2"
              points="30,45 95,25 175,15"
            />
            {/* Line 3 (Listening - amber) */}
            <polyline
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2"
              points="30,65 95,48 175,36"
            />
          </svg>
          <div className="flex justify-between text-[10px] text-slate-400 font-bold px-4">
            <span>Jan</span>
            <span>Feb</span>
            <span>Mar</span>
          </div>
        </div>

        {/* Skill Legend Dots */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 pt-1">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-teal-500" />
            Grammar
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            Vocabulary
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-purple-500" />
            Reading
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Listening
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            Speaking
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-pink-500" />
            Writing
          </span>
        </div>
      </div>

      {/* 3. Meet Eling AI Co-Facilitator */}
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
          Have questions about your feedback? Ask Eling for explanations, examples, or additional practice.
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
