import React, { useState } from 'react';
import {
  ArrowRight,
  MoreVertical,
  CheckCircle2,
  Clock,
  PlayCircle,
  Trash2,
  Eye,
  Pencil,
  Video,
} from 'lucide-react';
import { ClassListItem, ClassStatus } from '../../../models/classesModel';

interface ClassListTableProps {
  items: ClassListItem[];
  titleSuffix?: string;
  showViewAll?: boolean;
  onViewAll?: () => void;
  onSelectClass?: (cls: ClassListItem) => void;
  onEditClass?: (cls: ClassListItem) => void;
  onStatusChange: (id: string, status: ClassStatus) => void;
  onDelete: (id: string) => void;
}

export const ClassListTable: React.FC<ClassListTableProps> = ({
  items,
  titleSuffix = '(This Week)',
  showViewAll = true,
  onViewAll,
  onSelectClass,
  onEditClass,
  onStatusChange,
  onDelete,
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const getStatusBadgeClass = (status: ClassStatus) => {
    switch (status) {
      case 'Ongoing':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/60';
      case 'Scheduled':
        return 'bg-blue-50 text-blue-700 border border-blue-200/60';
      case 'Completed':
        return 'bg-slate-100 text-slate-600 border border-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-1.5">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Class List
          </h3>
          {titleSuffix && (
            <span className="text-xs font-medium text-slate-400">
              {titleSuffix}
            </span>
          )}
        </div>

        {showViewAll && onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-bold">
              <th className="py-2.5 pr-3 font-bold">Date &amp; Time</th>
              <th className="py-2.5 px-2 font-bold">Class Name</th>
              <th className="py-2.5 px-2 font-bold">Program</th>
              <th className="py-2.5 px-2 font-bold">Tutor</th>
              <th className="py-2.5 px-2 font-bold">Mode</th>
              <th className="py-2.5 px-2 font-bold">Meeting</th>
              <th className="py-2.5 px-2 font-bold">Enrolled</th>
              <th className="py-2.5 px-2 font-bold">Status</th>
              <th className="py-2.5 pl-2 text-right font-bold">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-50">
            {items.length > 0 ? (
              items.map((row) => {
                const isMenuOpen = openMenuId === row.id;

                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelectClass?.(row)}
                    className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    {/* Date & Time */}
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <p className="text-[11px] font-bold text-slate-800 leading-tight">
                        {row.dateLabel}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                        {row.timeRange}
                      </p>
                    </td>

                    {/* Class Name */}
                    <td className="py-2.5 px-2 text-xs font-bold text-slate-800 whitespace-nowrap">
                      {row.className}
                      <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
                        {row.skillFocus || 'Not set'}
                      </p>
                    </td>

                    {/* Program */}
                    <td className="py-2.5 px-2 text-[11px] font-medium text-slate-600 whitespace-nowrap">
                      {row.program}
                    </td>

                    {/* Tutor */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {row.tutorAvatar ? (
                          <img
                            src={row.tutorAvatar}
                            alt={row.tutorName}
                            className="w-6 h-6 rounded-full object-cover shrink-0 border border-slate-100"
                          />
                        ) : (
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[9.5px] font-extrabold shrink-0 ${row.tutorBg}`}
                          >
                            {row.tutorInitials}
                          </div>
                        )}
                        <span className="text-[11px] font-semibold text-slate-700">
                          {row.tutorName}
                        </span>
                      </div>
                    </td>

                    {/* Mode */}
                    <td className="py-2.5 px-2 text-[11px] font-medium text-slate-600 whitespace-nowrap">
                      {row.mode}
                    </td>

                    {/* Meeting Link */}
                    <td
                      className="py-2.5 px-2 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {row.meetingUrl ? (
                        <a
                          href={row.meetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10.5px] font-bold transition-colors"
                          title={row.meetingUrl}
                        >
                          <Video className="w-3 h-3" />
                          <span>Join</span>
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-300">—</span>
                      )}
                    </td>

                    {/* Enrolled */}
                    <td className="py-2.5 px-2 text-[11px] font-bold text-slate-700 whitespace-nowrap">
                      {row.enrolled}
                    </td>

                    {/* Status */}
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${getStatusBadgeClass(
                          row.status
                        )}`}
                      >
                        {row.status}
                      </span>
                    </td>

                    {/* Action */}
                    <td
                      className="py-2.5 pl-2 text-right relative"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId(isMenuOpen ? null : row.id)
                        }
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        aria-label="Class actions"
                      >
                        <MoreVertical className="w-3.5 h-3.5" />
                      </button>

                      {isMenuOpen && (
                        <div
                          onMouseLeave={() => setOpenMenuId(null)}
                          className="absolute right-2 top-8 w-40 bg-white rounded-xl shadow-lg border border-slate-100 py-1.5 z-30 text-left"
                        >
                          {onSelectClass && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectClass(row);
                                setOpenMenuId(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Details</span>
                            </button>
                          )}
                          {onEditClass && (
                            <button
                              type="button"
                              onClick={() => {
                                onEditClass(row);
                                setOpenMenuId(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit / Reschedule</span>
                            </button>
                          )}
                          <div className="my-1 border-t border-slate-100" />
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(row.id, 'Ongoing');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                            <span>Mark Ongoing</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(row.id, 'Scheduled');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Mark Scheduled</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onStatusChange(row.id, 'Completed');
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Completed</span>
                          </button>
                          <div className="my-1 border-t border-slate-100" />
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(row.id);
                              setOpenMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Cancel Class</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={8} className="py-8 text-center text-xs text-slate-500">
                  No classes match your current filter selection.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

