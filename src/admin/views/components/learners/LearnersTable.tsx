import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  RotateCcw,
  MoreVertical,
  CheckCircle2,
  AlertTriangle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { LearnerItem, LearnerStatus } from '../../../models/learnersModel';
import { paginateMeta } from '../../../lib/pagination';
import { TablePagination } from '../TablePagination';

type SortKey = 'name' | 'program' | 'progress' | 'status' | 'lastActive';

interface LearnersTableProps {
  learners: LearnerItem[];
  isLoading?: boolean;
  hideSearch?: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  hasActiveFilters?: boolean;
  onResetFilters: () => void;
  onOpenAssignClass?: () => void;
  onBulkStatusChange?: (ids: string[], status: LearnerStatus) => void;
  onClearSelection?: () => void;
  showCampusBadge?: boolean;
  selectedIds: string[];
  onToggleSelectAll: () => void;
  onToggleSelectRow: (id: string) => void;
  onStatusChange: (id: string, status: LearnerStatus) => void;
  onEditLearner?: (learner: LearnerItem) => void;
  onRequestDelete: (learner: LearnerItem) => void;
  onSelectLearner?: (learner: LearnerItem) => void;
  currentPage: number;
  onPageChange: (page: number) => void;
  perPage: number;
  onPerPageChange: (perPage: number) => void;
}

