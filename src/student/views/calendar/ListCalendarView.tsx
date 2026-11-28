import React from 'react';
import { CalendarEvent } from '../../models/calendarModel';

interface ListCalendarViewProps {
  events: CalendarEvent[];
  onSelectEvent?: (event: CalendarEvent) => void;
}

export const ListCalendarView: React.FC<ListCalendarViewProps> = ({ events, onSelectEvent }) => {
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
      <h2 className="text-xl font-bold text-gray-900">Schedule</h2>
      {sorted.length === 0 && <p className="text-sm text-gray-500">No classes or deadlines on this calendar.</p>}
      {sorted.map((event) => (
        <button
          key={event.id}
          type="button"
          onClick={() => onSelectEvent?.(event)}
          className="w-full text-left rounded-xl border border-gray-100 px-3 py-3 hover:bg-gray-50"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-teal-700">{event.date} · {event.categoryLabel}</div>
              <div className="text-sm font-bold text-gray-900">{event.title}</div>
              <div className="text-xs text-gray-500">{event.timeText}{event.unit ? ` · ${event.unit}` : ''}</div>
            </div>
            <span className="text-[11px] font-bold text-gray-500">{event.status}</span>
          </div>
        </button>
      ))}
    </div>
  );
};
