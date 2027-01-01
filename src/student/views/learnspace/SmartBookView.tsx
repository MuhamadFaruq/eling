import React, { useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  ChevronLeft,
  Bookmark,
  Download,
  CheckCircle2,
  Lock,
  FileText,
  HelpCircle,
  Sparkles,
  Send,
} from 'lucide-react';
import { navigateTo } from '../../../lib/navigate';

interface TopicItem {
  id: string;
  number?: string;
  title: string;
  status: 'completed' | 'current' | 'locked' | 'unlocked';
  iconType?: 'book' | 'grammar' | 'default';
}

const unitTopics: TopicItem[] = [
  { id: 'overview', title: 'Overview', status: 'completed', iconType: 'book' },
  { id: '3.1', number: '3.1', title: 'Exploring Campus Life', status: 'current' },
  { id: '3.2', number: '3.2', title: 'Useful Expressions', status: 'unlocked' },
  { id: '3.3', number: '3.3', title: 'Functional Language', status: 'unlocked' },
  { id: '3.4', number: '3.4', title: 'Grammar Focus', status: 'unlocked', iconType: 'grammar' },
  { id: '3.5', number: '3.5', title: 'Vocabulary in Context', status: 'unlocked' },
  { id: '3.6', number: '3.6', title: 'Practice Activities', status: 'unlocked' },
  { id: 'summary', title: 'Unit Summary', status: 'locked' },
];

