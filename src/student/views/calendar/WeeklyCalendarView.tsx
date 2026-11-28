import React from 'react';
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

export const WeeklyCalendarView: React.FC<WeeklyCalendarViewProps> = ({
  cursor,
  events,
  onShiftWeek,
  onToday,
  onSelectEvent,
}) => {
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
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-bold text-gray-900">{label}</h2>
        <button type="button" onClick={() => onShiftWeek(-1)} className="p-1 rounded border border-gray-200" aria-label="Previous week">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => onShiftWeek(1)} className="p-1 rounded border border-gray-200" aria-label="Next week">
          <ChevronRight className="w-4 h-4" />
        </button>
        <button type="button" onClick={onToday} className="px-3 py-1 rounded-lg border border-gray-200 text-xs font-semibold">
          Today
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
        {days.map((day) => {
          const dayIso = iso(day);
          const dayEvents = events.filter((event) => event.date === dayIso);
          return (
            <div key={dayIso} className={`rounded-xl border p-2 min-h-28 ${dayIso === today ? 'border-teal-300 bg-teal-50/40' : 'border-gray-100'}`}>
              <div className="text-[11px] font-bold text-gray-500">
                {day.toLocaleDateString('en-US', { weekday: 'short' })} {day.getDate()}
              </div>
              <div className="mt-2 space-y-1">
                {dayEvents.length === 0 && <p className="text-[11px] text-gray-400">No event</p>}
                {dayEvents.map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => onSelectEvent?.(event)}
                    className="w-full text-left rounded-lg bg-white border border-gray-100 px-2 py-1"
                  >
                    <div className="text-[11px] font-bold text-gray-800 truncate">{event.title}</div>
                    <div className="text-[10px] text-gray-500 truncate">{event.timeText}</div>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
