import React, { useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Plus,
  MoreVertical,
  Star,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  Trash2,
  UserX,
} from 'lucide-react';
import {
  ExpertiseTagColor,
  TutorItem,
  TutorStatus,
} from '../../../models/tutorsModel';
import { TutorStatusTab } from '../../../controllers/useTutors';

interface TutorsTableProps {
  tutors: TutorItem[];
  statusTab: TutorStatusTab;
  onStatusTabChange: (tab: TutorStatusTab) => void;
  statusCounts: {
    All: number;
    Active: number;
    'On Leave': number;
    Inactive: number;
  };
  searchQuery: string;
  onSearchChange: (q: string) => void;
  programOptions: string[];
  appliedProgram: string;
  onProgramChange: (program: string) => void;
  sortBy: 'name' | 'rating' | 'classes';
  onSortChange: (sort: 'name' | 'rating' | 'classes') => void;
  onResetFilters: () => void;
  onOpenAddTutor: () => void;
  onStatusChange: (id: string, status: TutorStatus) => void;
  onDelete: (id: string) => void;
  currentPage: number;
  onPageChange: (page: number) => void;
  perPage: number;
  onPerPageChange: (perPage: number) => void;
}

const expertiseColorMap: Record<ExpertiseTagColor, string> = {
  purple: 'bg-purple-50 text-purple-700',
  blue: 'bg-sky-50 text-sky-700',
  pink: 'bg-pink-50 text-pink-700',
  rose: 'bg-rose-50 text-rose-700',
  amber: 'bg-amber-50 text-amber-700',
  cyan: 'bg-cyan-50 text-cyan-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  indigo: 'bg-indigo-50 text-indigo-700',
  orange: 'bg-orange-50 text-orange-700',
};

export const TutorsTable: React.FC<TutorsTableProps> = ({
  tutors,
  statusTab,
  onStatusTabChange,
  statusCounts,
  searchQuery,
  onSearchChange,
  programOptions,
  appliedProgram,
  onProgramChange,
  sortBy,
  onSortChange,
  onResetFilters,
  onOpenAddTutor,
  onStatusChange,
  onDelete,
  currentPage,
  onPageChange,
  perPage,
  onPerPageChange,
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const pills: { key: TutorStatusTab; label: string }[] = [
    { key: 'All', label: `All (${statusCounts.All})` },
    { key: 'Active', label: `Active (${statusCounts.Active})` },
    { key: 'On Leave', label: `On Leave (${statusCounts['On Leave']})` },
    { key: 'Inactive', label: `Inactive (${statusCounts.Inactive})` },
  ];

  const getStatusBadgeClass = (status: TutorStatus) => {
    switch (status) {
      case 'Active':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/60';
      case 'On Leave':
        return 'bg-amber-50 text-amber-700 border border-amber-200/60';
      case 'Inactive':
        return 'bg-slate-100 text-slate-600 border border-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
            Tutor List
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            View and manage information about all tutors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative flex-1 sm:flex-initial min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search tutor by name, email, expertise, or program.."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-slate-700 placeholder:text-slate-400"
            />
          </div>

          {/* Filter Button */}
          <button
            type="button"
            onClick={onResetFilters}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
            title="Reset all filters"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            <span>Filter</span>
          </button>

          {/* Add Tutor CTA */}
          <button
            type="button"
            onClick={onOpenAddTutor}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add Tutor</span>
          </button>
        </div>
      </div>

      {/* Status Pills & Dropdowns */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {pills.map((pill) => {
            const isActive = statusTab === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => onStatusTabChange(pill.key)}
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
            value={appliedProgram}
            onChange={(e) => onProgramChange(e.target.value)}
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
              onSortChange(e.target.value as 'name' | 'rating' | 'classes')
            }
            className="px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="name">Sort: Name A–Z</option>
            <option value="rating">Sort: Highest Rating</option>
            <option value="classes">Sort: Most Classes</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-bold">
              <th className="py-2.5 pr-3 font-bold">Tutor</th>
              <th className="py-2.5 px-2 font-bold">Expertise</th>
              <th className="py-2.5 px-2 font-bold">Programs</th>
              <th className="py-2.5 px-2 font-bold">Classes</th>
              <th className="py-2.5 px-2 font-bold">Rating</th>
              <th className="py-2.5 px-2 font-bold">Status</th>
              <th className="py-2.5 pl-2 text-right font-bold">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-50">
            {tutors.length > 0 ? (
              tutors.map((tutor) => {
                const isMenuOpen = openMenuId === tutor.id;

                return (
                  <tr
                    key={tutor.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    {/* Tutor Avatar + Name + Email */}
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5 min-w-[180px]">
                        {tutor.avatar ? (
                          <img
                            src={tutor.avatar}
                            alt={tutor.name}
                            className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-100"
                          />
                        ) : (
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${tutor.initialsBg}`}
                          >
                            {tutor.initials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate leading-tight">
                            {tutor.name}
                          </p>
                          <p className="text-[10.5px] text-slate-400 font-medium truncate mt-0.5">
                            {tutor.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Expertise Badges */}
                    <td className="py-3 px-2">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-[140px]">
                        {tutor.expertise.map((exp) => (
                          <span
                            key={exp.label}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap ${
                              expertiseColorMap[exp.color]
                            }`}
                          >
                            {exp.label}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Programs Badges */}
                    <td className="py-3 px-2">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-[160px]">
                        {tutor.programs.map((prog) => (
                          <span
                            key={prog}
                            className="px-2 py-0.5 rounded-md bg-slate-100/90 text-slate-700 text-[10px] font-semibold whitespace-nowrap"
                          >
                            {prog}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Classes This Month */}
                    <td className="py-3 px-2 whitespace-nowrap">
                      <div className="leading-tight">
                        <span className="text-xs font-extrabold text-slate-800 block">
                          {tutor.classesThisMonth}
                        </span>
                        <span className="text-[9.5px] text-slate-400 font-medium">
                          this month
                        </span>
                      </div>
                    </td>

                    {/* Rating */}
                    <td className="py-3 px-2 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                        <span className="text-xs font-bold text-slate-800">
                          {tutor.rating.toFixed(1)}
                        </span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${getStatusBadgeClass(
                          tutor.status
                        )}`}
                      >
                        {tutor.status}
                      </span>
                    </td>

                    {/* Action Menu */}
                    <td className="py-3 pl-2 text-right relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId(isMenuOpen ? null : tutor.id)
                        }
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        aria-label="Tutor actions"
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
                              onStatusChange(tutor.id, 'Active');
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
                              onStatusChange(tutor.id, 'On Leave');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Set On Leave</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(tutor.id, 'Inactive');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>Set Inactive</span>
                          </button>
                          <div className="my-1 border-t border-slate-100" />
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(tutor.id);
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
                <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                  No tutors match your current search or filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <p className="text-[11px] text-slate-500 font-medium">
          Showing <span className="font-bold text-slate-700">1 &ndash; {tutors.length}</span> of{' '}
          <span className="font-bold text-slate-700">28</span> tutors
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

            {[1, 2, 3, 4].map((page) => (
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

