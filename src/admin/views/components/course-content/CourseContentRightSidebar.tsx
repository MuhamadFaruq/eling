import React from 'react';
import {
  PlusCircle,
  UploadCloud,
  FilePlus,
  HelpCircle,
  LayoutTemplate,
  ChevronRight,
  PlayCircle,
  FileText,
  FileSpreadsheet,
  MoreVertical,
} from 'lucide-react';
import {
  ContentCategoryItem,
  CourseContentTab,
  RecentUploadItem,
} from '../../../models/courseContentModel';

interface CourseContentRightSidebarProps {
  categories: ContentCategoryItem[];
  recentUploads: RecentUploadItem[];
  selectedCategory: string | null;
  canManageCourses?: boolean;
  onSelectCategory: (categoryName: string) => void;
  onOpenCreateCourse: () => void;
  onOpenUploadMaterial: () => void;
  onSwitchTab: (tab: CourseContentTab) => void;
}

export const CourseContentRightSidebar: React.FC<CourseContentRightSidebarProps> = ({
  categories,
  recentUploads,
  selectedCategory,
  canManageCourses = true,
  onSelectCategory,
  onOpenCreateCourse,
  onOpenUploadMaterial,
  onSwitchTab,
}) => {
  const getFileIcon = (type: RecentUploadItem['fileType']) => {
    switch (type) {
      case 'video':
        return (
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <PlayCircle className="w-4 h-4" />
          </div>
        );
      case 'pdf':
        return (
          <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
        );
      case 'excel':
        return (
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Quick Actions Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-800 tracking-tight mb-3">
          Quick Actions
        </h3>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onOpenCreateCourse}
            title={
              canManageCourses
                ? 'Create a new course'
                : 'Course master dikelola oleh Superadmin'
            }
            className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              canManageCourses
                ? 'bg-[#E3F5EC] hover:bg-[#D1EFE0] text-[#117A4B]'
                : 'bg-slate-100 hover:bg-slate-200/70 text-slate-500'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>Create New Course</span>
            </span>
            {!canManageCourses && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white text-slate-500 border border-slate-200">
                Superadmin
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenUploadMaterial}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 shrink-0" />
            <span>Upload Materials</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('learning-units')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F2ECFD] hover:bg-[#E7DCFC] text-[#6B21A8] text-xs font-bold transition-colors cursor-pointer"
          >
            <FilePlus className="w-4 h-4 shrink-0" />
            <span>Create Learning Unit</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('question-bank')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FEF5DE] hover:bg-[#FDEBC1] text-[#B45309] text-xs font-bold transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>Manage Question Bank</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('content-templates')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E6F4FA] hover:bg-[#D4ECF7] text-[#0369A1] text-xs font-bold transition-colors cursor-pointer"
          >
            <LayoutTemplate className="w-4 h-4 shrink-0" />
            <span>Use Template</span>
          </button>
        </div>
      </div>

      {/* 2. Content Categories Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Content Categories
          </h3>
          <button
            type="button"
            onClick={() => selectedCategory && onSelectCategory(selectedCategory)}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            {selectedCategory ? 'Reset Filter' : 'Manage Categories'}
          </button>
        </div>

        <div className="space-y-0.5">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.name)}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs transition-colors cursor-pointer group ${
                  isSelected
                    ? 'bg-emerald-50 text-[#1E7E44] font-bold'
                    : 'text-slate-700 hover:bg-slate-50 font-medium'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${cat.dotColor}`} />
                  <span className="truncate text-[11.5px]">
                    {cat.name}{' '}
                    <span className="text-slate-400 font-semibold">
                      ({cat.count})
                    </span>
                  </span>
                </div>
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    isSelected
                      ? 'text-[#1E7E44]'
                      : 'text-slate-300 group-hover:text-slate-500'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Recent Uploads Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Recent Uploads
          </h3>
          <button
            type="button"
            onClick={() => onSwitchTab('materials-library')}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            View All
          </button>
        </div>

        <div className="space-y-2.5">
          {recentUploads.slice(0, 4).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2.5 p-2 rounded-xl border border-slate-100/80 hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {getFileIcon(item.fileType)}
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-800 truncate">
                    {item.fileName}
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                    {item.size} &bull; {item.timeAgo}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSwitchTab('materials-library')}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer shrink-0"
                aria-label={`Open materials for ${item.fileName}`}
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
