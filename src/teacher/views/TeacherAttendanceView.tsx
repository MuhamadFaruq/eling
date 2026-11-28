import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Users,
  Save,
  Search,
} from 'lucide-react';
import { teacherApi } from '../services/teacherApi';
import { TeacherHeroBanner } from './components/TeacherHeroBanner';
import { formatIso } from '../controllers/teacherCalendar';

interface TeacherAttendanceViewProps {
  initialClassCode?: string;
  initialDate?: string;
}

type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

interface StudentRecord {
  studentEmail: string;
  studentName: string;
  status: AttendanceStatus;
  notes: string;
}

interface SavedRecord {
  id: string;
  classCode: string;
  className: string;
  sessionDate: string;
  studentEmail: string;
  studentName: string;
  status: AttendanceStatus;
  notes: string;
  recordedBy: string;
}

export const TeacherAttendanceView: React.FC<TeacherAttendanceViewProps> = ({
  initialClassCode = '',
  initialDate,
}) => {
  const [classes, setClasses] = useState<{ classCode: string; className: string }[]>([]);
  const [selectedClass, setSelectedClass] = useState(initialClassCode);
  const [sessionDate, setSessionDate] = useState(initialDate || formatIso(new Date()));
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3000);
  };

  useEffect(() => {
    if (initialClassCode) setSelectedClass(initialClassCode);
    if (initialDate) setSessionDate(initialDate);
  }, [initialClassCode, initialDate]);

  useEffect(() => {
    teacherApi
      .getClasses()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setClasses(res.data.map((c: any) => ({ classCode: c.classCode, className: c.className })));
          setSelectedClass((current) => current || res.data[0]?.classCode || '');
        }
      })
      .catch(() => {});
  }, []);

  // Load students for selected class & existing attendance
  useEffect(() => {
    if (!selectedClass) return;
    setLoading(true);

    const loadStudents = teacherApi
      .getStudents({ classCode: selectedClass, limit: 100 })
      .then((res) => {
        if (res?.success && Array.isArray(res.data?.rows || res.data)) {
          const rows = res.data?.rows || res.data;
          return rows.map((s: any) => ({
            studentEmail: s.email || s.studentEmail || '',
            studentName: s.name || s.studentName || s.full_name || '',
            status: 'Present' as AttendanceStatus,
            notes: '',
          }));
        }
        return [];
      })
      .catch(() => []);

    const loadExisting = teacherApi
      .getAttendance({ classCode: selectedClass, sessionDate })
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          return res.data as SavedRecord[];
        }
        return [];
      })
      .catch(() => []);

    Promise.all([loadStudents, loadExisting]).then(([studs, existing]) => {
      // Merge existing attendance into student list
      const merged = studs.map((s: StudentRecord) => {
        const found = existing.find((e: SavedRecord) => e.studentEmail === s.studentEmail);
        if (found) {
          return { ...s, status: found.status, notes: found.notes || '' };
        }
        return s;
      });
      setStudents(merged);
      setLoading(false);
    });
  }, [selectedClass, sessionDate]);

  const setStudentStatus = (email: string, status: AttendanceStatus) => {
    setStudents((prev) => prev.map((s) => (s.studentEmail === email ? { ...s, status } : s)));
  };

  const setStudentNotes = (email: string, notes: string) => {
    setStudents((prev) => prev.map((s) => (s.studentEmail === email ? { ...s, notes } : s)));
  };

  const markAllAs = (status: AttendanceStatus) => {
    setStudents((prev) => prev.map((s) => ({ ...s, status })));
  };

  const handleSave = async () => {
    if (!selectedClass || students.length === 0) return;
    setSaving(true);
    try {
      const cls = classes.find((c) => c.classCode === selectedClass);
      await teacherApi.saveAttendance({
        classCode: selectedClass,
        className: cls?.className || selectedClass,
        sessionDate,
        records: students.map((s) => ({
          studentEmail: s.studentEmail,
          studentName: s.studentName,
          status: s.status,
          notes: s.notes || undefined,
        })),
      });
      showToast('Attendance saved successfully.');
    } catch {
      showToast('Failed to save attendance. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const filteredStudents = useMemo(() => {
    if (!searchQuery) return students;
    const q = searchQuery.toLowerCase();
    return students.filter(
      (s) => s.studentName.toLowerCase().includes(q) || s.studentEmail.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const counts = useMemo(() => {
    const c = { present: 0, absent: 0, late: 0, excused: 0 };
    students.forEach((s) => {
      if (s.status === 'Present') c.present++;
      else if (s.status === 'Absent') c.absent++;
      else if (s.status === 'Late') c.late++;
      else c.excused++;
    });
    return c;
  }, [students]);

  const statusBtnClass = (current: AttendanceStatus, target: AttendanceStatus) => {
    const baseClasses = 'px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer border';
    if (current === target) {
      switch (target) {
        case 'Present':
          return `${baseClasses} bg-emerald-600 text-white border-emerald-600`;
        case 'Absent':
          return `${baseClasses} bg-rose-600 text-white border-rose-600`;
        case 'Late':
          return `${baseClasses} bg-amber-500 text-white border-amber-500`;
        case 'Excused':
          return `${baseClasses} bg-blue-600 text-white border-blue-600`;
      }
    }
    return `${baseClasses} bg-white text-slate-500 border-slate-200 hover:bg-slate-50`;
  };

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {toast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 shadow-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <TeacherHeroBanner
        icon={<CalendarCheck className="w-6 h-6 stroke-[2.2]" />}
        badge="Attendance Management"
        title="Session Attendance"
        description="Mark student attendance for each class session. Select a class and date, then set each student's status."
        image="/image/video-classes.png"
        imageAlt="Attendance"
        imageStyle="contain"
      />

      {/* Class & Date Selectors */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-teal-500 min-w-[200px]"
        >
          <option value="" disabled>
            Select Class
          </option>
          {selectedClass && !classes.some((c) => c.classCode === selectedClass) && (
            <option value={selectedClass}>{selectedClass}</option>
          )}
          {classes.map((c) => (
            <option key={c.classCode} value={c.classCode}>
              {c.classCode} — {c.className}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={sessionDate}
          onChange={(e) => setSessionDate(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-teal-500"
        />

        <div className="relative ml-auto">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student..."
            className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500 w-48"
          />
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-100 rounded-2xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase">Present</p>
            <p className="text-lg font-extrabold text-emerald-600">{counts.present}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase">Late</p>
            <p className="text-lg font-extrabold text-amber-600">{counts.late}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center">
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase">Absent</p>
            <p className="text-lg font-extrabold text-rose-600">{counts.absent}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-3 shadow-2xs flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
            <AlertCircle className="w-4 h-4 text-blue-500" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase">Excused</p>
            <p className="text-lg font-extrabold text-blue-600">{counts.excused}</p>
          </div>
        </div>
      </div>

      {/* Student Attendance Table */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400" />
            <span className="text-sm font-bold text-slate-800">Student Roster</span>
            <span className="text-[11px] text-slate-400">({students.length} students)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => markAllAs('Present')}
              className="px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
            >
              All Present
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || students.length === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-slate-400 py-10 text-center">Loading student roster...</p>
        ) : filteredStudents.length === 0 ? (
          <div className="py-10 text-center space-y-1">
            <p className="text-xs font-bold text-slate-600">No students found</p>
            <p className="text-[11px] text-slate-400">
              {students.length === 0
                ? 'No students are enrolled in this class yet.'
                : 'No students match your search query.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {filteredStudents.map((s, idx) => (
              <div key={s.studentEmail || idx} className="px-4 py-3 flex items-center gap-4">
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0">
                  {(s.studentName || '?').charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{s.studentName}</p>
                  <p className="text-[11px] text-slate-400 truncate">{s.studentEmail}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {(['Present', 'Late', 'Absent', 'Excused'] as AttendanceStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStudentStatus(s.studentEmail, st)}
                      className={statusBtnClass(s.status, st)}
                    >
                      {st === 'Present' && <CheckCircle2 className="w-3 h-3 inline mr-0.5" />}
                      {st === 'Late' && <Clock className="w-3 h-3 inline mr-0.5" />}
                      {st === 'Absent' && <XCircle className="w-3 h-3 inline mr-0.5" />}
                      {st === 'Excused' && <AlertCircle className="w-3 h-3 inline mr-0.5" />}
                      {st}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={s.notes}
                  onChange={(e) => setStudentNotes(s.studentEmail, e.target.value)}
                  placeholder="Notes"
                  className="w-32 px-2 py-1 text-[11px] rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500/30 shrink-0"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
