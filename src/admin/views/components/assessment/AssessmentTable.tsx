import React, { useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Plus,
  MoreVertical,
  FileText,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  Lock,
  Edit3,
  Trash2,
} from 'lucide-react';
import {
  AdminAssessmentItem,
  AssessmentStatus,
  AssessmentType,
} from '../../../models/assessmentModel';
import { AssessmentTypeFilter } from '../../../controllers/useAssessment';

interface AssessmentTableProps {
  assessments: AdminAssessmentItem[];
  typeFilter: AssessmentTypeFilter;
  onTypeFilterChange: (type: AssessmentTypeFilter) => void;
  typeCounts: Record<AssessmentTypeFilter, number>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  programOptions: string[];
  programFilter: string;
  onProgramFilterChange: (program: string) => void;
  sortBy: 'latest' | 'title' | 'score';
  onSortChange: (sort: 'latest' | 'title' | 'score') => void;
  onResetFilters: () => void;
  onOpenCreateAssessment: () => void;
  selectedIds: string[];
  onToggleSelectAll: () => void;
  onToggleSelectRow: (id: string) => void;
  onStatusChange: (id: string, status: AssessmentStatus) => void;
  onDelete: (id: string) => void;
  currentPage: number;
  onPageChange: (page: number) => void;
  perPage: number;
  onPerPageChange: (perPage: number) => void;
}

const typeColorMap: Record<AssessmentType, string> = {
  'Form-focused Task': 'bg-emerald-50 text-emerald-700',
  Quiz: 'bg-indigo-50 text-indigo-700',
  'Individual Assignment': 'bg-purple-50 text-purple-700',
  'Group Assignment': 'bg-rose-50 text-rose-700',
  'Achievement Test': 'bg-amber-50 text-amber-700',
};

