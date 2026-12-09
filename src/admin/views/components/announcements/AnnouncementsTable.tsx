import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  RotateCcw,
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
  CheckCircle2,
  Edit3,
  Archive,
  Trash2,
  Eye,
  Pin,
  PinOff,
  Pencil,
  X,
  MessageCircle,
} from 'lucide-react';
import {
  AnnouncementAudience,
  AnnouncementCategory,
  AnnouncementItem,
  AnnouncementStatus,
} from '../../../models/announcementsModel';
import { paginateMeta } from '../../../lib/pagination';
import { TablePagination } from '../TablePagination';

interface AnnouncementsTableProps {
  announcements: AnnouncementItem[];
  isLoading?: boolean;
  isSubmitting?: boolean;
  readOnly?: boolean;
  canCreate?: boolean;
  createLabel?: string;
  canBulkManage?: boolean;
  showCampusBadge?: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onOpenCreate: () => void;
  onPreview: (item: AnnouncementItem) => void;
  onCopyWhatsApp: (item: AnnouncementItem) => void;
  onEdit: (item: AnnouncementItem) => void;
  onTogglePin: (item: AnnouncementItem) => void;
  selectedIds: string[];
  onToggleSelectAll: () => void;
  onToggleSelectRow: (id: string) => void;
  onClearSelection: () => void;
  onBulkStatus: (action: 'publish' | 'archive' | 'draft') => void;
  onBulkDelete: () => void;
  onStatusChange: (id: string, status: AnnouncementStatus) => void;
  onDelete: (item: AnnouncementItem) => void;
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
  isLoading = false,
  isSubmitting = false,
  readOnly = false,
  canCreate = !readOnly,
  createLabel = 'Create Announcement',
  canBulkManage = !readOnly,
  showCampusBadge = false,
  searchQuery,
  onSearchChange,
  hasActiveFilters,
  onResetFilters,
  onOpenCreate,
  onPreview,
  onCopyWhatsApp,
  onEdit,
  onTogglePin,
  selectedIds,
  onToggleSelectAll,
  onToggleSelectRow,
  onClearSelection,
  onBulkStatus,
  onBulkDelete,
  onStatusChange,
  onDelete,
  currentPage,
  onPageChange,
  perPage,
  onPerPageChange,
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const { start, end } = paginateMeta(announcements.length, currentPage, perPage);
  const pageRows = announcements.slice(start, end);

