import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CalendarEvent } from '../../models/calendarModel';

interface WeeklyCalendarViewProps {
  cursor: Date;
  events: CalendarEvent[];
  onShiftWeek: (direction: -1 | 1) => void;
  onToday: () => void;
  onSelectEvent?: (event: CalendarEvent) => void;
}

function startOfWeek(date: Date) {
  const copy = new Date(date);
  const day = copy.getDay();
  copy.setDate(copy.getDate() + (day === 0 ? -6 : 1 - day));
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function iso(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function categoryAccent(category: CalendarEvent['category']): string {
  switch (String(category)) {
    case 'e-talks':
      return 'border-l-emerald-500 bg-emerald-50/40 hover:bg-emerald-50';
    case 'quiz':
    case 'assignment':
      return 'border-l-indigo-500 bg-indigo-50/40 hover:bg-indigo-50';
    case 'holiday':
    case 'exam':
      return 'border-l-rose-500 bg-rose-50/40 hover:bg-rose-50';
    default:
      return 'border-l-slate-400 bg-slate-50/70 hover:bg-slate-100/80';
  }
}

export const WeeklyCalendarView: React.FC<WeeklyCalendarViewProps> = ({
  cursor,
  events,
  onShiftWeek,
  onToday,
  onSelectEvent,
}) => {
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});
  const start = startOfWeek(cursor);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
  const end = days[6];
  const label = `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  const today = iso(new Date());

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onShiftWeek(-1)}
              className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
              aria-label="Previous week"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onShiftWeek(1)}
              className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
              aria-label="Next week"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <h2 className="text-sm font-bold text-slate-900 tabular-nums ml-1">{label}</h2>
        </div>
        <button
          type="button"
          onClick={onToday}
          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-600 cursor-pointer"
        >
          Today
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
        {days.map((day) => {
          const dayIso = iso(day);
          const dayEvents = events.filter((event) => event.date === dayIso);
          const isExpanded = Boolean(expandedDays[dayIso]);
          const visible = isExpanded ? dayEvents : dayEvents.slice(0, 4);
          const remaining = dayEvents.length - visible.length;

          return (
            <div
              key={dayIso}
              className={`rounded-xl border p-2.5 min-h-32 flex flex-col ${
                dayIso === today
                  ? 'border-emerald-300 bg-emerald-50/30'
                  : 'border-slate-200/80 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-1 pb-2 border-b border-slate-100">
                <span className="text-[10.5px] font-bold uppercase tracking-wide text-slate-400">
                  {day.toLocaleDateString('en-US', { weekday: 'short' })}
                </span>
                <span
                  className={`text-xs font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                    dayIso === today
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-800'
                  }`}
                >
                  {day.getDate()}
                </span>
              </div>
              <div className="mt-2 space-y-1.5 flex-1">
                {dayEvents.length === 0 && (
                  <p className="text-[11px] text-slate-400 pt-1">No sessions</p>
                )}
                {visible.map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => onSelectEvent?.(event)}
                    className={`w-full text-left rounded-lg border border-slate-200/70 border-l-[3px] px-2 py-1.5 transition-colors cursor-pointer ${categoryAccent(event.category)}`}
                  >
                    <div className="text-[11px] font-bold text-slate-900 truncate">
                      {event.title}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate mt-0.5">
                      {event.timeText}
                    </div>
                  </button>
                ))}
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedDays((prev) => ({ ...prev, [dayIso]: true }))
                    }
                    className="w-full py-1 rounded-md bg-slate-100 hover:bg-slate-200/80 text-[10px] font-bold text-slate-700 cursor-pointer"
                  >
                    +{remaining} more
                  </button>
                )}
                {isExpanded && dayEvents.length > 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedDays((prev) => ({ ...prev, [dayIso]: false }))
                    }
                    className="w-full py-1 rounded-md text-[10px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Show less
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
