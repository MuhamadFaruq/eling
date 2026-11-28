import React, { useEffect, useState } from 'react';
import { X, PlusCircle, Monitor, Users, RefreshCw } from 'lucide-react';
import {
  ClassListItem,
  ClassMode,
  RoomPlatformItem,
  ScheduleEventItem,
} from '../../../models/classesModel';
import { NewClassInput } from '../../../controllers/useClassesScheduling';

interface CreateClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (input: NewClassInput) => void;
  programOptions: string[];
  tutorOptions: string[];
  canManageTeachers?: boolean;
}

export const CreateClassModal: React.FC<CreateClassModalProps> = ({
  isOpen,
  onClose,
  onCreate,
  programOptions,
  tutorOptions,
  canManageTeachers = false,
}) => {
  const [className, setClassName] = useState('');
  const [classCode, setClassCode] = useState('GE-C1');
  const [program, setProgram] = useState(
    programOptions.find((p) => p !== 'All Programs') ?? 'General English (USH)'
  );
  const [tutor, setTutor] = useState(
    tutorOptions.find((t) => t !== 'All Tutors') ?? ''
  );
  const [scheduleDate, setScheduleDate] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [startHour, setStartHour] = useState<number>(10);
  const [mode, setMode] = useState<ClassMode>('Online');
  const [roomOrPlatform, setRoomOrPlatform] = useState('Elingway Live Room A');

  useEffect(() => {
    const firstProg = programOptions.find((p) => p !== 'All Programs');
    if (firstProg && (!program || !programOptions.includes(program))) {
      setProgram(firstProg);
    }
  }, [programOptions, program]);

  useEffect(() => {
    const firstTutor = tutorOptions.find((t) => t !== 'All Tutors');
    if (firstTutor && (!tutor || !tutorOptions.includes(tutor))) {
      setTutor(firstTutor);
    }
  }, [tutorOptions, tutor]);

  if (!isOpen) return null;

  const getDayKeyFromDate = (dateStr: string): ScheduleEventItem['dayKey'] => {
    const dt = new Date(`${dateStr}T00:00:00`);
    const dayIdx = dt.getDay(); // 0=Sun..6=Sat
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim() || !scheduleDate) return;
    onCreate({
      className: className.trim(),
      classCode: classCode.trim() || 'CLS-01',
      program,
      tutor: canManageTeachers && tutor ? tutor : 'Pending Superadmin Assignment',
      dayKey: getDayKeyFromDate(scheduleDate),
      scheduleDate,
      startHour,
      mode,
      roomOrPlatform,
    });
    setClassName('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-transparent backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Schedule New Class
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

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Class Title
              </label>
              <input
                type="text"
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="e.g. Speaking Practice Lab"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Code
              </label>
              <input
                type="text"
                value={classCode}
                onChange={(e) => setClassCode(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Program
              </label>
              <select
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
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
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Date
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
                Start Hour
              </label>
              <select
                value={startHour}
                onChange={(e) => setStartHour(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {[8, 9, 10, 11, 12, 13, 14, 15].map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Mode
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
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Room / Virtual Platform
            </label>
            <input
              type="text"
              value={roomOrPlatform}
              onChange={(e) => setRoomOrPlatform(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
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
              Schedule Class
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const BookRoomModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  rooms: RoomPlatformItem[];
  onBook: (roomName: string) => void;
}> = ({ isOpen, onClose, rooms, onBook }) => {
  const [selectedRoom, setSelectedRoom] = useState(
    rooms[0]?.name ?? 'Elingway Live Room A'
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-transparent backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Monitor className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Book Room / Platform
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

        <select
          value={selectedRoom}
          onChange={(e) => setSelectedRoom(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-semibold"
        >
          {rooms.map((r) => (
            <option key={r.id} value={r.name}>
              {r.name} ({r.capacity} cap)
            </option>
          ))}
        </select>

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
            onClick={() => onBook(selectedRoom)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
          >
            Reserve Slot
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-transparent backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-4">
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
  onCreate: (
    className: string,
    program: string,
    tutor: string,
    pattern: string,
    timeRange: string
  ) => void;
}> = ({ isOpen, onClose, programOptions, tutorOptions, onCreate }) => {
  const [className, setClassName] = useState('');
  const [program, setProgram] = useState(
    programOptions.find((p) => p !== 'All Programs') ?? 'General English'
  );
  const [tutor, setTutor] = useState(
    tutorOptions.find((t) => t !== 'All Tutors') ?? 'Alya Rahma'
  );
  const [pattern, setPattern] = useState('Every Monday & Wednesday');
  const [timeRange, setTimeRange] = useState('10:00 – 11:30');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    onCreate(className.trim(), program, tutor, pattern, timeRange);
    setClassName('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-transparent backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3.5">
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
              {programOptions
                .filter((p) => p !== 'All Programs')
                .map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
            </select>

            <select
              value={tutor}
              onChange={(e) => setTutor(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              {tutorOptions
                .filter((t) => t !== 'All Tutors')
                .map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <input
              type="text"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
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

