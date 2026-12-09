import React from 'react';
import {
  Megaphone,
  Users,
  Download,
  BookOpen,
  Calendar,
  ArrowRight,
} from 'lucide-react';
import { LearnerSummarySegment } from '../../../models/learnersModel';
import { ProgressFilterPreset } from '../../../controllers/useLearners';

interface LearnersRightSidebarProps {
  programOptions: string[];
  classOptions: string[];
  selectedProgram: string;
  onSelectedProgramChange: (val: string) => void;
  selectedClass: string;
  onSelectedClassChange: (val: string) => void;
  selectedStatus: string;
  onSelectedStatusChange: (val: string) => void;
  progressPreset: ProgressFilterPreset;
  onProgressPresetChange: (val: ProgressFilterPreset) => void;
  enrollmentDate: string;
  onEnrollmentDateChange: (val: string) => void;
  activeFilterCount: number;
  onClearAllFilters: () => void;
  summarySegments: LearnerSummarySegment[];
  onOpenManageClasses: () => void;
  onExportCsv: () => void;
  onOpenSendMessage: () => void;
  onOpenAssignClass: () => void;
  onViewReport: () => void;
}

const PROGRESS_PRESETS: Array<{ value: ProgressFilterPreset; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'not-started', label: '0%' },
  { value: 'behind', label: '1–39%' },
  { value: 'on-track', label: '40–69%' },
  { value: 'high', label: '70–100%' },
];

export const LearnersRightSidebar: React.FC<LearnersRightSidebarProps> = ({
  programOptions,
  classOptions,
  selectedProgram,
  onSelectedProgramChange,
  selectedClass,
  onSelectedClassChange,
  selectedStatus,
  onSelectedStatusChange,
  progressPreset,
  onProgressPresetChange,
  enrollmentDate,
  onEnrollmentDateChange,
  activeFilterCount,
  onClearAllFilters,
  summarySegments,
  onOpenManageClasses,
  onExportCsv,
  onOpenSendMessage,
  onOpenAssignClass,
  onViewReport,
}) => {
  // SVG Donut calculation
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <div className="space-y-4">
      {/* 1. Quick Actions Card — distinct utility actions (no duplicate Add/Import CTAs) */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-800 tracking-tight mb-3">
          Quick Actions
        </h3>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onOpenAssignClass}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FEF5DE] hover:bg-[#FDEBC1] text-[#B45309] text-xs font-bold transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>Assign to Class</span>
          </button>

          <button
            type="button"
            onClick={onOpenSendMessage}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F2ECFD] hover:bg-[#E7DCFC] text-[#6B21A8] text-xs font-bold transition-colors cursor-pointer"
          >
            <Megaphone className="w-4 h-4 shrink-0" />
            <span>Broadcast Announcement</span>
          </button>

          <button
            type="button"
            onClick={onOpenManageClasses}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Manage Classes</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-100/90 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Export Roster CSV</span>
          </button>
        </div>
      </div>

      {/* 2. Live Filters Card — instant apply, honest progress presets */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
              Filters
            </h3>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                {activeFilterCount}
              </span>
            )}
          </div>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onClearAllFilters}
              className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Program Select */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Program
          </label>
          <select
            value={selectedProgram}
            onChange={(e) => onSelectedProgramChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            {programOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {/* Class Select */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Class
          </label>
          <select
            value={selectedClass}
            onChange={(e) => onSelectedClassChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            {classOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {/* Status Select */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Status
          </label>
          <select
            value={selectedStatus}
            onChange={(e) => onSelectedStatusChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="All Status">All Status</option>
            <option value="Active">Active</option>
            <option value="At Risk">At Risk</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {/* Progress Preset Chips */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
            Progress Level
          </label>
          <div className="flex flex-wrap gap-1.5">
            {PROGRESS_PRESETS.map((preset) => {
              const active = progressPreset === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onProgressPresetChange(preset.value)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Enrollment Date */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Enrolled On / After
          </label>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={enrollmentDate}
              onChange={(e) => onEnrollmentDateChange(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* 3. Learner Summary Donut Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Learner Summary
          </h3>
          <button
            type="button"
            onClick={onViewReport}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer"
          >
            <span>View Report</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          {/* SVG Donut Chart */}
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
              {summarySegments.map((seg) => {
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
                {summarySegments.reduce((sum, seg) => sum + seg.count, 0)}
              </span>
              <span className="text-[8.5px] font-semibold text-slate-400 mt-0.5">
                Total Learners
              </span>
            </div>
          </div>

          {/* Legend */}
          <div className="flex-1 space-y-2 min-w-0">
            {summarySegments.map((seg) => (
              <div
                key={seg.label}
                className="flex items-center justify-between text-[11px]"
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
    </div>
  );
};

