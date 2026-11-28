import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { navigateTo } from '../../../lib/navigate';

export const FeedbackBySkillView: React.FC = () => {
  const [activeSkill, setActiveSkill] = useState<string>('Grammar');

  const skills = ['Grammar', 'Vocabulary', 'Reading', 'Listening', 'Speaking', 'Writing'];

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#F5F3FF] via-[#EDE9FE] to-[#FDF4FF] rounded-2xl border border-purple-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="z-10 max-w-xl">
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
              MasterFeedback — Feedback by Skill
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              Explore your feedback in each language skill and see detailed insights.
            </p>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/video-classes.png"
              alt="Focus Practice Progress"
              className="h-full object-contain rounded-xl drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* Skill Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 pb-2.5 text-xs font-bold">
        {skills.map((skill) => {
          const isActive = activeSkill === skill;
          return (
            <button
              key={skill}
              onClick={() => setActiveSkill(skill)}
              className={`px-4 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-purple-600 text-white font-extrabold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {skill}
            </button>
          );
        })}
      </div>

      {/* Grammar Feedback Overview Box */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
        <h3 className="text-sm font-extrabold text-slate-800">
          {activeSkill} Feedback Overview
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
          {/* Donut chart 80% */}
          <div className="flex items-center gap-3">
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  className="text-slate-100"
                  strokeWidth="10"
                  stroke="currentColor"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  stroke="#10B981"
                  strokeWidth="10"
                  strokeDasharray={2 * Math.PI * 38}
                  strokeDashoffset={2 * Math.PI * 38 * (1 - 0.8)}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-black text-slate-800">
                80%
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">Good Progress</p>
              <p className="text-[11px] text-slate-500 leading-snug">
                You have a good understanding of basic and intermediate {activeSkill.toLowerCase()}.
              </p>
            </div>
          </div>

          {/* Progress Trend mini graph */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
              <span>Progress Trend</span>
              <span className="text-emerald-600 font-extrabold">+30%</span>
            </div>
            <div className="h-14 flex items-end">
              <svg className="w-full h-full" viewBox="0 0 120 40">
                <polyline
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  points="10,32 40,24 80,14 110,6"
                />
                <circle cx="10" cy="32" r="2.5" fill="#10B981" />
                <circle cx="40" cy="24" r="2.5" fill="#10B981" />
                <circle cx="80" cy="14" r="2.5" fill="#10B981" />
                <circle cx="110" cy="6" r="3" fill="#10B981" />
              </svg>
            </div>
            <div className="flex justify-between text-[9px] text-slate-400 font-semibold px-1">
              <span>Jan</span>
              <span>Feb</span>
              <span>Mar</span>
              <span>Apr</span>
            </div>
          </div>

          {/* Common Strengths */}
          <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-1.5 text-xs">
            <div className="flex items-center gap-1 font-bold text-emerald-800 text-[11.5px]">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Common Strengths</span>
            </div>
            <ul className="text-[11px] text-slate-600 space-y-1">
              <li>• Good use of basic sentence structures.</li>
              <li>• Improved accuracy in verb tenses.</li>
              <li>• Able to use connectors in longer sentences.</li>
            </ul>
          </div>

          {/* Areas for Improvement */}
          <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-100 space-y-1.5 text-xs">
            <div className="flex items-center gap-1 font-bold text-rose-800 text-[11.5px]">
              <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
              <span>Areas for Improvement</span>
            </div>
            <ul className="text-[11px] text-slate-600 space-y-1">
              <li>• Subject-verb agreement in complex clauses.</li>
              <li>• Use of articles (a, an, the).</li>
              <li>• More varied sentence structures.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Feedback Details Table */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h4 className="text-sm font-extrabold text-slate-800">
            Feedback Details
          </h4>

          <div className="flex items-center gap-2">
            <div className="relative">
              <select className="appearance-none bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 pr-6 text-xs font-bold text-slate-700 cursor-pointer focus:outline-none">
                <option>All Tasks</option>
                <option>Form-focused Task</option>
                <option>Quiz</option>
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select className="appearance-none bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 pr-6 text-xs font-bold text-slate-700 cursor-pointer focus:outline-none">
                <option>Last 3 Months</option>
                <option>Last Month</option>
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Rows */}
        <div className="space-y-2.5">
          <div className="p-3.5 rounded-xl border border-slate-150 hover:border-purple-300 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1 flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                  Form-focused Task
                </span>
                <h5 className="font-bold text-slate-800">Grammar in Context</h5>
                <span className="px-2 py-0.5 rounded-md font-bold text-[10.5px] bg-emerald-50 text-emerald-700">
                  8 / 10
                </span>
                <span className="text-slate-400 text-[10.5px]">10 Mar 2025</span>
              </div>
              <p className="text-slate-600 italic">
                &ldquo;Good use of past tense. Pay attention to subject-verb agreement in negative sentences.&rdquo;
              </p>
            </div>
            <button type="button" onClick={() => navigateTo('assessment')} className="text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1 cursor-pointer shrink-0">
              <span>View Details</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-150 hover:border-purple-300 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1 flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  Quiz
                </span>
                <h5 className="font-bold text-slate-800">Modal Verbs</h5>
                <span className="px-2 py-0.5 rounded-md font-bold text-[10.5px] bg-emerald-50 text-emerald-700">
                  7 / 10
                </span>
                <span className="text-slate-400 text-[10.5px]">2 Mar 2025</span>
              </div>
              <p className="text-slate-600 italic">
                &ldquo;You can use modal verbs correctly in most cases. Review the use of should and could.&rdquo;
              </p>
            </div>
            <button type="button" onClick={() => navigateTo('assessment')} className="text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1 cursor-pointer shrink-0">
              <span>View Details</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-150 hover:border-purple-300 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1 flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                  Individual Assignment
                </span>
                <h5 className="font-bold text-slate-800">Error Correction</h5>
                <span className="px-2 py-0.5 rounded-md font-bold text-[10.5px] bg-emerald-50 text-emerald-700">
                  8.5 / 10
                </span>
                <span className="text-slate-400 text-[10.5px]">20 Feb 2025</span>
              </div>
              <p className="text-slate-600 italic">
                &ldquo;Well done! You can identify and correct grammatical errors accurately.&rdquo;
              </p>
            </div>
            <button type="button" onClick={() => navigateTo('assessment')} className="text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1 cursor-pointer shrink-0">
              <span>View Details</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
