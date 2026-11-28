import React from 'react';
import {
  PlusCircle,
  Megaphone,
  Users,
  Calendar,
  ArrowRight,
} from 'lucide-react';
import { TutorSummarySegment } from '../../../models/tutorsModel';

interface TutorsRightSidebarProps {
  programOptions: string[];
  expertiseOptions: string[];
  draftProgram: string;
  onDraftProgramChange: (val: string) => void;
  draftExpertise: string;
  onDraftExpertiseChange: (val: string) => void;
  draftStatus: string;
  onDraftStatusChange: (val: string) => void;
  draftRating: string;
  onDraftRatingChange: (val: string) => void;
  onApplyFilters: () => void;
  onClearAllFilters: () => void;
  summarySegments: TutorSummarySegment[];
  onOpenAddTutor: () => void;
  onOpenSendAnnouncement: () => void;
  onOpenAssignClass: () => void;
  onOpenAvailability: () => void;
  onViewReport: () => void;
}

export const TutorsRightSidebar: React.FC<TutorsRightSidebarProps> = ({
  programOptions,
  expertiseOptions,
  draftProgram,
  onDraftProgramChange,
  draftExpertise,
  onDraftExpertiseChange,
  draftStatus,
  onDraftStatusChange,
  draftRating,
  onDraftRatingChange,
  onApplyFilters,
  onClearAllFilters,
  summarySegments,
  onOpenAddTutor,
  onOpenSendAnnouncement,
  onOpenAssignClass,
  onOpenAvailability,
  onViewReport,
}) => {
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
            onClick={onOpenAddTutor}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E3F5EC] hover:bg-[#D1EFE0] text-[#117A4B] text-xs font-bold transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span>Add New Tutor</span>
          </button>

          <button
            type="button"
            onClick={onOpenSendAnnouncement}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
          >
            <Megaphone className="w-4 h-4 shrink-0" />
            <span>Send Announcement</span>
          </button>

          <button
            type="button"
            onClick={onOpenAssignClass}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F2ECFD] hover:bg-[#E7DCFC] text-[#6B21A8] text-xs font-bold transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>Assign to Class</span>
          </button>

          <button
            type="button"
            onClick={onOpenAvailability}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FEF5DE] hover:bg-[#FDEBC1] text-[#B45309] text-xs font-bold transition-colors cursor-pointer"
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span>Manage Availability</span>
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

        {/* Expertise Select */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Expertise
          </label>
          <select
            value={draftExpertise}
            onChange={(e) => onDraftExpertiseChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            {expertiseOptions.map((opt) => (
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
            <option value="On Leave">On Leave</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {/* Rating Select */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Rating
          </label>
          <select
            value={draftRating}
            onChange={(e) => onDraftRatingChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="All Ratings">All Ratings</option>
            <option value="4.8+">4.8+ Stars</option>
            <option value="4.5+">4.5+ Stars</option>
          </select>
        </div>

        {/* Apply Filters CTA */}
        <button
          type="button"
          onClick={onApplyFilters}
          className="w-full py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
        >
          Apply Filters
        </button>
      </div>

      {/* 3. Tutor Summary Donut Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Tutor Summary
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
                Total Tutors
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

