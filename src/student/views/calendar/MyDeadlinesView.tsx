import React, { useState } from 'react';
import { CalendarEvent } from '../../models/calendarModel';

interface MyDeadlinesViewProps {
  events: CalendarEvent[];
  onSelectEvent?: (event: CalendarEvent) => void;
}

export const MyDeadlinesView: React.FC<MyDeadlinesViewProps> = ({ events, onSelectEvent }) => {
  const [filter, setFilter] = useState<'all' | 'overdue' | 'upcoming'>('all');
  const deadlines = events.filter((event) => event.category !== 'e-talks' && event.category !== 'other');
  const visible = deadlines.filter((event) => filter === 'all' || event.status === filter);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-gray-900">My deadlines</h2>
        <div className="flex gap-1">
          {(['all', 'upcoming', 'overdue'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize ${filter === key ? 'bg-teal-700 text-white' : 'border border-gray-200 text-gray-600'}`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>
      {visible.length === 0 && <p className="text-sm text-gray-500">No deadlines in this list.</p>}
      {visible.map((event) => (
        <button
          key={event.id}
          type="button"
          onClick={() => onSelectEvent?.(event)}
          className="w-full text-left rounded-xl border border-gray-100 px-3 py-3 hover:bg-gray-50"
        >
          <div className="text-xs font-bold text-gray-500">{event.date} · {event.categoryLabel}</div>
          <div className="text-sm font-bold text-gray-900">{event.title}</div>
          <div className="text-xs text-gray-500">{event.timeText} · {event.status}</div>
        </button>
      ))}
    </div>
  );
};
