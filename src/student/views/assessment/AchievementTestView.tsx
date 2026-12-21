import React, { useState } from 'react';
import {
  Trophy,
  ChevronRight,
  Calendar,
  Clock,
  Headphones,
  BookOpen,
  Languages,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';

export const AchievementTestView: React.FC<{ onStart?: () => void }> = ({ onStart }) => {
  const [activeTab, setActiveTab] = useState<'info' | 'sections' | 'instructions' | 'tech'>('info');

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7] to-[#FFFBEB] rounded-2xl border border-amber-200/80 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 z-10 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-[#D97706] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Achievement Test
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Take a comprehensive test to measure your overall progress.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/prog-hero-banner.webp"
              alt="Achievement Test"
              className="h-full object-contain rounded-xl drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <span>Assessment Tasks</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Achievement Test</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Unit 3. Campus Life</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-amber-700 font-bold">Achievement Test 1</span>
      </div>

      {/* Header Info Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
              Unit 3
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
              Achievement Test 1
            </h3>
          </div>

          <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
            A comprehensive test covering listening, reading, and language use from Units 1–3.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              Listening
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              Reading
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              Language Use
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 text-slate-600">
              60 Minutes
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-50 text-emerald-700">
              100 points
            </span>
          </div>
        </div>

        {/* Metadata & Start Button */}
        <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between w-full lg:w-auto gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
          <div className="space-y-1 text-left lg:text-right text-xs">
            <div className="flex items-center lg:justify-end gap-1.5 text-slate-500 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Test Availability:</span>
              <span className="font-bold text-slate-800">Active Academic Term (2026/2027)</span>
            </div>
            <div className="flex items-center lg:justify-end gap-1.5 text-slate-500 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Time Limit:</span>
              <span className="font-bold text-slate-800">60 minutes</span>
            </div>
          </div>

          <button type="button" onClick={onStart} className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer">
            <span>Start Test</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
        {/* Sub-tabs */}
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 text-xs font-bold overflow-x-auto">
          {(['info', 'sections', 'instructions', 'tech'] as const).map((tab) => {
            const labels = {
              info: 'Test Information',
              sections: 'Test Sections',
              instructions: 'Instructions',
              tech: 'Technical Requirements',
            };
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-amber-50 text-amber-800 border-b-2 border-amber-600 font-extrabold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {labels[tab]}
              </button>
            );
          })}
        </div>

        {/* 2-Column Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column (7 cols): About & Scoring */}
          <div className="lg:col-span-7 space-y-3.5 text-xs text-slate-700 leading-relaxed">
            <h4 className="font-extrabold text-slate-800 text-sm">About This Test</h4>
            <p>
              This achievement test is designed to measure your overall progress in Units 1–3. It includes listening, reading, and language use questions. The test is timed and can only be taken once.
            </p>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
              <h5 className="font-bold text-slate-800">Scoring Breakdown</h5>
              <ul className="list-disc list-inside space-y-1 text-slate-600 text-[11.5px]">
                <li>Total score: 100 points</li>
                <li>Listening: 30 points</li>
                <li>Reading: 30 points</li>
                <li>Language Use: 40 points</li>
              </ul>
            </div>
          </div>

          {/* Right Column (5 cols): Test Sections list */}
          <div className="lg:col-span-5 space-y-3">
            <h4 className="font-extrabold text-slate-800 text-sm">Test Sections</h4>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-black flex items-center justify-center shrink-0">
                    1
                  </span>
                  <Headphones className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span className="font-bold text-slate-800">Listening Comprehension</span>
                </div>
                <div className="text-right text-[11px]">
                  <span className="font-bold text-slate-800">30 points</span>
                  <span className="text-slate-400 block text-[10px]">25 minutes</span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-black flex items-center justify-center shrink-0">
                    2
                  </span>
                  <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-bold text-slate-800">Reading Comprehension</span>
                </div>
                <div className="text-right text-[11px]">
                  <span className="font-bold text-slate-800">30 points</span>
                  <span className="text-slate-400 block text-[10px]">25 minutes</span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-black flex items-center justify-center shrink-0">
                    3
                  </span>
                  <Languages className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="font-bold text-slate-800">Language Use</span>
                </div>
                <div className="text-right text-[11px]">
                  <span className="font-bold text-slate-800">40 points</span>
                  <span className="text-slate-400 block text-[10px]">10 minutes</span>
                </div>
              </div>
            </div>

            {/* Stable internet notification matching slide 6 */}
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-[11.5px] text-emerald-900 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Make sure you have a stable internet connection and a quiet environment before starting the test.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
