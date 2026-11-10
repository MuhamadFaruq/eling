import React, { useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  MoreVertical,
  FileText,
  Mic,
  HelpCircle,
  Headphones,
  Presentation,
  MessageSquare,
  Trophy,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
} from 'lucide-react';
import {
  ActivityBadgeColor,
  FeedbackRecordItem,
  FeedbackStatus,
} from '../../../models/masterFeedbackModel';
import { FeedbackStatusFilter } from '../../../controllers/useMasterFeedback';

interface MasterFeedbackTableProps {
  records: FeedbackRecordItem[];
  statusFilter: FeedbackStatusFilter;
  onStatusFilterChange: (filter: FeedbackStatusFilter) => void;
  statusCounts: Record<FeedbackStatusFilter, number>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  programOptions: string[];
  programFilter: string;
  onProgramFilterChange: (prog: string) => void;
  sortBy: 'latest' | 'score' | 'learner';
  onSortChange: (sort: 'latest' | 'score' | 'learner') => void;
  onResetFilters: () => void;
  selectedIds: string[];
  onToggleSelectAll: () => void;
  onToggleSelectRow: (id: string) => void;
  onViewRecord: (record: FeedbackRecordItem) => void;
  onStatusChange: (id: string, status: FeedbackStatus) => void;
  onDelete: (id: string) => void;
  currentPage: number;
  onPageChange: (page: number) => void;
  perPage: number;
  onPerPageChange: (perPage: number) => void;
}

const activityBadgeStyleMap: Record<ActivityBadgeColor, string> = {
  blue: 'bg-sky-50 text-sky-700 border border-sky-200/50',
  pink: 'bg-pink-50 text-pink-700 border border-pink-200/50',
  purple: 'bg-purple-50 text-purple-700 border border-purple-200/50',
  amber: 'bg-amber-50 text-amber-800 border border-amber-200/50',
  emerald: 'bg-emerald-50 text-emerald-700 border border-emerald-200/50',
  rose: 'bg-rose-50 text-rose-700 border border-rose-200/50',
};

