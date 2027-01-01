import React, { useState } from 'react';
import {
  Lightbulb,
  X,
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  FileText,
  Download,
  Eye,
  Layers,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  RecentFeedbackCard,
  DetailedFeedbackData,
  SkillScore,
} from '../../models/masterFeedbackModel';
import { navigateTo } from '../../../lib/navigate';

interface FeedbackOverviewViewProps {
  recentFeedbacks: RecentFeedbackCard[];
  skillScores?: SkillScore[];
  detailedFeedback: DetailedFeedbackData;
  selectedDetailTab: 'ai' | 'tutor' | 'response' | 'resources';
  setSelectedDetailTab: (tab: 'ai' | 'tutor' | 'response' | 'resources') => void;
  isAlertDismissed: boolean;
  setIsAlertDismissed: (val: boolean) => void;
  onViewAll?: () => void;
}

export const FeedbackOverviewView: React.FC<FeedbackOverviewViewProps> = ({
  recentFeedbacks,
  skillScores = [],
  detailedFeedback,
  selectedDetailTab,
  setSelectedDetailTab,
  isAlertDismissed,
  setIsAlertDismissed,
  onViewAll,
}) => {
  const [feedbackNote, setFeedbackNote] = useState<string | null>(null);
  const activeSources = new Set(
    recentFeedbacks.map((f) => (f.isAI ? 'Eling AI' : f.authorRole || 'Tutor'))
  );
  const measuredSkills = skillScores.filter((s) => s.score > 0);
  const overallPerformance =
    measuredSkills.length > 0
      ? Math.round(measuredSkills.reduce((sum, s) => sum + s.score, 0) / measuredSkills.length)
      : 0;
  const actionItemsCount = skillScores.filter((s) => s.score > 0 && s.score < 70).length;
  return (
    <div className="space-y-4">
      {/* 1. Teal AI & Tutor Banner */}
      {!isAlertDismissed && (
        <div className="bg-[#EBF7F8] border border-[#C5EBF0] rounded-xl px-4 py-3 flex items-start justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#00A8B5] text-white flex items-center justify-center shrink-0 mt-0.5">
              <Lightbulb className="w-4 h-4" />
            </div>
            <div className="text-xs text-slate-700 leading-relaxed">
              <p className="font-bold text-[#006D77]">
                MasterFeedback combines AI-powered analysis and tutor feedback to give you comprehensive insights on your learning progress.
              </p>
              <p className="text-slate-500 text-[11.5px] mt-0.5">
                Use this feedback to guide your next steps and achieve your goals.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsAlertDismissed(true)}
            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Top 4 Live Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-white border border-slate-100 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-lg font-black text-slate-800">{recentFeedbacks.length}</span>
            <div className="w-6 h-6 rounded-md bg-purple-50 text-purple-600 flex items-center justify-center">
              <FileText className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-xs font-bold text-slate-700">Feedback Items</p>
          <p className="text-[10px] text-emerald-600 font-semibold">Live from MySQL</p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-100 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-lg font-black text-slate-800">{activeSources.size}</span>
            <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
              <Layers className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-xs font-bold text-slate-700">Active Sources</p>
          <p className="text-[10px] text-slate-400 font-medium">
            {activeSources.size > 0 ? Array.from(activeSources).join(', ') : 'No feedback yet'}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-100 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-lg font-black text-slate-800">
              {measuredSkills.length > 0 ? `${overallPerformance}%` : '—'}
            </span>
            <div className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-xs font-bold text-slate-700">Overall Performance</p>
          <p className="text-[10px] text-emerald-600 font-semibold">
            {measuredSkills.length > 0
              ? overallPerformance >= 75
                ? 'Good progress'
                : 'Keep improving'
              : 'No measured skills'}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-100 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-lg font-black text-slate-800">{actionItemsCount}</span>
            <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center">
              <Target className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-xs font-bold text-slate-700">Focus Skills (&lt;70%)</p>
          <p className="text-[10px] text-amber-600 font-semibold">Priority review</p>
        </div>
      </div>

      {/* 3. Recent Feedback Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-extrabold text-slate-800">
            Recent Feedback
          </h4>
          <button
            onClick={onViewAll}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
          >
            <span>View All Feedback</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {recentFeedbacks.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-150 p-3.5 shadow-2xs hover:shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className={`px-2 py-0.5 rounded-md font-bold border ${item.categoryColor}`}>
                    {item.category}
                  </span>
                  <span className="text-slate-400 font-medium">{item.date}</span>
                </div>

                <h5 className="text-xs font-extrabold text-slate-800 leading-snug">
                  {item.title}
                </h5>

                <p className="text-[11px] text-slate-600 leading-relaxed italic line-clamp-3">
                  &ldquo;{item.summary}&rdquo;
                </p>
              </div>

              {/* Author row */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={item.authorAvatar}
                    alt={item.authorName}
                    className="w-6 h-6 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                  <div className="truncate">
                    <p className="text-[11px] font-bold text-slate-800 truncate">
                      {item.authorName}
                    </p>
                    <p className="text-[9.5px] text-slate-400 truncate">
                      {item.authorRole}
                    </p>
                  </div>
                </div>

                <button type="button" onClick={() => navigateTo('assessment')} className="text-blue-600 hover:text-blue-700 p-1 cursor-pointer" aria-label="Open assessment">
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Detailed Feedback Section */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-2xs space-y-4">
        {/* Top bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                Quiz
              </span>
              <span className="text-[11px] text-slate-400 font-medium">{detailedFeedback.date}</span>
            </div>
            <h4 className="text-sm sm:text-base font-extrabold text-slate-800 mt-1">
              {detailedFeedback.title}
            </h4>
            <p className="text-xs font-bold text-emerald-600 mt-0.5">
              {detailedFeedback.scoreText}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button type="button" onClick={() => navigateTo('assessment')} className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer">
              <Eye className="w-3.5 h-3.5" />
              <span>View Task</span>
            </button>
            <button type="button" onClick={() => setFeedbackNote('No feedback file is stored for download.')} className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer">
              <Download className="w-3.5 h-3.5" />
              <span>Download Feedback</span>
            </button>
          </div>
          {feedbackNote ? <p className="text-[11px] text-slate-500">{feedbackNote}</p> : null}
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5 text-xs font-bold overflow-x-auto">
          {(['ai', 'tutor', 'response', 'resources'] as const).map((tab) => {
            const labels = {
              ai: 'AI Feedback',
              tutor: 'Tutor Feedback',
              response: 'Your Response',
              resources: 'Suggested Resources',
            };
            const isActive = selectedDetailTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setSelectedDetailTab(tab)}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-purple-50 text-purple-700 font-extrabold border-b-2 border-purple-600'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {labels[tab]}
              </button>
            );
          })}
        </div>

        {/* Tab 1: AI Feedback Content */}
        {selectedDetailTab === 'ai' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 8 Cols: Overall Comment, Strengths, Areas for Improvement */}
            <div className="lg:col-span-8 space-y-4">
              {/* Eling AI Comment */}
              <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-100/70 flex items-start gap-3">
                <img
                  src="/image/brand/mascot-pose-01.webp"
                  alt="Eling AI"
                  className="w-8 h-8 rounded-lg object-cover shrink-0 mt-0.5"
                />
                <div className="text-xs text-slate-700 leading-relaxed">
                  <p className="font-extrabold text-slate-800 mb-0.5">Overall Comment</p>
                  <p className="text-slate-600 leading-relaxed">{detailedFeedback.overallComment}</p>
                </div>
              </div>

              {/* Strengths & Improvement 2-col box */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Strengths */}
                <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-100/80 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Strengths</span>
                  </div>
                  <ul className="space-y-1.5 text-[11px] text-slate-700 leading-relaxed">
                    {detailedFeedback.strengths.map((s, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="text-emerald-500 font-bold">•</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Areas for Improvement */}
                <div className="p-3.5 rounded-xl bg-rose-50/40 border border-rose-100/80 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Areas for Improvement</span>
                  </div>
                  <ul className="space-y-1.5 text-[11px] text-slate-700 leading-relaxed">
                    {detailedFeedback.improvements.map((imp, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="text-rose-500 font-bold">•</span>
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Right 4 Cols: Your Performance & Eling AI Suggestions */}
            <div className="lg:col-span-4 space-y-3.5">
              {/* Performance breakdown */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2.5">
                <h5 className="text-xs font-extrabold text-slate-800">Your Performance</h5>
                <div className="space-y-2 text-xs">
                  {detailedFeedback.performanceBreakdown.map((item, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                        <span>{item.label}</span>
                        <span className="font-bold text-slate-800">{item.percent}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${item.color} rounded-full`}
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Eling AI Suggestions */}
              <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-100/80 space-y-2.5">
                <div className="flex items-center gap-2">
                  <img
                    src="/image/brand/mascot-pose-01.webp"
                    alt="Eling AI"
                    className="w-5 h-5 rounded-md object-cover"
                  />
                  <h5 className="text-xs font-extrabold text-slate-800">Eling AI Suggestions</h5>
                </div>
                <ul className="space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
                  {detailedFeedback.suggestions.map((sug, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-sky-600 shrink-0 mt-0.5" />
                      <span>{sug}</span>
                    </li>
                  ))}
                </ul>

                <button type="button" onClick={() => navigateTo('learnspace')} className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer mt-1">
                  <span>Practice with SmartBook</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Tutor Feedback Content */}
        {selectedDetailTab === 'tutor' && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/image/avatar-rina.png"
                alt="Ms. Rina Putri"
                className="w-8 h-8 rounded-full object-cover border border-slate-200"
              />
              <div>
                <h5 className="text-xs font-bold text-slate-800">Ms. Rina Putri (English Tutor)</h5>
                <p className="text-[10px] text-slate-400">Feedback delivered on 18 Mar 2025</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              &ldquo;Great performance on this quiz! You showed clear mastery of common facilities. For the upcoming speaking session, try incorporating words like &apos;auditorium&apos; and &apos;registrar&apos; naturally in dialogs.&rdquo;
            </p>
          </div>
        )}

        {/* Tab 3: Your Response */}
        {selectedDetailTab === 'response' && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-2">
            <p className="font-bold text-slate-800">Submitted Answers</p>
            <p>10 questions completed. 8 correct answers, 2 incorrect (Question 4 and Question 7).</p>
          </div>
        )}

        {/* Tab 4: Suggested Resources */}
        {selectedDetailTab === 'resources' && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-2">
            <p className="font-bold text-slate-800">Recommended Learning Material</p>
            <ul className="list-disc list-inside space-y-1">
              <li>SmartBook Chapter 3.1: Exploring Campus Life</li>
              <li>Unit 3 Vocabulary Flashcards: Campus Geography</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
