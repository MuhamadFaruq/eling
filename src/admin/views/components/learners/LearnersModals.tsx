import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  PlusCircle,
  UploadCloud,
  Mail,
  Users,
  BookOpen,
  Calendar,
  Clock,
  Award,
  CheckCircle2,
  AlertTriangle,
  UserX,
  UserCheck,
  IdCard,
} from 'lucide-react';
import { LearnerItem, LearnerStatus } from '../../../models/learnersModel';
import { NewLearnerInput } from '../../../controllers/useLearners';

interface ClassRecordOption {
  name: string;
  program: string;
  tutor: string;
}

interface AddLearnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (input: NewLearnerInput) => void;
  programOptions: string[];
  classOptions: string[];
  classRecords?: ClassRecordOption[];
}

export const AddLearnerModal: React.FC<AddLearnerModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  programOptions,
  classOptions,
  classRecords = [],
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [program, setProgram] = useState(
    programOptions.find((p) => p !== 'All Programs') ?? 'GLORY Program'
  );

  const matchingClasses = useMemo(() => {
    const progLower = String(program || '').toLowerCase();
    const progCode = progLower.split(' ')[0] || progLower;
    if (classRecords.length > 0) {
      return classRecords.filter((c) => {
        const cProg = String(c.program || '').toLowerCase();
        return cProg === progLower || (progCode.length >= 3 && cProg.includes(progCode));
      });
    }
    return classOptions
      .filter((c) => c !== 'All Classes')
      .map((c) => ({ name: c, program: '', tutor: '' }));
  }, [program, classRecords, classOptions]);

  const [classCode, setClassCode] = useState(
    matchingClasses[0]?.name ?? 'Unassigned'
  );
  const [status, setStatus] = useState<LearnerStatus>('Active');

  useEffect(() => {
    if (matchingClasses.length > 0) {
      if (!matchingClasses.some((c) => c.name === classCode)) {
        setClassCode(matchingClasses[0]!.name);
      }
    } else {
      setClassCode('Unassigned');
    }
  }, [matchingClasses, classCode]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onAdd({ name, email, program, classCode, status });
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
              Add New Learner
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Nadia Kusuma"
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
              placeholder="e.g. nadia.k@elingway.id"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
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
                Class
              </label>
              <select
                value={classCode}
                onChange={(e) => setClassCode(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {matchingClasses.length > 0 ? (
                  matchingClasses.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.tutor ? `${c.name} (${c.tutor})` : c.name}
                    </option>
                  ))
                ) : (
                  <option value="Unassigned">Belum ada kelas untuk program ini</option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Initial Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LearnerStatus)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="Active">Active</option>
              <option value="At Risk">At Risk</option>
              <option value="Inactive">Inactive</option>
            </select>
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
              Add Learner
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ImportCsvModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (
    rows: Array<{ name: string; email: string; program: string; classCode: string }>
  ) => Promise<void> | void;
}> = ({ isOpen, onClose, onConfirm }) => {
  const [parsedRows, setParsedRows] = useState<
    Array<{ name: string; email: string; program: string; classCode: string }>
  >([]);
  const [fileName, setFileName] = useState<string>('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setParseError(null);
    if (!file) {
      setFileName('');
      setParsedRows([]);
      return;
    }
    setFileName(file.name);
    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) {
        setParseError('CSV file is empty.');
        setParsedRows([]);
        return;
      }
      const rows: Array<{ name: string; email: string; program: string; classCode: string }> = [];
      for (let i = 0; i < lines.length && rows.length < 500; i++) {
        const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        if (i === 0 && /^(name|nama|learner)/i.test(cols[0] || '')) {
          continue;
        }
        const [name, email, program, classCode] = cols;
        if (name && email && email.includes('@')) {
          rows.push({
            name,
            email,
            program: program || 'General English (USH)',
            classCode: classCode || 'GE-03',
          });
        }
      }
      if (rows.length === 0) {
        setParseError('No valid rows found (expected format: Name,Email,Program,Class).');
      }
      setParsedRows(rows);
    } catch {
      setParseError('Failed to read CSV file.');
      setParsedRows([]);
    }
  };

  const handleConfirm = async () => {
    if (parsedRows.length === 0 || isImporting) return;
    setIsImporting(true);
    try {
      await onConfirm(parsedRows);
      setFileName('');
      setParsedRows([]);
      setParseError(null);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <UploadCloud className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Import Learners (CSV)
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

        <label className="block border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center bg-slate-50/60 hover:border-blue-400 transition-colors cursor-pointer">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="sr-only"
          />
          <UploadCloud className="w-8 h-8 text-blue-500 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-700">
            {fileName || 'Select a CSV file with Name, Email, Program & Class columns'}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {parsedRows.length > 0
              ? `${parsedRows.length} valid learner row(s) ready to import`
              : 'Maximum 500 learners per batch upload'}
          </p>
        </label>

        {parseError && (
          <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {parseError}
          </p>
        )}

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
            disabled={parsedRows.length === 0 || isImporting}
            onClick={handleConfirm}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white cursor-pointer"
          >
            {isImporting ? 'Importing...' : `Import ${parsedRows.length || ''} Learners`}
          </button>
        </div>
      </div>
    </div>
  );
};

