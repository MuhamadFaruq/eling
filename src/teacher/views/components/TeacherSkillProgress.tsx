import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { teacherApi } from '../../services/teacherApi';

interface SkillScore {
  skill: string;
  percentage: number;
  isClassFocus: boolean;
}

interface SkillStudent {
  studentEmail: string;
  studentName: string;
  className: string;
  classSkillFocus: string;
  overall: number | null;
  skills: SkillScore[];
}

export const TeacherSkillProgress: React.FC = () => {
  const [rows, setRows] = useState<SkillStudent[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    teacherApi
      .getSkillProgress()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) setRows(res.data);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-2xs p-4 sm:p-5 space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
          <Sparkles className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">Skill Progress</h3>
          <p className="text-xs text-slate-500">
            Six skills from submitted exams. The highlighted skill is the class learning focus.
          </p>
        </div>
      </div>

      {status === 'loading' && <p className="text-xs text-slate-400">Loading skill results...</p>}
      {status === 'error' && (
        <p className="text-xs text-rose-600">Skill results could not be loaded.</p>
      )}
      {status === 'ready' && rows.length === 0 && (
        <p className="text-xs text-slate-400">No assigned students have skill results yet.</p>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="text-[10px] uppercase tracking-wide text-slate-400">
              <tr className="border-b border-slate-100">
                <th className="py-2 pr-3">Student</th>
                <th className="py-2 pr-3">Class focus</th>
                <th className="py-2">Skills</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.studentEmail} className="border-b border-slate-50">
                  <td className="py-2.5 pr-3">
                    <p className="font-bold text-slate-800">{row.studentName}</p>
                    <p className="text-[10.5px] text-slate-400">{row.className || row.studentEmail}</p>
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-teal-800">{row.classSkillFocus || 'Not set'}</td>
                  <td className="py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {row.skills.map((skill) => (
                        <span
                          key={skill.skill}
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                            skill.isClassFocus
                              ? 'bg-teal-50 text-teal-800'
                              : 'bg-slate-50 text-slate-500'
                          }`}
                        >
                          {skill.skill} {skill.percentage}%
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
