import React from 'react';
import {
  PlusCircle,
  Users,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface ClassesRightSidebarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  programOptions: string[];
  tutorOptions: string[];
  draftProgram: string;
  onDraftProgramChange: (val: string) => void;
  draftStatus: string;
  onDraftStatusChange: (val: string) => void;
  draftTutor: string;
  onDraftTutorChange: (val: string) => void;
  draftType: string;
  onDraftTypeChange: (val: string) => void;
  onApplyFilters: () => void;
  onClearAllFilters: () => void;
  onOpenScheduleClass: () => void;
  onOpenAssignTutor: () => void;
  onOpenRecurringClass: () => void;
  canManageTeachers?: boolean;
}

function buildMonthGrid(year: number, month: number): { day: number; isCurrentMonth: boolean }[] {
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells: { day: number; isCurrentMonth: boolean }[] = [];
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    cells.push({ day: daysInPrevMonth - i, isCurrentMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, isCurrentMonth: true });
  }
  let nextDay = 1;
  while (cells.length < 42) {
    cells.push({ day: nextDay++, isCurrentMonth: false });
  }
  return cells;
}

export const ClassesRightSidebar: React.FC<ClassesRightSidebarProps> = ({
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  programOptions,
  tutorOptions,
  draftProgram,
  onDraftProgramChange,
  draftStatus,
  onDraftStatusChange,
  draftTutor,
  onDraftTutorChange,
  draftType,
  onDraftTypeChange,
  onClearAllFilters,
  onOpenScheduleClass,
  onOpenAssignTutor,
  onOpenRecurringClass,
  canManageTeachers = false,
}) => {
  return (
    <div className="space-y-4">
      {/* 1. Quick Actions Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
          Quick Actions
        </h3>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onOpenScheduleClass}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Schedule New Class</span>
          </button>

          {canManageTeachers ? (
            <button
              type="button"
              onClick={onOpenAssignTutor}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 shrink-0 text-indigo-600" />
              <span>Assign Teacher to Class</span>
            </button>
          ) : (
            <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 font-medium flex items-center gap-2">
              <Users className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span>Teacher assignment is managed by Superadmin</span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenRecurringClass}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0 text-slate-500" />
            <span>Create Recurring Class</span>
          </button>
        </div>
      </div>

      {/* 2. Mini Calendar Widget (Dynamic) */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-slate-900">
            {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h3>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onPrevMonth}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onNextMonth}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Weekdays */}
        <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <span
              key={d}
              className="text-[10px] font-semibold text-slate-400 py-0.5"
            >
              {d}
            </span>
          ))}
        </div>

        {/* Dates Grid */}
        <div className="grid grid-cols-7 gap-1 text-center tabular-nums">
          {buildMonthGrid(selectedDate.getFullYear(), selectedDate.getMonth()).map((cell, idx) => {
            const isSelected = cell.isCurrentMonth && cell.day === selectedDate.getDate();
            return (
              <button
                key={`${cell.day}-${idx}`}
                type="button"
                disabled={!cell.isCurrentMonth}
                onClick={() =>
                  cell.isCurrentMonth &&
                  onSelectDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), cell.day))
                }
                className={`w-7 h-7 mx-auto rounded-lg text-[11px] flex items-center justify-center transition-colors ${
                  !cell.isCurrentMonth
                    ? 'text-slate-300 font-normal cursor-default'
                    : isSelected
                      ? 'bg-indigo-600 text-white font-bold cursor-pointer'
                      : 'text-slate-700 font-medium hover:bg-slate-100 cursor-pointer'
                }`}
              >
                {cell.day}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Filters Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Filters
            </h3>
            {(() => {
              const activeCount =
                (draftProgram !== 'All Programs' ? 1 : 0) +
                (draftStatus !== 'All Status' ? 1 : 0) +
                (draftTutor !== 'All Tutors' ? 1 : 0) +
                (draftType !== 'All Class Types' ? 1 : 0);
              return activeCount > 0 ? (
                <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold tabular-nums">
                  {activeCount}
                </span>
              ) : null;
            })()}
          </div>
          <button
            type="button"
            onClick={onClearAllFilters}
            className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
          >
            Reset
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
            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
          >
            {programOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {/* Class Status Select */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Class Status
          </label>
          <select
            value={draftStatus}
            onChange={(e) => onDraftStatusChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
          >
            <option value="All Status">All Status</option>
            <option value="Ongoing">Ongoing</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        {/* Tutor Select */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Tutor
          </label>
          <select
            value={draftTutor}
            onChange={(e) => onDraftTutorChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
          >
            {tutorOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {/* Class Type Select */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Class Type
          </label>
          <select
            value={draftType}
            onChange={(e) => onDraftTypeChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
          >
            <option value="All Class Types">All Class Types</option>
            <option value="Online">Online</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Offline">Offline</option>
          </select>
        </div>

        <p className="text-[10.5px] text-slate-400 pt-0.5">
          Filters update the schedule automatically.
        </p>
      </div>
    </div>
  );
};

