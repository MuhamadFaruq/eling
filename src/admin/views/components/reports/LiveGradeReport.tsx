import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { adminApi } from '../../../services/adminApi';

interface SkillScore {
  skill: string;
  percentage: number;
  isClassFocus: boolean;
}

interface GradeRow {
  studentEmail: string;
  studentName: string;
  studentId: string;
  className: string;
  program: string;
  classSkillFocus: string;
  assignmentAvg: number | null;
  examAvg: number | null;
  overall: number | null;
  skills: SkillScore[];
}

export const LiveGradeReport: React.FC<{
  onNotify?: (message: string) => void;
}> = ({ onNotify }) => {
  const [rows, setRows] = useState<GradeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .getGradeReports()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) setRows(res.data);
        else setError('Grade report is unavailable.');
      })
      .catch(() => setError('Could not load grades from the database.'))
      .finally(() => setLoading(false));
  }, []);

  const download = () => {
    adminApi
      .downloadGradeReportCsv()
      .then(() => onNotify?.('Student grade report downloaded.'))
      .catch(() => onNotify?.('Could not download the grade report.'));
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">Student Grade Report</h3>
          <p className="text-xs text-slate-500">
            Scores and six-skill results from submitted assignments and exams.
          </p>
        </div>
        <button
          type="button"
          onClick={download}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Download CSV
        </button>
      </div>

      {loading && <p className="text-xs text-slate-400">Loading grades...</p>}
      {error && <p className="text-xs text-rose-600">{error}</p>}
      {!loading && !error && rows.length === 0 && (
        <p className="text-xs text-slate-400">No student grades have been recorded yet.</p>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead className="text-[10px] uppercase tracking-wide text-slate-400">
              <tr className="border-b border-slate-100">
                <th className="py-2 pr-3">Student</th>
                <th className="py-2 pr-3">Class</th>
                <th className="py-2 pr-3">Focus</th>
                <th className="py-2 pr-3">Assignment</th>
                <th className="py-2 pr-3">Exam</th>
                <th className="py-2 pr-3">Overall</th>
                <th className="py-2">Skills</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.studentEmail} className="border-b border-slate-50">
                  <td className="py-2.5 pr-3">
                    <p className="font-bold text-slate-800">{row.studentName}</p>
                    <p className="text-[10.5px] text-slate-400">{row.studentEmail}</p>
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">{row.className || '—'}</td>
                  <td className="py-2.5 pr-3 font-semibold text-emerald-700">{row.classSkillFocus || 'Not set'}</td>
                  <td className="py-2.5 pr-3">{row.assignmentAvg ?? '—'}</td>
                  <td className="py-2.5 pr-3">{row.examAvg ?? '—'}</td>
                  <td className="py-2.5 pr-3 font-bold text-slate-800">{row.overall ?? '—'}</td>
                  <td className="py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {row.skills.map((skill) => (
                        <span
                          key={skill.skill}
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                            skill.isClassFocus
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-slate-50 text-slate-500'
                          }`}
                        >
                          {skill.skill.slice(0, 3)} {skill.percentage}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
