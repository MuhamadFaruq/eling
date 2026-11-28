import React from 'react';
import { ArrowRight, MoreVertical, BookOpen } from 'lucide-react';
import { ProgramStatusItem } from '../../models/adminModel';

interface ProgramStatusTableProps {
  programs: ProgramStatusItem[];
  onViewAll?: () => void;
}

export const ProgramStatusTable: React.FC<ProgramStatusTableProps> = ({
  programs,
  onViewAll,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex flex-col justify-between h-full">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-extrabold text-sm text-slate-800 tracking-tight">
            Program Status
          </h3>
          <button
            onClick={onViewAll}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-bold text-[10.5px]">
                <th className="pb-3 font-semibold">Program Name</th>
                <th className="pb-3 font-semibold">Period</th>
                <th className="pb-3 font-semibold">Learners</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold">Progress</th>
                <th className="pb-3 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {programs.map((p) => {
                const isPlanning = p.status === 'Planning';

                return (
                  <tr
                    key={p.id}
                    className="hover:bg-slate-50/70 transition-colors group"
                  >
                    {/* Program Name with Thumbnail Tag */}
                    <td className="py-3 pr-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-lg ${p.badgeBg} flex items-center justify-center text-white text-[9px] font-black shrink-0 shadow-2xs`}
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                        </div>
                        <span className="font-bold text-slate-800 text-xs truncate max-w-[140px] sm:max-w-none">
                          {p.name}
                        </span>
                      </div>
                    </td>

                    {/* Period */}
                    <td className="py-3 text-slate-500 font-medium text-[11px] whitespace-nowrap">
                      {p.period}
                    </td>

                    {/* Learners */}
                    <td className="py-3 text-slate-700 font-bold text-xs">
                      {p.learners}
                    </td>

                    {/* Status */}
                    <td className="py-3 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isPlanning
                            ? 'bg-amber-50 text-amber-700 border border-amber-200/50'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200/50'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>

                    {/* Progress Bar & Value */}
                    <td className="py-3 min-w-[90px]">
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-slate-700">
                          {p.progress}%
                        </span>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-500 ${
                              isPlanning ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${p.progress}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* 3 dots action menu */}
                    <td className="py-3 text-right pl-2">
                      <button
                        type="button"
                        onClick={onViewAll}
                        className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
                        title="Open program list"
                      >
                        <MoreVertical className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