export const AssessmentTable: React.FC<AssessmentTableProps> = ({
  assessments,
  typeFilter,
  onTypeFilterChange,
  typeCounts,
  searchQuery,
  onSearchChange,
  programOptions,
  programFilter,
  onProgramFilterChange,
  sortBy,
  onSortChange,
  onResetFilters,
  onOpenCreateAssessment,
  selectedIds,
  onToggleSelectAll,
  onToggleSelectRow,
  onStatusChange,
  onDelete,
  currentPage,
  onPageChange,
  perPage,
  onPerPageChange,
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const pills: { key: AssessmentTypeFilter; label: string }[] = [
    { key: 'All', label: `All (${typeCounts.All})` },
    { key: 'Form-focused Task', label: `Form-focused Task (${typeCounts['Form-focused Task']})` },
    { key: 'Quiz', label: `Quiz (${typeCounts.Quiz})` },
    { key: 'Individual Assignment', label: `Individual Assignment (${typeCounts['Individual Assignment']})` },
    { key: 'Group Assignment', label: `Group Assignment (${typeCounts['Group Assignment']})` },
    { key: 'Achievement Test', label: `Achievement Test (${typeCounts['Achievement Test']})` },
  ];

  const getStatusBadgeClass = (status: AssessmentStatus) => {
    switch (status) {
      case 'Active':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/60';
      case 'Closed':
        return 'bg-slate-100 text-slate-600 border border-slate-200';
      case 'Scheduled':
        return 'bg-blue-50 text-blue-700 border border-blue-200/60';
      case 'Draft':
        return 'bg-amber-50 text-amber-700 border border-amber-200/60';
    }
  };

  const allSelected =
    assessments.length > 0 && selectedIds.length === assessments.length;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
            Assessment List
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage quizzes, assignments, tests, and other assessment activities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 sm:flex-initial min-w-[215px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search assessments, keywords, or tags.."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-slate-700 placeholder:text-slate-400"
            />
          </div>

          {/* Filter Reset */}
          <button
            type="button"
            onClick={onResetFilters}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
            title="Reset all filters"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            <span>Filter</span>
          </button>

          {/* Create Assessment CTA */}
          <button
            type="button"
            onClick={onOpenCreateAssessment}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Create Assessment</span>
          </button>
        </div>
      </div>

      {/* Type Filter Pills & Dropdowns */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {pills.map((pill) => {
            const isActive = typeFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => onTypeFilterChange(pill.key)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-50 text-[#1E7E44] border border-emerald-300'
                    : 'bg-slate-50 text-slate-500 border border-slate-200/70 hover:text-slate-700'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={programFilter}
            onChange={(e) => onProgramFilterChange(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            {programOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              onSortChange(e.target.value as 'latest' | 'title' | 'score')
            }
            className="px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="latest">Sort: Latest</option>
            <option value="title">Sort: Title (A–Z)</option>
            <option value="score">Sort: Highest Avg. Score</option>
          </select>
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
                  aria-label="Select all assessments"
                />
              </th>
              <th className="py-2.5 pr-3 font-bold">Title</th>
              <th className="py-2.5 px-2 font-bold">Type</th>
              <th className="py-2.5 px-2 font-bold">Program</th>
              <th className="py-2.5 px-2 font-bold">Class</th>
              <th className="py-2.5 px-2 font-bold">Due Date</th>
              <th className="py-2.5 px-2 font-bold">Submissions</th>
              <th className="py-2.5 px-2 font-bold">Avg. Score</th>
              <th className="py-2.5 px-2 font-bold">Status</th>
              <th className="py-2.5 pl-2 text-right font-bold">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-50">
            {assessments.length > 0 ? (
              assessments.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                const isMenuOpen = openMenuId === item.id;

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-emerald-50/40' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="py-3 pr-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelectRow(item.id)}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        aria-label={`Select ${item.title}`}
                      />
                    </td>

                    {/* Title + Icon */}
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5 min-w-[180px]">
                        <div
                          className={`w-7 h-7 rounded-lg ${item.iconBg} flex items-center justify-center text-white shrink-0 shadow-2xs`}
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate leading-tight">
                            {item.title}
                          </p>
                          {item.subtitle && (
                            <p className="text-[10.5px] text-slate-400 font-medium truncate mt-0.5">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Type Pill */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                          typeColorMap[item.type]
                        }`}
                      >
                        {item.type}
                      </span>
                    </td>

                    {/* Program */}
                    <td className="py-2.5 px-2 text-[11px] font-medium text-slate-700 whitespace-nowrap">
                      {item.program}
                    </td>

                    {/* Class */}
                    <td className="py-2.5 px-2 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                      {item.classCode}
                    </td>

                    {/* Due Date */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <p className="text-[11px] font-semibold text-slate-700 leading-tight">
                        {item.dueDate}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium">
                        {item.dueTime}
                      </p>
                    </td>

                    {/* Submissions */}
                    <td className="py-2.5 px-2 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                      {item.submissions}
                    </td>

                    {/* Avg Score */}
                    <td className="py-2.5 px-2 text-[11px] font-extrabold text-slate-800 whitespace-nowrap">
                      {item.avgScore}
                    </td>

                    {/* Status */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${getStatusBadgeClass(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>

                    {/* Action Menu */}
                    <td className="py-2.5 pl-2 text-right relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId(isMenuOpen ? null : item.id)
                        }
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        aria-label="Assessment actions"
                      >
                        <MoreVertical className="w-3.5 h-3.5" />
                      </button>

                      {isMenuOpen && (
                        <div
                          onMouseLeave={() => setOpenMenuId(null)}
                          className="absolute right-2 top-9 w-36 bg-white rounded-xl shadow-lg border border-slate-100 py-1.5 z-30 text-left"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(item.id, 'Active');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Set Active</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(item.id, 'Scheduled');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Schedule</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(item.id, 'Draft');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Move to Draft</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(item.id, 'Closed');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Close</span>
                          </button>
                          <div className="my-1 border-t border-slate-100" />
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(item.id);
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={10} className="py-10 text-center text-xs text-slate-500">
                  No assessments match your current search or filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <p className="text-[11px] text-slate-500 font-medium">
          Showing <span className="font-bold text-slate-700">1 &ndash; {assessments.length}</span> of{' '}
          <span className="font-bold text-slate-700">56</span> assessments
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

            {[1, 2, 3, 4, 5, 6].map((page) => (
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

