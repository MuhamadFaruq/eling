import React from 'react';
import {
  PlusCircle,
  Monitor,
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
  onOpenBookRoom: () => void;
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
  onApplyFilters,
  onClearAllFilters,
  onOpenScheduleClass,
  onOpenBookRoom,
  onOpenAssignTutor,
  onOpenRecurringClass,
  canManageTeachers = false,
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
            onClick={onOpenScheduleClass}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E3F5EC] hover:bg-[#D1EFE0] text-[#117A4B] text-xs font-bold transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span>Schedule New Class</span>
          </button>

          <button
            type="button"
            onClick={onOpenBookRoom}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
          >
            <Monitor className="w-4 h-4 shrink-0" />
            <span>Book Room/Platform</span>
          </button>

          {canManageTeachers ? (
            <button
              type="button"
              onClick={onOpenAssignTutor}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold transition-colors cursor-pointer"
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>Assign Teacher to Class</span>
            </button>
          ) : (
            <div className="px-3 py-2 rounded-xl bg-purple-50/70 border border-purple-100 text-[11px] text-purple-800 font-semibold flex items-center gap-2">
              <Users className="w-3.5 h-3.5 shrink-0 text-purple-600" />
              <span>Teacher assignment is managed by Superadmin</span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenRecurringClass}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FEF5DE] hover:bg-[#FDEBC1] text-[#B45309] text-xs font-bold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Create Recurring Class</span>
          </button>
        </div>
      </div>

      {/* 2. Mini Calendar Widget (Dynamic) */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-extrabold text-slate-800">
            {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPrevMonth}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onNextMonth}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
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
              className="text-[10px] font-bold text-slate-400 py-0.5"
            >
              {d}
            </span>
          ))}
        </div>

        {/* Dates Grid */}
        <div className="grid grid-cols-7 gap-1 text-center">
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

        {/* Class Status Select */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Class Status
          </label>
          <select
            value={draftStatus}
            onChange={(e) => onDraftStatusChange(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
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
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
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
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="All Class Types">All Class Types</option>
            <option value="Online">Online</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Offline">Offline</option>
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
    </div>
  );
};

