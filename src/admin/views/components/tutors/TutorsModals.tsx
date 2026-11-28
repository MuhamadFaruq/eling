import React, { useMemo, useState } from 'react';
import {
  X,
  PlusCircle,
  Megaphone,
  Users,
  Calendar,
  AlertTriangle,
  BookOpen,
  Clock,
  Monitor,
  CheckCircle2,
} from 'lucide-react';
import { TutorItem, TutorStatus } from '../../../models/tutorsModel';
import { NewTutorInput } from '../../../controllers/useTutors';

interface AddTutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (input: NewTutorInput) => void;
  programOptions: string[];
}

export const AddTutorModal: React.FC<AddTutorModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  programOptions,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [expertisePrimary, setExpertisePrimary] = useState('Speaking');
  const [expertiseSecondary, setExpertiseSecondary] = useState('IELTS');
  const [program, setProgram] = useState(
    programOptions.find((p) => p !== 'All Programs') ?? 'General English'
  );
  const [status, setStatus] = useState<TutorStatus>('Active');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onAdd({
      name,
      email,
      expertisePrimary,
      expertiseSecondary,
      program,
      status,
    });
    setName('');
    setEmail('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Add New Tutor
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
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Full Name &amp; Title
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Raka Mahendra, M.A."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. raka.m@elingway.id"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Primary Expertise
              </label>
              <select
                value={expertisePrimary}
                onChange={(e) => setExpertisePrimary(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Speaking">Speaking</option>
                <option value="Writing">Writing</option>
                <option value="Listening">Listening</option>
                <option value="Grammar">Grammar</option>
                <option value="TOEFL ITP">TOEFL ITP</option>
                <option value="Business English">Business English</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Secondary Expertise
              </label>
              <select
                value={expertiseSecondary}
                onChange={(e) => setExpertiseSecondary(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="IELTS">IELTS</option>
                <option value="Academic English">Academic English</option>
                <option value="Conversation">Conversation</option>
                <option value="Test Preparation">Test Preparation</option>
                <option value="Pronunciation">Pronunciation</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Assigned Program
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
                Initial Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TutorStatus)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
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
              Add Tutor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const SendAnnouncementModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSend: (title: string, message: string) => void;
}> = ({ isOpen, onClose, onSend }) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSend(title.trim(), message.trim());
    setTitle('');
    setMessage('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Send Announcement to Tutors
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
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement title..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Details for all active tutors..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              Broadcast
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export interface AssignableClassItem {
  id: string;
  name: string;
  program: string;
  tutor: string;
  scheduleDay?: string;
  scheduleTime?: string;
  mode?: string;
  enrolled?: number;
  capacity?: number;
  status?: string;
}

export const AssignTutorClassModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  tutors: TutorItem[];
  classes: AssignableClassItem[];
  onAssign: (tutorId: string, classId: string, note?: string) => void;
}> = ({ isOpen, onClose, tutors, classes, onAssign }) => {
  const [rendered, setRendered] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const [programFilter, setProgramFilter] = useState('All');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedTutorId, setSelectedTutorId] = useState('');
  const [note, setNote] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setRendered(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    }
    setIsVisible(false);
    const timer = setTimeout(() => setRendered(false), 240);
    return () => clearTimeout(timer);
  }, [isOpen]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const programOptions = useMemo(() => {
    const progs = Array.from(new Set(classes.map((c) => c.program).filter(Boolean)));
    return ['All', ...progs];
  }, [classes]);

  const filteredClasses = useMemo(() => {
    const list =
      programFilter === 'All'
        ? classes
        : classes.filter((c) => c.program === programFilter);
    return [...list].sort((a, b) => {
      const aPend = !a.tutor || a.tutor.toLowerCase().includes('pending') ? 0 : 1;
      const bPend = !b.tutor || b.tutor.toLowerCase().includes('pending') ? 0 : 1;
      return aPend - bPend;
    });
  }, [classes, programFilter]);

  React.useEffect(() => {
    if (!isOpen) return;
    if (filteredClasses.length > 0 && !filteredClasses.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(filteredClasses[0]!.id);
    }
    if (tutors.length > 0 && !tutors.some((t) => t.id === selectedTutorId)) {
      const firstActive = tutors.find((t) => t.status === 'Active') || tutors[0];
      if (firstActive) setSelectedTutorId(firstActive.id);
    }
  }, [isOpen, filteredClasses, tutors, selectedClassId, selectedTutorId]);

  if (!rendered) return null;

  const selectedClass = filteredClasses.find((c) => c.id === selectedClassId) ?? null;
  const selectedTutor = tutors.find((t) => t.id === selectedTutorId) ?? null;

  const isClassPending =
    !selectedClass?.tutor || selectedClass.tutor.toLowerCase().includes('pending');
  const isSameTutor =
    Boolean(selectedClass && selectedTutor) &&
    selectedClass!.tutor.trim().toLowerCase() === selectedTutor!.name.trim().toLowerCase();
  const isReplacingOther = Boolean(selectedClass && selectedTutor && !isClassPending && !isSameTutor);
  const isTutorUnavailable = Boolean(selectedTutor && selectedTutor.status !== 'Active');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTutorId || !selectedClassId || isSameTutor) return;
    onAssign(selectedTutorId, selectedClassId, note.trim() || undefined);
    setNote('');
  };

  return (
    <div
      className={`fixed inset-0 z-50 bg-transparent flex items-center justify-center p-4 transition-all duration-300 ease-out ${
        isVisible ? 'backdrop-blur-md opacity-100' : 'backdrop-blur-none opacity-0 pointer-events-none'
      }`}
      onClick={onClose}
    >
      <div
        style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
        className={`bg-white rounded-2xl border border-slate-200/90 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.18)] w-full max-w-lg overflow-hidden transition-all duration-300 ${
          isVisible
            ? 'opacity-100 scale-100 translate-y-0'
            : 'opacity-0 scale-95 translate-y-3'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Assign Teacher to Class
              </h3>
              <p className="text-[11px] text-slate-500">
                Assign a Teacher to lead a scheduled class.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* 1. Filter Program & 2. Select Class */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Filter Program
              </label>
              <select
                value={programFilter}
                onChange={(e) => setProgramFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-purple-500"
              >
                {programOptions.map((prog) => (
                  <option key={prog} value={prog}>
                    {prog === 'All' ? 'All Programs' : prog}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Select Class
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-purple-500"
              >
                {filteredClasses.length === 0 ? (
                  <option value="">No classes in this program</option>
                ) : (
                  filteredClasses.map((c) => {
                    const pending = !c.tutor || c.tutor.toLowerCase().includes('pending');
                    return (
                      <option key={c.id} value={c.id}>
                        {pending ? '⚠️ [Pending Teacher] ' : ''}
                        {c.name}
                      </option>
                    );
                  })
                )}
              </select>
            </div>
          </div>

          {/* Class Summary Card */}
          {selectedClass && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                  {selectedClass.program}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isClassPending
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {isClassPending ? 'Pending Teacher' : `Teacher: ${selectedClass.tutor}`}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {selectedClass.scheduleDay || '-'}, {selectedClass.scheduleTime || '-'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Monitor className="w-3 h-3" />
                  {selectedClass.mode || 'Online'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {selectedClass.enrolled ?? 0}/{selectedClass.capacity ?? 20} Students
                </span>
              </div>
            </div>
          )}

          {/* 3. Select Teacher */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-700">
              Select Teacher / Tutor
            </label>
            <select
              value={selectedTutorId}
              onChange={(e) => setSelectedTutorId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-purple-500"
            >
              {tutors.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.status}) — {t.classesThisMonth} classes
                </option>
              ))}
            </select>

            {/* Tutor Summary Card */}
            {selectedTutor && (
              <div className="p-3 rounded-xl bg-white border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400 font-semibold">Expertise:</span>
                  {selectedTutor.expertise.map((ex) => (
                    <span
                      key={ex.label}
                      className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-bold"
                    >
                      {ex.label}
                    </span>
                  ))}
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full font-bold ${
                    selectedTutor.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {selectedTutor.status} • {selectedTutor.classesThisMonth} classes
                </span>
              </div>
            )}
          </div>

          {/* Warnings / Context Banners */}
          {isTutorUnavailable && selectedTutor && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-[11px] text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>{selectedTutor.name}</strong> is currently marked as{' '}
                <strong>{selectedTutor.status}</strong>. Please confirm availability before assigning.
              </span>
            </div>
          )}

          {isReplacingOther && selectedClass && selectedTutor && (
            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-start gap-2 text-[11px] text-indigo-800">
              <AlertTriangle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <span>
                This class is currently led by <strong>{selectedClass.tutor}</strong>. Saving will reassign the class to <strong>{selectedTutor.name}</strong>.
              </span>
            </div>
          )}

          {isSameTutor && selectedTutor && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-[11px] text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>{selectedTutor.name}</strong> is already assigned to this class.
              </span>
            </div>
          )}

          {/* 4. Assignment Note (Optional) */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Assignment Note <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Effective next week / focus on Mid-Term preparation"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedTutorId || !selectedClassId || isSameTutor}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              {isReplacingOther ? 'Replace Teacher' : 'Save Assignment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ManageAvailabilityModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  tutors: TutorItem[];
}> = ({ isOpen, onClose, tutors }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Tutor Weekly Availability
              </h3>
              <p className="text-[10.5px] text-slate-400">
                Read-only list from stored tutor records. Editing is not installed.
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

        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
          {tutors.map((t) => (
            <div
              key={t.id}
              className="py-2.5 flex items-center justify-between text-xs"
            >
              <span className="font-bold text-slate-800">{t.name}</span>
              <span className="text-[11px] font-medium text-slate-500">
                {t.availability}
              </span>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

