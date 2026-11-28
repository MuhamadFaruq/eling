import React from 'react';
import { ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import { CalendarEvent, EventCategory } from '../../models/calendarModel';

interface MonthlyCalendarViewProps {
  currentMonth: string;
  currentYear: number;
  cursor: Date;
  events: CalendarEvent[];
  selectedCategory: EventCategory;
  onSelectCategory: (category: EventCategory) => void;
  selectedIso: string;
  onSelectIso: (iso: string) => void;
  onSelectEvent: (event: CalendarEvent) => void;
  onShiftMonth: (direction: -1 | 1) => void;
  onToday: () => void;
  onSwitchView?: (view: 'monthly' | 'weekly' | 'list') => void;
}

export const MonthlyCalendarView: React.FC<MonthlyCalendarViewProps> = ({
  currentMonth,
  currentYear,
  cursor,
  events,
  selectedCategory,
  onSelectCategory,
  selectedIso,
  onSelectIso,
  onSelectEvent,
  onShiftMonth,
  onToday,
  onSwitchView,
}) => {
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const categoryPills: { key: EventCategory; label: string; activeClass: string; dotClass: string }[] = [
    { key: 'all', label: 'All', activeClass: 'bg-teal-50 text-teal-700 border-teal-300 font-bold', dotClass: 'bg-teal-500' },
    { key: 'quiz', label: 'Quiz', activeClass: 'bg-purple-50 text-purple-700 border-purple-300 font-bold', dotClass: 'bg-purple-500' },
    { key: 'assignment', label: 'Assignment', activeClass: 'bg-blue-50 text-blue-700 border-blue-300 font-bold', dotClass: 'bg-blue-500' },
    { key: 'group-work', label: 'Group Work', activeClass: 'bg-indigo-50 text-indigo-700 border-indigo-300 font-bold', dotClass: 'bg-indigo-500' },
    { key: 'achievement', label: 'Achievement Test', activeClass: 'bg-amber-50 text-amber-700 border-amber-300 font-bold', dotClass: 'bg-amber-500' },
    { key: 'meet-eling', label: 'Meet Eling', activeClass: 'bg-emerald-50 text-emerald-700 border-emerald-300 font-bold', dotClass: 'bg-emerald-500' },
    { key: 'e-talks', label: 'E-Talks', activeClass: 'bg-cyan-50 text-cyan-700 border-cyan-300 font-bold', dotClass: 'bg-cyan-500' },
    { key: 'other', label: 'Other', activeClass: 'bg-slate-100 text-slate-700 border-slate-300 font-bold', dotClass: 'bg-slate-400' },
  ];

  const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const gridStart = new Date(monthStart);
  gridStart.setDate(1 - monthStart.getDay());
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return {
      iso: `${y}-${m}-${d}`,
      dayNumber: date.getDate(),
      isCurrentMonth: date.getMonth() === cursor.getMonth(),
    };
  });

  const getEventBadgeStyle = (category: EventCategory) => {
    switch (category) {
      case 'quiz':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'assignment':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'group-work':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'achievement':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'meet-eling':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'e-talks':
        return 'bg-cyan-50 text-cyan-700 border-cyan-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-5">
      {/* 1. Header: Month Navigation + View Switchers */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-gray-100">
        {/* Left: Month title & Arrow buttons */}
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-gray-900">
            {currentMonth} {currentYear}
          </h2>
          <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-lg p-0.5">
            <button type="button" onClick={() => onShiftMonth(-1)} className="p-1 hover:bg-white rounded text-gray-600 transition-colors cursor-pointer" aria-label="Previous month">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => onShiftMonth(1)} className="p-1 hover:bg-white rounded text-gray-600 transition-colors cursor-pointer" aria-label="Next month">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={onToday}
            className="px-3 py-1 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            Today
          </button>
        </div>

        {/* Right: Quick View Switchers */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-gray-100 p-0.5 rounded-lg text-xs font-semibold text-gray-600">
            <button
              onClick={() => onSwitchView?.('monthly')}
              className="px-3 py-1.5 rounded-md bg-white text-gray-900 shadow-xs cursor-pointer"
            >
              Month
            </button>
            <button
              onClick={() => onSwitchView?.('weekly')}
              className="px-3 py-1.5 rounded-md hover:text-gray-900 transition-colors cursor-pointer"
            >
              Week
            </button>
            <button
              onClick={() => onSwitchView?.('list')}
              className="px-3 py-1.5 rounded-md hover:text-gray-900 transition-colors cursor-pointer"
            >
              List
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const order = categoryPills.map((pill) => pill.key);
              const idx = order.indexOf(selectedCategory);
              onSelectCategory(order[(idx + 1) % order.length]!);
              document.getElementById('calendar-category-filters')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <span>Filter</span>
          </button>
        </div>
      </div>

      {/* 2. Category Filter Pills */}
      <div id="calendar-category-filters" className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {categoryPills.map((pill) => {
          const isSelected = selectedCategory === pill.key;
          return (
            <button
              key={pill.key}
              onClick={() => onSelectCategory(pill.key)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs transition-all border cursor-pointer whitespace-nowrap ${
                isSelected
                  ? pill.activeClass
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${pill.dotClass}`} />
              <span>{pill.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Calendar Grid */}
      <div className="border border-gray-200 rounded-xl overflow-hidden">
        {/* Day Name Headers */}
        <div className="grid grid-cols-7 bg-gray-50/70 border-b border-gray-200 text-center py-2 text-xs font-bold text-gray-500 uppercase tracking-wider">
          {daysOfWeek.map((day) => (
            <div key={day}>{day}</div>
          ))}
        </div>

        {/* 7 Columns x 6 Rows Date Cells */}
        <div className="grid grid-cols-7 divide-x divide-y divide-gray-100 text-xs">
          {cells.map((cell, idx) => {
            const cellEvents = events.filter((e) => {
              if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;
              return e.date === cell.iso;
            });

            const isSelectedDay = cell.iso === selectedIso;

            return (
              <div
                key={idx}
                onClick={() => onSelectIso(cell.iso)}
                className={`min-h-[96px] p-2 transition-colors flex flex-col justify-between cursor-pointer ${
                  !cell.isCurrentMonth
                    ? 'bg-gray-50/40 text-gray-400'
                    : isSelectedDay
                    ? 'bg-teal-50/30'
                    : 'bg-white hover:bg-slate-50/60'
                }`}
              >
                {/* Date Number Badge */}
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-bold text-xs ${
                      isSelectedDay
                        ? 'bg-teal-600 text-white shadow-xs'
                        : cell.isCurrentMonth
                        ? 'text-gray-800'
                        : 'text-gray-400'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>
                </div>

                {/* Event badges in day cell */}
                <div className="space-y-1 flex-1">
                  {cellEvents.map((evt) => (
                    <div
                      key={evt.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEvent(evt);
                        onSelectIso(cell.iso);
                      }}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border leading-tight truncate transition-all hover:scale-[1.02] shadow-2xs ${getEventBadgeStyle(
                        evt.category
                      )}`}
                      title={`${evt.title} (${evt.timeText})`}
                    >
                      <div className="truncate font-bold">{evt.title}</div>
                      <div className="text-[9px] opacity-75">{evt.timeText}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