export const SendMessageModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  onSend: (subject: string, body: string) => void;
}> = ({ isOpen, onClose, selectedCount, onSend }) => {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    onSend(subject.trim(), body.trim());
    setSubject('');
    setBody('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                Send Message to Learners
              </h3>
              <p className="text-[10.5px] text-slate-400">
                {selectedCount > 0
                  ? `Sending to ${selectedCount} selected learner(s)`
                  : 'Sending announcement to filtered learners'}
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

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Message subject..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          />
          <textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your support message or reminder..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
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
              className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white cursor-pointer"
            >
              Send Message
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AssignClassModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  classOptions: string[];
  selectedCount: number;
  onAssign: (targetClass: string) => void;
}> = ({ isOpen, onClose, classOptions, selectedCount, onAssign }) => {
  const [targetClass, setTargetClass] = useState(
    classOptions.find((c) => c !== 'All Classes') ?? 'GE-A1'
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Assign to Class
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

        <p className="text-xs text-slate-500">
          {selectedCount > 0
            ? `Reassign ${selectedCount} selected learner(s) to:`
            : 'Choose destination class for learner assignment:'}
        </p>

        <select
          value={targetClass}
          onChange={(e) => setTargetClass(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-slate-700"
        >
          {classOptions
            .filter((c) => c !== 'All Classes')
            .map((c) => (
              <option key={c} value={c}>
                {c}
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
            onClick={() => onAssign(targetClass)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
          >
            Confirm Assignment
          </button>
        </div>
      </div>
    </div>
  );
};

export const LearnerDetailModal: React.FC<{
  learner: LearnerItem | null;
  onClose: () => void;
  onStatusChange: (id: string, status: LearnerStatus) => void;
  onSendMessage?: () => void;
}> = ({ learner, onClose, onStatusChange, onSendMessage }) => {
  const [renderedLearner, setRenderedLearner] = useState<LearnerItem | null>(learner);
  const [isVisible, setIsVisible] = useState(false);

  React.useEffect(() => {
    if (learner) {
      setRenderedLearner(learner);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    }
    setIsVisible(false);
    const timer = setTimeout(() => setRenderedLearner(null), 240);
    return () => clearTimeout(timer);
  }, [learner]);

  React.useEffect(() => {
    if (!learner) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [learner, onClose]);

  const activeLearner = learner ?? renderedLearner;
  if (!activeLearner) return null;

  const statusBadge =
    activeLearner.status === 'Active'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : activeLearner.status === 'At Risk'
        ? 'bg-rose-50 text-rose-600 border-rose-200'
        : 'bg-slate-100 text-slate-600 border-slate-200';

  const progressColor =
    activeLearner.progress >= 70
      ? 'bg-[#10B981]'
      : activeLearner.progress >= 40
        ? 'bg-amber-400'
        : 'bg-rose-500';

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
        <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3 bg-slate-50/60">
          <div className="flex items-center gap-3 min-w-0">
            {activeLearner.avatar ? (
              <img
                src={activeLearner.avatar}
                alt={activeLearner.name}
                className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-extrabold shrink-0 ${activeLearner.initialsBg}`}
              >
                {activeLearner.initials}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-extrabold text-slate-800 truncate">
                  {activeLearner.name}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge}`}
                >
                  {activeLearner.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate mt-0.5">{activeLearner.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer shrink-0 transition-colors"
            aria-label="Close student detail"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Identity & Academic Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <IdCard className="w-3.5 h-3.5" />
                <span>Student ID</span>
              </div>
              <p className="font-extrabold text-slate-800">{activeLearner.studentId}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Program</span>
              </div>
              <p className="font-extrabold text-slate-800 truncate">{activeLearner.program}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <Users className="w-3.5 h-3.5" />
                <span>Class</span>
              </div>
              <p className="font-extrabold text-slate-800">{activeLearner.classCode || '-'}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 uppercase">
                <Calendar className="w-3.5 h-3.5" />
                <span>Enrollment Date</span>
              </div>
              <p className="font-extrabold text-slate-800">{activeLearner.enrollmentDate || '-'}</p>
            </div>
          </div>

          {/* Assigned Teacher */}
          {(() => {
            const rawTutor = activeLearner.tutorName || '';
            const isPendingTutor =
              !rawTutor || rawTutor.toLowerCase().includes('pending') || rawTutor.toLowerCase().includes('tba');
            return (
              <div
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                  isPendingTutor
                    ? 'bg-amber-50/70 border-amber-200/80'
                    : 'bg-purple-50/60 border-purple-200/70'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isPendingTutor
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-purple-100 text-purple-700'
                    }`}
                  >
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Assigned Class Teacher
                    </p>
                    <p
                      className={`text-xs font-extrabold truncate mt-0.5 ${
                        isPendingTutor ? 'text-amber-800' : 'text-[#111C4E]'
                      }`}
                    >
                      {isPendingTutor ? 'Pending Superadmin Assignment' : rawTutor}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    isPendingTutor
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-white text-purple-700 border border-purple-200'
                  }`}
                >
                  {isPendingTutor ? 'Pending' : 'By Superadmin'}
                </span>
              </div>
            );
          })()}

          {/* Learning Progress */}
          <div className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-800">Learning Progress</span>
              <span className="font-extrabold text-emerald-700">{activeLearner.progress}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${progressColor}`}
                style={{ width: `${activeLearner.progress}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
              <div className="flex items-center gap-1.5 text-slate-600">
                <Award className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>
                  Units: <strong>{activeLearner.completedUnits}/{activeLearner.totalUnits}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  Engagement: <strong>{activeLearner.engagementScore}%</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{activeLearner.lastActive}</span>
              </div>
            </div>
          </div>

          {/* Quick Status Update */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-slate-500 uppercase">Update Learner Status</p>
            <div className="grid grid-cols-3 gap-2">
              {(['Active', 'At Risk', 'Inactive'] as LearnerStatus[]).map((st) => {
                const isCurrent = activeLearner.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onStatusChange(activeLearner.id, st)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      isCurrent
                        ? st === 'Active'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : st === 'At Risk'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-slate-700 text-white border-slate-700'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {st === 'Active' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {st === 'At Risk' && <AlertTriangle className="w-3.5 h-3.5" />}
                    {st === 'Inactive' && <UserX className="w-3.5 h-3.5" />}
                    <span>{st}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
          {onSendMessage ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSendMessage();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold cursor-pointer transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Send Message</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

