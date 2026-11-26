import React, { useState, useMemo } from 'react';
import {
  ChevronRight,
  Search,
  ChevronDown,
  Check,
} from 'lucide-react';
import type { RecentFeedbackCard } from '../../models/masterFeedbackModel';
import { IS_DEMO_MODE } from '../../../lib/appConfig';

interface FeedbackItem {
  id: number;
  title: string;
  date: string;
  type: string;
  typeColor: string;
  source: 'ai' | 'tutor' | 'self' | 'peer';
  snippet: string;
}

const mockFeedbacks: FeedbackItem[] = [
  {
    id: 1,
    title: 'Vocabulary Practice: Campus Facilities',
    date: '18 Mar 2025',
    type: 'Quiz',
    typeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    source: 'ai',
    snippet: 'You have a good range of vocabulary. Try to use more precise words...',
  },
  {
    id: 2,
    title: 'Campus Observation Report',
    date: '15 Mar 2025',
    type: 'Individual Assignment',
    typeColor: 'bg-purple-50 text-purple-700 border-purple-200',
    source: 'tutor',
    snippet: 'Well-organized ideas and good use of linking words. Revise some sentence structures...',
  },
  {
    id: 3,
    title: 'Meet Eling Session',
    date: '12 Mar 2025',
    type: 'Speaking Practice',
    typeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    source: 'ai',
    snippet: 'Your fluency has improved. Try to expand your answers with more details...',
  },
  {
    id: 4,
    title: 'Grammar in Context',
    date: '10 Mar 2025',
    type: 'Form-focused Task',
    typeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    source: 'tutor',
    snippet: 'Good use of past tense. Pay attention to subject-verb agreement...',
  },
  {
    id: 5,
    title: 'Group Project: Campus Life Presentation',
    date: '5 Mar 2025',
    type: 'Group Assignment',
    typeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    source: 'peer',
    snippet: 'Great collaboration and clear structure. Try to use more varied vocabulary...',
  },
  {
    id: 6,
    title: 'Achievement Test 1',
    date: '1 Mar 2025',
    type: 'Achievement Test',
    typeColor: 'bg-amber-50 text-amber-800 border-amber-200',
    source: 'ai',
    snippet: 'You performed well in reading and language use. Keep practicing listening.',
  },
];

interface MyFeedbackListViewProps {
  feedbacks?: RecentFeedbackCard[];
}

