import React from 'react';
import { navigateTo } from '../../../lib/navigate';
import {
  Sparkles,
  ChevronRight,
  TrendingUp,
  FileCheck,
  Video,
  FileText,
  MessageSquare,
  BookOpen,
  Headphones,
  Bookmark,
  PenTool,
  Bot,
  Lightbulb,
} from 'lucide-react';
import {
  LearningComponentProgress,
  ActivityTimelineItem,
  SkillTrendPoint,
  GoalItem,
  AIRecommendationItem,
} from '../../models/myProgressModel';

interface ProgressOverviewViewProps {
  overallPercentage: number;
  completedActivities: number;
  totalActivities: number;
  components: LearningComponentProgress[];
  activities: ActivityTimelineItem[];
  trendPoints: SkillTrendPoint[];
  goals: GoalItem[];
  recommendations: AIRecommendationItem[];
  onNavigateToGoals?: () => void;
  onNavigateToSkills?: () => void;
}

export const ProgressOverviewView: React.FC<ProgressOverviewViewProps> = ({
  overallPercentage,
  completedActivities,
  totalActivities,
  components,
  activities,
  trendPoints,
  goals,
  recommendations,
  onNavigateToGoals,
  onNavigateToSkills,
}) => {
  // SVG Donut calculation
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (overallPercentage / 100) * circumference;

  const getActivityIcon = (type: ActivityTimelineItem['type']) => {
    switch (type) {
      case 'assignment':
        return <FileCheck className="w-3.5 h-3.5 text-teal-600" />;
      case 'etalks':
        return <Video className="w-3.5 h-3.5 text-orange-600" />;
      case 'quiz':
        return <FileText className="w-3.5 h-3.5 text-blue-600" />;
      case 'feedback':
        return <MessageSquare className="w-3.5 h-3.5 text-purple-600" />;
      case 'smartbook':
        return <BookOpen className="w-3.5 h-3.5 text-pink-600" />;
      default:
        return <FileText className="w-3.5 h-3.5 text-gray-500" />;
    }
  };

  const getComponentIcon = (iconName: string) => {
    switch (iconName) {
      case 'Book':
        return <BookOpen className="w-4 h-4 text-blue-600" />;
      case 'Bookmark':
        return <Bookmark className="w-4 h-4 text-purple-600" />;
      case 'BookOpen':
        return <BookOpen className="w-4 h-4 text-pink-600" />;
      case 'Headphones':
        return <Headphones className="w-4 h-4 text-orange-600" />;
      case 'MessageSquare':
        return <MessageSquare className="w-4 h-4 text-yellow-600" />;
      case 'PenTool':
        return <PenTool className="w-4 h-4 text-emerald-600" />;
      default:
        return <BookOpen className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Overall Progress & Progress by Learning Component */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left: Overall Progress Card (5 cols) */}
        <div className="md:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900 mb-4">Overall Progress</h3>
            <div className="flex items-center gap-5">
              {/* Circular Gauge */}
              <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 128 128">
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    stroke="#F1F5F9"
                    strokeWidth="10"
                    fill="transparent"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    stroke="#14B8A6"
                    strokeWidth="10"
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-gray-900 tracking-tight">
                    {overallPercentage}%
                  </span>
                  <span className="text-[10px] uppercase font-bold text-teal-600 tracking-wider">
                    Completed
                  </span>
                </div>
              </div>

              {/* Status details */}
              <div className="min-w-0">
                <h4 className="text-base font-bold text-gray-900 leading-snug">
                  {completedActivities > 0 ? 'You are on track!' : 'No completed activity yet'}
                </h4>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  You have completed{' '}
                  <span className="font-semibold text-gray-800">{completedActivities}</span> of{' '}
                  <span className="font-semibold text-gray-800">{totalActivities}</span> learning
                  activities in this program.
                </p>
              </div>
            </div>
          </div>

          {/* Green Callout Alert */}
          <div className="mt-5 p-3 rounded-xl bg-teal-50/80 border border-teal-100 flex items-start gap-2.5">
            <Lightbulb className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
            <p className="text-xs text-teal-800 leading-relaxed font-medium">
              <span className="font-bold">Keep going!</span>{' '}
              {completedActivities > 0
                ? 'Completed work is counted from your saved submissions and units.'
                : 'Completed units, quizzes, and graded work will raise this number.'}
            </p>
          </div>
        </div>

        {/* Right: Progress by Learning Component (7 cols) */}
        <div className="md:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Progress by Learning Component</h3>
              <p className="text-[11px] text-gray-500">Ringkasan skill diambil dari Form-Focused class &amp; unit tasks</p>
            </div>
            <button
              onClick={onNavigateToSkills}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5"
            >
              <span>Skills Details</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Vertical progress bar columns */}
          <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end pt-2 pb-1">
            {components.map((comp) => (
              <div key={comp.id} className="flex flex-col items-center">
                {/* Percentage label */}
                <span className="text-xs font-bold text-gray-800 mb-2">{comp.percentage}%</span>

                {/* Vertical track */}
                <div className="w-8 sm:w-10 h-32 bg-gray-100 rounded-xl relative overflow-hidden flex flex-col justify-end p-1">
                  <div
                    className={`w-full rounded-lg transition-all duration-1000 ${comp.bgColor}`}
                    style={{ height: `${comp.percentage}%` }}
                  />
                </div>

                {/* Icon & Label */}
                <div className="mt-3 flex flex-col items-center">
                  <div className="w-8 h-8 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center mb-1">
                    {getComponentIcon(comp.iconName)}
                  </div>
                  <span className="text-[11px] font-semibold text-gray-700 text-center truncate max-w-[60px]">
                    {comp.name}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Recent Activity & Skill Development Trend */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Recent Activity (5 cols) */}
        <div className="md:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-900">Recent Activity</h3>
            <button type="button" onClick={() => navigateTo('calendar')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 cursor-pointer">
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4 relative before:absolute before:top-2 before:bottom-2 before:left-3.5 before:w-0.5 before:bg-gray-100">
            {activities.length === 0 && (
              <p className="text-xs text-gray-500 pl-1">No activity yet. Completed units, quizzes, and submissions show up here.</p>
            )}
            {activities.map((act) => (
              <div key={act.id} className="flex items-start gap-3 relative">
                <div className="w-7 h-7 rounded-full bg-white border-2 border-gray-100 flex items-center justify-center shadow-xs shrink-0 z-10">
                  {getActivityIcon(act.type)}
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-xs font-bold text-gray-800 truncate">{act.title}</p>
                  <p className="text-[11px] text-gray-500 truncate">{act.subtitle}</p>
                </div>
                <span className="text-[10px] text-gray-400 whitespace-nowrap pt-1">
                  {act.timestamp}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Skill Development Trend (7 cols) */}
        <div className="md:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-gray-900">Skill Development Trend</h3>
            </div>
            <select className="text-xs font-semibold text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400">
              <option>Last 8 Weeks</option>
              <option>Last 4 Weeks</option>
              <option>This Semester</option>
            </select>
          </div>

          {/* SVG Multi-line trend chart */}
          <div className="w-full h-44 relative">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 460 160">
              {/* Horizontal Grid lines */}
              {[0, 25, 50, 75, 100].map((val) => {
                const y = 140 - (val / 100) * 120;
                return (
                  <g key={val}>
                    <line x1="30" y1={y} x2="450" y2={y} stroke="#F1F5F9" strokeWidth="1" />
                    <text x="5" y={y + 4} fontSize="9" fill="#94A3B8" fontWeight="600">
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Weeks X Labels */}
              {trendPoints.map((pt, idx) => {
                const x = 50 + (idx / 7) * 380;
                return (
                  <text
                    key={pt.week}
                    x={x}
                    y="155"
                    fontSize="10"
                    fill="#64748B"
                    fontWeight="600"
                    textAnchor="middle"
                  >
                    {pt.week}
                  </text>
                );
              })}

              {/* Lines */}
              {/* 1. Grammar: #3B82F6 */}
              <polyline
                fill="none"
                stroke="#3B82F6"
                strokeWidth="2.5"
                points={trendPoints
                  .map((p, i) => `${50 + (i / 7) * 380},${140 - (p.grammar / 100) * 120}`)
                  .join(' ')}
              />
              {/* 2. Vocabulary: #A855F7 */}
              <polyline
                fill="none"
                stroke="#A855F7"
                strokeWidth="2.5"
                points={trendPoints
                  .map((p, i) => `${50 + (i / 7) * 380},${140 - (p.vocabulary / 100) * 120}`)
                  .join(' ')}
              />
              {/* 3. Reading: #EC4899 */}
              <polyline
                fill="none"
                stroke="#EC4899"
                strokeWidth="2.5"
                points={trendPoints
                  .map((p, i) => `${50 + (i / 7) * 380},${140 - (p.reading / 100) * 120}`)
                  .join(' ')}
              />
              {/* 4. Listening: #F97316 */}
              <polyline
                fill="none"
                stroke="#F97316"
                strokeWidth="2.5"
                points={trendPoints
                  .map((p, i) => `${50 + (i / 7) * 380},${140 - (p.listening / 100) * 120}`)
                  .join(' ')}
              />
              {/* 5. Speaking: #EAB308 */}
              <polyline
                fill="none"
                stroke="#EAB308"
                strokeWidth="2.5"
                points={trendPoints
                  .map((p, i) => `${50 + (i / 7) * 380},${140 - (p.speaking / 100) * 120}`)
                  .join(' ')}
              />
              {/* 6. Writing: #10B981 */}
              <polyline
                fill="none"
                stroke="#10B981"
                strokeWidth="2.5"
                points={trendPoints
                  .map((p, i) => `${50 + (i / 7) * 380},${140 - (p.writing / 100) * 120}`)
                  .join(' ')}
              />
            </svg>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-3 border-t border-gray-100">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Grammar
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500" /> Vocabulary
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
              <span className="w-2.5 h-2.5 rounded-full bg-pink-500" /> Reading
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> Listening
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" /> Speaking
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Writing
            </span>
          </div>
        </div>
      </div>

      {/* Row 3: My Goals & AI Recommendation */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* My Goals (5 cols) */}
        <div className="md:col-span-5 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">My Goals</h3>
              <p className="text-[11px] text-teal-600 font-medium">Berdasarkan submission &amp; capaian tugas</p>
            </div>
            <button
              onClick={onNavigateToGoals}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5"
            >
              <span>Manage Goals</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {goals.slice(0, 3).map((goal) => (
              <div key={goal.id} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-800 truncate pr-2">{goal.title}</span>
                  <span className="text-xs font-bold text-teal-600">{goal.progress}%</span>
                </div>
                <p className="text-[11px] text-gray-500 truncate">{goal.subtitle}</p>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-500 rounded-full transition-all duration-500"
                    style={{ width: `${goal.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Recommendation (7 cols) */}
        <div className="md:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-sm font-bold text-gray-900">AI Recommendation</h3>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-50 text-indigo-600 rounded-full border border-indigo-100">
                Beta
              </span>
            </div>
            <button type="button" onClick={() => navigateTo('meet-eling')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 cursor-pointer">
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-xs text-gray-500 mb-3">
            {recommendations.length === 0
              ? 'Recommendations appear after there is enough scored work to compare.'
              : 'Based on your progress, here are some recommendations:'}
          </p>

          <div className="space-y-2.5">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all cursor-pointer group"
              >
                <div className="flex items-start gap-3 min-w-0 pr-2">
                  <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-800 group-hover:text-indigo-600">
                      {rec.title}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                      {rec.description}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-1 text-xs font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                  <span>{rec.actionText}</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
