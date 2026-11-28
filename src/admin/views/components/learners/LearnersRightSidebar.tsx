import React from 'react';
import {
  PlusCircle,
  UploadCloud,
  Mail,
  Users,
  Calendar,
  ArrowRight,
} from 'lucide-react';
import { LearnerSummarySegment } from '../../../models/learnersModel';

interface LearnersRightSidebarProps {
  programOptions: string[];
  classOptions: string[];
  draftProgram: string;
  onDraftProgramChange: (val: string) => void;
  draftClass: string;
  onDraftClassChange: (val: string) => void;
  draftStatus: string;
  onDraftStatusChange: (val: string) => void;
  draftMaxProgress: number;
  onDraftMaxProgressChange: (val: number) => void;
  draftDate: string;
  onDraftDateChange: (val: string) => void;
  onApplyFilters: () => void;
  onClearAllFilters: () => void;
  summarySegments: LearnerSummarySegment[];
  onOpenAddLearner: () => void;
  onOpenImportCsv: () => void;
  onOpenSendMessage: () => void;
  onOpenAssignClass: () => void;
  onViewReport: () => void;
}

export const LearnersRightSidebar: React.FC<LearnersRightSidebarProps> = ({
  programOptions,
  classOptions,
  draftProgram,
  onDraftProgramChange,
  draftClass,
  onDraftClassChange,
  draftStatus,
  onDraftStatusChange,
  draftMaxProgress,
  onDraftMaxProgressChange,
  draftDate,
  onDraftDateChange,
  onApplyFilters,
  onClearAllFilters,
  summarySegments,
  onOpenAddLearner,
  onOpenImportCsv,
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
      {/* 1. Quick Actions Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-800 tracking-tight mb-3">
          Quick Actions
        </h3>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onOpenAddLearner}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E3F5EC] hover:bg-[#D1EFE0] text-[#117A4B] text-xs font-bold transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span>Add New Learner</span>
          </button>

          <button
            type="button"
            onClick={onOpenImportCsv}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 shrink-0" />
            <span>Import Learners (CSV)</span>
          </button>

          <button
            type="button"
            onClick={onOpenSendMessage}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F2ECFD] hover:bg-[#E7DCFC] text-[#6B21A8] text-xs font-bold transition-colors cursor-pointer"
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span>Send Message</span>
          </button>

          <button
            type="button"
            onClick={onOpenAssignClass}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FEF5DE] hover:bg-[#FDEBC1] text-[#B45309] text-xs font-bold transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>Assign to Class</span>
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

        {/* Program Select */}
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

        {/* Class Select */}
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

        {/* Status Select */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Status
          </label>
          <select
            value={draftStatus}
            onChange={(e) => onDraftStatusChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="All Status">All Status</option>
            <option value="Active">Active</option>
            <option value="At Risk">At Risk</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {/* Progress Range */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
            Progress Range
          </label>
          <input
            type="range"
            min={0}
            max={100}
            value={draftMaxProgress}
            onChange={(e) => onDraftMaxProgressChange(Number(e.target.value))}
            className="w-full accent-blue-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
          />
          <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-500 mt-1">
            <span>0%</span>
            <span>{draftMaxProgress}%</span>
          </div>
        </div>

        {/* Enrollment Date */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Enrollment Date
          </label>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={draftDate}
              onChange={(e) => onDraftDateChange(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Apply Button */}
        <button
          type="button"
          onClick={onApplyFilters}
          className="w-full py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
        >
          Apply Filters
        </button>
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

