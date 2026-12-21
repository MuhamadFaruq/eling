import React, { useEffect, useState } from 'react';
import { navigateTo } from '../../../lib/navigate';
import {
  Play,
  Pause,
  Download,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Send,
  ChevronRight,
  ChevronDown,
  X,
} from 'lucide-react';
import { TutorItem } from '../../models/masterFeedbackModel';
import { studentApi } from '../../services/studentApi';

interface TutorFeedbackViewProps {
  tutors: TutorItem[];
  selectedTutorId: string;
  onSelectTutor: (id: string) => void;
  audioPlaying: boolean;
  onToggleAudio: () => void;
  tutorChatInput: string;
  setTutorChatInput: (val: string) => void;
  tutorMessages: { sender: 'tutor' | 'user'; text: string; time: string }[];
  onSendTutorChat: (e?: React.FormEvent) => void;
}

export const TutorFeedbackView: React.FC<TutorFeedbackViewProps> = ({
  tutors,
  selectedTutorId,
  onSelectTutor,
  audioPlaying,
  onToggleAudio,
  tutorChatInput,
  setTutorChatInput,
  tutorMessages,
  onSendTutorChat,
}) => {
  const [bookNote, setBookNote] = useState<string | null>(null);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [bookingDate, setBookingDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  });
  const [bookingTime, setBookingTime] = useState('14:00 WIB');
  const [bookingTopic, setBookingTopic] = useState('');
  const [bookingSaving, setBookingSaving] = useState(false);
  const [bookings, setBookings] = useState<
    { id: string; tutorName: string; preferredDate: string; preferredTime: string; topic: string; status: string }[]
  >([]);
  const activeTutor = tutors.find((t) => t.id === selectedTutorId) || tutors[0];

  useEffect(() => {
    let active = true;
    studentApi
      .getTutorBookings()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setBookings(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bookingSaving || bookingTopic.trim().length < 3) return;
    setBookingSaving(true);
    setBookNote(null);
    try {
      const res = await studentApi.createTutorBooking({
        tutorName: activeTutor?.name || 'Dr. Maya Lin, M.Hum.',
        preferredDate: bookingDate,
        preferredTime: bookingTime,
        topic: bookingTopic.trim(),
      });
      if (res?.success && res.data) {
        setBookings((prev) => [res.data, ...prev]);
        setBookingTopic('');
        setIsBookModalOpen(false);
        setBookNote(`1-on-1 request saved for ${bookingDate} at ${bookingTime}.`);
      }
    } catch (err: unknown) {
      setBookNote(err instanceof Error ? err.message : 'Failed to book session.');
    } finally {
      setBookingSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#F5F3FF] via-[#EDE9FE] to-[#FDF4FF] rounded-2xl border border-purple-100 p-4 sm:p-5 relative overflow-hidden shadow-2xs">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="z-10 max-w-xl">
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
              MasterFeedback — Tutor Feedback
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              See feedback and comments from your tutors.
            </p>
          </div>

          <div className="w-full md:w-auto h-24 sm:h-28 flex items-center justify-end z-10">
            <img
              src="/image/prog-hero-banner.webp"
              alt="Learn from Your Tutors"
              className="h-full object-contain rounded-xl drop-shadow-sm select-none"
            />
          </div>
        </div>
      </div>

      {/* 3-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Tutors List (3 cols) */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
          <h4 className="text-xs font-black text-slate-800">
            Your Tutors ({tutors.length})
          </h4>

          <div className="space-y-2">
            {tutors.map((tutor) => {
              const isSelected = selectedTutorId === tutor.id;
              return (
                <button
                  key={tutor.id}
                  onClick={() => onSelectTutor(tutor.id)}
                  className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                    isSelected
                      ? 'border-purple-500 bg-purple-50/70 shadow-2xs'
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <img
                    src={tutor.avatar}
                    alt={tutor.name}
                    className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {tutor.name}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {tutor.role}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Column: Detailed Feedback + Audio + Chat (6 cols) */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <img
                src={activeTutor.avatar}
                alt={activeTutor.name}
                className="w-8 h-8 rounded-full object-cover border border-slate-200"
              />
              <div>
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-800">
                  {activeTutor.name}
                </h4>
                <p className="text-[10px] text-slate-400">12 Mar 2025, 16:30</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <select className="appearance-none bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 pr-6 text-[11px] font-bold text-slate-700 cursor-pointer focus:outline-none">
                  <option>Unit 3: Campus Life</option>
                  <option>Unit 2: Academic Goals</option>
                </select>
                <ChevronDown className="w-3 h-3 text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <button type="button" onClick={() => navigateTo('masterfeedback')} className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer">
                View All Feedback →
              </button>
            </div>
          </div>

          {/* Feedback Topic Header */}
          <div>
            <h5 className="text-xs font-black text-slate-800">
              Speaking Practice: Meet Eling Session
            </h5>
          </div>

          {/* Strengths & Improvements */}
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>What You Did Well</span>
              </div>
              <ul className="text-[11px] text-slate-600 space-y-1 pl-1">
                <li>• You expressed your ideas clearly and confidently.</li>
                <li>• Good use of relevant vocabulary related to campus life.</li>
                <li>• You responded naturally and maintained the conversation.</li>
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-100 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-rose-800">
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>Suggestions for Improvement</span>
              </div>
              <ul className="text-[11px] text-slate-600 space-y-1 pl-1">
                <li>• Try to expand your answers with more details and examples.</li>
                <li>• Use more varied sentence structures.</li>
                <li>• Pay attention to pronunciation of words like &ldquo;facility&rdquo; and &ldquo;opportunity&rdquo;.</li>
              </ul>
            </div>
          </div>

          {/* Audio Player Card matching slide 8 */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <button
                onClick={onToggleAudio}
                className="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0 shadow-2xs cursor-pointer"
              >
                {audioPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: audioPlaying ? '45%' : '0%' }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                  <span>0:00</span>
                  <span>2:36</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white border border-slate-200 text-slate-600">
                1x
              </span>
              <button type="button" onClick={() => setBookNote('No audio file is stored for download.')} className="flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-800 cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>
          </div>

          {/* Chat Messages Thread */}
          <div className="border-t border-slate-100 pt-3 space-y-3">
            <h6 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Discussion with Tutor
            </h6>

            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {tutorMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-xl text-xs leading-relaxed max-w-[85%] ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white ml-auto'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <p>{msg.text}</p>
                  <span
                    className={`block text-[9.5px] mt-1 text-right ${
                      msg.sender === 'user' ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {msg.time}
                  </span>
                </div>
              ))}
            </div>

            {/* Chat Input */}
            <form onSubmit={onSendTutorChat} className="relative">
              <input
                type="text"
                value={tutorChatInput}
                onChange={(e) => setTutorChatInput(e.target.value)}
                placeholder={`Type your message to ${activeTutor.name}...`}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 pr-9 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center cursor-pointer"
              >
                <Send className="w-3 h-3" />
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Recent Tutor Feedback & Book a Session (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          {/* Recent Tutor Feedback */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
            <h4 className="text-xs font-black text-slate-800">
              Recent Tutor Feedback
            </h4>

            <div className="space-y-2 text-xs">
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800">Speaking Practice</p>
                  <p className="text-[10px] text-slate-400">12 Mar 2025</p>
                </div>
                <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  8 / 10
                </span>
              </div>

              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800">Campus Observation</p>
                  <p className="text-[10px] text-slate-400">15 Mar 2025</p>
                </div>
                <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  8.5 / 10
                </span>
              </div>

              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800">Grammar in Context</p>
                  <p className="text-[10px] text-slate-400">10 Mar 2025</p>
                </div>
                <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  7.5 / 10
                </span>
              </div>

              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800">Vocabulary Quiz</p>
                  <p className="text-[10px] text-slate-400">8 Mar 2025</p>
                </div>
                <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  8 / 10
                </span>
              </div>
            </div>
          </div>

          {/* Book a Session CTA */}
          <div className="bg-gradient-to-br from-blue-50/70 to-indigo-50/70 rounded-2xl border border-blue-100 p-4 shadow-2xs space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-xs font-black text-slate-800">Book a Session</h5>
                <p className="text-[10px] text-slate-500">1-on-1 Practice</p>
              </div>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Schedule a one-on-one session with your tutor to practice conversation or review tasks.
            </p>
            <button
              type="button"
              onClick={() => setIsBookModalOpen(true)}
              className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Book Now</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            {bookNote ? (
              <p className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                {bookNote}
              </p>
            ) : null}
            {bookings.length > 0 && (
              <div className="pt-2 border-t border-blue-200/60 space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-800">
                  Your Requests ({bookings.length})
                </p>
                {bookings.slice(0, 2).map((b) => (
                  <div key={b.id} className="p-2 rounded-lg bg-white/90 border border-blue-100 text-[10.5px]">
                    <p className="font-bold text-slate-800 truncate">{b.topic}</p>
                    <p className="text-slate-500">
                      {b.preferredDate} · {b.preferredTime} ·{' '}
                      <span className="font-bold text-blue-700">{b.status}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 1-on-1 Tutor Booking Modal */}
      {isBookModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsBookModalOpen(false)}
        >
          <form
            onSubmit={handleConfirmBooking}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Book 1-on-1 Mentoring Session</h3>
                <p className="text-[11px] text-slate-500">
                  Tutor: {activeTutor?.name || 'Dr. Maya Lin, M.Hum.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBookModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Preferred Date</label>
                <input
                  type="date"
                  required
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Time Slot</label>
                <select
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                >
                  <option>09:00 WIB</option>
                  <option>11:00 WIB</option>
                  <option>14:00 WIB</option>
                  <option>16:00 WIB</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Topic / Focus Area
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={bookingTopic}
                onChange={(e) => setBookingTopic(e.target.value)}
                placeholder="e.g. Speaking pronunciation feedback for Unit 3"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsBookModalOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={bookingSaving || bookingTopic.trim().length < 3}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {bookingSaving ? 'Booking...' : 'Confirm Request'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
