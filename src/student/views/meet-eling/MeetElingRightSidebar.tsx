import React from 'react';
import {
  MessageSquare,
  PenTool,
  BookOpen,
  GraduationCap,
  Headphones,
  Award,
  Users,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  Circle,
} from 'lucide-react';
import { MeetElingTab, defaultPracticeModes } from '../../models/meetElingModel';

interface MeetElingRightSidebarProps {
  onSelectTab: (tab: MeetElingTab) => void;
  onSelectPrompt: (prompt: string) => void;
}

export const MeetElingRightSidebar: React.FC<MeetElingRightSidebarProps> = ({
  onSelectTab,
  onSelectPrompt,
}) => {
  const getIcon = (name: string) => {
    switch (name) {
      case 'MessageSquare': return <MessageSquare className="w-3.5 h-3.5 text-white" />;
      case 'PenTool': return <PenTool className="w-3.5 h-3.5 text-white" />;
      case 'BookOpen': return <BookOpen className="w-3.5 h-3.5 text-white" />;
      case 'GraduationCap': return <GraduationCap className="w-3.5 h-3.5 text-white" />;
      case 'Headphones': return <Headphones className="w-3.5 h-3.5 text-white" />;
      case 'Award': return <Award className="w-3.5 h-3.5 text-white" />;
      case 'Users': return <Users className="w-3.5 h-3.5 text-white" />;
      case 'Sparkles':
      default: return <Sparkles className="w-3.5 h-3.5 text-white" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Choose a Practice Mode */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
        <h4 className="text-xs font-black text-slate-800">
          Choose a Practice Mode
        </h4>

        <div className="grid grid-cols-2 gap-2">
          {defaultPracticeModes.map((mode) => (
            <button
              key={mode.id}
              onClick={() => {
                if (mode.tabTarget) onSelectTab(mode.tabTarget);
              }}
              className="p-2.5 rounded-xl border border-slate-150 bg-white hover:bg-slate-50 hover:border-blue-300 transition-all text-center flex flex-col items-center justify-center gap-1.5 cursor-pointer group shadow-2xs"
            >
              <div className={`w-7 h-7 rounded-lg ${mode.color} flex items-center justify-center shadow-2xs`}>
                {getIcon(mode.iconName)}
              </div>
              <span className="text-[10px] font-bold text-slate-700 group-hover:text-blue-600 leading-tight">
                {mode.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Today's Practice Goal */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black text-slate-800">
            Today&apos;s Practice Goal
          </h4>
          <button type="button" onClick={() => onSelectTab('speaking')} className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer">
            View All →
          </button>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="38" className="text-slate-100" strokeWidth="10" stroke="currentColor" fill="transparent" />
              <circle cx="50" cy="50" r="38" stroke="#10B981" strokeWidth="10" strokeDasharray={2 * Math.PI * 38} strokeDashoffset={2 * Math.PI * 38 * (1 - 2 / 3)} strokeLinecap="round" fill="transparent" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-black text-slate-800 leading-none">2/3</span>
              <span className="text-[8px] text-slate-400 font-semibold mt-0.5">tasks</span>
            </div>
          </div>

          <div className="space-y-1.5 text-[11px] text-slate-600 flex-1">
            <div className="flex items-center gap-1.5 text-emerald-800 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Have a 10-minute conversation</span>
            </div>
            <div className="flex items-center gap-1.5 text-emerald-800 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Get feedback on a paragraph</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-500">
              <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span>Learn 10 new vocabulary items</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Recent Conversations */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black text-slate-800">
            Recent Conversations
          </h4>
          <button
            onClick={() => onSelectTab('conversations')}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            View All →
          </button>
        </div>

        <div className="space-y-2 text-xs">
          <div
            onClick={() => onSelectPrompt('Can you help me practice asking for directions at a museum?')}
            className="p-2 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 transition-colors flex items-center justify-between cursor-pointer"
          >
            <div className="truncate">
              <p className="font-bold text-slate-800 truncate">Asking for Directions</p>
              <p className="text-[10px] text-slate-400">Practice conversation • 10:25 AM</p>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </div>

          <div
            onClick={() => onSelectPrompt('Can you explain the difference between present perfect and past simple?')}
            className="p-2 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 transition-colors flex items-center justify-between cursor-pointer"
          >
            <div className="truncate">
              <p className="font-bold text-slate-800 truncate">Grammar Explanation</p>
              <p className="text-[10px] text-slate-400">Present Perfect vs. Past Simple • 9:40 AM</p>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </div>

          <div
            onClick={() => onSelectPrompt('Here is my travel experience paragraph for review...')}
            className="p-2 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 transition-colors flex items-center justify-between cursor-pointer"
          >
            <div className="truncate">
              <p className="font-bold text-slate-800 truncate">Writing Feedback</p>
              <p className="text-[10px] text-slate-400">My Travel Experience Paragraph • Yesterday</p>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </div>

          <div
            onClick={() => onSelectPrompt('Let us practice vocabulary for describing campus places.')}
            className="p-2 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 transition-colors flex items-center justify-between cursor-pointer"
          >
            <div className="truncate">
              <p className="font-bold text-slate-800 truncate">Vocabulary Practice</p>
              <p className="text-[10px] text-slate-400">Describing Places • 12 Mar 2025</p>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </div>
        </div>
      </div>

      {/* 4. Eling AI Tip */}
      <div className="bg-gradient-to-br from-amber-50/70 via-sky-50/40 to-blue-50/50 rounded-2xl border border-amber-100 p-4 shadow-2xs space-y-2">
        <div className="flex items-center gap-2">
          <img
            src="/image/brand/mascot-pose-01.webp"
            alt="Eling AI"
            className="w-6 h-6 rounded-md object-cover"
          />
          <h5 className="text-xs font-black text-slate-800">Eling AI Tip</h5>
        </div>
        <p className="text-[11px] text-slate-600 leading-relaxed">
          Try using real-life situations in your practice, such as traveling, studying, or campus life. It will help you build practical fluency!
        </p>
      </div>
    </div>
  );
};
