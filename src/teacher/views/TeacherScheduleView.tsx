import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Layers,
  MapPin,
  Search,
  Users,
  Video,
  X,
} from 'lucide-react';
import { TeachingScheduleItem } from '../models/teacherModel';
import { teacherApi } from '../services/teacherApi';
import {
  PlacedSession,
  addDays,
  formatIso,
  sessionsOnDate,
  startOfWeek,
} from '../controllers/teacherCalendar';

function isUnscheduledSession(session: TeachingScheduleItem): boolean {
  const d = String(session.day || '').trim();
  const t = String(session.time || '').trim();
  const sd = String(session.scheduleDate || '').trim();
  const hasDateOrDay =
    Boolean(sd) ||
    Boolean(d && !/^(tba|unscheduled|pending|-)$/i.test(d));
  const hasTime = Boolean(t && /\d{1,2}:\d{2}/.test(t));
  return !hasDateOrDay || !hasTime;
}

function groupSessionClusters(items: PlacedSession[]): PlacedSession[][] {
  const sorted = [...items].sort((a, b) => a.startHour - b.startHour);
  const clusters: PlacedSession[][] = [];
  let current: PlacedSession[] = [];
  let clusterEnd = -1;
  for (const item of sorted) {
    const end = item.startHour + Math.max(0.75, item.durationHours);
    if (current.length === 0) {
      current = [item];
      clusterEnd = end;
    } else if (item.startHour < clusterEnd - 0.01) {
      current.push(item);
      clusterEnd = Math.max(clusterEnd, end);
    } else {
      clusters.push(current);
      current = [item];
      clusterEnd = end;
    }
  }
  if (current.length > 0) clusters.push(current);
  return clusters;
}

type CalendarView = 'week' | 'day' | 'month' | 'list';

const HOUR_HEIGHT = 48;
const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface TeacherScheduleViewProps {
  onOpenAttendance?: (classCode: string, sessionDate: string) => void;
}

function shiftAnchor(anchor: Date, view: CalendarView, direction: -1 | 1) {
  const next = new Date(anchor);
  if (view === 'month') next.setMonth(next.getMonth() + direction);
  else if (view === 'day') next.setDate(next.getDate() + direction);
  else next.setDate(next.getDate() + direction * 7);
  return next;
}

function rangeLabel(anchor: Date, view: CalendarView) {
  if (view === 'month') {
    return anchor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  if (view === 'day') {
    return anchor.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
  }
  const start = startOfWeek(anchor);
  const end = addDays(start, 6);
  const startText = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endText = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `${startText} – ${endText}`;
}

function formatHour(hour: number) {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function sessionsInRange(sessions: TeachingScheduleItem[], anchor: Date, view: CalendarView) {
  if (view === 'day') return sessionsOnDate(sessions, anchor);
  if (view === 'month') {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
    const placed: PlacedSession[] = [];
    for (let cursor = new Date(first); cursor <= last; cursor = addDays(cursor, 1)) {
      placed.push(...sessionsOnDate(sessions, cursor));
    }
    return placed;
  }
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, index) => sessionsOnDate(sessions, addDays(start, index))).flat();
}

