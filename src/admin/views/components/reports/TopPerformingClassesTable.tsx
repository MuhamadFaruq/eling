import React from 'react';
import { MoreVertical } from 'lucide-react';
import { TopClassItem } from '../../../models/reportsAnalyticsModel';

interface TopPerformingClassesTableProps {
  classes: TopClassItem[];
  onExportClassReport: (className: string) => void;
}

export const TopPerformingClassesTable: React.FC<
  TopPerformingClassesTableProps
> = ({ classes, onExportClassReport }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3.5">
      <div>
        <h3 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
          Top Performing Classes
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Classes with highest completion rate and average scores.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-bold">
              <th className="py-2.5 pr-2 font-bold w-8">#</th>
              <th className="py-2.5 pr-3 font-bold">Class Name</th>
              <th className="py-2.5 px-2 font-bold">Program</th>
              <th className="py-2.5 px-2 font-bold">Learners</th>
              <th className="py-2.5 px-2 font-bold">Completion Rate</th>
              <th className="py-2.5 px-2 font-bold">Average Score</th>
              <th className="py-2.5 px-2 font-bold">Engagement</th>
              <th className="py-2.5 pl-2 text-right font-bold">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-50">
            {classes.map((row) => (
              <tr
                key={row.id}
                className="hover:bg-slate-50/70 transition-colors"
              >
                <td className="py-3 pr-2 text-xs font-bold text-slate-500">
                  {row.rank}
                </td>
                <td className="py-3 pr-3 text-xs font-extrabold text-slate-800 whitespace-nowrap">
                  {row.className}
                </td>
                <td className="py-3 px-2 text-[11px] font-medium text-slate-600 whitespace-nowrap">
                  {row.program}
                </td>
                <td className="py-3 px-2 text-[11px] font-bold text-slate-700">
                  {row.learners}
                </td>
                <td className="py-3 px-2 min-w-[130px]">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-extrabold text-slate-800 w-7">
                      {row.completionRate}%
                    </span>
                    <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-1.5 rounded-full bg-[#10B981]"
                        style={{ width: `${row.completionRate}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td className="py-3 px-2 text-[11px] font-bold text-slate-800 whitespace-nowrap">
                  {row.avgScore}
                </td>
                <td className="py-3 px-2 min-w-[125px]">
                  <div className="flex items-center gap-2">
                    <div className="w-14 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-1.5 rounded-full bg-[#10B981]"
                        style={{ width: `${row.engagementPercent}%` }}
                      />
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        row.engagementLevel === 'High'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {row.engagementLevel}
                    </span>
                  </div>
                </td>
                <td className="py-3 pl-2 text-right">
                  <button
                    type="button"
                    onClick={() => onExportClassReport(row.className)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                    title="Export class analytics"
                  >
                    <MoreVertical className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

