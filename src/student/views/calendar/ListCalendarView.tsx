import React from 'react';
import { ChevronLeft, ChevronRight, Filter, ChevronRight as ArrowIcon, CalendarDays } from 'lucide-react';
import { CalendarEvent } from '../../models/calendarModel';

interface ListCalendarViewProps {
  onSelectEvent?: (event: CalendarEvent) => void;
}

export const ListCalendarView: React.FC<ListCalendarViewProps> = ({ onSelectEvent }) => {
  const listItems = [
    {
      id: 'l-1',
      date: '14 Mar 2025',
      day: 'Fri',
      time: '8:00 - 10:00 AM',
      activity: 'Achievement Test 1',
      type: 'Achievement Test',
      typeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      relatedTo: 'Unit 3',
      status: 'Upcoming',
      statusColor: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    },
    {
      id: 'l-2',
      date: '15 Mar 2025',
      day: 'Sat',
      time: '10:00 - 11:00 AM',
      activity: 'Vocabulary Quiz',
      type: 'Quiz',
      typeColor: 'bg-purple-50 text-purple-700 border-purple-200',
      relatedTo: 'Unit 4',
      status: 'Upcoming',
      statusColor: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    },
    {
      id: 'l-3',
      date: '18 Mar 2025',
      day: 'Tue',
      time: '3:00 - 4:00 PM',
      activity: 'Meet Eling: Speaking Practice',
      type: 'Meet Eling',
      typeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      relatedTo: 'Speaking Skill',
      status: 'Upcoming',
      statusColor: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    },
    {
      id: 'l-4',
      date: '20 Mar 2025',
      day: 'Thu',
      time: '1:00 - 2:00 PM',
      activity: 'Group Project Discussion',
      type: 'Group Work',
      typeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      relatedTo: 'Unit 3',
      status: 'Upcoming',
      statusColor: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    },
    {
      id: 'l-5',
      date: '22 Mar 2025',
      day: 'Sat',
      time: '11:59 PM',
      activity: 'Writing Assignment',
      type: 'Assignment',
      typeColor: 'bg-blue-50 text-blue-700 border-blue-200',
      relatedTo: 'Unit 4',
      status: 'Upcoming',
      statusColor: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    },
    {
      id: 'l-6',
      date: '26 Mar 2025',
      day: 'Wed',
      time: '11:59 PM',
      activity: 'Group Project Submission',
      type: 'Group Work',
      typeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      relatedTo: 'Unit 3',
      status: 'Upcoming',
      statusColor: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    },
    {
      id: 'l-7',
      date: '28 Mar 2025',
      day: 'Fri',
      time: '4:00 - 5:00 PM',
      activity: 'E-Talks Session',
      type: 'E-Talks',
      typeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      relatedTo: 'Career Talk',
      status: 'Upcoming',
      statusColor: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    },
    {
      id: 'l-8',
      date: '31 Mar 2025',
      day: 'Mon',
      time: '1:00 - 2:00 PM',
      activity: 'Monthly Review',
      type: 'Other',
      typeColor: 'bg-slate-100 text-slate-700 border-slate-200',
      relatedTo: 'Progress Review',
      status: 'Upcoming',
      statusColor: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-5">
      {/* 1. Header controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-gray-900">March 2025</h2>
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

      {/* 2. Detailed Table */}
      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-3">Time</th>
                <th className="py-3 px-4">Activity</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Related To</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {listItems.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50/70 transition-colors group">
                  <td className="py-3.5 px-4 font-semibold text-gray-900 whitespace-nowrap">
                    <div>{item.date}</div>
                    <div className="text-[10px] text-gray-400 font-normal">{item.day}</div>
                  </td>
                  <td className="py-3.5 px-3 text-gray-600 whitespace-nowrap">{item.time}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2 font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">
                      <CalendarDays className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span>{item.activity}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${item.typeColor}`}
                    >
                      {item.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-gray-600 font-medium">{item.relatedTo}</td>
                  <td className="py-3.5 px-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${item.statusColor}`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() =>
                        onSelectEvent &&
                        onSelectEvent({
                          id: item.id,
                          title: item.activity,
                          category: 'quiz',
                          categoryLabel: item.type,
                          date: item.date,
                          dayNumber: 14,
                          month: 2,
                          year: 2025,
                          timeText: item.time,
                          status: 'upcoming',
                        })
                      }
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform cursor-pointer"
                    >
                      <span>View Details</span>
                      <ArrowIcon className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
