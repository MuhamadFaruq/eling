import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Users,
  CheckSquare,
  Clock,
  Video,
  ArrowRight,
  Sparkles,
  BookOpen,
  CheckCircle2,
} from 'lucide-react';
import { useTeacherDashboard } from '../controllers/useTeacherDashboard';
import { sessionsOnDate } from '../controllers/teacherCalendar';
import { teacherApi } from '../services/teacherApi';
import { NavItemKey } from '../../types';

interface TeacherDashboardViewProps {
  onNavigate?: (nav: NavItemKey) => void;
}

export const TeacherDashboardView: React.FC<TeacherDashboardViewProps> = ({ onNavigate }) => {
  const {
    kpis,
    schedules,
    submissions,
    toastMessage,
    handleStartSession,
  } = useTeacherDashboard();
  const todaySessions = sessionsOnDate(schedules, new Date());
  const pendingSubmissionsCount = submissions.filter((s) => s.status === 'Pending').length;
  const [bookings, setBookings] = useState<
    { id: string; studentName: string; preferredDate: string; preferredTime: string; topic: string; status: string }[]
  >([]);
  const [updatingBookingId, setUpdatingBookingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    teacherApi
      .getBookings()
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

  const handleBookingStatus = async (
    id: string,
    status: 'Confirmed' | 'Completed' | 'Cancelled'
  ) => {
    setUpdatingBookingId(id);
    try {
      await teacherApi.updateBookingStatus(id, status);
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
    } catch {
      // Non-fatal
    } finally {
      setUpdatingBookingId(null);
    }
  };
  const teacherDisplayName = (() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('elingway_auth_user') : null;
      const parsed = raw ? JSON.parse(raw) : null;
      return String(parsed?.name || '').trim() || 'Educator';
    } catch {
      return 'Educator';
    }
  })();

  const iconMap = {
    calendar: <Calendar className="w-5 h-5 text-teal-600" />,
    users: <Users className="w-5 h-5 text-emerald-600" />,
    checkSquare: <CheckSquare className="w-5 h-5 text-amber-600" />,
    clock: <Clock className="w-5 h-5 text-indigo-600" />,
  };

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Grid: Hero Banner (9 cols) & Educator Quote Card (3 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Main Hero Card */}
        <div className="lg:col-span-9 rounded-2xl bg-gradient-to-r from-[#E6F5F2] via-[#EEF8F5] to-[#E0F3EE] border border-teal-200/80 p-5 sm:p-6 shadow-2xs relative overflow-hidden flex items-center justify-between min-h-[160px] sm:min-h-[175px]">
          <div className="relative z-10 max-w-xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-100/70 border border-teal-200/80 text-[11px] font-bold text-teal-800">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              <span>Educator Portal • Universitas Sugeng Hartono</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-[27px] font-black text-slate-900 tracking-tight leading-snug flex items-center gap-2">
              <span>Welcome Back, {teacherDisplayName}</span>
              <span className="text-amber-500 text-xl animate-pulse">✦</span>
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-600 font-medium leading-relaxed max-w-lg">
              You have{' '}
              <strong className="text-teal-800 font-bold">
                {todaySessions.length} active teaching {todaySessions.length === 1 ? 'session' : 'sessions'}
              </strong>{' '}
              today and{' '}
              <strong className="text-teal-800 font-bold">
                {pendingSubmissionsCount} student {pendingSubmissionsCount === 1 ? 'assignment' : 'assignments'}
              </strong>{' '}
              awaiting MasterFeedback evaluation.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
              <button
                onClick={() => onNavigate && onNavigate('teacher-grading')}
                className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Review Submissions ({submissions.filter((s) => s.status === 'Pending').length})</span>
              </button>
              <button
                onClick={() => onNavigate && onNavigate('teacher-schedule')}
                className="px-3.5 py-2 bg-white/80 hover:bg-white text-teal-800 border border-teal-200/80 font-bold text-xs rounded-xl shadow-2xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-teal-600" />
                <span>Teaching Schedule</span>
              </button>
              <button
                onClick={() => onNavigate && onNavigate('teacher-classes')}
                className="px-3.5 py-2 bg-teal-50/70 hover:bg-teal-100/70 text-teal-700 border border-teal-200/60 font-semibold text-xs rounded-xl transition-all cursor-pointer"
              >
                View All Classes
              </button>
            </div>
          </div>

          {/* Right Edge: Illustration Art Masked Edge-to-Edge */}
          <div className="hidden md:block absolute right-0 top-0 bottom-0 w-[38%] lg:w-[35%] overflow-hidden pointer-events-none select-none">
            <img
              src="/image/video-classes.png"
              alt="Classroom Interaction and Teaching"
              className="w-full h-full object-cover object-right"
            />
            <div className="absolute inset-y-0 left-0 w-24 sm:w-36 bg-gradient-to-r from-[#EEF8F5] via-[#EEF8F5]/85 to-transparent pointer-events-none" />
          </div>
        </div>

        {/* Right: Educator Wisdom / Quote Card */}
        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-100 p-5 shadow-2xs flex flex-col justify-between relative overflow-hidden">
          <div>
            <div className="text-teal-600 font-serif text-3xl font-black leading-none select-none mb-1">
              &ldquo;
            </div>
            <p className="text-xs sm:text-[12.5px] font-semibold text-slate-700 leading-snug">
              Teaching is not just transferring knowledge, but guiding students to discover their confidence in global communication.
            </p>
          </div>
          <div className="pt-3 border-t border-slate-100 mt-2">
            <span className="text-xs font-bold text-slate-800 block">
              {teacherDisplayName}
            </span>
            <span className="text-[11px] text-teal-700 font-medium">
              English Program Educator
            </span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.id}
            className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs hover:shadow-xs transition-shadow"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                {iconMap[kpi.iconName]}
              </div>
            </div>
            <div className="mt-3">
              <h3 className="text-xl font-extrabold text-slate-800">{kpi.value}</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">{kpi.change}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Two Column Layout: Today's Schedule & Pending Submissions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Today's Teaching Schedule */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                <Video className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Today&apos;s Teaching Schedule</h3>
            </div>
            <span className="text-xs font-medium text-slate-400">{todaySessions.length} today</span>
          </div>

          <div className="space-y-3">
            {todaySessions.length === 0 && (
              <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-5 text-xs text-slate-500">
                No class on today&apos;s timetable.
              </div>
            )}
            {todaySessions.map((sc) => (
              <div
                key={sc.id}
                className="bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs hover:border-slate-200 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                      {sc.classCode}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">{sc.time}</span>
                    {sc.status === 'Live Now' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                        Live Now
                      </span>
                    )}
                  </div>

                  <h4 className="text-sm font-bold text-slate-800">{sc.className}</h4>
                  <p className="text-xs text-slate-500 line-clamp-1">{sc.topic}</p>
                  <p className="text-[11px] text-slate-400 flex items-center gap-2 pt-0.5">
                    <span>{sc.enrolledStudents} Enrolled Students</span>
                    <span>•</span>
                    <span className="text-teal-600 font-semibold">{sc.roomPlatform}</span>
                  </p>
                </div>

                {sc.meetingLink ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleStartSession({
                        id: sc.sourceId,
                        className: sc.className,
                        classCode: sc.classCode,
                        program: sc.program,
                        topic: sc.topic,
                        time: sc.time,
                        day: sc.day,
                        roomPlatform: sc.roomPlatform,
                        meetingLink: sc.meetingLink,
                        enrolledStudents: sc.enrolledStudents,
                        status: sc.status,
                      })
                    }
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 ${
                      sc.status === 'Live Now'
                        ? 'bg-red-600 hover:bg-red-700 text-white shadow-xs'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                    }`}
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>{sc.status === 'Live Now' ? 'Join Live Session' : 'Start Session'}</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400 shrink-0">No meeting link</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Column (5 cols): Urgent Grading Queue */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <CheckSquare className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Quick Grading Queue</h3>
            </div>
            <button
              onClick={() => onNavigate && onNavigate('teacher-grading')}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {submissions.slice(0, 3).map((sub) => (
              <div
                key={sub.id}
                className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs space-y-3 hover:border-slate-200 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={sub.studentAvatar}
                      alt={sub.studentName}
                      className="w-9 h-9 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = '/image/avatar-rina.png';
                      }}
                    />
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-800 truncate">{sub.studentName}</h4>
                      <p className="text-[11px] text-slate-400">{sub.classCode} • {sub.submittedAt}</p>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      sub.status === 'Graded'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {sub.status === 'Graded' ? `Score: ${sub.currentScore}` : 'Pending'}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 leading-snug">
                  <span className="font-semibold text-slate-800 block text-[11px] mb-0.5">
                    {sub.taskTitle}
                  </span>
                  {sub.notes && <p className="text-[11px] text-slate-500 italic">&ldquo;{sub.notes}&rdquo;</p>}
                </div>

                <div className="flex items-center justify-end">
                  <button
                    onClick={() => onNavigate && onNavigate('teacher-grading')}
                    className="px-3 py-1.5 bg-teal-50 text-teal-700 hover:bg-teal-100 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1"
                  >
                    <span>{sub.status === 'Graded' ? 'Edit Grade' : 'Grade & Give Feedback'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* 1-on-1 Student Mentoring Requests */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>1-on-1 Mentoring Requests</span>
              </h4>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                {bookings.filter((b) => b.status === 'Requested').length} New
              </span>
            </div>

            {bookings.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                No 1-on-1 student booking requests yet.
              </p>
            ) : (
              <div className="space-y-2">
                {bookings.slice(0, 4).map((b) => (
                  <div
                    key={b.id}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-slate-800 truncate">{b.studentName}</p>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          b.status === 'Confirmed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : b.status === 'Completed'
                              ? 'bg-slate-200 text-slate-700'
                              : b.status === 'Cancelled'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 truncate">{b.topic}</p>
                    <p className="text-[10px] text-slate-400">
                      {b.preferredDate} · {b.preferredTime}
                    </p>
                    {b.status === 'Requested' && (
                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          disabled={updatingBookingId === b.id}
                          onClick={() => void handleBookingStatus(b.id, 'Confirmed')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          disabled={updatingBookingId === b.id}
                          onClick={() => void handleBookingStatus(b.id, 'Cancelled')}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                    {b.status === 'Confirmed' && (
                      <div className="pt-1">
                        <button
                          type="button"
                          disabled={updatingBookingId === b.id}
                          onClick={() => void handleBookingStatus(b.id, 'Completed')}
                          className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          Mark Completed
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Guidance Box */}
          <div className="bg-gradient-to-br from-teal-50 via-emerald-50 to-teal-50/50 border border-teal-100 rounded-2xl p-4.5 space-y-2">
            <div className="flex items-center gap-2 text-teal-800 font-bold text-xs">
              <BookOpen className="w-4 h-4 text-teal-600" />
              <span>SFL &amp; SMF Grading Guide</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Use the <em>Systemic Functional Linguistics</em> rubric to evaluate student text structure and lexicogrammatical patterns.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
