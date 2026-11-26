import React from 'react';
import { ChevronLeft, ChevronRight, Filter, Target } from 'lucide-react';
import { CalendarEvent } from '../../models/calendarModel';

interface WeeklyCalendarViewProps {
  onSelectEvent?: (event: CalendarEvent) => void;
}

export const WeeklyCalendarView: React.FC<WeeklyCalendarViewProps> = ({ onSelectEvent }) => {
  const hours = [
    '08:00',
    '09:00',
    '10:00',
    '11:00',
    '12:00',
    '13:00',
    '14:00',
    '15:00',
    '16:00',
    '17:00',
  ];

  const days = [
    { name: 'Mon', date: 10 },
    { name: 'Tue', date: 11 },
    { name: 'Wed', date: 12 },
    { name: 'Thu', date: 13 },
    { name: 'Fri', date: 14, isHighlight: true },
    { name: 'Sat', date: 15 },
    { name: 'Sun', date: 16 },
  ];

  // Weekly events definition matching Slide 14
  const weeklyEvents = [
    {
      id: 'w-1',
      title: 'Grammar Quiz',
      time: '08:00 - 10:00',
      dayIndex: 0, // Mon 10
      startRow: 0,
      durationRows: 2,
      style: 'bg-purple-50 text-purple-700 border-purple-200',
    },
    {
      id: 'w-2',
      title: 'Unit 3 Lecture: Watch Video',
      time: '08:00 - 10:00',
      dayIndex: 1, // Tue 11
      startRow: 0,
      durationRows: 2,
      style: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      id: 'w-3',
      title: 'E-Talks Session',
      time: '10:00 - 11:00',
      dayIndex: 2, // Wed 12
      startRow: 2,
      durationRows: 1,
      style: 'bg-teal-50 text-teal-700 border-teal-200',
    },
    {
      id: 'w-4',
      title: 'Group Discussion',
      time: '13:00 - 14:00',
      dayIndex: 3, // Thu 13
      startRow: 5,
      durationRows: 1,
      style: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      id: 'w-5',
      title: 'Assignment Work (Meet Eling)',
      time: '11:00 - 12:00',
      dayIndex: 4, // Fri 14
      startRow: 3,
      durationRows: 1,
      style: 'bg-rose-50 text-rose-700 border-rose-200',
    },
    {
      id: 'w-6',
      title: 'Achievement Test 1',
      time: '14:00 - 16:00',
      dayIndex: 4, // Fri 14
      startRow: 6,
      durationRows: 2,
      style: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      id: 'w-7',
      title: 'Vocabulary Practice',
      time: '08:00 - 10:00',
      dayIndex: 5, // Sat 15
      startRow: 0,
      durationRows: 2,
      style: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      id: 'w-8',
      title: 'Writing Workshop',
      time: '15:00 - 16:00',
      dayIndex: 5, // Sat 15
      startRow: 7,
      durationRows: 1,
      style: 'bg-pink-50 text-pink-700 border-pink-200',
    },
    {
      id: 'w-9',
      title: 'Review & Preparation',
      time: '10:00 - 11:00',
      dayIndex: 6, // Sun 16
      startRow: 2,
      durationRows: 1,
      style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-6">
      {/* 1. Header controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-gray-900">10 – 16 March 2025</h2>
          <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-lg p-0.5">
            <button className="p-1 hover:bg-white rounded text-gray-600 transition-colors cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button className="p-1 hover:bg-white rounded text-gray-600 transition-colors cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button className="px-3 py-1 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer">
            Today
          </button>
        </div>

        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer">
          <Filter className="w-3.5 h-3.5 text-gray-500" />
          <span>Filter</span>
        </button>
      </div>

      {/* 2. Timetable Grid */}
      <div className="border border-gray-200 rounded-xl overflow-x-auto">
        <div className="min-w-[700px]">
          {/* Day Headers */}
          <div className="grid grid-cols-8 bg-gray-50/80 border-b border-gray-200 text-center py-2 text-xs font-bold text-gray-700">
            <div className="py-1 text-gray-400">Time</div>
            {days.map((d) => (
              <div
                key={d.name}
                className={`py-1 rounded-md mx-1 ${
                  d.isHighlight ? 'bg-teal-50 text-teal-800 font-extrabold' : ''
                }`}
              >
                <span>{d.name}</span> <span className="text-gray-400 ml-1">{d.date}</span>
              </div>
            ))}
          </div>

          {/* Time Rows */}
          <div className="divide-y divide-gray-100 relative">
            {hours.map((h, rowIdx) => (
              <div key={h} className="grid grid-cols-8 min-h-[52px]">
                {/* Time Label */}
                <div className="p-2 text-[11px] font-semibold text-gray-400 text-right pr-3 border-r border-gray-100">
                  {h}
                </div>

                {/* 7 Days Columns */}
                {days.map((_, dayIdx) => {
                  const eventHere = weeklyEvents.find(
                    (e) => e.dayIndex === dayIdx && e.startRow === rowIdx
                  );

                  return (
                    <div
                      key={dayIdx}
                      className="border-r border-gray-100 p-1 relative flex flex-col justify-start"
                    >
                      {eventHere && (
                        <div
                          onClick={() =>
                            onSelectEvent &&
                            onSelectEvent({
                              id: eventHere.id,
                              title: eventHere.title,
                              category: 'quiz',
                              categoryLabel: 'Event',
                              date: '2025-03-14',
                              dayNumber: 14,
                              month: 2,
                              year: 2025,
                              timeText: eventHere.time,
                              status: 'upcoming',
                            })
                          }
                          className={`rounded-lg p-2 text-xs font-semibold border shadow-2xs cursor-pointer hover:shadow-xs transition-all ${eventHere.style}`}
                        >
                          <p className="font-bold leading-tight">{eventHere.title}</p>
                          <p className="text-[10px] opacity-80 mt-0.5">{eventHere.time}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Weekly Goal Banner (Slide 14) */}
      <div className="bg-gradient-to-r from-teal-50 via-emerald-50 to-indigo-50/40 rounded-2xl p-4 border border-teal-200/70 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-900">Weekly Goal</h4>
            <p className="text-xs text-gray-600 mt-0.5">
              Complete all scheduled activities and spend at least 5 hours on practice this week.
            </p>
          </div>
        </div>

        <div className="shrink-0 w-full sm:w-48 space-y-1">
          <div className="flex items-baseline justify-between text-xs font-bold">
            <span className="text-teal-800">3 / 5 Hours</span>
            <span className="text-teal-600">60%</span>
          </div>
          <div className="w-full h-2 bg-teal-200/60 rounded-full overflow-hidden">
            <div className="h-full bg-teal-600 rounded-full" style={{ width: '60%' }} />
          </div>
        </div>
      </div>
    </div>
  );
};