export const LearnersTable: React.FC<LearnersTableProps> = ({
  learners,
  isLoading = false,
  hideSearch = false,
  searchQuery,
  onSearchChange,
  hasActiveFilters = false,
  onResetFilters,
  onOpenAssignClass,
  onBulkStatusChange,
  onClearSelection,
  showCampusBadge = false,
  selectedIds,
  onToggleSelectAll,
  onToggleSelectRow,
  onStatusChange,
  onEditLearner,
  onRequestDelete,
  onSelectLearner,
  currentPage,
  onPageChange,
  perPage,
  onPerPageChange,
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const openMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const handleOutside = (e: MouseEvent) => {
      if (openMenuRef.current && !openMenuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [openMenuId]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      if (sortDir === 'asc') {
        setSortDir('desc');
      } else {
        setSortKey(null);
        setSortDir('asc');
      }
    } else {
      setSortKey(key);
      setSortDir(key === 'progress' ? 'desc' : 'asc');
    }
    onPageChange(1);
  };

  const sortedLearners = useMemo(() => {
    if (!sortKey) return learners;
    const mult = sortDir === 'asc' ? 1 : -1;
    const statusOrder: Record<LearnerStatus, number> = { Active: 0, 'At Risk': 1, Inactive: 2 };
    return [...learners].sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return a.name.localeCompare(b.name) * mult;
        case 'program':
          return a.program.localeCompare(b.program) * mult;
        case 'progress':
          return (a.progress - b.progress) * mult;
        case 'status':
          return (statusOrder[a.status] - statusOrder[b.status]) * mult;
        case 'lastActive': {
          const aNever = a.lastActive.toLowerCase().includes('never') ? 1 : 0;
          const bNever = b.lastActive.toLowerCase().includes('never') ? 1 : 0;
          if (aNever !== bNever) return (aNever - bNever) * mult;
          return a.lastActive.localeCompare(b.lastActive) * mult;
        }
      }
    });
  }, [learners, sortKey, sortDir]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-500" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-emerald-600" />
    ) : (
      <ArrowDown className="w-3 h-3 text-emerald-600" />
    );
  };

  const { start, end } = paginateMeta(sortedLearners.length, currentPage, perPage);
  const pageRows = sortedLearners.slice(start, end);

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
      {/* Header Controls — single-source controls (Export lives in Quick Actions sidebar) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
            Learner Roster
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isLoading
              ? 'Loading learner roster...'
              : `Showing ${learners.length} learner(s) matching current filters.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hideSearch && (
            <div className="relative flex-1 sm:flex-initial min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search name, email, ID, or class..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-slate-700 placeholder:text-slate-400"
              />
            </div>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-800 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Contextual Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="animate-row-enter flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50/90 border border-amber-200/80 text-xs">
          <div className="flex items-center gap-2 font-bold text-amber-900">
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-amber-500 text-white text-[11px]">
              {selectedIds.length}
            </span>
            <span>learner(s) selected</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {onOpenAssignClass && (
              <button
                type="button"
                onClick={onOpenAssignClass}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Assign to Class</span>
              </button>
            )}
            {onBulkStatusChange && (
              <>
                <button
                  type="button"
                  onClick={() => onBulkStatusChange(selectedIds, 'Active')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mark Active</span>
                </button>
                <button
                  type="button"
                  onClick={() => onBulkStatusChange(selectedIds, 'At Risk')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold cursor-pointer transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Flag At Risk</span>
                </button>
                <button
                  type="button"
                  onClick={() => onBulkStatusChange(selectedIds, 'Inactive')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  <UserX className="w-3.5 h-3.5" />
                  <span>Deactivate</span>
                </button>
              </>
            )}
            {onClearSelection && (
              <button
                type="button"
                onClick={onClearSelection}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-amber-800 hover:bg-amber-100 text-xs font-bold cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      )}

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
              <th className="py-2.5 pr-3 font-bold">
                <button
                  type="button"
                  onClick={() => toggleSort('name')}
                  className="group inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                >
                  <span>Name</span>
                  {renderSortIcon('name')}
                </button>
              </th>
              <th className="py-2.5 px-2 font-bold">Student ID</th>
              <th className="py-2.5 px-2 font-bold">
                <button
                  type="button"
                  onClick={() => toggleSort('program')}
                  className="group inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                >
                  <span>Program</span>
                  {renderSortIcon('program')}
                </button>
              </th>
              <th className="py-2.5 px-2 font-bold">Class &amp; Teacher</th>
              <th className="py-2.5 px-2 font-bold">
                <button
                  type="button"
                  onClick={() => toggleSort('progress')}
                  className="group inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                >
                  <span>Progress</span>
                  {renderSortIcon('progress')}
                </button>
              </th>
              <th className="py-2.5 px-2 font-bold">
                <button
                  type="button"
                  onClick={() => toggleSort('status')}
                  className="group inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                >
                  <span>Status</span>
                  {renderSortIcon('status')}
                </button>
              </th>
              <th className="py-2.5 px-2 font-bold">
                <button
                  type="button"
                  onClick={() => toggleSort('lastActive')}
                  className="group inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                >
                  <span>Last Active</span>
                  {renderSortIcon('lastActive')}
                </button>
              </th>
              <th className="py-2.5 pl-2 text-right font-bold">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-50">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="py-3 pr-2">
                    <div className="w-4 h-4 rounded bg-slate-100" />
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-100 shrink-0" />
                      <div className="space-y-1.5">
                        <div className="h-3 w-28 bg-slate-200/80 rounded" />
                        <div className="h-2.5 w-36 bg-slate-100 rounded" />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2"><div className="h-3 w-20 bg-slate-100 rounded" /></td>
                  <td className="py-3 px-2"><div className="h-3 w-24 bg-slate-100 rounded" /></td>
                  <td className="py-3 px-2"><div className="h-3 w-24 bg-slate-100 rounded" /></td>
                  <td className="py-3 px-2"><div className="h-2 w-20 bg-slate-100 rounded-full" /></td>
                  <td className="py-3 px-2"><div className="h-4 w-14 bg-slate-100 rounded" /></td>
                  <td className="py-3 px-2"><div className="h-3 w-16 bg-slate-100 rounded" /></td>
                  <td className="py-3 pl-2 text-right"><div className="h-4 w-5 bg-slate-100 rounded ml-auto" /></td>
                </tr>
              ))
            ) : learners.length > 0 ? (
              pageRows.map((learner, rowIdx) => {
                const isSelected = selectedIds.includes(learner.id);
                const isMenuOpen = openMenuId === learner.id;
                const openUpward = pageRows.length > 2 && rowIdx >= pageRows.length - 2;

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
                          {showCampusBadge && learner.institutionName && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[9.5px] font-bold">
                              {learner.institutionName}
                            </span>
                          )}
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
                          ? 'Pending Teacher'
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
                      <div
                        ref={isMenuOpen ? openMenuRef : null}
                        className="relative inline-block"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId(isMenuOpen ? null : learner.id)
                          }
                          aria-expanded={isMenuOpen}
                          aria-haspopup="menu"
                          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                          aria-label={`Actions for ${learner.name}`}
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>

                        {isMenuOpen && (
                          <div
                            role="menu"
                            className={`absolute right-0 w-40 bg-white rounded-xl shadow-lg border border-slate-100 py-1.5 z-30 text-left ${
                              openUpward ? 'bottom-full mb-1' : 'top-full mt-1'
                            }`}
                          >
                            {onSelectLearner && (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  onSelectLearner(learner);
                                  setOpenMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                              >
                                <span>View Details</span>
                              </button>
                            )}
                            {onEditLearner && (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  onEditLearner(learner);
                                  setOpenMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit Learner</span>
                              </button>
                            )}
                            <button
                              type="button"
                              role="menuitem"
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
                              role="menuitem"
                              onClick={() => {
                                onStatusChange(learner.id, 'At Risk');
                                setOpenMenuId(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>Flag At Risk</span>
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                onStatusChange(learner.id, 'Inactive');
                                setOpenMenuId(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              <UserX className="w-3.5 h-3.5" />
                              <span>Set Inactive</span>
                            </button>
                            <div className="my-1 border-t border-slate-100" />
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                onRequestDelete(learner);
                                setOpenMenuId(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        )}
                      </div>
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

      <TablePagination
        total={learners.length}
        noun="learners"
        currentPage={currentPage}
        onPageChange={onPageChange}
        perPage={perPage}
        onPerPageChange={onPerPageChange}
      />
    </div>
  );
};