  // Close dropdown menu on outside click or Escape key
  useEffect(() => {
    if (!openMenuId) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);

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
    announcements.length > 0 &&
    announcements.every((a) => selectedIds.includes(a.id));

  const colCount =
    4 +
    (canBulkManage ? 1 : 0) +
    (!readOnly ? 1 : 0) +
    1 +
    1;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Bulk Action Bar */}
      {canBulkManage && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80">
          <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-900">
            <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px]">
              {selectedIds.length}
            </span>
            <span>announcement(s) selected</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onBulkStatus('publish')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Publish</span>
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onBulkStatus('draft')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Draft</span>
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onBulkStatus('archive')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Archive</span>
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onBulkDelete}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
            <button
              type="button"
              onClick={onClearSelection}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-white cursor-pointer"
              aria-label="Clear selection"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Top Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative flex-1 sm:flex-initial min-w-[230px] sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search title, message, class, author..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-slate-700 placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-800 cursor-pointer transition-colors"
              title="Reset all active filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}

          {canCreate && (
            <button
              type="button"
              onClick={onOpenCreate}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{createLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto pb-2">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-bold">
              {canBulkManage && (
                <th className="py-2.5 pr-2 w-8">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={onToggleSelectAll}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    aria-label="Select all announcements"
                  />
                </th>
              )}
              <th className="py-2.5 pr-3 font-bold">Title &amp; Message</th>
              <th className="py-2.5 px-2 font-bold">Audience &amp; Target</th>
              <th className="py-2.5 px-2 font-bold">Category</th>
              <th className="py-2.5 px-2 font-bold">Publish Date</th>
              {!readOnly && <th className="py-2.5 px-2 font-bold">Reads</th>}
              <th className="py-2.5 px-2 font-bold">
                {readOnly ? 'Read State' : 'Status'}
              </th>
              <th className="py-2.5 pl-2 text-right font-bold">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-50">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  {canBulkManage && (
                    <td className="py-3.5 pr-2">
                      <div className="w-4 h-4 rounded bg-slate-100" />
                    </td>
                  )}
                  <td className="py-3.5 pr-3">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 shrink-0" />
                      <div className="space-y-1.5 flex-1">
                        <div className="h-3.5 w-44 bg-slate-200 rounded" />
                        <div className="h-2.5 w-64 bg-slate-100 rounded" />
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-2">
                    <div className="h-5 w-20 bg-slate-100 rounded-full" />
                  </td>
                  <td className="py-3.5 px-2">
                    <div className="h-5 w-16 bg-slate-100 rounded-md" />
                  </td>
                  <td className="py-3.5 px-2">
                    <div className="h-3.5 w-20 bg-slate-100 rounded" />
                  </td>
                  {!readOnly && (
                    <td className="py-3.5 px-2">
                      <div className="h-3.5 w-10 bg-slate-100 rounded" />
                    </td>
                  )}
                  <td className="py-3.5 px-2">
                    <div className="h-5 w-16 bg-slate-100 rounded-md" />
                  </td>
                  <td className="py-3.5 pl-2 text-right">
                    <div className="h-5 w-5 bg-slate-100 rounded ml-auto" />
                  </td>
                </tr>
              ))
            ) : pageRows.length > 0 ? (
              pageRows.map((item, rowIdx) => {
                const isSelected = selectedIds.includes(item.id);
                const isMenuOpen = openMenuId === item.id;
                const openUpward =
                  pageRows.length >= 3 && rowIdx >= pageRows.length - 2;
                const isUnreadTeacher = readOnly && item.isRead === false;

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/40'
                        : isUnreadTeacher
                          ? 'bg-indigo-50/25 hover:bg-indigo-50/40'
                          : 'hover:bg-slate-50/70'
                    }`}
                  >
                    {canBulkManage && (
                      <td className="py-3 pr-2 align-top pt-3.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onToggleSelectRow(item.id)}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          aria-label={`Select ${item.title}`}
                        />
                      </td>
                    )}

                    {/* Title + Preview + Meta (clickable to open Detail Modal) */}
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => onPreview(item)}
                        className="w-full text-left flex items-start gap-3 min-w-[230px] group cursor-pointer"
                      >
                        <div className="relative shrink-0 mt-0.5">
                          <div
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center ${item.iconBg}`}
                          >
                            {getIcon(item.iconType)}
                          </div>
                          {isUnreadTeacher && (
                            <span
                              className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white absolute -top-0.5 -right-0.5"
                              title="Unread"
                            />
                          )}
                        </div>
                        <div className="min-w-0 max-w-sm">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {item.isPinned && (
                              <span
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200/70 text-[9.5px] font-extrabold shrink-0"
                                title="Pinned / Important"
                              >
                                <Pin className="w-2.5 h-2.5" />
                                <span>Pinned</span>
                              </span>
                            )}
                            <p
                              className={`text-xs truncate leading-tight group-hover:text-emerald-700 transition-colors ${
                                isUnreadTeacher
                                  ? 'font-extrabold text-slate-900'
                                  : 'font-bold text-slate-800'
                              }`}
                            >
                              {item.title}
                            </p>
                          </div>
                          <p className="text-[10.5px] text-slate-500 font-medium line-clamp-2 mt-0.5 leading-snug">
                            {item.preview}
                          </p>
                          <div className="flex items-center gap-1.5 flex-wrap mt-1">
                            {showCampusBadge && item.institutionName && (
                              <span className="inline-block px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[9.5px] font-bold">
                                {item.institutionName}
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400 font-medium">
                              By {item.authorName}
                            </span>
                          </div>
                        </div>
                      </button>
                    </td>

                    {/* Audience & Specific Target Badges */}
                    <td className="py-2.5 px-2 align-top pt-3">
                      <div className="flex flex-col items-start gap-1">
                        {item.audiences.map((aud) => (
                          <span
                            key={aud}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                              audienceBadgeMap[aud] || 'bg-sky-50 text-sky-700'
                            }`}
                          >
                            {aud}
                          </span>
                        ))}
                        {(item.targetProgram || item.targetClass) && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100 text-[9.5px] font-bold max-w-[165px] truncate">
                            {[item.targetProgram, item.targetClass]
                              .filter(Boolean)
                              .join(' • ')}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Category Type Badge */}
                    <td className="py-2.5 px-2 whitespace-nowrap align-top pt-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                          categoryBadgeMap[item.category] ||
                          'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.category}
                      </span>
                    </td>

                    {/* Publish Date */}
                    <td className="py-2.5 px-2 whitespace-nowrap align-top pt-3">
                      <p className="text-[11px] font-semibold text-slate-700 leading-tight">
                        {item.publishDate}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                        {item.publishTime}
                      </p>
                    </td>

                    {/* Reads Count (Admin/Superadmin) */}
                    {!readOnly && (
                      <td className="py-2.5 px-2 whitespace-nowrap align-top pt-3">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200/70 text-[10.5px] font-bold text-slate-600"
                          title="Unique users who opened this announcement"
                        >
                          <Eye className="w-3 h-3 text-slate-400" />
                          <span>{item.viewsCount}</span>
                        </span>
                      </td>
                    )}

                    {/* Status / Read State */}
                    <td className="py-2.5 px-2 whitespace-nowrap align-top pt-3">
                      {readOnly ? (
                        item.isRead ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Read</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/60 text-[10px] font-bold">
                            <span>Unread</span>
                          </span>
                        )
                      ) : (
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${getStatusBadgeClass(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-2.5 pl-2 text-right relative align-top pt-2.5">
                      {readOnly ? (
                        <button
                          type="button"
                          onClick={() => onCopyWhatsApp(item)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10.5px] font-bold transition-colors cursor-pointer"
                          title="Copy formatted message for WhatsApp"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WA</span>
                        </button>
                      ) : (
                        <div
                          ref={isMenuOpen ? menuContainerRef : undefined}
                          className="inline-block relative"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId(isMenuOpen ? null : item.id)
                            }
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isMenuOpen
                                ? 'bg-slate-100 text-slate-800'
                                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                            }`}
                            aria-label="Announcement actions"
                            aria-expanded={isMenuOpen}
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>

                          {isMenuOpen && (
                            <div
                              className={`absolute right-0 ${
                                openUpward ? 'bottom-9' : 'top-9'
                              } w-48 bg-white rounded-xl shadow-xl border border-slate-200/80 py-1.5 z-40 text-left`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  onPreview(item);
                                  setOpenMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-slate-400" />
                                <span>View Full Notice</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onCopyWhatsApp(item);
                                  setOpenMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Copy for WhatsApp</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onEdit(item);
                                  setOpenMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit Announcement</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onTogglePin(item);
                                  setOpenMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                              >
                                {item.isPinned ? (
                                  <>
                                    <PinOff className="w-3.5 h-3.5" />
                                    <span>Unpin Notice</span>
                                  </>
                                ) : (
                                  <>
                                    <Pin className="w-3.5 h-3.5" />
                                    <span>Pin as Important</span>
                                  </>
                                )}
                              </button>

                              <div className="my-1 border-t border-slate-100" />

                              {item.status !== 'Published' && (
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
                              )}
                              {item.status !== 'Draft' && (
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
                              )}
                              {item.status !== 'Archived' && (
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
                              )}

                              <div className="my-1 border-t border-slate-100" />
                              <button
                                type="button"
                                onClick={() => {
                                  onDelete(item);
                                  setOpenMenuId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={colCount} className="py-12 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <Megaphone className="w-7 h-7 text-slate-300" />
                    <p className="text-xs font-bold text-slate-600">
                      No announcements found
                    </p>
                    <p className="text-[11px] text-slate-400 max-w-xs">
                      {hasActiveFilters
                        ? 'Try adjusting or clearing your active filters or selected calendar date.'
                        : readOnly
                          ? 'No campus announcements have been published for educators yet.'
                          : 'Create your first announcement to broadcast updates to learners or tutors.'}
                    </p>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={onResetFilters}
                        className="mt-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                      >
                        Reset All Filters
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <TablePagination
        total={announcements.length}
        noun="announcements"
        currentPage={currentPage}
        onPageChange={onPageChange}
        perPage={perPage}
        onPerPageChange={onPerPageChange}
      />
    </div>
  );
};
