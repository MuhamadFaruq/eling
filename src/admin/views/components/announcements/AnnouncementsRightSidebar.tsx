import React, { useMemo } from 'react';
import {
  FileText,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Calendar,
  X,
} from 'lucide-react';
import {
  ANNOUNCEMENT_CATEGORIES,
  AnnouncementDateRange,
} from '../../../models/announcementsModel';
import {
  formatIsoToLabel,
  toLocalIsoDate,
} from '../../../controllers/useAnnouncements';

interface AnnouncementsRightSidebarProps {
  readOnly?: boolean;
  // Real interactive calendar props
  calendarMonth: Date;
  onChangeCalendarMonth: (delta: number) => void;
  onJumpCalendarToday: () => void;
  selectedDateIso: string | null;
  onToggleSelectDate: (isoDate: string) => void;
  announcementDateCounts: Record<string, number>;
  // Live reactive filter props
  audienceFilter: string;
  onAudienceFilterChange: (val: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  dateRangeFilter: AnnouncementDateRange;
  onDateRangeFilterChange: (val: AnnouncementDateRange) => void;
  hasActiveFilters: boolean;
  onClearAllFilters: () => void;
  // Quick actions (non-redundant with primary table CTA)
  onOpenTemplates: () => void;
  onOpenSchedule: () => void;
}

interface CalendarCell {
  iso: string;
  day: number;
  isCurrentMonth: boolean;
}

function buildMonthGrid(monthStart: Date): CalendarCell[] {
  const year = monthStart.getFullYear();
  const month = monthStart.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells: CalendarCell[] = [];

  // Leading days from previous month
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const dt = new Date(year, month - 1, day);
    cells.push({ iso: toLocalIsoDate(dt), day, isCurrentMonth: false });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month, d);
    cells.push({ iso: toLocalIsoDate(dt), day: d, isCurrentMonth: true });
  }

  // Trailing days from next month to fill full weeks (35 or 42 cells)
  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    const dt = new Date(year, month + 1, nextDay);
    cells.push({ iso: toLocalIsoDate(dt), day: nextDay, isCurrentMonth: false });
    nextDay += 1;
  }

  return cells;
}

export const AnnouncementsRightSidebar: React.FC<
  AnnouncementsRightSidebarProps
> = ({
  readOnly = false,
  calendarMonth,
  onChangeCalendarMonth,
  onJumpCalendarToday,
  selectedDateIso,
  onToggleSelectDate,
  announcementDateCounts,
  audienceFilter,
  onAudienceFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  dateRangeFilter,
  onDateRangeFilterChange,
  hasActiveFilters,
  onClearAllFilters,
  onOpenTemplates,
  onOpenSchedule,
}) => {
  const todayIso = useMemo(() => toLocalIsoDate(new Date()), []);
  const monthLabel = useMemo(
    () =>
      calendarMonth.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
    [calendarMonth]
  );
  const calendarCells = useMemo(
    () => buildMonthGrid(calendarMonth),
    [calendarMonth]
  );

  return (
    <div className="space-y-4">
      {/* 1. Quick Shortcuts Card (Admin/Superadmin only — no duplicate Create CTA or static Categories) */}
      {!readOnly && (
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight mb-3">
            Quick Broadcast Tools
          </h3>
          <div className="space-y-2">
            <button
              type="button"
              onClick={onOpenSchedule}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F2ECFD] hover:bg-[#E7DCFC] text-[#6B21A8] text-xs font-bold transition-colors cursor-pointer"
            >
              <CalendarClock className="w-4 h-4 shrink-0" />
              <span>Schedule Broadcast</span>
            </button>

            <button
              type="button"
              onClick={onOpenTemplates}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Use Broadcast Template</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Real Interactive Monthly Calendar Widget */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-xs font-extrabold text-slate-800 truncate">
              {monthLabel}
            </h3>
            <button
              type="button"
              onClick={onJumpCalendarToday}
              className="px-1.5 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-[10px] font-bold text-slate-500 transition-colors cursor-pointer"
              title="Jump to current month"
            >
              Today
            </button>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onChangeCalendarMonth(-1)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeCalendarMonth(1)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Next month"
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
          {calendarCells.map((cell) => {
            const isSelected = selectedDateIso === cell.iso;
            const isToday = cell.iso === todayIso;
            const postCount = announcementDateCounts[cell.iso] || 0;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => onToggleSelectDate(cell.iso)}
                title={
                  postCount > 0
                    ? `${postCount} announcement(s) on ${formatIsoToLabel(cell.iso)}`
                    : `Filter by ${formatIsoToLabel(cell.iso)}`
                }
                className={`relative w-8 h-8 mx-auto rounded-xl text-[11px] flex flex-col items-center justify-center transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#10B981] text-white font-extrabold shadow-xs'
                    : !cell.isCurrentMonth
                      ? 'text-slate-300 font-medium hover:bg-slate-50'
                      : isToday
                        ? 'bg-emerald-50 text-emerald-700 font-extrabold ring-1 ring-emerald-200 hover:bg-emerald-100'
                        : 'text-slate-700 font-semibold hover:bg-slate-100'
                }`}
              >
                <span className="leading-none">{cell.day}</span>
                {postCount > 0 && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                      isSelected ? 'bg-white' : 'bg-emerald-500'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {selectedDateIso ? (
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-emerald-700 truncate">
              Filtered: {formatIsoToLabel(selectedDateIso)}
            </span>
            <button
              type="button"
              onClick={() => onToggleSelectDate(selectedDateIso)}
              className="inline-flex items-center gap-0.5 text-slate-400 hover:text-slate-700 font-bold cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
              <span>Clear</span>
            </button>
          </div>
        ) : (
          <p className="mt-2.5 text-[10px] text-slate-400 text-center">
            Dots mark dates with announcements. Click any day to filter.
          </p>
        )}
      </div>

      {/* 3. Live Reactive Filters Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Filters
          </h3>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearAllFilters}
              className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Audience */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Audience
          </label>
          <select
            value={audienceFilter}
            onChange={(e) => onAudienceFilterChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="All Audiences">All Audiences</option>
            {!readOnly && <option value="All Learners">All Learners</option>}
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
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="All Categories">All Categories</option>
            {ANNOUNCEMENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Status (hidden in read-only educator mode) */}
        {!readOnly && (
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Published">Published</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Draft">Draft</option>
              <option value="Archived">Archived</option>
            </select>
          </div>
        )}

        {/* Date Range (live!) */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Date Range
          </label>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={dateRangeFilter}
              onChange={(e) =>
                onDateRangeFilterChange(e.target.value as AnnouncementDateRange)
              }
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="All Time">All Time</option>
              <option value="This Month">This Month</option>
              <option value="Last 3 Months">Last 3 Months</option>
              <option value="Last 6 Months">Last 6 Months</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
