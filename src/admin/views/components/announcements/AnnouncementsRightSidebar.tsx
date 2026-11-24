import React from 'react';
import {
  PlusCircle,
  FileText,
  CalendarClock,
  Folder,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from 'lucide-react';

interface AnnouncementsRightSidebarProps {
  selectedDay: number;
  onSelectDay: (day: number) => void;
  draftAudience: string;
  onDraftAudienceChange: (val: string) => void;
  draftCategory: string;
  onDraftCategoryChange: (val: string) => void;
  draftStatus: string;
  onDraftStatusChange: (val: string) => void;
  draftDateRange: string;
  onDraftDateRangeChange: (val: string) => void;
  onApplyFilters: () => void;
  onClearAllFilters: () => void;
  onOpenCreate: () => void;
  onOpenTemplates: () => void;
  onOpenSchedule: () => void;
  onOpenCategories: () => void;
}

const march2025Calendar: { day: number; isCurrentMonth: boolean }[] = [
  { day: 23, isCurrentMonth: false },
  { day: 24, isCurrentMonth: false },
  { day: 25, isCurrentMonth: false },
  { day: 26, isCurrentMonth: false },
  { day: 27, isCurrentMonth: false },
  { day: 28, isCurrentMonth: false },
  { day: 1, isCurrentMonth: true },
  { day: 2, isCurrentMonth: true },
  { day: 3, isCurrentMonth: true },
  { day: 4, isCurrentMonth: true },
  { day: 5, isCurrentMonth: true },
  { day: 6, isCurrentMonth: true },
  { day: 7, isCurrentMonth: true },
  { day: 8, isCurrentMonth: true },
  { day: 9, isCurrentMonth: true },
  { day: 10, isCurrentMonth: true },
  { day: 11, isCurrentMonth: true },
  { day: 12, isCurrentMonth: true },
  { day: 13, isCurrentMonth: true },
  { day: 14, isCurrentMonth: true },
  { day: 15, isCurrentMonth: true },
  { day: 16, isCurrentMonth: true },
  { day: 17, isCurrentMonth: true },
  { day: 18, isCurrentMonth: true },
  { day: 19, isCurrentMonth: true },
  { day: 20, isCurrentMonth: true },
  { day: 21, isCurrentMonth: true },
  { day: 22, isCurrentMonth: true },
  { day: 23, isCurrentMonth: true },
  { day: 24, isCurrentMonth: true },
  { day: 25, isCurrentMonth: true },
  { day: 26, isCurrentMonth: true },
  { day: 27, isCurrentMonth: true },
  { day: 28, isCurrentMonth: true },
  { day: 29, isCurrentMonth: true },
  { day: 30, isCurrentMonth: true },
  { day: 31, isCurrentMonth: true },
  { day: 1, isCurrentMonth: false },
  { day: 2, isCurrentMonth: false },
  { day: 3, isCurrentMonth: false },
  { day: 4, isCurrentMonth: false },
  { day: 5, isCurrentMonth: false },
];

export const AnnouncementsRightSidebar: React.FC<
  AnnouncementsRightSidebarProps
> = ({
  selectedDay,
  onSelectDay,
  draftAudience,
  onDraftAudienceChange,
  draftCategory,
  onDraftCategoryChange,
  draftStatus,
  onDraftStatusChange,
  draftDateRange,
  onDraftDateRangeChange,
  onApplyFilters,
  onClearAllFilters,
  onOpenCreate,
  onOpenTemplates,
  onOpenSchedule,
  onOpenCategories,
}) => {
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
            onClick={onOpenCreate}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E3F5EC] hover:bg-[#D1EFE0] text-[#117A4B] text-xs font-bold transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span>Create New Announcement</span>
          </button>

          <button
            type="button"
            onClick={onOpenTemplates}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Use Announcement Template</span>
          </button>

          <button
            type="button"
            onClick={onOpenSchedule}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F2ECFD] hover:bg-[#E7DCFC] text-[#6B21A8] text-xs font-bold transition-colors cursor-pointer"
          >
            <CalendarClock className="w-4 h-4 shrink-0" />
            <span>Schedule Announcement</span>
          </button>

          <button
            type="button"
            onClick={onOpenCategories}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FEF5DE] hover:bg-[#FDEBC1] text-[#B45309] text-xs font-bold transition-colors cursor-pointer"
          >
            <Folder className="w-4 h-4 shrink-0" />
            <span>Manage Categories</span>
          </button>
        </div>
      </div>

      {/* 2. Mini Calendar Widget (March 2025) */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-extrabold text-slate-800">
            March 2025
          </h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectDay(Math.max(1, selectedDay - 1))}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSelectDay(Math.min(31, selectedDay + 1))}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Next day"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <span
              key={d}
              className="text-[10px] font-bold text-slate-400 py-0.5"
            >
              {d}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {march2025Calendar.map((cell, idx) => {
            const isSelected = cell.isCurrentMonth && cell.day === selectedDay;
            return (
              <button
                key={`${cell.day}-${idx}`}
                type="button"
                disabled={!cell.isCurrentMonth}
                onClick={() => cell.isCurrentMonth && onSelectDay(cell.day)}
                className={`w-7 h-7 mx-auto rounded-full text-[11px] flex items-center justify-center transition-colors ${
                  !cell.isCurrentMonth
                    ? 'text-slate-300 font-medium cursor-default'
                    : isSelected
                      ? 'bg-[#10B981] text-white font-extrabold shadow-xs cursor-pointer'
                      : 'text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer'
                }`}
              >
                {cell.day}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Filters Card */}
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

        {/* Audience */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Audience
          </label>
          <select
            value={draftAudience}
            onChange={(e) => onDraftAudienceChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="All Audiences">All Audiences</option>
            <option value="All Learners">All Learners</option>
            <option value="All Tutors">All Tutors</option>
            <option value="All Users">All Users</option>
          </select>
        </div>

        {/* Category */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Category
          </label>
          <select
            value={draftCategory}
            onChange={(e) => onDraftCategoryChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="All Categories">All Categories</option>
            <option value="Academic">Academic</option>
            <option value="System">System</option>
            <option value="Learning Content">Learning Content</option>
            <option value="Reminder">Reminder</option>
            <option value="General">General</option>
            <option value="Event">Event</option>
            <option value="Survey">Survey</option>
          </select>
        </div>

        {/* Status */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Status
          </label>
          <select
            value={draftStatus}
            onChange={(e) => onDraftStatusChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="All Statuses">All Statuses</option>
            <option value="Published">Published</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Draft">Draft</option>
            <option value="Archived">Archived</option>
          </select>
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
              <option value="Last 3 Months">Last 3 Months</option>
              <option value="Last 6 Months">Last 6 Months</option>
              <option value="This Month">This Month</option>
            </select>
          </div>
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
    </div>
  );
};