export const TeacherScheduleView: React.FC<TeacherScheduleViewProps> = ({ onOpenAttendance }) => {
  const [anchor, setAnchor] = useState(() => new Date());
  const [view, setView] = useState<CalendarView>('week');
  const [sessions, setSessions] = useState<TeachingScheduleItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [overflowSlot, setOverflowSlot] = useState<{
    dayLabel: string;
    items: PlacedSession[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!overflowSlot) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverflowSlot(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overflowSlot]);

  useEffect(() => {
    let active = true;
    teacherApi
      .getSchedules()
      .then((res) => {
        if (!active) return;
        setSessions(res?.success && Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setLoadError('The timetable could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        String(s.className || '').toLowerCase().includes(q) ||
        String(s.classCode || '').toLowerCase().includes(q) ||
        String(s.program || '').toLowerCase().includes(q) ||
        String(s.topic || '').toLowerCase().includes(q),
    );
  }, [sessions, searchQuery]);

  const unscheduledSessions = useMemo(
    () => filteredSessions.filter(isUnscheduledSession),
    [filteredSessions],
  );
  const scheduledSessions = useMemo(
    () => filteredSessions.filter((s) => !isUnscheduledSession(s)),
    [filteredSessions],
  );

  const placed = useMemo(
    () => sessionsInRange(scheduledSessions, anchor, view),
    [scheduledSessions, anchor, view],
  );
  const selected = placed.find((session) => session.id === selectedId) || null;
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(anchor), index)),
    [anchor]
  );
  const weekSessions = useMemo(
    () => weekDays.flatMap((day) => sessionsOnDate(scheduledSessions, day)),
    [scheduledSessions, weekDays]
  );
  const gridStart = weekSessions.length ? Math.min(7, Math.floor(Math.min(...weekSessions.map((s) => s.startHour)))) : 7;
  const gridEnd = weekSessions.length
    ? Math.max(20, Math.ceil(Math.max(...weekSessions.map((s) => s.startHour + s.durationHours))))
    : 20;
  const hours = Array.from({ length: Math.max(gridEnd - gridStart, 1) }, (_, index) => gridStart + index);
  const todayIso = formatIso(new Date());

  const openMeeting = (session: PlacedSession) => {
    if (!session.meetingLink) return;
    setToast(`Opening ${session.className}`);
    window.setTimeout(() => setToast((current) => (current?.includes(session.className) ? null : current)), 2500);
    window.open(session.meetingLink, '_blank', 'noopener,noreferrer');
  };

  const monthCells = useMemo(() => {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const start = startOfWeek(first);
    return Array.from({ length: 42 }, (_, index) => addDays(start, index));
  }, [anchor]);

  return (
    <div className="p-4 lg:p-6 space-y-4">
      {toast && (
        <div className="p-3 bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold rounded-xl">
          {toast}
        </div>
      )}

      {/* Compact Modern Header */}
      <div className="bg-white rounded-xl border border-slate-200/80 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <CalendarIcon className="w-5 h-5 stroke-[2]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-tight">
                Teaching Timetable
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-[10.5px] font-semibold">
                Educator Portal
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Sessions assigned to you. Select any class to launch the meeting or record attendance.
            </p>
          </div>
        </div>
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search class, code, or topic..."
            className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
          />
          {searchQuery ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Pending Schedule (TBA) Banner */}
      {!loading && unscheduledSessions.length > 0 && (
        <div className="bg-white rounded-xl border border-amber-200/90 px-4 py-3 space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
            <p className="text-xs font-bold text-slate-900">
              Pending Schedule ({unscheduledSessions.length})
            </p>
            <span className="text-[11px] text-slate-500">
              — Assigned to you, awaiting day/time from Superadmin
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {unscheduledSessions.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px] font-semibold text-slate-700"
              >
                <span className="text-teal-700 font-bold">{item.classCode}</span>
                <span>{item.className}</span>
                <span className="text-slate-400">· {item.enrolledStudents} learners</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAnchor((current) => shiftAnchor(current, view, -1))}
              className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
              aria-label="Previous"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setAnchor((current) => shiftAnchor(current, view, 1))}
              className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
              aria-label="Next"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <h2 className="text-sm font-bold text-slate-900 ml-1 tabular-nums">
              {rangeLabel(anchor, view)}
            </h2>
            <button
              type="button"
              onClick={() => setAnchor(new Date())}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Today
            </button>
          </div>
          <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 w-fit">
            {(['week', 'day', 'month', 'list'] as CalendarView[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize transition-all cursor-pointer ${
                  view === mode
                    ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {loading && <p className="text-xs text-slate-500">Loading timetable…</p>}
        {loadError && <p className="text-xs text-red-600">{loadError}</p>}

        {!loading && view === 'week' && (
          <div className="overflow-x-auto">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-slate-100">
                <div />
                {weekDays.map((day) => {
                  const iso = formatIso(day);
                  const count = sessionsOnDate(scheduledSessions, day).length;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => {
                        setAnchor(day);
                        setView('day');
                      }}
                      className={`px-2 py-2 text-left border-l border-slate-100 cursor-pointer ${iso === todayIso ? 'bg-teal-50/70' : 'hover:bg-slate-50'}`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        {WEEKDAY_LABELS[(day.getDay() + 6) % 7]}
                      </div>
                      <div className={`text-sm font-bold tabular-nums ${iso === todayIso ? 'text-teal-700' : 'text-slate-900'}`}>
                        {day.getDate()}
                      </div>
                      <div className="text-[10px] text-slate-400">{count === 0 ? 'No class' : `${count} class${count === 1 ? '' : 'es'}`}</div>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))]">
                <div className="relative" style={{ height: hours.length * HOUR_HEIGHT }}>
                  {hours.map((hour, index) => (
                    <div
                      key={hour}
                      className="absolute left-0 right-0 text-[10px] text-slate-400 pr-1.5 text-right tabular-nums"
                      style={{ top: index * HOUR_HEIGHT - 6 }}
                    >
                      {formatHour(hour)}
                    </div>
                  ))}
                </div>
                {weekDays.map((day) => {
                  const dayClusters = groupSessionClusters(sessionsOnDate(scheduledSessions, day));
                  const dayLabel = day.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  });
                  return (
                    <div
                      key={formatIso(day)}
                      className="relative border-l border-slate-100"
                      style={{ height: hours.length * HOUR_HEIGHT }}
                    >
                      {hours.map((hour) => (
                        <div
                          key={hour}
                          className="absolute left-0 right-0 border-t border-slate-100"
                          style={{ top: (hour - gridStart) * HOUR_HEIGHT }}
                        />
                      ))}
                      {dayClusters.map((cluster) => {
                        if (cluster.length <= 2) {
                          const width = 100 / cluster.length;
                          return cluster.map((item, lane) => {
                            const top = (item.startHour - gridStart) * HOUR_HEIGHT;
                            const height = Math.max(item.durationHours * HOUR_HEIGHT - 4, 34);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setSelectedId(item.id)}
                                className={`absolute rounded-lg border px-1.5 py-1 text-left overflow-hidden cursor-pointer transition-colors ${
                                  selectedId === item.id
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-teal-50 text-slate-800 border-teal-200 hover:bg-teal-100'
                                }`}
                                style={{
                                  top: top + 2,
                                  height,
                                  left: `calc(${lane * width}% + 2px)`,
                                  width: `calc(${width}% - 4px)`,
                                }}
                              >
                                <div className="text-[10px] font-bold truncate">{item.classCode}</div>
                                <div className="text-[10px] truncate opacity-80">{item.time}</div>
                              </button>
                            );
                          });
                        }

                        const primary = cluster[0]!;
                        const top = (primary.startHour - gridStart) * HOUR_HEIGHT;
                        const height = Math.max(primary.durationHours * HOUR_HEIGHT - 4, 34);
                        return (
                          <React.Fragment key={`cluster-${primary.id}`}>
                            <button
                              type="button"
                              onClick={() => setSelectedId(primary.id)}
                              className={`absolute rounded-lg border px-1.5 py-1 text-left overflow-hidden cursor-pointer ${
                                selectedId === primary.id
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-teal-50 text-slate-800 border-teal-200 hover:bg-teal-100'
                              }`}
                              style={{ top: top + 2, height, left: '2px', width: 'calc(54% - 3px)' }}
                            >
                              <div className="text-[10px] font-bold truncate">{primary.classCode}</div>
                              <div className="text-[10px] truncate opacity-80">{primary.time}</div>
                            </button>
                            <button
                              type="button"
                              onClick={() => setOverflowSlot({ dayLabel, items: cluster })}
                              className="absolute rounded-lg bg-slate-900 hover:bg-teal-700 text-white px-1 py-1 flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
                              style={{
                                top: top + 2,
                                height: Math.min(height, 40),
                                left: 'calc(54% + 1px)',
                                width: 'calc(46% - 3px)',
                              }}
                            >
                              <span className="text-[10px] font-bold leading-none">
                                +{cluster.length - 1}
                              </span>
                              <span className="text-[8px] text-slate-300 mt-0.5">more</span>
                            </button>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
              {weekSessions.length === 0 && (
                <p className="text-xs text-slate-500 pt-3">No teaching sessions this week.</p>
              )}
            </div>
          </div>
        )}

        {!loading && view === 'day' && (
          <SessionList
            sessions={placed}
            selectedId={selectedId}
            emptyLabel="No teaching session on this day."
            onSelect={setSelectedId}
          />
        )}

        {!loading && view === 'list' && (
          <SessionList
            sessions={placed}
            selectedId={selectedId}
            emptyLabel="No teaching sessions this week."
            onSelect={setSelectedId}
            showDate
          />
        )}

        {!loading && view === 'month' && (
          <div className="grid grid-cols-7 gap-1">
            {WEEKDAY_LABELS.map((label) => (
              <div key={label} className="text-[10px] font-bold uppercase text-slate-400 px-1 py-1">
                {label}
              </div>
            ))}
            {monthCells.map((day) => {
              const iso = formatIso(day);
              const inMonth = day.getMonth() === anchor.getMonth();
              const count = sessionsOnDate(scheduledSessions, day).length;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    setAnchor(day);
                    setView('day');
                  }}
                  className={`min-h-16 rounded-lg border px-1.5 py-1 text-left ${
                    iso === todayIso ? 'border-teal-300 bg-teal-50' : 'border-slate-100 bg-white'
                  } ${inMonth ? '' : 'opacity-40'}`}
                >
                  <div className="text-[11px] font-bold text-slate-700">{day.getDate()}</div>
                  {count > 0 && (
                    <div className="mt-1 text-[10px] font-semibold text-teal-700">
                      {`${count} ${count === 1 ? 'class' : 'classes'}`}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <SessionDetail
        session={selected}
        onStart={openMeeting}
        onAttendance={
          selected && onOpenAttendance
            ? () => onOpenAttendance(selected.classCode, selected.dateIso)
            : undefined
        }
      />

      {overflowSlot ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setOverflowSlot(null)}
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[80vh] flex flex-col"
          >
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-teal-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Parallel Sessions · {overflowSlot.dayLabel}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {overflowSlot.items.length} classes in this time slot
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOverflowSlot(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2">
              {overflowSlot.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setOverflowSlot(null);
                  }}
                  className="w-full text-left p-3 rounded-xl border border-slate-200/80 hover:border-teal-400 bg-slate-50/50 hover:bg-teal-50/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-teal-700">{item.classCode}</span>
                    <span className="text-[11px] font-semibold text-slate-600">{item.time}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 mt-0.5 truncate">{item.className}</p>
                  <p className="text-[11px] text-slate-500 truncate">{item.topic}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

function SessionList({
  sessions,
  selectedId,
  emptyLabel,
  onSelect,
  showDate = false,
}: {
  sessions: PlacedSession[];
  selectedId: string | null;
  emptyLabel: string;
  onSelect: (id: string) => void;
  showDate?: boolean;
}) {
  if (sessions.length === 0) return <p className="text-xs text-slate-500">{emptyLabel}</p>;
  return (
    <div className="space-y-2">
      {sessions.map((session) => (
        <button
          key={session.id}
          type="button"
          onClick={() => onSelect(session.id)}
          className={`w-full text-left rounded-xl border px-3 py-3 ${
            selectedId === session.id ? 'border-teal-300 bg-teal-50' : 'border-slate-100 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-teal-700">
                {session.classCode}
                {showDate ? ` · ${session.dateIso}` : ''}
              </div>
              <div className="text-sm font-bold text-slate-800 truncate">{session.className}</div>
              <div className="text-xs text-slate-500 truncate">{session.time} · {session.topic}</div>
            </div>
            <span className="text-[10px] font-bold text-slate-500 shrink-0">{session.status}</span>
          </div>
        </button>
      ))}
    </div>
  );
}

function SessionDetail({
  session,
  onStart,
  onAttendance,
}: {
  session: PlacedSession | null;
  onStart: (session: PlacedSession) => void;
  onAttendance?: () => void;
}) {
  if (!session) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-5 text-xs text-slate-500">
        Select a session to start the class or open attendance.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 sm:p-5 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
              {session.classCode}
            </span>
            <span className="text-[10px] font-bold text-slate-500">{session.status}</span>
            {session.pendingCount > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                {session.pendingCount} to grade
              </span>
            )}
          </div>
          <h3 className="text-sm font-bold text-slate-800">{session.className}</h3>
          <p className="text-xs text-slate-500">{session.topic}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-1">
            <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{session.dateIso} · {session.time}</span>
            <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{session.roomPlatform || 'Room not set'}</span>
            <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" />{session.enrolledStudents} enrolled</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!session.meetingLink}
            onClick={() => onStart(session)}
            className="px-3 py-2 rounded-xl text-xs font-bold bg-teal-700 text-white disabled:bg-slate-100 disabled:text-slate-400 inline-flex items-center gap-1.5"
          >
            <Video className="w-3.5 h-3.5" />
            {session.meetingLink ? (session.status === 'Live Now' ? 'Join class' : 'Start class') : 'No meeting link'}
          </button>
          {onAttendance && (
            <button
              type="button"
              onClick={onAttendance}
              className="px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Attendance
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
