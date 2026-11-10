import React from 'react';
import {
  FileText,
  UploadCloud,
  CalendarClock,
  LayoutGrid,
  Calendar,
  MoreVertical,
  FileBarChart2,
} from 'lucide-react';
import {
  RecentReportFile,
  ReportsAnalyticsTab,
} from '../../../models/reportsAnalyticsModel';

interface ReportsRightSidebarProps {
  programOptions: string[];
  classOptions: string[];
  draftDateRange: string;
  onDraftDateRangeChange: (val: string) => void;
  draftProgram: string;
  onDraftProgramChange: (val: string) => void;
  draftClass: string;
  onDraftClassChange: (val: string) => void;
  draftGroup: string;
  onDraftGroupChange: (val: string) => void;
  draftReportType: string;
  onDraftReportTypeChange: (val: string) => void;
  onApplyFilters: () => void;
  onClearAllFilters: () => void;
  recentReports: RecentReportFile[];
  onOpenGenerateReport: () => void;
  onExportCsv: () => void;
  onOpenScheduleReport: () => void;
  onOpenCustomAnalytics: () => void;
  onSwitchTab: (tab: ReportsAnalyticsTab) => void;
  onDownloadFile: (title: string) => void;
}

export const ReportsRightSidebar: React.FC<ReportsRightSidebarProps> = ({
  programOptions,
  classOptions,
  draftDateRange,
  onDraftDateRangeChange,
  draftProgram,
  onDraftProgramChange,
  draftClass,
  onDraftClassChange,
  draftGroup,
  onDraftGroupChange,
  draftReportType,
  onDraftReportTypeChange,
  onApplyFilters,
  onClearAllFilters,
  recentReports,
  onOpenGenerateReport,
  onExportCsv,
  onOpenScheduleReport,
  onOpenCustomAnalytics,
  onSwitchTab,
  onDownloadFile,
}) => {
  const getFileIconStyle = (color: RecentReportFile['iconColor']) => {
    switch (color) {
      case 'rose':
        return 'bg-rose-50 text-rose-600';
      case 'blue':
        return 'bg-blue-50 text-blue-600';
      case 'emerald':
        return 'bg-emerald-50 text-emerald-600';
      case 'amber':
        return 'bg-amber-50 text-amber-600';
    }
  };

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
            onClick={onOpenGenerateReport}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E3F5EC] hover:bg-[#D1EFE0] text-[#117A4B] text-xs font-bold transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Generate Report</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 shrink-0" />
            <span>Export Data (CSV)</span>
          </button>

          <button
            type="button"
            onClick={onOpenScheduleReport}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F2ECFD] hover:bg-[#E7DCFC] text-[#6B21A8] text-xs font-bold transition-colors cursor-pointer"
          >
            <CalendarClock className="w-4 h-4 shrink-0" />
            <span>Schedule Report</span>
          </button>

          <button
            type="button"
            onClick={onOpenCustomAnalytics}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FEF5DE] hover:bg-[#FDEBC1] text-[#B45309] text-xs font-bold transition-colors cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>Custom Analytics</span>
          </button>
        </div>
      </div>

      {/* 2. Filters Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Filters
          </h3>
          <button
            type="button"
            onClick={onClearAllFilters}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            Clear All
          </button>
        </div>

        {/* Date Range */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Date Range
          </label>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={draftDateRange}
              onChange={(e) => onDraftDateRangeChange(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="Last 6 Months">Last 6 Months</option>
              <option value="Last 3 Months">Last 3 Months</option>
              <option value="This Semester">This Semester</option>
            </select>
          </div>
        </div>

        {/* Program */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Program
          </label>
          <select
            value={draftProgram}
            onChange={(e) => onDraftProgramChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            {programOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {/* Class */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Class
          </label>
          <select
            value={draftClass}
            onChange={(e) => onDraftClassChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            {classOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {/* Learner Group */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Learner Group
          </label>
          <select
            value={draftGroup}
            onChange={(e) => onDraftGroupChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="All Learners">All Learners</option>
            <option value="Active Learners">Active Learners</option>
            <option value="At Risk Learners">At Risk Learners</option>
          </select>
        </div>

        {/* Report Type */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Report Type
          </label>
          <select
            value={draftReportType}
            onChange={(e) => onDraftReportTypeChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="All Report Types">All Report Types</option>
            <option value="Progress">Progress</option>
            <option value="Engagement">Engagement</option>
            <option value="Assessments">Assessments</option>
          </select>
        </div>

        {/* Apply CTA */}
        <button
          type="button"
          onClick={onApplyFilters}
          className="w-full py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
        >
          Apply Filters
        </button>
      </div>

      {/* 3. Recent Reports Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Recent Reports
          </h3>
          <button
            type="button"
            onClick={() => onSwitchTab('export-reports')}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            View All
          </button>
        </div>

        <div className="space-y-2">
          {recentReports.slice(0, 4).map((rep) => (
            <div
              key={rep.id}
              onClick={() => onDownloadFile(rep.title)}
              className="flex items-center justify-between gap-2.5 p-2 rounded-xl border border-slate-100/80 hover:bg-slate-50/80 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${getFileIconStyle(
                    rep.iconColor
                  )}`}
                >
                  <FileBarChart2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-800 truncate">
                    {rep.title}
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                    {rep.date} &bull; {rep.format}
                  </p>
                </div>
              </div>
              <MoreVertical className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

