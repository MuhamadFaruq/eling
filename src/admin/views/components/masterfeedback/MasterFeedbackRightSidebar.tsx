import React from 'react';
import {
  PlusCircle,
  FileText,
  ListChecks,
  Settings,
} from 'lucide-react';
import {
  ActivityTypeBreakdownSegment,
  AdminMasterFeedbackTab,
  MonthlyFeedbackOverviewPoint,
  RecentFeedbackBrief,
} from '../../../models/masterFeedbackModel';

interface MasterFeedbackRightSidebarProps {
  monthlyOverview: MonthlyFeedbackOverviewPoint[];
  overviewPeriod: string;
  onOverviewPeriodChange: (val: string) => void;
  activityBreakdown: ActivityTypeBreakdownSegment[];
  recentBriefs: RecentFeedbackBrief[];
  onOpenWriteFeedback: () => void;
  onViewPendingFeedback: () => void;
  onSwitchTab: (tab: AdminMasterFeedbackTab) => void;
}

export const MasterFeedbackRightSidebar: React.FC<
  MasterFeedbackRightSidebarProps
> = ({
  monthlyOverview,
  overviewPeriod,
  onOverviewPeriodChange,
  activityBreakdown,
  recentBriefs,
  onOpenWriteFeedback,
  onViewPendingFeedback,
  onSwitchTab,
}) => {
  // Donut calculation
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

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
            onClick={onOpenWriteFeedback}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E3F5EC] hover:bg-[#D1EFE0] text-[#117A4B] text-xs font-bold transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span>Write New Feedback</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('feedback-templates')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Use Feedback Template</span>
          </button>

          <button
            type="button"
            onClick={onViewPendingFeedback}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F2ECFD] hover:bg-[#E7DCFC] text-[#6B21A8] text-xs font-bold transition-colors cursor-pointer"
          >
            <ListChecks className="w-4 h-4 shrink-0" />
            <span>View Pending Feedback</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('settings')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FEF5DE] hover:bg-[#FDEBC1] text-[#B45309] text-xs font-bold transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Manage Feedback Rubrics</span>
          </button>
        </div>
      </div>

      {/* 2. Feedback Overview Stacked Bar Chart Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 tracking-tight truncate">
            Feedback Overview
          </h3>
          <select
            value={overviewPeriod}
            onChange={(e) => onOverviewPeriodChange(e.target.value)}
            className="px-2 py-1 rounded-lg border border-slate-200/80 bg-white text-[10.5px] font-semibold text-slate-600 cursor-pointer focus:outline-none"
          >
            <option value="Last 6 Months">Last 6 Months</option>
            <option value="Last 12 Months">Last 12 Months</option>
          </select>
        </div>

        {/* Legend Dots */}
        <div className="flex flex-wrap items-center gap-3 text-[9.5px] font-semibold text-slate-500">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Feedback Given
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            Pending
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Needs Follow Up
          </span>
        </div>

        {/* Stacked Bars */}
        <div className="flex items-stretch gap-2 pt-1">
          {/* Y-Axis */}
          <div className="flex flex-col justify-between text-[9px] font-semibold text-slate-400 pb-4 select-none">
            <span>400</span>
            <span>300</span>
            <span>200</span>
            <span>100</span>
            <span>0</span>
          </div>

          {/* Columns */}
          <div className="flex-1 grid grid-cols-6 gap-2 items-end">
            {monthlyOverview.map((pt) => {
              const givenH = Math.round((pt.given / 420) * 90);
              const pendingH = Math.round((pt.pending / 420) * 90);
              const followUpH = Math.round((pt.followUp / 420) * 90);

              return (
                <div key={pt.month} className="flex flex-col items-center">
                  <div className="w-3.5 sm:w-4 h-[92px] flex flex-col justify-end rounded-t-md overflow-hidden">
                    <div
                      style={{ height: `${followUpH}px` }}
                      className="w-full bg-amber-400"
                    />
                    <div
                      style={{ height: `${pendingH}px` }}
                      className="w-full bg-rose-400"
                    />
                    <div
                      style={{ height: `${givenH}px` }}
                      className="w-full bg-[#10B981]"
                    />
                  </div>
                  <span className="text-[9.5px] font-semibold text-slate-400 mt-1.5">
                    {pt.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Feedback by Activity Type Donut Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 tracking-tight mb-3">
          Feedback by Activity Type
        </h3>

        <div className="flex items-center justify-between gap-3">
          {/* SVG Donut Chart */}
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
              {activityBreakdown.map((seg) => {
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
              <span className="text-sm font-black text-slate-800 leading-none">
                {activityBreakdown
                  .reduce((sum, seg) => sum + (seg.count ?? 0), 0)
                  .toLocaleString('en-US')}
              </span>
              <span className="text-[8px] font-semibold text-slate-400 mt-0.5">
                Total Feedback
              </span>
            </div>
          </div>

          {/* Legend */}
          <div className="flex-1 space-y-1.5 min-w-0">
            {activityBreakdown.map((seg) => (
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
                <span className="font-bold text-slate-800">
                  {seg.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Recent Feedback Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Recent Feedback
          </h3>
          <button
            type="button"
            onClick={() => onSwitchTab('feedback-analytics')}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            View All
          </button>
        </div>

        <div className="space-y-2.5">
          {recentBriefs.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 py-1"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {item.avatar ? (
                  <img
                    src={item.avatar}
                    alt={item.learnerName}
                    className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-100"
                  />
                ) : (
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 ${item.initialsBg}`}
                  >
                    {item.initials}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-800 truncate leading-tight">
                    {item.learnerName}
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium truncate">
                    {item.activity}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[9.5px] text-slate-400 font-medium">
                  {item.timeAgo}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                  {item.scorePercent}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

