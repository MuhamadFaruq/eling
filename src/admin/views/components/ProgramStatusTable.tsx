import React from 'react';
import { ArrowRight, BookOpen, ChevronRight } from 'lucide-react';
import { ProgramStatusItem } from '../../models/adminModel';
import { ProgramStatusFilter } from '../../controllers/useAdminDashboard';

interface ProgramStatusTableProps {
  programs: ProgramStatusItem[];
  isLoading?: boolean;
  statusFilter?: ProgramStatusFilter;
  statusCounts?: Record<ProgramStatusFilter, number>;
  onStatusFilterChange?: (filter: ProgramStatusFilter) => void;
  onViewAll?: () => void;
  onSelectProgram?: (program: ProgramStatusItem) => void;
}

function getProgramBadgeBg(badgeBg?: string, index = 0): string {
  const safeMap: Record<string, string> = {
    'bg-emerald-600': 'bg-emerald-600',
    'bg-emerald-500': 'bg-emerald-600',
    'bg-blue-600': 'bg-blue-600',
    'bg-indigo-600': 'bg-indigo-600',
    'bg-amber-600': 'bg-amber-600',
    'bg-teal-600': 'bg-teal-600',
    'bg-purple-600': 'bg-purple-600',
    'bg-slate-700': 'bg-slate-700',
  };
  if (badgeBg && safeMap[badgeBg]) return safeMap[badgeBg];
  const palette = ['bg-emerald-600', 'bg-blue-600', 'bg-teal-600', 'bg-indigo-600'];
  return palette[index % palette.length];
}

export const ProgramStatusTable: React.FC<ProgramStatusTableProps> = ({
  programs,
  isLoading = false,
  statusFilter = 'All',
  statusCounts,
  onStatusFilterChange,
  onViewAll,
  onSelectProgram,
}) => {
  const filterTabs: ProgramStatusFilter[] = ['All', 'Active', 'Planning'];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between h-full">
      <div>
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-extrabold text-sm text-slate-800 tracking-tight">
              Program Status
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Live enrollment, classes, and completion across programs
            </p>
          </div>
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md px-1.5 py-0.5"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Status Filter Pills */}
        {onStatusFilterChange && statusCounts && (
          <div className="flex flex-wrap items-center gap-1.5 mb-3.5">
            {filterTabs.map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onStatusFilterChange(tab)}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                      : 'bg-slate-50 text-slate-500 border border-slate-200/70 hover:text-slate-700'
                  }`}
                >
                  {tab} ({statusCounts[tab]})
                </button>
              );
            })}
          </div>
        )}

        {/* Table */}
        {isLoading && programs.length === 0 ? (
          <div className="space-y-2.5 py-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-12 rounded-xl bg-slate-100/80 animate-pulse border border-slate-100"
              />
            ))}
          </div>
        ) : programs.length === 0 ? (
          <div className="py-10 text-center rounded-xl border border-dashed border-slate-200">
            <p className="text-xs font-semibold text-slate-600">
              No programs recorded for this institution yet.
            </p>
            {onViewAll && (
              <button
                type="button"
                onClick={onViewAll}
                className="mt-2 text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Open Program Catalogue
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 font-bold text-[11px]">
                  <th className="pb-3 pr-3 font-semibold">Program</th>
                  <th className="pb-3 px-2.5 font-semibold text-right whitespace-nowrap">
                    Classes
                  </th>
                  <th className="pb-3 px-2.5 font-semibold text-right whitespace-nowrap">
                    Learners
                  </th>
                  <th className="pb-3 px-2.5 font-semibold text-center whitespace-nowrap">
                    Status
                  </th>
                  <th className="pb-3 px-2.5 font-semibold min-w-[115px] whitespace-nowrap">
                    Progress
                  </th>
                  <th className="pb-3 pl-2 text-right w-8">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80">
                {programs.map((p, idx) => {
                  const isPlanning = p.status === 'Planning';
                  const badgeBg = getProgramBadgeBg(p.badgeBg, idx);

                  return (
                    <tr
                      key={p.id}
                      onClick={() => onSelectProgram?.(p)}
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    >
                      {/* Program Name + Period Subtitle */}
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5 min-w-[180px]">
                          <div
                            className={`w-8 h-8 rounded-lg ${badgeBg} flex items-center justify-center text-white shrink-0 shadow-2xs`}
                          >
                            <BookOpen className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 text-xs truncate">
                              {p.name}
                            </p>
                            <p className="text-[10.5px] text-slate-400 font-medium truncate mt-0.5">
                              {p.period || '2026 Academic Year'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Classes */}
                      <td className="py-3 px-2.5 text-right text-slate-600 font-bold text-xs tabular-nums whitespace-nowrap">
                        {p.classesCount ?? 0}
                      </td>

                      {/* Learners */}
                      <td className="py-3 px-2.5 text-right text-slate-800 font-bold text-xs tabular-nums whitespace-nowrap">
                        {p.learners}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                            isPlanning
                              ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>

                      {/* Progress Bar & Value */}
                      <td className="py-3 px-3 min-w-[125px]">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-1.5 rounded-full transition-all duration-500 ${
                                isPlanning ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(0, p.progress))}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-bold text-slate-700 tabular-nums w-8 text-right">
                            {p.progress}%
                          </span>
                        </div>
                      </td>

                      {/* Row Action */}
                      <td className="py-3 pl-2 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectProgram?.(p);
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 group-hover:text-slate-700 cursor-pointer transition-colors"
                          aria-label={`Open ${p.name}`}
                          title={`Open ${p.name}`}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