export const MasterFeedbackTable: React.FC<MasterFeedbackTableProps> = ({
  records,
  statusFilter,
  onStatusFilterChange,
  statusCounts,
  searchQuery,
  onSearchChange,
  programOptions,
  programFilter,
  onProgramFilterChange,
  sortBy,
  onSortChange,
  onResetFilters,
  selectedIds,
  onToggleSelectAll,
  onToggleSelectRow,
  onViewRecord,
  onStatusChange,
  onDelete,
  currentPage,
  onPageChange,
  perPage,
  onPerPageChange,
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const pills: { key: FeedbackStatusFilter; label: string }[] = [
    { key: 'All', label: `All (${statusCounts.All})` },
    { key: 'Pending', label: `Pending (${statusCounts.Pending})` },
    { key: 'Feedback Given', label: `Given (${statusCounts['Feedback Given']})` },
    {
      key: 'Needs Follow Up',
      label: `Needs Follow Up (${statusCounts['Needs Follow Up']})`,
    },
  ];

  const getActivityIcon = (type: FeedbackRecordItem['activityType']) => {
    switch (type) {
      case 'Writing':
        return <FileText className="w-3.5 h-3.5 shrink-0" />;
      case 'Speaking':
        return <Mic className="w-3.5 h-3.5 shrink-0" />;
      case 'Quiz':
        return <HelpCircle className="w-3.5 h-3.5 shrink-0" />;
      case 'Listening':
        return <Headphones className="w-3.5 h-3.5 shrink-0" />;
      case 'Presentation':
        return <Presentation className="w-3.5 h-3.5 shrink-0" />;
      case 'Discussion':
        return <MessageSquare className="w-3.5 h-3.5 shrink-0" />;
      case 'Project':
      case 'Test':
        return <Trophy className="w-3.5 h-3.5 shrink-0" />;
    }
  };

  const getStatusBadgeClass = (status: FeedbackStatus) => {
    switch (status) {
      case 'Feedback Given':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/60';
      case 'Needs Follow Up':
        return 'bg-amber-50 text-amber-700 border border-amber-200/60';
      case 'Pending':
        return 'bg-rose-50 text-rose-600 border border-rose-200/60';
    }
  };

  const allSelected =
    records.length > 0 && selectedIds.length === records.length;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
            Feedback List
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            View and manage feedback for assignments, quizzes, speaking, and other learning activities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 sm:flex-initial min-w-[230px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by learner name, course, or assignment.."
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
        </div>
      </div>

      {/* Filter Pills & Dropdowns */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {pills.map((pill) => {
            const isActive = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => onStatusFilterChange(pill.key)}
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
              onSortChange(e.target.value as 'latest' | 'score' | 'learner')
            }
            className="px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="latest">Sort: Latest First</option>
            <option value="score">Sort: Highest Score</option>
            <option value="learner">Sort: Learner Name (A–Z)</option>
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
                  aria-label="Select all feedback rows"
                />
              </th>
              <th className="py-2.5 pr-3 font-bold">Learner</th>
              <th className="py-2.5 px-2 font-bold">Activity</th>
              <th className="py-2.5 px-2 font-bold">Program / Class</th>
              <th className="py-2.5 px-2 font-bold">Submitted</th>
              <th className="py-2.5 px-2 font-bold">Feedback Status</th>
              <th className="py-2.5 px-2 font-bold">Score</th>
              <th className="py-2.5 pl-2 text-right font-bold">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-50">
            {records.length > 0 ? (
              records.map((item) => {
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
                        aria-label={`Select ${item.learnerName}`}
                      />
                    </td>

                    {/* Learner */}
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5 min-w-[155px]">
                        {item.avatar ? (
                          <img
                            src={item.avatar}
                            alt={item.learnerName}
                            className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-100"
                          />
                        ) : (
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${item.initialsBg}`}
                          >
                            {item.initials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate leading-tight">
                            {item.learnerName}
                          </p>
                          <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                            {item.studentId}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Activity Badge */}
                    <td className="py-2.5 px-2">
                      <div
                        className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xl min-w-[115px] ${
                          activityBadgeStyleMap[item.activityColor]
                        }`}
                      >
                        {getActivityIcon(item.activityType)}
                        <div className="leading-tight">
                          <span className="text-[10.5px] font-extrabold block">
                            {item.activityTitle}
                          </span>
                          {item.activitySubtitle && (
                            <span className="text-[9.5px] font-medium opacity-80 block">
                              {item.activitySubtitle}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Program / Class */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <p className="text-[11px] font-bold text-slate-700 leading-tight">
                        {item.program}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                        {item.classCode}
                      </p>
                    </td>

                    {/* Submitted */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <p className="text-[11px] font-semibold text-slate-700 leading-tight">
                        {item.submittedDate}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                        {item.submittedTime}
                      </p>
                    </td>

                    {/* Feedback Status */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${getStatusBadgeClass(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>

                    {/* Score */}
                    <td className="py-2.5 px-2 text-[11px] font-extrabold text-slate-800 whitespace-nowrap">
                      {item.score}
                    </td>

                    {/* Action: View Button + 3 dots */}
                    <td className="py-2.5 pl-2 text-right relative whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewRecord(item)}
                          className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50/50 hover:bg-blue-100/70 text-blue-600 text-[10.5px] font-bold cursor-pointer transition-colors"
                        >
                          View
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId(isMenuOpen ? null : item.id)
                          }
                          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                          aria-label="Feedback row actions"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {isMenuOpen && (
                        <div
                          onMouseLeave={() => setOpenMenuId(null)}
                          className="absolute right-2 top-10 w-40 bg-white rounded-xl shadow-lg border border-slate-100 py-1.5 z-30 text-left"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(item.id, 'Feedback Given');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Given</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(item.id, 'Needs Follow Up');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                          >
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Needs Follow Up</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(item.id, 'Pending');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Mark Pending</span>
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
                <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
                  No feedback items match your current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <p className="text-[11px] text-slate-500 font-medium">
          Showing <span className="font-bold text-slate-700">1 &ndash; {records.length}</span> of{' '}
          <span className="font-bold text-slate-700">2,486</span> feedback items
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
              onClick={() => onPageChange(311)}
              className={`w-7 h-7 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                currentPage === 311
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              311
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

