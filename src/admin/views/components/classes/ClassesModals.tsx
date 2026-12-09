import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  PlusCircle,
  Monitor,
  Users,
  RefreshCw,
  AlertTriangle,
  Calendar,
  Clock,
  Video,
  ExternalLink,
  Pencil,
  UserCheck,
  BookOpen,
  CheckCircle2,
  PlayCircle,
} from 'lucide-react';
import {
  ClassListItem,
  ClassMode,
  ClassRosterLearner,
  ClassStatus,
  RoomPlatformItem,
  ScheduleEventItem,
} from '../../../models/classesModel';
import { NewClassInput } from '../../../controllers/useClassesScheduling';

interface CreateClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (input: NewClassInput) => void;
  onUpdate?: (id: string, input: NewClassInput) => void;
  editingClass?: ClassListItem | null;
  prefillSlot?: { date: string; startHour: number; room?: string } | null;
  existingClasses?: ClassListItem[];
  learners?: ClassRosterLearner[];
  rooms?: RoomPlatformItem[];
  programOptions: string[];
  tutorOptions: string[];
  startHourOptions?: number[];
  durationOptions?: number[];
  skillOptions?: string[];
  canManageTeachers?: boolean;
}

function decimalHourToHHmm(value: number): string {
  const total = Math.round((Number(value) || 0) * 60);
  const hour = Math.max(0, Math.min(23, Math.floor(total / 60)));
  const minute = Math.max(0, Math.min(59, total % 60));
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function hhmmToDecimalHour(value: string): number {
  const match = String(value || '').match(/^(\d{2}):(\d{2})$/);
  if (!match) return 10;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return 10;
  return hour + minute / 60;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const CreateClassModal: React.FC<CreateClassModalProps> = ({
  isOpen,
  onClose,
  onCreate,
  onUpdate,
  editingClass = null,
  prefillSlot = null,
  existingClasses = [],
  learners = [],
  rooms = [],
  programOptions,
  tutorOptions,
  startHourOptions = [],
  durationOptions = [],
  skillOptions = [],
  canManageTeachers = false,
}) => {
  const isEditMode = Boolean(editingClass);
  const [className, setClassName] = useState('');
  const [classCode, setClassCode] = useState('');
  const [program, setProgram] = useState('');
  const [cohort, setCohort] = useState('');
  const [topic, setTopic] = useState('');
  const [tutor, setTutor] = useState('Pending Superadmin Assignment');
  const [scheduleDate, setScheduleDate] = useState('');
  const [startTime, setStartTime] = useState<string>('10:00');
  const [durationMinutes, setDurationMinutes] = useState<number>(90);
  const [capacity, setCapacity] = useState<string>('');
  const [mode, setMode] = useState<ClassMode>('Online');
  const [roomOrPlatform, setRoomOrPlatform] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [skillFocus, setSkillFocus] = useState('');
  const [notes, setNotes] = useState('');

  const matchedStudentCount = useMemo(() => {
    const cc = classCode.trim().toLowerCase();
    const cn = className.trim().toLowerCase();
    if (!cc && !cn) return 0;
    return learners.filter((l) => {
      const lc = l.classCode.trim().toLowerCase();
      if (!lc) return false;
      return (cc && lc === cc) || (cn && lc === cn);
    }).length;
  }, [learners, classCode, className]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    if (editingClass) {
      setClassName(editingClass.className);
      setClassCode(editingClass.classCode || 'CLS-01');
      setProgram(editingClass.program || programOptions.find((p) => p !== 'All Programs') || 'SHINE Program');
      setCohort(editingClass.cohort || '2025/2026 - Term 1');
      setTopic(editingClass.topic || '');
      setTutor(editingClass.tutorName || 'Pending Superadmin Assignment');
      setScheduleDate(editingClass.scheduleDate || getTodayIso());
      setStartTime(decimalHourToHHmm(editingClass.startHour ?? 10));
      setDurationMinutes(editingClass.durationMinutes ?? 90);
      setCapacity(String(editingClass.capacity ?? Math.max(matchedStudentCount, 1)));
      setMode(editingClass.mode || 'Online');
      setRoomOrPlatform(editingClass.roomOrPlatform || '');
      setMeetingUrl(editingClass.meetingUrl || '');
      setSkillFocus(editingClass.skillFocus || '');
      setNotes(editingClass.notes || '');
    } else {
      setClassName('');
      setClassCode('');
      setProgram('');
      setCohort('');
      setTopic('');
      setTutor('Pending Superadmin Assignment');
      setScheduleDate(prefillSlot?.date || '');
      setStartTime(decimalHourToHHmm(prefillSlot?.startHour ?? 10));
      setDurationMinutes(90);
      setCapacity('');
      setMode('Online');
      setRoomOrPlatform(prefillSlot?.room || '');
      setMeetingUrl('');
      setSkillFocus('Grammar');
      setNotes('');
    }
  }, [isOpen, editingClass, prefillSlot, canManageTeachers]);

  const getDayKeyFromDate = (dateStr: string): ScheduleEventItem['dayKey'] => {
    const dt = new Date(`${dateStr}T00:00:00`);
    const dayIdx = dt.getDay();
    const map: Record<number, ScheduleEventItem['dayKey']> = {
      0: 'Mon',
      1: 'Mon',
      2: 'Tue',
      3: 'Wed',
      4: 'Thu',
      5: 'Fri',
      6: 'Sat',
    };
    return map[dayIdx] ?? 'Mon';
  };

  // Real-time Conflict Detection (Teacher & Room/Platform)
  const conflicts = useMemo(() => {
    if (!isOpen || !scheduleDate) return [];
    const dayKey = getDayKeyFromDate(scheduleDate);
    const newStart = hhmmToDecimalHour(startTime) * 60;
    const newEnd = newStart + durationMinutes;
    const found: string[] = [];

    for (const c of existingClasses) {
      if (editingClass && c.id === editingClass.id) continue;
      if (c.status === 'Completed') continue;

      const sameDay =
        (c.scheduleDate && c.scheduleDate === scheduleDate) ||
        c.dateLabel.toLowerCase().includes(dayKey.toLowerCase());
      if (!sameDay) continue;

      const cStart = Math.round((c.startHour ?? 8) * 60);
      const cEnd = cStart + (c.durationMinutes ?? 90);
      const overlaps = newStart < cEnd && newEnd > cStart;
      if (!overlaps) continue;

      if (
        canManageTeachers &&
        tutor &&
        !tutor.toLowerCase().includes('pending') &&
        c.tutorName.trim().toLowerCase() === tutor.trim().toLowerCase()
      ) {
        found.push(
          `Teacher conflict: ${tutor} is already scheduled for "${c.className}" (${c.timeRange}).`
        );
      }

      if (
        roomOrPlatform.trim() &&
        c.roomOrPlatform.trim().toLowerCase() === roomOrPlatform.trim().toLowerCase()
      ) {
        found.push(
          `Room/Platform conflict: "${roomOrPlatform}" is already booked for "${c.className}" (${c.timeRange}).`
        );
      }
    }
    return found;
  }, [isOpen, scheduleDate, startTime, durationMinutes, tutor, roomOrPlatform, existingClasses, editingClass, canManageTeachers]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim() || !scheduleDate || !program) return;
    const parsedCapacity = Number(capacity);
    const resolvedCapacity =
      parsedCapacity > 0
        ? parsedCapacity
        : matchedStudentCount > 0
          ? matchedStudentCount
          : 20;
    const payload: NewClassInput = {
      className: className.trim(),
      classCode: classCode.trim() || `CLS-${Math.floor(100 + Math.random() * 900)}`,
      program,
      tutor: canManageTeachers && tutor ? tutor : 'Pending Superadmin Assignment',
      dayKey: getDayKeyFromDate(scheduleDate),
      scheduleDate,
      startHour: hhmmToDecimalHour(startTime),
      durationMinutes,
      mode,
      capacity: Math.max(1, resolvedCapacity),
      roomOrPlatform: roomOrPlatform.trim() || 'Elingway Live Room A',
      meetingUrl: mode !== 'Offline' ? meetingUrl.trim() : '',
      skillFocus,
      topic: topic.trim(),
      notes: notes.trim(),
      cohort: cohort.trim(),
    };
    if (isEditMode && editingClass && onUpdate) {
      onUpdate(editingClass.id, payload);
    } else {
      onCreate(payload);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0 bg-slate-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              {isEditMode ? <Pencil className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                {isEditMode ? 'Edit / Reschedule Class' : 'Schedule New Class'}
              </h3>
              <p className="text-[11px] text-slate-500">
                Configure schedule, room/meeting link, capacity, and teacher assignment.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Conflict Detection Alert */}
          {conflicts.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Schedule Conflict Detected ({conflicts.length})</span>
              </div>
              {conflicts.map((msg, idx) => (
                <p key={idx} className="text-[11px] text-amber-700 pl-5">
                  • {msg}
                </p>
              ))}
            </div>
          )}

          {/* Block 1: Identity & Academic */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Class Title *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="e.g. TOEFL ITP Intensive A"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Class Code
              </label>
              <input
                type="text"
                maxLength={32}
                value={classCode}
                onChange={(e) => setClassCode(e.target.value)}
                placeholder="e.g. GE-C1"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Program *
              </label>
              <select
                required
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="">Select program...</option>
                {programOptions
                  .filter((p) => p !== 'All Programs')
                  .map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Class skill focus
              </label>
              <select
                value={skillFocus}
                onChange={(e) => setSkillFocus(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="">Not set</option>
                {skillOptions.map((skill) => (
                  <option key={skill} value={skill}>
                    {skill}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Term / Cohort
              </label>
              <input
                type="text"
                maxLength={60}
                value={cohort}
                onChange={(e) => setCohort(e.target.value)}
                placeholder="e.g. 2025/2026 - Term 1"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>

          {/* Block 2: Schedule & Capacity */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Date *
              </label>
              <input
                type="date"
                required
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Start Time
              </label>
              <div className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 bg-white flex items-center gap-2">
                <select
                  value={startTime.slice(0, 2)}
                  onChange={(e) => setStartTime(`${e.target.value}:${startTime.slice(3, 5)}`)}
                  className="flex-1 bg-transparent focus:outline-none"
                >
                  {startHourOptions.map((h) => (
                    <option key={h} value={String(h).padStart(2, '0')}>
                      {String(h).padStart(2, '0')}
                    </option>
                  ))}
                </select>
                <span className="text-slate-500 font-bold">:</span>
                <select
                  value={startTime.slice(3, 5)}
                  onChange={(e) => setStartTime(`${startTime.slice(0, 2)}:${e.target.value}`)}
                  className="flex-1 bg-transparent focus:outline-none"
                >
                  {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">24-hour format (HH:mm)</p>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Duration
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {durationOptions.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} min
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold text-slate-700">
                  Max Seats
                </label>
                {matchedStudentCount > 0 && Number(capacity) !== matchedStudentCount && (
                  <button
                    type="button"
                    onClick={() => setCapacity(String(matchedStudentCount))}
                    className="text-[10px] font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                  >
                    Sync ({matchedStudentCount})
                  </button>
                )}
              </div>
              <input
                type="number"
                min={1}
                max={200}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder={matchedStudentCount > 0 ? String(matchedStudentCount) : 'e.g. 20'}
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200"
              />
              {matchedStudentCount > 0 && (
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {matchedStudentCount} enrolled
                </p>
              )}
            </div>
          </div>

          {/* Block 3: Delivery Mode, Room & Meeting URL */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Delivery Mode
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as ClassMode)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Online">Online</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Offline">Offline</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Room / Virtual Platform
              </label>
              <input
                type="text"
                maxLength={100}
                list="elingway-rooms-datalist"
                value={roomOrPlatform}
                onChange={(e) => setRoomOrPlatform(e.target.value)}
                placeholder="e.g. Elingway Live Room A or Room 204"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              <datalist id="elingway-rooms-datalist">
                {rooms.map((r) => (
                  <option key={r.id} value={r.name} />
                ))}
              </datalist>
            </div>
          </div>

          {mode !== 'Offline' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Meeting URL (Zoom / Google Meet / Elingway Live)
              </label>
              <input
                type="url"
                maxLength={300}
                value={meetingUrl}
                onChange={(e) => setMeetingUrl(e.target.value)}
                placeholder="https://zoom.us/j/..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          )}

          {/* Block 4: Teacher, Topic & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Teacher / Tutor
              </label>
              {canManageTeachers ? (
                <select
                  value={tutor}
                  onChange={(e) => setTutor(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="Pending Superadmin Assignment">Pending Assignment</option>
                  {tutorOptions
                    .filter((t) => t !== 'All Tutors' && !t.toLowerCase().includes('pending'))
                    .map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                </select>
              ) : (
                <div className="w-full px-3 py-2 text-[11px] rounded-xl border border-purple-200 bg-purple-50/70 text-purple-800 font-bold">
                  Assigned by Superadmin
                </div>
              )}
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Session Topic / Linked Unit
              </label>
              <input
                type="text"
                maxLength={140}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Unit 3: Campus Life & Facilities"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Class Notes <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preparation instructions, required materials, or room notes..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 text-white cursor-pointer"
            >
              {isEditMode ? 'Save Changes' : 'Schedule Class'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ClassDetailModal: React.FC<{
  classItem: ClassListItem | null;
  learners: ClassRosterLearner[];
  tutorOptions: string[];
  canManageTeachers?: boolean;
  onClose: () => void;
  onEdit: (cls: ClassListItem) => void;
  onStatusChange: (id: string, status: ClassStatus) => void;
  onAssignTeacher: (classId: string, tutorName: string) => void;
}> = ({
  classItem,
  learners,
  tutorOptions,
  canManageTeachers = false,
  onClose,
  onEdit,
  onStatusChange,
  onAssignTeacher,
}) => {
  useEffect(() => {
    if (!classItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [classItem, onClose]);

  if (!classItem) return null;

  const isPendingTutor =
    !classItem.tutorName ||
    classItem.tutorName.toLowerCase().includes('pending') ||
    classItem.tutorName.toLowerCase().includes('tba');

  const selectableTutors = tutorOptions.filter(
    (t) => t !== 'All Tutors' && !t.toLowerCase().includes('pending') && !t.toLowerCase().includes('tba')
  );

  // Match strictly by class code or class name (aligned with backend classService.getAllClasses)
  const matchedLearners = learners.filter((l) => {
    const lc = l.classCode.trim().toLowerCase();
    if (!lc) return false;
    const cc = classItem.classCode.trim().toLowerCase();
    const cn = classItem.className.trim().toLowerCase();
    return lc === cc || lc === cn;
  });

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-extrabold">
                {classItem.classCode}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  classItem.status === 'Ongoing'
                    ? 'bg-emerald-50 text-emerald-700'
                    : classItem.status === 'Scheduled'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                {classItem.status}
              </span>
              {classItem.cohort && (
                <span className="text-[10.5px] font-semibold text-slate-400">
                  • {classItem.cohort}
                </span>
              )}
            </div>
            <h3 className="text-base font-extrabold text-slate-800 mt-1 truncate">
              {classItem.className}
            </h3>
            <p className="text-xs text-slate-500">
              {classItem.program}
              {` · Skill focus: ${classItem.skillFocus || 'Not set'}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto text-xs">
          {/* Schedule & Venue Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
                <span>Schedule</span>
              </div>
              <p className="font-extrabold text-slate-800">{classItem.dateLabel}</p>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3" /> {classItem.timeRange}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
                <Monitor className="w-3.5 h-3.5" />
                <span>Venue &amp; Mode</span>
              </div>
              <p className="font-extrabold text-slate-800 truncate">{classItem.roomOrPlatform}</p>
              <p className="text-[11px] text-slate-500">
                {classItem.mode} • {classItem.enrolled} seats
              </p>
            </div>
          </div>

          {/* Meeting Link */}
          {classItem.meetingUrl ? (
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Video className="w-4 h-4 text-blue-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-blue-600">Virtual Classroom Link</p>
                  <p className="text-xs font-semibold text-blue-900 truncate">{classItem.meetingUrl}</p>
                </div>
              </div>
              <a
                href={classItem.meetingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shrink-0"
              >
                <span>Launch</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ) : (
            classItem.mode !== 'Offline' && (
              <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-slate-500">
                  <Video className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-[11px] font-medium">
                    No Zoom / Meeting URL configured for this {classItem.mode.toLowerCase()} class.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(classItem);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 shrink-0 cursor-pointer"
                >
                  Add Link
                </button>
              </div>
            )
          )}

          {/* Topic & Notes */}
          {(classItem.topic || classItem.notes) && (
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-1.5">
              {classItem.topic && (
                <p className="font-bold text-slate-800 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Topic: {classItem.topic}</span>
                </p>
              )}
              {classItem.notes && (
                <p className="text-[11px] text-slate-600 leading-relaxed">{classItem.notes}</p>
              )}
            </div>
          )}

          {/* Assigned Teacher */}
          <div className="p-3.5 rounded-xl border border-purple-200/70 bg-purple-50/50 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-500">Assigned Teacher</p>
                <p className="text-xs font-extrabold text-slate-800">
                  {isPendingTutor ? 'Pending Superadmin Assignment' : classItem.tutorName}
                </p>
              </div>
            </div>
            {canManageTeachers ? (
              <select
                value={isPendingTutor ? '' : classItem.tutorName}
                onChange={(e) => {
                  if (e.target.value) onAssignTeacher(classItem.id, e.target.value);
                }}
                className="px-2.5 py-1.5 rounded-xl border border-purple-200 bg-white text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                <option value="">Assign Teacher...</option>
                {selectableTutors.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-white border border-purple-200 text-purple-700 text-[10px] font-bold">
                By Superadmin
              </span>
            )}
          </div>

          {/* Enrolled Student Roster */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-extrabold uppercase text-slate-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>Enrolled Students ({matchedLearners.length})</span>
              </p>
              <span className="text-[11px] font-semibold text-slate-400">
                Capacity: {classItem.enrolled}
              </span>
            </div>
            {matchedLearners.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No learners assigned to this class yet.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
                {matchedLearners.slice(0, 12).map((st) => (
                  <div key={st.id} className="px-3 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{st.name}</p>
                      <p className="text-[10.5px] text-slate-400 truncate">
                        {st.studentId} • {st.email}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0">
                      {st.progress}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Status Switch */}
          <div className="space-y-1.5">
            <p className="text-[10.5px] font-bold uppercase text-slate-400">Session Status</p>
            <div className="grid grid-cols-3 gap-2">
              {(['Scheduled', 'Ongoing', 'Completed'] as ClassStatus[]).map((st) => {
                const active = classItem.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onStatusChange(classItem.id, st)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      active
                        ? st === 'Ongoing'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : st === 'Scheduled'
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-700 text-white border-slate-700'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {st === 'Ongoing' && <PlayCircle className="w-3.5 h-3.5" />}
                    {st === 'Scheduled' && <Clock className="w-3.5 h-3.5" />}
                    {st === 'Completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>{st}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(classItem);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit / Reschedule</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export const ConfirmDeleteClassModal: React.FC<{
  classItem: ClassListItem | null;
  isDeleting?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ classItem, isDeleting = false, onClose, onConfirm }) => {
  useEffect(() => {
    if (!classItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [classItem, isDeleting, onClose]);

  if (!classItem) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => {
        if (!isDeleting) onClose();
      }}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-800">Cancel &amp; Delete Class</h3>
            <p className="text-xs text-slate-500 mt-1">
              Permanently remove <strong className="text-slate-700">{classItem.className}</strong> (
              {classItem.classCode})? Any enrolled learners ({classItem.enrolledCount}) will be
              detached to <strong>Unassigned</strong>.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            Keep Class
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Delete Class'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const AssignClassTutorModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  classes: ClassListItem[];
  tutorOptions: string[];
  onAssign: (classId: string, tutorName: string) => void;
}> = ({ isOpen, onClose, classes, tutorOptions, onAssign }) => {
  const selectableTutors = tutorOptions.filter(
    (t) => t !== 'All Tutors' && !t.toLowerCase().includes('pending') && !t.toLowerCase().includes('tba')
  );
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? '');
  const [tutor, setTutor] = useState(selectableTutors[0] ?? '');

  useEffect(() => {
    if (!isOpen) return;
    if (classes.length > 0 && !classes.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(classes[0]!.id);
    }
    if (selectableTutors.length > 0 && !selectableTutors.includes(tutor)) {
      setTutor(selectableTutors[0]!);
    }
  }, [isOpen, classes, selectableTutors, selectedClassId, tutor]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Assign Teacher to Class
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Select Class
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-semibold"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.className} ({c.program})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Select Teacher / Tutor
            </label>
            <select
              value={tutor}
              onChange={(e) => setTutor(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-semibold"
            >
              {selectableTutors.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedClassId || !tutor}
            onClick={() => onAssign(selectedClassId, tutor)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white cursor-pointer"
          >
            Assign Teacher
          </button>
        </div>
      </div>
    </div>
  );
};

export const CreateRecurringModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  programOptions: string[];
  tutorOptions: string[];
  canManageTeachers?: boolean;
  onCreate: (
    className: string,
    program: string,
    tutor: string,
    pattern: string,
    timeRange: string
  ) => void;
}> = ({ isOpen, onClose, programOptions, tutorOptions, canManageTeachers = false, onCreate }) => {
  const [className, setClassName] = useState('');
  const [program, setProgram] = useState('');
  const [tutor, setTutor] = useState('');
  const [pattern, setPattern] = useState('');
  const [timeRange, setTimeRange] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    onCreate(
      className.trim(),
      program || (programOptions.find((p) => p !== 'All Programs') ?? 'SHINE Program'),
      canManageTeachers && tutor ? tutor : 'Pending Superadmin Assignment',
      pattern.trim() || 'Every Monday & Wednesday',
      timeRange.trim() || '10:00 – 11:30'
    );
    setClassName('');
    setPattern('');
    setTimeRange('');
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <RefreshCw className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Create Recurring Class
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            maxLength={120}
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="e.g. Academic Writing Clinic"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />

          <div className="grid grid-cols-2 gap-3">
            <select
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="">Select program...</option>
              {programOptions
                .filter((p) => p !== 'All Programs')
                .map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
            </select>

            {canManageTeachers ? (
              <select
                value={tutor}
                onChange={(e) => setTutor(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="">Pending Assignment</option>
                {tutorOptions
                  .filter((t) => t !== 'All Tutors' && !t.toLowerCase().includes('pending'))
                  .map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
              </select>
            ) : (
              <div className="w-full px-3 py-2 text-[11px] rounded-xl border border-purple-200 bg-purple-50/70 text-purple-800 font-bold flex items-center">
                Assigned by Superadmin
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              maxLength={100}
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="e.g. Every Monday & Wednesday"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <input
              type="text"
              maxLength={40}
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              placeholder="e.g. 10:00 – 11:30"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
            >
              Create Rule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

