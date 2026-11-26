import React from 'react';
import {
  ChevronRight,
  CheckCircle2,
  Calendar,
  Clock,
  BookOpen,
  ArrowRight,
  CheckSquare,
  Sparkles,
} from 'lucide-react';
import { CalendarEvent } from '../../models/calendarModel';

interface CalendarRightSidebarProps {
  selectedEvent: CalendarEvent;
  onMarkCompleted: (id: string) => void;
  onSelectEvent: (event: CalendarEvent) => void;
  onGoToAction?: () => void;
}

export const CalendarRightSidebar: React.FC<CalendarRightSidebarProps> = ({
  selectedEvent,
  onMarkCompleted,
  onSelectEvent,
  onGoToAction,
}) => {
  const upcomingList = [
    {
      id: 'up-1',
      month: 'MAR',
      day: '14',
      title: 'Listening Quiz',
      subtitle: 'Unit 3: Daily Life',
      time: '11:59 PM',
      color: 'bg-purple-100 text-purple-700',
    },
    {
      id: 'up-2',
      month: 'MAR',
      day: '18',
      title: 'Review Session (Meet Eling)',
      subtitle: 'Speaking Practice',
      time: '3:00 – 4:00 PM',
      color: 'bg-amber-100 text-amber-700',
    },
    {
      id: 'up-3',
      month: 'MAR',
      day: '20',
      title: 'Group Project Submission',
      subtitle: 'Unit 3: Campus Life',
      time: '11:59 PM',
      color: 'bg-indigo-100 text-indigo-700',
    },
    {
      id: 'up-4',
      month: 'MAR',
      day: '24',
      title: 'E-Talks Session',
      subtitle: 'Topic: Study Abroad',
      time: '4:00 – 5:00 PM',
      color: 'bg-rose-100 text-rose-700',
    },
    {
      id: 'up-5',
      month: 'MAR',
      day: '26',
      title: 'Unit 4 Quiz',
      subtitle: 'Mobility and Transport',
      time: '11:59 PM',
      color: 'bg-blue-100 text-blue-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Upcoming Events Card */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-gray-900">Upcoming Events</h3>
          <button className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 cursor-pointer">
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-3">
          {upcomingList.map((item) => (
            <div
              key={item.id}
              onClick={() =>
                onSelectEvent({
                  id: item.id,
                  title: item.title,
                  category: 'quiz',
                  categoryLabel: 'Event',
                  unit: item.subtitle,
                  date: '2025-03-14',
                  dayNumber: parseInt(item.day, 10),
                  month: 2,
                  year: 2025,
                  timeText: item.time,
                  status: 'upcoming',
                  duration: '30 minutes',
                  description: `Scheduled session for ${item.title} covering ${item.subtitle}.`,
                })
              }
              className="flex items-center justify-between p-2.5 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0 pr-2">
                <div
                  className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 leading-none ${item.color}`}
                >
                  <span className="text-[9px] font-bold uppercase">{item.month}</span>
                  <span className="text-sm font-black mt-0.5">{item.day}</span>
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-gray-800 truncate group-hover:text-indigo-600">
                    {item.title}
                  </h4>
                  <p className="text-[11px] text-gray-500 truncate">{item.subtitle}</p>
                  <span className="text-[10px] text-gray-400 font-medium">{item.time}</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-500 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {/* 2. Event Details Panel (Slide 13) */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                {selectedEvent.categoryLabel || 'Quiz'}
              </span>
            </div>
            <h3 className="text-base font-bold text-gray-900 leading-tight">
              {selectedEvent.title}
            </h3>
            {selectedEvent.unit && (
              <p className="text-xs text-gray-500 mt-0.5">{selectedEvent.unit}</p>
            )}
          </div>

          <button
            onClick={() => onMarkCompleted(selectedEvent.id)}
            className={`shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              selectedEvent.status === 'completed'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{selectedEvent.status === 'completed' ? 'Completed' : 'Mark as Done'}</span>
          </button>
        </div>

        {/* Date & Time */}
        <div className="space-y-2.5 text-xs">
          <div className="flex items-start gap-2.5">
            <Calendar className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-gray-700">Date &amp; Time:</span>
              <p className="text-gray-600 mt-0.5">
                Friday, {selectedEvent.dayNumber || 14} March 2025, {selectedEvent.timeText}
              </p>
            </div>
          </div>

          {selectedEvent.duration && (
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-gray-700">Duration:</span>
                <p className="text-gray-600 mt-0.5">{selectedEvent.duration}</p>
              </div>
            </div>
          )}

          {selectedEvent.description && (
            <div className="flex items-start gap-2.5">
              <BookOpen className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-gray-700">Description:</span>
                <p className="text-gray-600 mt-0.5 leading-relaxed">
                  {selectedEvent.description}
                </p>
              </div>
            </div>
          )}

          {/* Topics */}
          {selectedEvent.topics && selectedEvent.topics.length > 0 && (
            <div className="pt-1">
              <span className="font-semibold text-gray-700 block mb-1">Topics:</span>
              <ul className="list-disc list-inside text-gray-600 space-y-0.5 pl-1 text-[11px]">
                {selectedEvent.topics.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Related Materials */}
          {selectedEvent.relatedMaterials && (
            <div className="pt-1">
              <span className="font-semibold text-gray-700 block mb-0.5">Related Materials:</span>
              <span className="text-indigo-600 font-medium hover:underline cursor-pointer">
                {selectedEvent.relatedMaterials}
              </span>
            </div>
          )}
        </div>

        {/* Primary CTA */}
        <button
          onClick={onGoToAction}
          className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-sm shadow-purple-600/20 flex items-center justify-center gap-2 transition-colors cursor-pointer mt-2"
        >
          <span>{selectedEvent.actionText || 'Go to Task'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* 3. This Month's Summary (Slide 14 Top Left) */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <h3 className="text-sm font-bold text-gray-900 mb-3">This Month&apos;s Summary</h3>
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-2.5 rounded-xl bg-purple-50/70 border border-purple-100">
            <div className="flex justify-center mb-1 text-purple-600">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="text-base font-bold text-gray-900">8</div>
            <div className="text-[10px] text-gray-500 font-medium">Events</div>
          </div>

          <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100">
            <div className="flex justify-center mb-1 text-amber-600">
              <CheckSquare className="w-4 h-4" />
            </div>
            <div className="text-base font-bold text-gray-900">5</div>
            <div className="text-[10px] text-gray-500 font-medium">Deadlines</div>
          </div>

          <div className="p-2.5 rounded-xl bg-teal-50/70 border border-teal-100">
            <div className="flex justify-center mb-1 text-teal-600">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-base font-bold text-gray-900">3</div>
            <div className="text-[10px] text-gray-500 font-medium">Meet Eling</div>
          </div>
        </div>
      </div>
    </div>
  );
};
