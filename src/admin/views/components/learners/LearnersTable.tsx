import React, { useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Plus,
  Download,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import { LearnerItem, LearnerStatus } from '../../../models/learnersModel';
import { adminApi } from '../../../services/adminApi';

interface LearnersTableProps {
  learners: LearnerItem[];
  totalCountLabel: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onResetFilters: () => void;
  onOpenAddLearner: () => void;
  onExportCsv?: () => void;
  selectedIds: string[];
  onToggleSelectAll: () => void;
  onToggleSelectRow: (id: string) => void;
  onStatusChange: (id: string, status: LearnerStatus) => void;
  onDelete: (id: string) => void;
  onSelectLearner?: (learner: LearnerItem) => void;
  currentPage: number;
  onPageChange: (page: number) => void;
  perPage: number;
  onPerPageChange: (perPage: number) => void;
}

export const LearnersTable: React.FC<LearnersTableProps> = ({
  learners,
  totalCountLabel,
  searchQuery,
  onSearchChange,
  onResetFilters,
  onOpenAddLearner,
  onExportCsv,
  selectedIds,
  onToggleSelectAll,
  onToggleSelectRow,
  onStatusChange,
  onDelete,
  onSelectLearner,
  currentPage,
  onPageChange,
  perPage,
  onPerPageChange,
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const getProgressBarColor = (progress: number) => {
    if (progress >= 70) return 'bg-[#10B981]';
    if (progress >= 40) return 'bg-amber-400';
    return 'bg-rose-500';
  };

  const getStatusBadgeClass = (status: LearnerStatus) => {
    switch (status) {
      case 'Active':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/60';
      case 'At Risk':
        return 'bg-rose-50 text-rose-600 border border-rose-200/60';
      case 'Inactive':
        return 'bg-slate-100 text-slate-600 border border-slate-200';
    }
  };

  const allSelected =
    learners.length > 0 && selectedIds.length === learners.length;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
            Learner List
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            View detailed information about all learners in your programs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 sm:flex-initial min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search learners by name, email, or ID.."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-slate-700 placeholder:text-slate-400"
            />
          </div>

          {/* Filter Reset Button */}
          <button
            type="button"
            onClick={onResetFilters}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            <span>Filter</span>
          </button>

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={() => {
              if (onExportCsv) {
                onExportCsv();
              } else {
                adminApi.downloadLearnersCsv().catch(() => {});
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>

          {/* Add Learner CTA */}
          <button
            type="button"
            onClick={onOpenAddLearner}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add Learner</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-bold">
              <th className="py-2.5 pr-2 w-8">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleSelectAll}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  aria-label="Select all learners"
                />
              </th>
              <th className="py-2.5 pr-3 font-bold">Name</th>
              <th className="py-2.5 px-2 font-bold">Student ID</th>
              <th className="py-2.5 px-2 font-bold">Program</th>
              <th className="py-2.5 px-2 font-bold">Class &amp; Teacher</th>
              <th className="py-2.5 px-2 font-bold">Progress</th>
              <th className="py-2.5 px-2 font-bold">Status</th>
              <th className="py-2.5 px-2 font-bold">Last Active</th>
              <th className="py-2.5 pl-2 text-right font-bold">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-50">
            {learners.length > 0 ? (
              learners.map((learner) => {
                const isSelected = selectedIds.includes(learner.id);
                const isMenuOpen = openMenuId === learner.id;

                return (
                  <tr
                    key={learner.id}
                    onClick={() => onSelectLearner?.(learner)}
                    className={`transition-colors cursor-pointer ${
                      isSelected ? 'bg-emerald-50/40' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="py-3 pr-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelectRow(learner.id)}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        aria-label={`Select ${learner.name}`}
                      />
                    </td>

                    {/* Name & Avatar */}
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5 min-w-[175px]">
                        {learner.avatar ? (
                          <img
                            src={learner.avatar}
                            alt={learner.name}
                            className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-100"
                          />
                        ) : (
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${learner.initialsBg}`}
                          >
                            {learner.initials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate leading-tight">
                            {learner.name}
                          </p>
                          <p className="text-[10.5px] text-slate-400 font-medium truncate mt-0.5">
                            {learner.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Student ID */}
                    <td className="py-2.5 px-2 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                      {learner.studentId}
                    </td>

                    {/* Program */}
                    <td className="py-2.5 px-2 text-[11px] font-medium text-slate-700 whitespace-nowrap">
                      {learner.program}
                    </td>

                    {/* Class & Teacher */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <p className="text-[11px] font-semibold text-slate-700 leading-tight">
                        {learner.classCode}
                      </p>
                      <p className="text-[10px] text-purple-600 font-medium mt-0.5 truncate max-w-[140px]">
                        {!learner.tutorName || learner.tutorName.toLowerCase().includes('pending')
                          ? 'Menunggu Teacher'
                          : learner.tutorName}
                      </p>
                    </td>

                    {/* Progress */}
                    <td className="py-2.5 px-2 min-w-[115px]">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-500 ${getProgressBarColor(
                              learner.progress
                            )}`}
                            style={{ width: `${learner.progress}%` }}
                          />
                        </div>
                        <span className="text-[10.5px] font-bold text-slate-700 w-7 text-right">
                          {learner.progress}%
                        </span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${getStatusBadgeClass(
                          learner.status
                        )}`}
                      >
                        {learner.status}
                      </span>
                    </td>

                    {/* Last Active */}
                    <td className="py-2.5 px-2 text-[11px] text-slate-500 whitespace-nowrap">
                      {learner.lastActive}
                    </td>

                    {/* Action Menu */}
                    <td
                      className="py-2.5 pl-2 text-right relative"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId(isMenuOpen ? null : learner.id)
                        }
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        aria-label="Learner actions"
                      >
                        <MoreVertical className="w-3.5 h-3.5" />
                      </button>

                      {isMenuOpen && (
                        <div
                          onMouseLeave={() => setOpenMenuId(null)}
                          className="absolute right-2 top-9 w-36 bg-white rounded-xl shadow-lg border border-slate-100 py-1.5 z-30 text-left"
                        >
                          {onSelectLearner && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectLearner(learner);
                                setOpenMenuId(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                            >
                              <span>Lihat Detail</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(learner.id, 'Active');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Active</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(learner.id, 'At Risk');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Flag At Risk</span>
                          </button>
                          <div className="my-1 border-t border-slate-100" />
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(learner.id);
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={9} className="py-10 text-center text-xs text-slate-500">
                  No learners match your search or filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <p className="text-[11px] text-slate-500 font-medium">
          Showing <span className="font-bold text-slate-700">1 &ndash; {learners.length}</span> of{' '}
          <span className="font-bold text-slate-700">{totalCountLabel}</span> learners
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              className="w-7 h-7 rounded-lg border border-slate-200/80 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 cursor-pointer"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            {[1, 2, 3, 4, 5].map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                className={`w-7 h-7 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  currentPage === page
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {page}
              </button>
            ))}

            <span className="px-1 text-xs text-slate-400">...</span>

            <button
              type="button"
              onClick={() => onPageChange(43)}
              className={`w-7 h-7 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                currentPage === 43
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              43
            </button>

            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              className="w-7 h-7 rounded-lg border border-slate-200/80 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 cursor-pointer"
              aria-label="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <select
            value={perPage}
            onChange={(e) => onPerPageChange(Number(e.target.value))}
            className="px-2.5 py-1 rounded-lg border border-slate-200/80 bg-white text-[11px] font-semibold text-slate-600 cursor-pointer focus:outline-none"
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>
      </div>
    </div>
  );
};

