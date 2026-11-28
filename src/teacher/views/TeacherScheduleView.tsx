import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  Video,
  Users,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { TeachingScheduleItem, initialTeachingSchedule } from '../models/teacherModel';
import { TeacherHeroBanner } from './components/TeacherHeroBanner';
import { teacherApi } from '../services/teacherApi';
import { IS_DEMO_MODE } from '../../lib/appConfig';

function getCurrentWeekLabel(): string {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(now);
  start.setDate(now.getDate() + diffToMonday);
  const end = new Date(start);
  end.setDate(start.getDate() + 5);
  const startStr = start.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
  const endStr = end.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${startStr} – ${endStr}`;
}

export const TeacherScheduleView: React.FC = () => {
  const [currentWeek] = useState(getCurrentWeekLabel);
  const [selectedDay, setSelectedDay] = useState('Wednesday');
  const [schedules, setSchedules] = useState<TeachingScheduleItem[]>([
    ...initialTeachingSchedule,
    {
      id: 'ts-4',
      className: 'TOEFL ITP Intensive A',
      classCode: 'TOEFL-01',
      program: 'TOEFL ITP Preparation',
      topic: 'Listening Part B: Longer Conversations & Note-taking',
      time: '08:00 - 09:30 WIB',
      day: 'Friday',
      roomPlatform: 'Zoom',
      meetingLink: 'https://zoom.us/j/elingways-toefl-01',
      enrolledStudents: 22,
      status: 'Upcoming',
    },
    {
      id: 'ts-5',
      className: 'Academic English Readiness B',
      classCode: 'AER-02',
      program: 'Academic English Readiness',
      topic: 'Peer Review Workshop: Draft Thesis Argumentation',
      time: '13:00 - 14:30 WIB',
      day: 'Friday',
      roomPlatform: 'Zoom',
      meetingLink: 'https://zoom.us/j/elingways-aer-02',
      enrolledStudents: 24,
      status: 'Upcoming',
    },
  ]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    teacherApi
      .getSchedules()
      .then((res) => {
        if (active && res.success && Array.isArray(res.data) && (res.data.length > 0 || !IS_DEMO_MODE)) {
          setSchedules(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const filtered = schedules.filter((s) => s.day.toLowerCase().includes(selectedDay.toLowerCase()) || s.day.toLowerCase().includes(selectedDay.slice(0, 3).toLowerCase()));

  const handleLaunchMeeting = (link?: string, title?: string) => {
    setToastMessage(`Opening live classroom: ${title}`);
    setTimeout(() => setToastMessage(null), 3000);
    if (link) window.open(link, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Banner with Illustration */}
      <TeacherHeroBanner
        icon={<CalendarIcon className="w-6 h-6 stroke-[2.2]" />}
        badge="Educator Portal • USH"
        title="Teaching Schedule & Calendar"
        description="Track all live teaching sessions via Zoom/Google Meet, synchronize class timings, and view this week's academic mentoring agenda."
        image="/image/toefl-campus.webp"
        imageAlt="Teaching Schedule and Campus"
        imageStyle="contain"
      />

      {/* Week Navigation Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-800">Weekly Agenda</h2>
          <p className="text-xs text-slate-500">Select a day to review scheduled sessions and launch the live classroom</p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs">
          <button className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-slate-700">{currentWeek}</span>
          <button className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Day Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {days.map((day) => (
          <button
            key={day}
            onClick={() => setSelectedDay(day)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              selectedDay === day
                ? 'bg-teal-700 text-white shadow-2xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {day}
          </button>
        ))}
      </div>

      {/* Session List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-teal-600" />
            <span>{selectedDay} Teaching Sessions</span>
          </h3>
          <span className="text-xs text-slate-400">{filtered.length} Scheduled Sessions</span>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-2xl p-12 text-center shadow-2xs space-y-2">
            <CalendarIcon className="w-8 h-8 text-slate-300 mx-auto" />
            <h4 className="text-sm font-bold text-slate-700">No teaching sessions scheduled for this day</h4>
            <p className="text-xs text-slate-400">
              Select another day to view your active class schedule.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs hover:border-slate-200 transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                      {item.classCode}
                    </span>
                    <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-teal-600" />
                      {item.time}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-800">{item.className}</h3>
                  <p className="text-xs text-slate-600 leading-snug">{item.topic}</p>

                  <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {item.enrolledStudents} Students
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      {item.roomPlatform}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.status === 'Live Now'
                        ? 'bg-red-50 text-red-600 animate-pulse'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.status}
                  </span>

                  <button
                    onClick={() => handleLaunchMeeting(item.meetingLink, item.className)}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-2xs transition-all cursor-pointer flex items-center gap-1"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Join Teaching Session</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
