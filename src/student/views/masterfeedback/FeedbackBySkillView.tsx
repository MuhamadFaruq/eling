import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { navigateTo } from '../../../lib/navigate';
import { RecentFeedbackCard, SkillScore } from '../../models/masterFeedbackModel';

interface FeedbackBySkillViewProps {
  skillScores?: SkillScore[];
  recentFeedbacks?: RecentFeedbackCard[];
}

export const FeedbackBySkillView: React.FC<FeedbackBySkillViewProps> = ({
  skillScores = [],
  recentFeedbacks = [],
}) => {
  const [activeSkill, setActiveSkill] = useState<string>('Grammar');
  const [taskTypeFilter, setTaskTypeFilter] = useState<string>('All Tasks');

  const skills = ['Grammar', 'Vocabulary', 'Reading', 'Listening', 'Speaking', 'Writing'];
  const currentSkillScore = skillScores.find(
    (s) => s.name.toLowerCase() === activeSkill.toLowerCase()
  )?.score ?? 0;

  const skillFeedbacks = recentFeedbacks.filter((f) => {
    const hay = `${f.title} ${f.summary} ${f.category}`.toLowerCase();
    const matchesSkill = hay.includes(activeSkill.toLowerCase());
    const matchesType = taskTypeFilter === 'All Tasks' || f.category === taskTypeFilter;
    return matchesSkill && matchesType;
  });

  const displayList =
    skillFeedbacks.length > 0
      ? skillFeedbacks
      : recentFeedbacks.filter((f) => taskTypeFilter === 'All Tasks' || f.category === taskTypeFilter);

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
          {/* Live Skill Donut chart */}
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
                  stroke={currentSkillScore >= 70 ? '#10B981' : '#F59E0B'}
                  strokeWidth="10"
                  strokeDasharray={2 * Math.PI * 38}
                  strokeDashoffset={2 * Math.PI * 38 * (1 - currentSkillScore / 100)}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-black text-slate-800">
                {currentSkillScore}%
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">
                {currentSkillScore >= 80
                  ? 'Strong Mastery'
                  : currentSkillScore >= 60
                  ? 'Good Progress'
                  : currentSkillScore > 0
                  ? 'Needs Focus'
                  : 'Not Yet Assessed'}
              </p>
              <p className="text-[11px] text-slate-500 leading-snug">
                Live evaluated performance in {activeSkill.toLowerCase()} across graded exams &amp; tasks.
              </p>
            </div>
          </div>

          {/* Progress Trend mini graph */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
              <span>Evaluated Score</span>
              <span className="text-emerald-600 font-extrabold">{currentSkillScore}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all"
                style={{ width: `${currentSkillScore}%` }}
              />
            </div>
            <p className="text-[10px] text-slate-400 pt-1">
              {skillFeedbacks.length} feedback item(s) tagged with {activeSkill}
            </p>
          </div>

          {/* Common Strengths */}
          <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-1.5 text-xs">
            <div className="flex items-center gap-1 font-bold text-emerald-800 text-[11.5px]">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Skill Status</span>
            </div>
            <p className="text-[11px] text-slate-600">
              {currentSkillScore >= 70
                ? `Anda mencapai target minimum (70%) pada ${activeSkill}. Pertahankan latihan kontekstual.`
                : currentSkillScore > 0
                ? `Skor ${activeSkill} saat ini ${currentSkillScore}%. Fokus pada umpan balik tutor di bawah.`
                : `Belum ada nilai ${activeSkill} yang masuk. Selesaikan kuis atau ujian untuk melihat progres.`}
            </p>
          </div>

          {/* Areas for Improvement */}
          <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-100 space-y-1.5 text-xs">
            <div className="flex items-center gap-1 font-bold text-rose-800 text-[11.5px]">
              <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
              <span>Recommended Action</span>
            </div>
            <p className="text-[11px] text-slate-600">
              {currentSkillScore < 70
                ? `Latih kembali materi ${activeSkill} di LearnSpace dan ajukan pertanyaan ke Eling AI.`
                : `Lanjutkan ke latihan tingkat lanjut pada ${activeSkill} untuk meningkatkan skor CEFR.`}
            </p>
          </div>
        </div>
      </div>

      {/* Feedback Details Table */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h4 className="text-sm font-extrabold text-slate-800">
            Feedback Details ({displayList.length})
          </h4>

          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                value={taskTypeFilter}
                onChange={(e) => setTaskTypeFilter(e.target.value)}
                className="appearance-none bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 pr-6 text-xs font-bold text-slate-700 cursor-pointer focus:outline-none"
              >
                <option>All Tasks</option>
                <option>Form-focused Task</option>
                <option>Quiz</option>
                <option>Individual Assignment</option>
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Rows */}
        <div className="space-y-2.5">
          {displayList.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              Belum ada catatan feedback untuk skill {activeSkill}.
            </p>
          ) : (
            displayList.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-slate-150 hover:border-purple-300 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${item.categoryColor}`}>
                      {item.category}
                    </span>
                    <h5 className="font-bold text-slate-800">{item.title}</h5>
                    <span className="text-slate-400 text-[10.5px]">{item.date}</span>
                  </div>
                  <p className="text-slate-600 italic">&ldquo;{item.summary}&rdquo;</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('assessment')}
                  className="text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span>View Details</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
