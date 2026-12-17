import React, { useState } from 'react';
import {
  ChevronRight,
  CheckCircle2,
  Calendar,
  Clock,
  BookOpen,
  ArrowRight,
  CheckSquare,
  Sparkles,
  Video,
} from 'lucide-react';
import { CalendarEvent } from '../../models/calendarModel';
import { studentApi } from '../../services/studentApi';

interface CalendarRightSidebarProps {
  events: CalendarEvent[];
  selectedEvent: CalendarEvent | null;
  onMarkCompleted: (id: string) => void;
  onSelectEvent: (event: CalendarEvent) => void;
  onGoToAction?: () => void;
  onViewAll?: () => void;
}

export const CalendarRightSidebar: React.FC<CalendarRightSidebarProps> = ({
  events,
  selectedEvent,
  onMarkCompleted,
  onSelectEvent,
  onGoToAction,
  onViewAll,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const upcomingList = events.filter((event) => event.date >= today && event.status !== 'completed').slice(0, 5);
  const [joinNotice, setJoinNotice] = useState<string | null>(null);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const isLiveSession =
    Boolean(selectedEvent?.meetingLink) ||
    selectedEvent?.categoryLabel === 'Class session';

  const handleJoinLiveSession = async () => {
    if (!selectedEvent) return;
    if (selectedEvent.meetingLink && /^https?:\/\//i.test(selectedEvent.meetingLink)) {
      window.open(selectedEvent.meetingLink, '_blank', 'noopener,noreferrer');
    }
    setJoiningId(selectedEvent.id);
    setJoinNotice(null);
    try {
      await studentApi.createLiveClassProof({
        classCode: selectedEvent.classCode || selectedEvent.id,
        className: selectedEvent.className || selectedEvent.title,
        sessionDate: selectedEvent.date || today,
        proofType: 'auto_join',
        proofUrl: selectedEvent.meetingLink || null,
        note: 'Klik Join Live dari Jadwal Siswa (menunggu verifikasi Tutor / screenshot)',
      });
      setJoinNotice(
        'Klik Join tercatat (Status: Menunggu Verifikasi). Agar valid di SMF, unggah screenshot kelas live di Dashboard atau tunggu verifikasi Tutor.'
      );
    } catch {
      setJoinNotice(
        'Link kelas dibuka. Unggah screenshot bukti kehadiran di Dashboard SMF setelah sesi berlangsung.'
      );
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Upcoming Events Card */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-gray-900">Upcoming Events</h3>
          <button type="button" onClick={onViewAll} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 cursor-pointer">
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-3">
          {upcomingList.length === 0 && <p className="text-xs text-gray-500">No upcoming events.</p>}
          {upcomingList.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectEvent(item)}
              className="flex items-center justify-between p-2.5 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0 pr-2">
                <div className="w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 leading-none bg-teal-50 text-teal-700">
                  <span className="text-[9px] font-bold uppercase">{item.date.slice(5, 7)}</span>
                  <span className="text-sm font-black mt-0.5">{item.date.slice(8, 10)}</span>
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-gray-800 truncate group-hover:text-indigo-600">
                    {item.title}
                  </h4>
                  <p className="text-[11px] text-gray-500 truncate">{item.unit || item.categoryLabel}</p>
                  <span className="text-[10px] text-gray-400 font-medium">{item.timeText}</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-500 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {selectedEvent && (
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
                {selectedEvent.date ? `${selectedEvent.date}, ${selectedEvent.timeText}` : 'Select an event'}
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
              <button
                type="button"
                onClick={onGoToAction}
                className="text-indigo-600 font-medium hover:underline cursor-pointer text-left"
              >
                {selectedEvent.relatedMaterials}
              </button>
            </div>
          )}
        </div>

        {/* Primary CTA */}
        {isLiveSession ? (
          <div className="space-y-2 mt-2">
            <button
              type="button"
              disabled={joiningId === selectedEvent.id}
              onClick={() => void handleJoinLiveSession()}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm shadow-indigo-600/20 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Video className="w-4 h-4" />
              <span>
                {joiningId === selectedEvent.id
                  ? 'Mencatat Join...'
                  : selectedEvent.actionText || 'Join Live Class'}
              </span>
            </button>
            {joinNotice && (
              <p className="text-[11px] leading-relaxed text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                {joinNotice}
              </p>
            )}
          </div>
        ) : (
          <button
            onClick={onGoToAction}
            className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-sm shadow-purple-600/20 flex items-center justify-center gap-2 transition-colors cursor-pointer mt-2"
          >
            <span>{selectedEvent.actionText || 'Go to Task'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
      )}

      {/* 3. This Month's Summary (Slide 14 Top Left) */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <h3 className="text-sm font-bold text-gray-900 mb-3">This Month&apos;s Summary</h3>
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-2.5 rounded-xl bg-purple-50/70 border border-purple-100">
            <div className="flex justify-center mb-1 text-purple-600">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="text-base font-bold text-gray-900">{events.length}</div>
            <div className="text-[10px] text-gray-500 font-medium">Events</div>
          </div>

          <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100">
            <div className="flex justify-center mb-1 text-amber-600">
              <CheckSquare className="w-4 h-4" />
            </div>
            <div className="text-base font-bold text-gray-900">{events.filter((event) => event.category === 'assignment' || event.category === 'quiz' || event.status === 'overdue').length}</div>
            <div className="text-[10px] text-gray-500 font-medium">Deadlines</div>
          </div>

          <div className="p-2.5 rounded-xl bg-teal-50/70 border border-teal-100">
            <div className="flex justify-center mb-1 text-teal-600">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-base font-bold text-gray-900">{events.filter((event) => event.category === 'e-talks').length}</div>
            <div className="text-[10px] text-gray-500 font-medium">Meet Eling</div>
          </div>
        </div>
      </div>
    </div>
  );
};
