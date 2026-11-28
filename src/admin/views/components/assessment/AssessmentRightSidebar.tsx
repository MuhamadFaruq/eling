import React from 'react';
import {
  PlusCircle,
  UploadCloud,
  LayoutTemplate,
  ListChecks,
  CalendarClock,
} from 'lucide-react';
import {
  AdminAssessmentTab,
  AssessmentOverviewSegment,
  RecentSubmissionItem,
  ScoreTrendPoint,
} from '../../../models/assessmentModel';

interface AssessmentRightSidebarProps {
  overviewSegments: AssessmentOverviewSegment[];
  overviewPeriod: string;
  onOverviewPeriodChange: (val: string) => void;
  scoreTrendData: ScoreTrendPoint[];
  trendPeriod: string;
  onTrendPeriodChange: (val: string) => void;
  recentSubmissions: RecentSubmissionItem[];
  onOpenCreateAssessment: () => void;
  onOpenImportBank: () => void;
  onOpenBulkSchedule: () => void;
  onSwitchTab: (tab: AdminAssessmentTab) => void;
}

export const AssessmentRightSidebar: React.FC<AssessmentRightSidebarProps> = ({
  overviewSegments,
  overviewPeriod,
  onOverviewPeriodChange,
  scoreTrendData,
  trendPeriod,
  onTrendPeriodChange,
  recentSubmissions,
  onOpenCreateAssessment,
  onOpenImportBank,
  onOpenBulkSchedule,
  onSwitchTab,
}) => {
  // Donut calculation
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  // Line chart geometry
  const chartW = 220;
  const chartH = 92;
  const padX = 16;
  const padY = 10;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;

  const points = scoreTrendData.map((pt, idx) => {
    const x =
      padX + (idx / Math.max(1, scoreTrendData.length - 1)) * plotW;
    const y = padY + (1 - pt.score / 100) * plotH;
    return { x, y, ...pt };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints = `${points[0]?.x ?? padX},${padY + plotH} ${polylinePoints} ${
    points[points.length - 1]?.x ?? padX + plotW
  },${padY + plotH}`;

  return (
    <div className="space-y-4">
      {/* 1. Quick Actions Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-800 tracking-tight mb-3">
          Quick Actions
        </h3>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onOpenCreateAssessment}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E3F5EC] hover:bg-[#D1EFE0] text-[#117A4B] text-xs font-bold transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span>Create New Assessment</span>
          </button>

          <button
            type="button"
            onClick={onOpenImportBank}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 shrink-0" />
            <span>Import from Question Bank</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateAssessment}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F2ECFD] hover:bg-[#E7DCFC] text-[#6B21A8] text-xs font-bold transition-colors cursor-pointer"
          >
            <LayoutTemplate className="w-4 h-4 shrink-0" />
            <span>Create from Template</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('rubrics')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FEF5DE] hover:bg-[#FDEBC1] text-[#B45309] text-xs font-bold transition-colors cursor-pointer"
          >
            <ListChecks className="w-4 h-4 shrink-0" />
            <span>Manage Rubrics</span>
          </button>

          <button
            type="button"
            onClick={onOpenBulkSchedule}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E6F4FA] hover:bg-[#D4ECF7] text-[#0369A1] text-xs font-bold transition-colors cursor-pointer"
          >
            <CalendarClock className="w-4 h-4 shrink-0" />
            <span>Bulk Schedule</span>
          </button>
        </div>
      </div>

      {/* 2. Assessment Overview Donut Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 tracking-tight truncate">
            Assessment Overview
          </h3>
          <select
            value={overviewPeriod}
            onChange={(e) => onOverviewPeriodChange(e.target.value)}
            className="px-2 py-1 rounded-lg border border-slate-200/80 bg-white text-[10.5px] font-semibold text-slate-600 cursor-pointer focus:outline-none"
          >
            <option value="This Month">This Month</option>
            <option value="Last 3 Months">Last 3 Months</option>
            <option value="This Semester">This Semester</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-3">
          {/* SVG Donut Chart */}
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
              {overviewSegments.map((seg) => {
                const dashArray = `${(seg.percentage / 100) * circumference} ${circumference}`;
                const dashOffset = -((cumulativePercent / 100) * circumference);
                cumulativePercent += seg.percentage;
                return (
                  <circle
                    key={seg.label}
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="transparent"
                    stroke={seg.colorHex}
                    strokeWidth="12"
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-base font-black text-slate-800 leading-none">
                {overviewSegments.reduce((sum, seg) => sum + seg.count, 0)}
              </span>
              <span className="text-[8.5px] font-semibold text-slate-400 mt-0.5">
                Assessments
              </span>
            </div>
          </div>

          {/* Legend */}
          <div className="flex-1 space-y-1.5 min-w-0">
            {overviewSegments.map((seg) => (
              <div
                key={seg.label}
                className="flex items-center justify-between text-[10.5px]"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${seg.dotClass}`}
                  />
                  <span className="font-semibold text-slate-600 truncate">
                    {seg.label}
                  </span>
                </div>
                <span className="font-bold text-slate-800 whitespace-nowrap">
                  {seg.count}{' '}
                  <span className="text-slate-400 font-semibold">
                    ({seg.percentage}%)
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Average Score Trend Line Chart */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 tracking-tight truncate">
            Average Score Trend
          </h3>
          <select
            value={trendPeriod}
            onChange={(e) => onTrendPeriodChange(e.target.value)}
            className="px-2 py-1 rounded-lg border border-slate-200/80 bg-white text-[10.5px] font-semibold text-slate-600 cursor-pointer focus:outline-none"
          >
            <option value="Last 6 Months">Last 6 Months</option>
            <option value="Last 12 Months">Last 12 Months</option>
          </select>
        </div>

        <div className="flex items-stretch gap-1">
          {/* Y-Axis Labels */}
          <div className="flex flex-col justify-between text-[9px] font-semibold text-slate-400 py-1 pr-1 select-none">
            <span>100%</span>
            <span>80%</span>
            <span>60%</span>
            <span>40%</span>
            <span>20%</span>
            <span>0%</span>
          </div>

          {/* Line Chart SVG */}
          <div className="flex-1 min-w-0">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-24 overflow-visible"
            >
              <defs>
                <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const gy = padY + t * plotH;
                return (
                  <line
                    key={t}
                    x1={padX}
                    y1={gy}
                    x2={padX + plotW}
                    y2={gy}
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Area fill */}
              <polygon points={areaPoints} fill="url(#scoreAreaGrad)" />

              {/* Trend Line */}
              <polyline
                fill="none"
                stroke="#8B5CF6"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />

              {/* Data Points */}
              {points.map((pt) => (
                <circle
                  key={pt.month}
                  cx={pt.x}
                  cy={pt.y}
                  r="3"
                  fill="#8B5CF6"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              ))}
            </svg>

            {/* X-Axis Labels */}
            <div className="flex items-center justify-between px-2 text-[9.5px] font-semibold text-slate-400">
              {points.map((pt) => (
                <span key={pt.month}>{pt.month}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Recent Submissions Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Recent Submissions
          </h3>
          <button
            type="button"
            onClick={() => onSwitchTab('grading-feedback')}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            View All
          </button>
        </div>

        <div className="space-y-2.5">
          {recentSubmissions.map((sub) => (
            <div
              key={sub.id}
              className="flex items-center justify-between gap-2 py-1"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {sub.avatar ? (
                  <img
                    src={sub.avatar}
                    alt={sub.learnerName}
                    className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-100"
                  />
                ) : (
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 ${sub.initialsBg}`}
                  >
                    {sub.initials}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-800 truncate leading-tight">
                    {sub.learnerName}
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium truncate">
                    {sub.assessmentTitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[9.5px] text-slate-400 font-medium">
                  {sub.timeAgo}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                  {sub.score}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

