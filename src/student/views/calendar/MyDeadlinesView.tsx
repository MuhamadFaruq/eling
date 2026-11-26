import React, { useState } from 'react';
import { Filter, ChevronRight, AlertCircle, Clock, Calendar } from 'lucide-react';
import { CalendarEvent } from '../../models/calendarModel';

interface MyDeadlinesViewProps {
  onSelectEvent?: (event: CalendarEvent) => void;
}

export const MyDeadlinesView: React.FC<MyDeadlinesViewProps> = ({ onSelectEvent }) => {
  const [filter, setFilter] = useState<'all' | 'overdue' | 'this-week' | 'next-2-weeks' | 'later'>('all');

  const overdueItems = [
    {
      id: 'd-od-1',
      date: '10 Mar 2025',
      day: 'Mon',
      title: 'Unit 2 Quiz',
      timeText: 'Due 11:59 PM',
      type: 'Quiz',
      typeBadge: 'bg-blue-50 text-blue-700 border-blue-200',
      relatedTo: 'Unit 2',
      status: 'Overdue',
      statusBadge: 'bg-red-50 text-red-700 border-red-200 font-bold',
    },
  ];

  const thisWeekItems = [
    {
      id: 'd-tw-1',
      date: '14 Mar 2025',
      day: 'Fri',
      title: 'Achievement Test 1',
      timeText: 'Due 11:59 PM',
      type: 'Achievement Test',
      typeBadge: 'bg-amber-50 text-amber-700 border-amber-200',
      relatedTo: 'Unit 3',
      status: 'Upcoming',
      statusBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      id: 'd-tw-2',
      date: '15 Mar 2025',
      day: 'Sat',
      title: 'Vocabulary Quiz',
      timeText: 'Due 11:59 PM',
      type: 'Quiz',
      typeBadge: 'bg-purple-50 text-purple-700 border-purple-200',
      relatedTo: 'Unit 4',
      status: 'Upcoming',
      statusBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
  ];

  const nextTwoWeeksItems = [
    {
      id: 'd-ntw-1',
      date: '22 Mar 2025',
      day: 'Sat',
      title: 'Writing Assignment',
      timeText: 'Due 11:59 PM',
      type: 'Assignment',
      typeBadge: 'bg-blue-50 text-blue-700 border-blue-200',
      relatedTo: 'Unit 4',
      status: 'Upcoming',
      statusBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      id: 'd-ntw-2',
      date: '26 Mar 2025',
      day: 'Wed',
      title: 'Group Project Submission',
      timeText: 'Due 11:59 PM',
      type: 'Group Work',
      typeBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      relatedTo: 'Unit 3',
      status: 'Upcoming',
      statusBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      id: 'd-ntw-3',
      date: '28 Mar 2025',
      day: 'Fri',
      title: 'E-Talks Reflection',
      timeText: 'Due 11:59 PM',
      type: 'E-Talks',
      typeBadge: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      relatedTo: 'Career Talk',
      status: 'Upcoming',
      statusBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-6">
      {/* 1. Header Filter Pills */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-gray-100">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { key: 'all' as const, label: 'All' },
            { key: 'overdue' as const, label: 'Overdue (1)' },
            { key: 'this-week' as const, label: 'Due This Week (2)' },
            { key: 'next-2-weeks' as const, label: 'Next 2 Weeks (3)' },
            { key: 'later' as const, label: 'Later' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filter === tab.key
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer">
          <Filter className="w-3.5 h-3.5 text-gray-500" />
          <span>Filter</span>
        </button>
      </div>

      {/* 2. Group: Overdue */}
      {(filter === 'all' || filter === 'overdue') && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-red-600">
            <AlertCircle className="w-4 h-4" />
            <span>Overdue (1)</span>
          </div>

          <div className="space-y-2">
            {overdueItems.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-red-200 bg-red-50/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-red-50/40 transition-colors group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 text-center shrink-0">
                    <div className="text-xs font-bold text-red-700">{item.day}</div>
                    <div className="text-[10px] text-gray-500">{item.date.split(' ')[0]} {item.date.split(' ')[1]}</div>
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-gray-900 group-hover:text-red-600 transition-colors truncate">
                      {item.title}
                    </h4>
                    <p className="text-[11px] text-red-600 font-semibold mt-0.5">{item.timeText}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-4 shrink-0 pl-13 sm:pl-0">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${item.typeBadge}`}>
                    {item.type}
                  </span>
                  <span className="text-xs text-gray-500 font-medium">{item.relatedTo}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] border ${item.statusBadge}`}>
                    {item.status}
                  </span>
                  <button
                    onClick={() =>
                      onSelectEvent &&
                      onSelectEvent({
                        id: item.id,
                        title: item.title,
                        category: 'quiz',
                        categoryLabel: item.type,
                        date: item.date,
                        dayNumber: 10,
                        month: 2,
                        year: 2025,
                        timeText: item.timeText,
                        status: 'overdue',
                      })
                    }
                    className="text-xs font-semibold text-red-600 hover:text-red-800 inline-flex items-center gap-0.5 cursor-pointer ml-1"
                  >
                    <span>View Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Group: Due This Week */}
      {(filter === 'all' || filter === 'this-week') && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-600">
            <Clock className="w-4 h-4" />
            <span>Due This Week (2)</span>
          </div>

          <div className="space-y-2">
            {thisWeekItems.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-amber-50/40 transition-colors group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 text-center shrink-0">
                    <div className="text-xs font-bold text-amber-700">{item.day}</div>
                    <div className="text-[10px] text-gray-500">{item.date.split(' ')[0]} {item.date.split(' ')[1]}</div>
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-gray-900 group-hover:text-amber-600 transition-colors truncate">
                      {item.title}
                    </h4>
                    <p className="text-[11px] text-gray-500 mt-0.5">{item.timeText}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-4 shrink-0 pl-13 sm:pl-0">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${item.typeBadge}`}>
                    {item.type}
                  </span>
                  <span className="text-xs text-gray-500 font-medium">{item.relatedTo}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] border ${item.statusBadge}`}>
                    {item.status}
                  </span>
                  <button
                    onClick={() =>
                      onSelectEvent &&
                      onSelectEvent({
                        id: item.id,
                        title: item.title,
                        category: 'quiz',
                        categoryLabel: item.type,
                        date: item.date,
                        dayNumber: 14,
                        month: 2,
                        year: 2025,
                        timeText: item.timeText,
                        status: 'upcoming',
                      })
                    }
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-0.5 cursor-pointer ml-1"
                  >
                    <span>View Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Group: Next 2 Weeks */}
      {(filter === 'all' || filter === 'next-2-weeks') && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-600">
            <Calendar className="w-4 h-4" />
            <span>Next 2 Weeks (3)</span>
          </div>

          <div className="space-y-2">
            {nextTwoWeeksItems.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-gray-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50 transition-colors group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 text-center shrink-0">
                    <div className="text-xs font-bold text-gray-700">{item.day}</div>
                    <div className="text-[10px] text-gray-500">{item.date.split(' ')[0]} {item.date.split(' ')[1]}</div>
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-gray-900 group-hover:text-indigo-600 transition-colors truncate">
                      {item.title}
                    </h4>
                    <p className="text-[11px] text-gray-500 mt-0.5">{item.timeText}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-4 shrink-0 pl-13 sm:pl-0">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${item.typeBadge}`}>
                    {item.type}
                  </span>
                  <span className="text-xs text-gray-500 font-medium">{item.relatedTo}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] border ${item.statusBadge}`}>
                    {item.status}
                  </span>
                  <button
                    onClick={() =>
                      onSelectEvent &&
                      onSelectEvent({
                        id: item.id,
                        title: item.title,
                        category: 'assignment',
                        categoryLabel: item.type,
                        date: item.date,
                        dayNumber: 22,
                        month: 2,
                        year: 2025,
                        timeText: item.timeText,
                        status: 'upcoming',
                      })
                    }
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-0.5 cursor-pointer ml-1"
                  >
                    <span>View Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
