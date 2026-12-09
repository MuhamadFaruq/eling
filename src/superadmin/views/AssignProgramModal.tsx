import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, Trash2, UserPlus, X } from 'lucide-react';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { superadminApi } from '../services/superadminApi';

interface StudentProgramItem {
  id: string;
  studentEmail: string;
  studentName: string;
  programCode: string;
  programName: string;
  assignedBy: string;
}

interface StudentSearchHit {
  id: string;
  name: string;
  email: string;
  role: string;
  institutionName: string;
  institutionShortName: string;
}

const FALLBACK_PROGRAMS = [
  { code: 'SHINE', name: 'SHINE Program' },
  { code: 'GLORY', name: 'GLORY Program' },
  { code: 'TRIUMPH', name: 'TRIUMPH Program' },
  { code: 'EXCLUSIVE', name: 'EXCLUSIVE Program' },
];

export function deriveProgramCode(title: string): string {
  const upper = String(title || '').trim().toUpperCase();
  if (upper.includes('SHINE')) return 'SHINE';
  if (upper.includes('GLORY')) return 'GLORY';
  if (upper.includes('TRIUMPH')) return 'TRIUMPH';
  if (upper.includes('EXCLUSIVE')) return 'EXCLUSIVE';
  return upper.replace(/[^A-Z0-9]/g, '').slice(0, 12) || 'PROGRAM';
}

export const AssignProgramModal: React.FC<{
  isOpen: boolean;
  defaultProgramCode?: string;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ isOpen, defaultProgramCode, onClose, onNotify }) => {
  const { programs } = useSuperadminStore();

  const programChoices = useMemo(() => {
    const map = new Map<string, { code: string; name: string }>();
    for (const p of programs) {
      if (p.status === 'Archived') continue;
      const code = deriveProgramCode(p.title);
      if (!map.has(code)) {
        map.set(code, { code, name: p.title });
      }
    }
    if (map.size === 0) {
      for (const p of FALLBACK_PROGRAMS) map.set(p.code, p);
    }
    return Array.from(map.values());
  }, [programs]);

  const [assignments, setAssignments] = useState<StudentProgramItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [studentQuery, setStudentQuery] = useState('');
  const [searchingStudents, setSearchingStudents] = useState(false);
  const [studentHits, setStudentHits] = useState<StudentSearchHit[]>([]);
  const [studentEmail, setStudentEmail] = useState('');
  const [studentName, setStudentName] = useState('');
  const [programCode, setProgramCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAssignments = () => {
    setLoadingList(true);
    superadminApi
      .getStudentPrograms()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setAssignments(res.data);
        }
      })
      .catch(() => {
        onNotify('Failed to load existing student program assignments.', 'error');
      })
      .finally(() => setLoadingList(false));
  };

  useEffect(() => {
    if (!isOpen) return;
    loadAssignments();
    setStudentQuery('');
    setStudentHits([]);
    setStudentEmail('');
    setStudentName('');
    if (defaultProgramCode && programChoices.some((p) => p.code === defaultProgramCode)) {
      setProgramCode(defaultProgramCode);
    } else if (programChoices.length > 0) {
      setProgramCode(programChoices[0]!.code);
    }
  }, [isOpen, defaultProgramCode, programChoices]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, submitting, onClose]);

  useEffect(() => {
    const q = studentQuery.trim();
    if (!isOpen || q.length < 2) {
      setStudentHits([]);
      setSearchingStudents(false);
      return;
    }
    let active = true;
    setSearchingStudents(true);
    const timer = setTimeout(() => {
      superadminApi
        .searchUsers(q)
        .then((res) => {
          if (!active) return;
          if (res?.success && Array.isArray(res.data)) {
            const learners = (res.data as StudentSearchHit[]).filter(
              (u) => u.role === 'Learner'
            );
            setStudentHits(learners.length > 0 ? learners : (res.data as StudentSearchHit[]).slice(0, 8));
          } else {
            setStudentHits([]);
          }
        })
        .catch(() => {
          if (active) setStudentHits([]);
        })
        .finally(() => {
          if (active) setSearchingStudents(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen, studentQuery]);

  if (!isOpen) return null;

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentEmail.trim() || !programCode || submitting) return;
    setSubmitting(true);
    try {
      const prog = programChoices.find((p) => p.code === programCode);
      const res = await superadminApi.assignStudentProgram({
        studentEmail: studentEmail.trim().toLowerCase(),
        studentName: studentName.trim(),
        programCode,
        programName: prog?.name || `${programCode} Program`,
      });
      if (res?.success) {
        onNotify(`Program ${programCode} assigned to ${studentEmail.trim()}.`, 'success');
        setStudentEmail('');
        setStudentName('');
        setStudentQuery('');
        setStudentHits([]);
        loadAssignments();
      } else {
        onNotify(res?.message || 'Failed to assign program.', 'error');
      }
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Failed to assign program.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await superadminApi.removeStudentProgram(id);
      setAssignments((prev) => prev.filter((a) => a.id !== id));
      onNotify('Program assignment removed.', 'success');
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Failed to remove assignment.', 'error');
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-program-title"
        className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 id="assign-program-title" className="text-sm font-extrabold text-slate-800">
                Assign Program to Student
              </h3>
              <p className="text-[11px] text-slate-500">
                Search any learner across campuses or enter their email directly
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close assign program modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Quick Student Lookup */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-slate-700">
              Quick Student Lookup
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Type student name or email (min. 2 characters)…"
                className="w-full pl-8 pr-8 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
              />
              {searchingStudents && (
                <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
              )}
            </div>
            {studentHits.length > 0 && (
              <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-xs">
                {studentHits.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => {
                      setStudentEmail(hit.email);
                      setStudentName(hit.name);
                      setStudentQuery('');
                      setStudentHits([]);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-emerald-50/60 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{hit.name}</p>
                      <p className="text-[10.5px] text-slate-500 truncate">{hit.email}</p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 shrink-0">
                      {hit.institutionShortName || hit.institutionName}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={(e) => void handleAssign(e)} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Student Email *
                </label>
                <input
                  type="email"
                  required
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="student@campus.ac.id"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Student Name
                </label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Program Track *
                </label>
                <select
                  required
                  value={programCode}
                  onChange={(e) => setProgramCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  {programChoices.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={submitting || !studentEmail.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 disabled:opacity-50 text-white cursor-pointer shrink-0"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? 'Assigning…' : 'Assign Program'}</span>
              </button>
            </div>
          </form>

          <div className="border-t border-slate-100 pt-3">
            <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-2">
              Active Assignments ({assignments.length})
            </h4>
            {loadingList && assignments.length === 0 ? (
              <div className="space-y-1.5 py-2">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-10 rounded-xl bg-slate-100/80 animate-pulse border border-slate-100"
                  />
                ))}
              </div>
            ) : assignments.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">
                No programs have been assigned to students yet.
              </p>
            ) : (
              <ul className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
                {assignments.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between px-3 py-2 text-xs text-slate-700"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{a.studentName}</p>
                      <p className="text-[10.5px] text-slate-500 truncate">{a.studentEmail}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                        {a.programCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleRemove(a.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Remove assignment"
                        aria-label={`Remove ${a.programCode} from ${a.studentEmail}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
