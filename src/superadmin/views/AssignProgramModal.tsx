import React, { useEffect, useState } from 'react';
import { Trash2, UserPlus, X } from 'lucide-react';
import { superadminApi } from '../services/superadminApi';

interface StudentProgramItem {
  id: string;
  studentEmail: string;
  studentName: string;
  programCode: string;
  programName: string;
  assignedBy: string;
}

const CANONICAL_PROGRAMS = [
  { code: 'SHINE', name: 'SHINE Program' },
  { code: 'GLORY', name: 'GLORY Program' },
  { code: 'TRIUMPH', name: 'TRIUMPH Program' },
  { code: 'EXCLUSIVE', name: 'EXCLUSIVE Program' },
];

export const AssignProgramModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info') => void;
}> = ({ isOpen, onClose, onNotify }) => {
  const [assignments, setAssignments] = useState<StudentProgramItem[]>([]);
  const [studentEmail, setStudentEmail] = useState('rina@student.ush.ac.id');
  const [studentName, setStudentName] = useState('Rina Wijaya');
  const [programCode, setProgramCode] = useState('SHINE');
  const [loading, setLoading] = useState(false);

  const loadAssignments = () => {
    superadminApi
      .getStudentPrograms()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setAssignments(res.data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (isOpen) loadAssignments();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentEmail.trim()) return;
    setLoading(true);
    try {
      const prog = CANONICAL_PROGRAMS.find((p) => p.code === programCode);
      const res = await superadminApi.assignStudentProgram({
        studentEmail: studentEmail.trim(),
        studentName: studentName.trim(),
        programCode,
        programName: prog?.name || `${programCode} Program`,
      });
      if (res?.success) {
        onNotify(`Program ${programCode} successfully assigned to ${studentEmail}.`, 'success');
        loadAssignments();
      }
    } catch {
      onNotify('Failed to assign program.', 'info');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await superadminApi.removeStudentProgram(id);
      setAssignments((prev) => prev.filter((a) => a.id !== id));
      onNotify('Program assignment removed.', 'info');
    } catch {
      onNotify('Failed to remove assignment.', 'info');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-transparent backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">Assign Program to Student</h3>
              <p className="text-[11px] text-slate-500">
                4 Standard Programs: SHINE, GLORY, TRIUMPH, EXCLUSIVE
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <form onSubmit={handleAssign} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Student Email
                </label>
                <input
                  type="email"
                  required
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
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
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Program Track
                </label>
                <select
                  value={programCode}
                  onChange={(e) => setProgramCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  {CANONICAL_PROGRAMS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#10B981] hover:bg-emerald-600 disabled:opacity-50 text-white cursor-pointer"
              >
                {loading ? 'Assigning...' : 'Assign Program'}
              </button>
            </div>
          </form>

          <div className="border-t border-slate-100 pt-3">
            <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-2">
              Active Assignments ({assignments.length})
            </h4>
            {assignments.length === 0 ? (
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
                        onClick={() => handleRemove(a.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Remove assignment"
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
