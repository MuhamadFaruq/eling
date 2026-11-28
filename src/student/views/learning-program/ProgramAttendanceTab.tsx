import React, { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';
import { studentApi } from '../../services/studentApi';

interface AttendanceRecord {
  id: string;
  classCode: string;
  className: string;
  sessionDate: string;
  status: 'Present' | 'Absent' | 'Late' | 'Excused';
  notes: string;
  recordedBy: string;
}

export const ProgramAttendanceTab: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [rate, setRate] = useState(100);
  const [counts, setCounts] = useState({ total: 0, present: 0, late: 0, absent: 0 });
  const [records, setRecords] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    let active = true;
    studentApi
      .getAttendance()
      .then((res) => {
        if (!active || !res?.success || !res.data) return;
        setRate(Number(res.data.rate ?? 100));
        setCounts({
          total: Number(res.data.totalSessions ?? 0),
          present: Number(res.data.presentCount ?? 0),
          late: Number(res.data.lateCount ?? 0),
          absent: Number(res.data.absentCount ?? 0),
        });
        setRecords(Array.isArray(res.data.records) ? res.data.records : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const badgeClass = (status: AttendanceRecord['status']) => {
    switch (status) {
      case 'Present':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Late':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Excused':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-rose-50 text-rose-700 border-rose-200';
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400">Attendance Rate</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-1">{rate}%</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400">Present</p>
          <p className="text-xl font-extrabold text-slate-800 mt-1">{counts.present}</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400">Late</p>
          <p className="text-xl font-extrabold text-amber-600 mt-1">{counts.late}</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-400">Absent</p>
          <p className="text-xl font-extrabold text-rose-600 mt-1">{counts.absent}</p>
        </div>
      </div>

      {/* Attendance Log */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Session Attendance History</h3>
              <p className="text-[11px] text-slate-400">Synced with your teacher&apos;s class check-in</p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-slate-500">{counts.total} sessions</span>
        </div>

        {loading ? (
          <p className="text-xs text-slate-400 py-6 text-center">Loading attendance records...</p>
        ) : records.length === 0 ? (
          <div className="py-8 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200 space-y-1">
            <p className="text-xs font-bold text-slate-600">No session attendance recorded yet</p>
            <p className="text-[11px] text-slate-400">
              Your attendance will appear here once your teacher marks session check-in.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {records.map((r) => (
              <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {r.className} <span className="text-slate-400 font-semibold">({r.classCode})</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Date: {r.sessionDate}
                    {r.recordedBy ? ` • Marked by ${r.recordedBy}` : ''}
                  </p>
                  {r.notes && <p className="text-[11px] text-slate-400 italic mt-0.5">{r.notes}</p>}
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${badgeClass(
                    r.status
                  )}`}
                >
                  {r.status === 'Present' && <CheckCircle2 className="w-3 h-3" />}
                  {r.status === 'Late' && <Clock className="w-3 h-3" />}
                  {r.status === 'Excused' && <AlertCircle className="w-3 h-3" />}
                  {r.status === 'Absent' && <XCircle className="w-3 h-3" />}
                  <span>{r.status}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
