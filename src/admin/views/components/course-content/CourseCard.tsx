import React, { useState } from 'react';
import {
  MoreVertical,
  FileText,
  BookOpen,
  CheckCircle2,
  Archive,
  Trash2,
  Edit3,
  Globe,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { AdminCourseItem, CourseBadgeColor } from '../../../models/courseContentModel';

interface CourseCardProps {
  course: AdminCourseItem;
  canManage?: boolean;
  onEdit?: (course: AdminCourseItem) => void;
  onOpenSyllabus?: (course: AdminCourseItem) => void;
  onStatusChange: (id: string, status: AdminCourseItem['status']) => void;
  onRequestDelete: (course: AdminCourseItem) => void;
}

const badgeColorMap: Record<CourseBadgeColor, string> = {
  blue: 'bg-sky-50 text-sky-700',
  indigo: 'bg-indigo-50 text-indigo-700',
  pink: 'bg-pink-50 text-pink-700',
  amber: 'bg-amber-50 text-amber-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  cyan: 'bg-cyan-50 text-cyan-700',
  rose: 'bg-rose-50 text-rose-700',
  purple: 'bg-purple-50 text-purple-700',
};

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  canManage = false,
  onEdit,
  onOpenSyllabus,
  onStatusChange,
  onRequestDelete,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const isPending = course.status === 'Pending Approval';
  const isDraft = course.status === 'Draft';
  const isArchived = course.status === 'Archived';

  const progressColor = isPending
    ? 'bg-blue-500'
    : isDraft
      ? 'bg-amber-400'
      : isArchived
        ? 'bg-slate-400'
        : 'bg-[#10B981]';

  const statusBadgeClass = isPending
    ? 'bg-blue-50 text-blue-700 border border-blue-200/60'
    : isDraft
      ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
      : isArchived
        ? 'bg-slate-100 text-slate-600 border border-slate-200'
        : 'bg-emerald-50 text-emerald-700 border border-emerald-200/60';

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-3.5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between relative">
      {/* Upper Section: Thumbnail + Info */}
      <div className="flex items-start gap-3">
        {/* Thumbnail Image */}
        <div className="w-20 sm:w-22 h-24 rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-slate-100">
          <img
            src={course.thumbnail}
            alt={course.title}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span
              className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full truncate max-w-[140px] ${badgeColorMap[course.categoryColor]}`}
            >
              {course.category}
            </span>

            {/* 3-dot Menu (Superadmin only per PRD RBAC) */}
            {canManage && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Course actions"
                >
                  <MoreVertical className="w-3.5 h-3.5" />
                </button>

                {menuOpen && (
                  <div
                    onMouseLeave={() => setMenuOpen(false)}
                    className="absolute right-0 top-7 w-44 bg-white rounded-xl shadow-lg border border-slate-100 py-1.5 z-30"
                  >
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          onEdit(course);
                          setMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Course</span>
                      </button>
                    )}
                    {course.status !== 'Published' && (
                      <button
                        type="button"
                        onClick={() => {
                          onStatusChange(course.id, 'Published');
                          setMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Publish Now</span>
                      </button>
                    )}
                    {course.status !== 'Pending Approval' && (
                      <button
                        type="button"
                        onClick={() => {
                          onStatusChange(course.id, 'Pending Approval');
                          setMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Pending Approval</span>
                      </button>
                    )}
                    {course.status !== 'Draft' && (
                      <button
                        type="button"
                        onClick={() => {
                          onStatusChange(course.id, 'Draft');
                          setMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Move to Draft</span>
                      </button>
                    )}
                    {course.status !== 'Archived' && (
                      <button
                        type="button"
                        onClick={() => {
                          onStatusChange(course.id, 'Archived');
                          setMenuOpen(false);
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
                        onRequestDelete(course);
                        setMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Course</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <h3 className="text-xs font-extrabold text-slate-800 leading-snug mt-1.5 truncate">
            {course.title}
          </h3>
          <p className="text-[10.5px] text-slate-500 leading-snug mt-0.5 line-clamp-2 min-h-[28px]">
            {course.description}
          </p>

          {/* Units & Materials Count */}
          <div className="flex items-center gap-3 mt-2 text-[10px] font-semibold text-slate-500">
            <span className="flex items-center gap-1">
              <FileText className="w-3 h-3 text-slate-400" />
              {course.unitsCount} units
            </span>
            <span className="flex items-center gap-1">
              <BookOpen className="w-3 h-3 text-slate-400" />
              {course.materialsCount} materials
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Row: Progress & Status Pill */}
      <div className="flex items-center justify-between gap-3 mt-3 pt-2.5 border-t border-slate-50">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-1.5 rounded-full transition-all duration-500 ${progressColor}`}
              style={{ width: `${course.progress}%` }}
            />
          </div>
          <span className="text-[10.5px] font-bold text-slate-600 shrink-0">
            {course.progress}%
          </span>
        </div>

        <span
          className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold shrink-0 ${statusBadgeClass}`}
        >
          {course.status}
        </span>
      </div>

      {onOpenSyllabus && (
        <button
          type="button"
          onClick={() => onOpenSyllabus(course)}
          className="mt-2.5 w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 border border-slate-200/70 hover:border-indigo-200 text-[11px] font-semibold text-slate-700 hover:text-indigo-700 transition-colors cursor-pointer"
        >
          <span>Manage Syllabus</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
