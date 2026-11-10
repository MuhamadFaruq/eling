import React, { useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Plus,
  MoreVertical,
  Calendar,
  Monitor,
  BookOpen,
  FileText,
  Users,
  Mic,
  BarChart2,
  Megaphone,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  Edit3,
  Archive,
  Trash2,
} from 'lucide-react';
import {
  AnnouncementAudience,
  AnnouncementCategory,
  AnnouncementItem,
  AnnouncementStatus,
} from '../../../models/announcementsModel';

interface AnnouncementsTableProps {
  announcements: AnnouncementItem[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onResetFilters: () => void;
  onOpenCreate: () => void;
  selectedIds: string[];
  onToggleSelectAll: () => void;
  onToggleSelectRow: (id: string) => void;
  onStatusChange: (id: string, status: AnnouncementStatus) => void;
  onDelete: (id: string) => void;
  currentPage: number;
  onPageChange: (page: number) => void;
  perPage: number;
  onPerPageChange: (perPage: number) => void;
}

const audienceBadgeMap: Record<AnnouncementAudience, string> = {
  'All Learners': 'bg-sky-50 text-sky-700',
  'All Tutors': 'bg-purple-50 text-purple-700',
  'All Users': 'bg-rose-50 text-rose-700',
};

const categoryBadgeMap: Record<AnnouncementCategory, string> = {
  Academic: 'bg-sky-50 text-sky-700',
  System: 'bg-amber-50 text-amber-800',
  'Learning Content': 'bg-purple-50 text-purple-700',
  Reminder: 'bg-rose-50 text-rose-700',
  General: 'bg-slate-100 text-slate-600',
  Event: 'bg-amber-50 text-amber-700',
  Survey: 'bg-emerald-50 text-emerald-700',
};

export const AnnouncementsTable: React.FC<AnnouncementsTableProps> = ({
  announcements,
  searchQuery,
  onSearchChange,
  onResetFilters,
  onOpenCreate,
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

  const getIcon = (type: AnnouncementItem['iconType']) => {
    switch (type) {
      case 'calendar':
        return <Calendar className="w-4 h-4" />;
      case 'monitor':
        return <Monitor className="w-4 h-4" />;
      case 'book':
        return <BookOpen className="w-4 h-4" />;
      case 'file':
        return <FileText className="w-4 h-4" />;
      case 'users':
        return <Users className="w-4 h-4" />;
      case 'mic':
        return <Mic className="w-4 h-4" />;
      case 'chart':
        return <BarChart2 className="w-4 h-4" />;
      case 'megaphone':
        return <Megaphone className="w-4 h-4" />;
    }
  };

  const getStatusBadgeClass = (status: AnnouncementStatus) => {
    switch (status) {
      case 'Published':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/60';
      case 'Scheduled':
        return 'bg-blue-50 text-blue-700 border border-blue-200/60';
      case 'Draft':
        return 'bg-amber-50 text-amber-700 border border-amber-200/60';
      case 'Archived':
        return 'bg-slate-100 text-slate-600 border border-slate-200';
    }
  };

  const allSelected =
    announcements.length > 0 && selectedIds.length === announcements.length;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Top Controls Row */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <div className="relative flex-1 sm:flex-initial min-w-[215px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search announcements.."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-slate-700 placeholder:text-slate-400"
          />
        </div>

        <button
          type="button"
          onClick={onResetFilters}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
          title="Reset filters"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
          <span>Filter</span>
        </button>

        <button
          type="button"
          onClick={onOpenCreate}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Create Announcement</span>
        </button>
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
                  aria-label="Select all announcements"
                />
              </th>
              <th className="py-2.5 pr-3 font-bold">Title</th>
              <th className="py-2.5 px-2 font-bold">Audience</th>
              <th className="py-2.5 px-2 font-bold">Type</th>
              <th className="py-2.5 px-2 font-bold">Publish Date</th>
              <th className="py-2.5 px-2 font-bold">Status</th>
              <th className="py-2.5 pl-2 text-right font-bold">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-50">
            {announcements.length > 0 ? (
              announcements.map((item) => {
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

                    {/* Title + Preview */}
                    <td className="py-2.5 pr-3">
                      <div className="flex items-start gap-3 min-w-[230px]">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${item.iconBg}`}
                        >
                          {getIcon(item.iconType)}
                        </div>
                        <div className="min-w-0 max-w-sm">
                          <p className="text-xs font-bold text-slate-800 truncate leading-tight">
                            {item.title}
                          </p>
                          <p className="text-[10.5px] text-slate-500 font-medium line-clamp-2 mt-0.5 leading-snug">
                            {item.preview}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Audience Badges */}
                    <td className="py-2.5 px-2">
                      <div className="flex flex-col items-start gap-1">
                        {item.audiences.map((aud) => (
                          <span
                            key={aud}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${audienceBadgeMap[aud]}`}
                          >
                            {aud}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Category Type Badge */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                          categoryBadgeMap[item.category]
                        }`}
                      >
                        {item.category}
                      </span>
                    </td>

                    {/* Publish Date */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <p className="text-[11px] font-semibold text-slate-700 leading-tight">
                        {item.publishDate}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                        {item.publishTime}
                      </p>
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

                    {/* Actions */}
                    <td className="py-2.5 pl-2 text-right relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId(isMenuOpen ? null : item.id)
                        }
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        aria-label="Announcement actions"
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
                              onStatusChange(item.id, 'Published');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Publish Now</span>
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
                              onStatusChange(item.id, 'Archived');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            <span>Archive</span>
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
                <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                  No announcements found matching your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <p className="text-[11px] text-slate-500 font-medium">
          Showing <span className="font-bold text-slate-700">1 &ndash; {announcements.length}</span> of{' '}
          <span className="font-bold text-slate-700">24</span> announcements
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

            {[1, 2, 3].map((page) => (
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