export const MyFeedbackListView: React.FC<MyFeedbackListViewProps> = ({ feedbacks }) => {
  const [sourceFilter, setSourceFilter] = useState<'all' | 'ai' | 'tutor' | 'self' | 'peer'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const itemsSource = useMemo<FeedbackItem[]>(() => {
    if (!feedbacks || feedbacks.length === 0) {
      return IS_DEMO_MODE ? mockFeedbacks : [];
    }
    const mapped: FeedbackItem[] = feedbacks.map((f) => ({
      id: f.id,
      title: f.title,
      date: f.date,
      type: f.category,
      typeColor: f.categoryColor,
      source: f.isAI ? 'ai' : 'tutor',
      snippet: f.summary,
    }));
    if (!IS_DEMO_MODE) {
      return mapped;
    }
    const seen = new Set(mapped.map((m) => m.title.toLowerCase()));
    return [...mapped, ...mockFeedbacks.filter((m) => !seen.has(m.title.toLowerCase()))];
  }, [feedbacks]);

  const filtered = itemsSource.filter((item) => {
    if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
    if (searchQuery && !item.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#F5F3FF] via-[#EDE9FE] to-[#FDF4FF] rounded-2xl border border-purple-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="z-10 max-w-xl">
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
              MasterFeedback — My Feedback
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              Review all the feedback you have received from different sources.
            </p>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/girl.png"
              alt="Track Your Feedback"
              className="h-full object-contain drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left 8 Cols: List & Filters */}
        <div className="xl:col-span-8 space-y-3.5">
          {/* Source Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 pb-2.5 text-xs font-bold">
            {(['all', 'ai', 'tutor', 'self', 'peer'] as const).map((src) => {
              const labels = {
                all: 'All Feedback',
                ai: 'AI Feedback',
                tutor: 'Tutor Feedback',
                self: 'Self-Reflection',
                peer: 'Peer Feedback',
              };
              const isActive = sourceFilter === src;
              return (
                <button
                  key={src}
                  onClick={() => setSourceFilter(src)}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-purple-50 text-purple-700 border-b-2 border-purple-600 font-extrabold'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {labels[src]}
                </button>
              );
            })}
          </div>

          {/* Dropdown Filters Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="relative">
              <select className="w-full appearance-none bg-white border border-slate-200/90 rounded-xl px-2.5 py-1.5 pr-7 text-xs font-bold text-slate-700 shadow-2xs cursor-pointer focus:outline-none">
                <option>Unit: All Units</option>
                <option>Unit 3: Campus Life</option>
                <option>Unit 2: Academic Goals</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select className="w-full appearance-none bg-white border border-slate-200/90 rounded-xl px-2.5 py-1.5 pr-7 text-xs font-bold text-slate-700 shadow-2xs cursor-pointer focus:outline-none">
                <option>Task Type: All</option>
                <option>Quiz</option>
                <option>Individual</option>
                <option>Group</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select className="w-full appearance-none bg-white border border-slate-200/90 rounded-xl px-2.5 py-1.5 pr-7 text-xs font-bold text-slate-700 shadow-2xs cursor-pointer focus:outline-none">
                <option>Skill: All</option>
                <option>Grammar</option>
                <option>Vocabulary</option>
                <option>Speaking</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select className="w-full appearance-none bg-white border border-slate-200/90 rounded-xl px-2.5 py-1.5 pr-7 text-xs font-bold text-slate-700 shadow-2xs cursor-pointer focus:outline-none">
                <option>Date: Last 3 Months</option>
                <option>Last 30 Days</option>
                <option>All Time</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Feedback Items Stack */}
          <div className="space-y-2.5">
            {filtered.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-150 p-6 text-center text-xs text-slate-500">
                Belum ada feedback untuk filter yang dipilih.
              </div>
            ) : (
              filtered.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-150 p-3.5 shadow-2xs hover:shadow-xs hover:border-purple-300 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${item.typeColor}`}>
                        {item.type}
                      </span>
                      <h4 className="text-xs font-extrabold text-slate-800 truncate">
                        {item.title}
                      </h4>
                    </div>
                    <p className="text-[11.5px] text-slate-500 line-clamp-1 italic">
                      &ldquo;{item.snippet}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                    <span className="text-[11px] text-slate-400 font-medium">{item.date}</span>
                    <button className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer">
                      <span>View Details</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right 4 Cols: Filter Checkboxes & Quick Filters */}
        <div className="xl:col-span-4 space-y-4">
          {/* Filter by Source */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
            <h4 className="text-xs font-black text-slate-800">
              Filter by Source
            </h4>
            <div className="space-y-2 text-xs text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-3.5 h-3.5 text-purple-600 rounded" />
                <span>AI Feedback</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-3.5 h-3.5 text-purple-600 rounded" />
                <span>Tutor Feedback</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-3.5 h-3.5 text-purple-600 rounded" />
                <span>Self-Reflection</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-3.5 h-3.5 text-purple-600 rounded" />
                <span>Peer Feedback</span>
              </label>
            </div>
          </div>

          {/* Quick Filters */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-2.5">
            <h4 className="text-xs font-black text-slate-800">
              Quick Filters
            </h4>
            <div className="space-y-1.5 text-xs">
              <button className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-slate-100/70 text-slate-700 font-semibold cursor-pointer">
                <span>Recent Feedback</span>
                <Check className="w-3.5 h-3.5 text-purple-600" />
              </button>
              <button className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-slate-100/70 text-slate-700 font-semibold cursor-pointer">
                <span>Needs Attention</span>
              </button>
              <button className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-slate-100/70 text-slate-700 font-semibold cursor-pointer">
                <span>High Score</span>
              </button>
              <button className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-slate-100/70 text-slate-700 font-semibold cursor-pointer">
                <span>Action Plan Available</span>
              </button>
            </div>
          </div>

          {/* Search Input */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-2">
            <h4 className="text-xs font-black text-slate-800">
              Search Feedback
            </h4>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by keyword..."
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