export const SmartBookView: React.FC = () => {
  const [selectedTopicId, setSelectedTopicId] = useState<string>('3.1');
  const [activeTab, setActiveTab] = useState<'content' | 'keypoints' | 'examples' | 'practice' | 'reflection'>('content');
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);
  const [elingInput, setElingInput] = useState<string>('');
  const [elingAnswer, setElingAnswer] = useState<string | null>(null);
  const [bookNote, setBookNote] = useState<string | null>(null);

  const handleAskEling = (e: React.FormEvent) => {
    e.preventDefault();
    if (!elingInput.trim()) return;
    setElingAnswer('This box does not send a question. Open Meet Eling to ask.');
  };

  return (
    <div className="space-y-4">
      {/* SmartBook Hero Banner */}
      <div className="bg-gradient-to-r from-[#EFF6FF] via-[#E0F2FE] to-[#EFF6FF] rounded-2xl border border-sky-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#0284C7] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                SmartBook
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Read, explore, and practice with interactive materials designed to help you learn at your own pace.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/smartbook-hero-art.png"
              alt="SmartBook"
              className="h-full object-contain drop-shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <span>Academic English Readiness</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Unit 3. Campus Life</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-sky-600 font-bold">SmartBook</span>
      </div>

      {/* 3-Column Reader Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Table of Contents (3 cols) */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-100 p-3.5 shadow-2xs space-y-2.5">
          <h4 className="text-xs font-black text-slate-800 tracking-tight px-1">
            Unit 3. Campus Life
          </h4>

          <div className="space-y-1">
            {unitTopics.map((topic) => {
              const isSelected = selectedTopicId === topic.id;

              return (
                <button
                  key={topic.id}
                  onClick={() => setSelectedTopicId(topic.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {topic.iconType === 'book' ? (
                      <BookOpen className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : topic.iconType === 'grammar' ? (
                      <span className="w-4 h-4 rounded bg-indigo-50 text-indigo-700 text-[10px] font-black flex items-center justify-center shrink-0">
                        A
                      </span>
                    ) : topic.status === 'locked' ? (
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                    )}

                    <span className="truncate">
                      {topic.number ? `${topic.number} ${topic.title}` : topic.title}
                    </span>
                  </div>

                  {topic.status === 'completed' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  )}
                  {topic.status === 'current' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Column: Reader Pane (6 cols) */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3.5">
          {/* Top toolbar */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 text-slate-600">
                <button
                  type="button"
                  onClick={() => {
                    const idx = unitTopics.findIndex((t) => t.id === selectedTopicId);
                    const prev = unitTopics[Math.max(0, idx - 1)];
                    if (prev && prev.status !== 'locked') setSelectedTopicId(prev.id);
                  }}
                  className="p-1 hover:text-slate-900 rounded cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const idx = unitTopics.findIndex((t) => t.id === selectedTopicId);
                    const next = unitTopics[Math.min(unitTopics.length - 1, idx + 1)];
                    if (next && next.status !== 'locked') setSelectedTopicId(next.id);
                  }}
                  className="p-1 hover:text-slate-900 rounded cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <h3 className="text-sm font-black text-slate-800">
                {unitTopics.find((t) => t.id === selectedTopicId)?.title || 'SmartBook topic'}
              </h3>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <button
                onClick={() => setIsBookmarked(!isBookmarked)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                  isBookmarked
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Bookmark</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBookNote('Opening print / Save as PDF dialog...');
                  window.print();
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
              {bookNote ? <p className="text-[11px] text-slate-500">{bookNote}</p> : null}
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="flex items-center gap-1 border-b border-slate-100 pb-2 overflow-x-auto text-xs font-bold">
            {(['content', 'keypoints', 'examples', 'practice', 'reflection'] as const).map((tab) => {
              const labels = {
                content: 'Content',
                keypoints: 'Key Points',
                examples: 'Examples',
                practice: 'Practice',
                reflection: 'Reflection',
              };
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-sky-50 text-sky-700 font-extrabold border-b-2 border-sky-600'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {labels[tab]}
                </button>
              );
            })}
          </div>

          {/* Media Player / Banner from slide 4 */}
          <div className="rounded-xl overflow-hidden shadow-2xs border border-slate-200/80">
            <img
              src="/image/smartbook-media.png"
              alt="Exploring Campus Life"
              className="w-full h-auto object-cover block"
            />
          </div>

          {/* Main Reading Content */}
          <div className="text-xs text-slate-700 space-y-3 leading-relaxed">
            <p>
              In this unit, you will explore common places and activities on campus. You will learn useful vocabulary, expressions, and conversations to help you talk about your campus life confidently.
            </p>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-150 space-y-2">
              <h5 className="font-extrabold text-slate-800 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-sky-600" /> Key Concept: Campus Geography & Departments
              </h5>
              <p className="text-[11.5px] text-slate-600">
                Universities typically group buildings into zones: Academic halls, Student services (Registrar, Career center), and Recreational hubs (Student Union, Sports gym). Knowing how to navigate and ask questions polite to staff is essential.
              </p>
            </div>

            {activeTab === 'keypoints' && (
              <div className="p-3 rounded-xl bg-sky-50/50 border border-sky-100 space-y-2">
                <h5 className="font-bold text-sky-900">Summary Takeaways</h5>
                <ul className="list-disc list-inside space-y-1 text-slate-700 text-[11.5px]">
                  <li>Use "Excuse me, where can I find...?" when approaching strangers on campus.</li>
                  <li>"Registrar" handles course enrollment, transcripts, and student records.</li>
                  <li>"Auditorium" and "Lecture Hall" are common venues for large foundation courses.</li>
                </ul>
              </div>
            )}

            {activeTab === 'examples' && (
              <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-100 space-y-2">
                <h5 className="font-bold text-amber-900">Dialogue Sample</h5>
                <p className="italic text-slate-700 text-[11.5px]">
                  "Could you tell me how to get to the computer lab?" — "It's on the second floor of the Science Building, right next to Room 204."
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Objectives, Quick Practice, Eling (3 cols) */}
        <div className="lg:col-span-3 space-y-3.5">
          {/* Learning Objectives */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-2.5">
            <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sky-600" />
              Learning Objectives
            </h4>
            <div className="space-y-2 text-[11.5px] text-slate-600">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>Identify common places and facilities on campus.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>Understand and use key vocabulary related to campus life.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>Use expressions to talk about daily activities and routines.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>Apply the language in simple conversations.</span>
              </div>
            </div>
          </div>

          {/* Quick Practice Card */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <HelpCircle className="w-4 h-4" />
              </div>
              <h5 className="text-xs font-extrabold text-slate-800">
                Quick Practice
              </h5>
            </div>
            <p className="text-[11px] text-slate-500">
              Try a short practice to check your understanding.
            </p>
            <button type="button" onClick={() => navigateTo('assessment')} className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer">
              <span>Start Practice</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Meet Eling Card */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-2.5">
            <div className="flex items-center gap-2">
              <img
                src="/image/brand/mascot-pose-01.webp"
                alt="Meet Eling"
                className="w-7 h-7 rounded-lg object-cover"
              />
              <div>
                <h5 className="text-xs font-black text-slate-800 leading-tight">
                  Meet Eling
                </h5>
                <p className="text-[10px] text-slate-400">AI Co-Facilitator</p>
              </div>
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">
              Have questions about this topic? Ask Eling for explanation or more examples.
            </p>

            {elingAnswer && (
              <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100 text-[11px] text-emerald-900 leading-relaxed">
                {elingAnswer}
              </div>
            )}

            <form onSubmit={handleAskEling} className="relative">
              <input
                type="text"
                value={elingInput}
                onChange={(e) => setElingInput(e.target.value)}
                placeholder="Ask Eling anything..."
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center cursor-pointer"
              >
                <Send className="w-3 h-3" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
