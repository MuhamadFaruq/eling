import React from 'react';
import { BookOpen, ChevronRight } from 'lucide-react';

export const CourseContentHero: React.FC = () => {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
          <BookOpen className="w-5 h-5 stroke-[2]" />
        </div>
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-tight">
            Course &amp; Content
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            Organize courses under each program, structure syllabus units, and attach learning materials.
          </p>
        </div>
      </div>

      {/* Clear 1-2-3 Curriculum Hierarchy Guide for Beginners */}
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px] font-semibold text-slate-600 shrink-0 w-fit">
        <span className="text-slate-500">1. Program</span>
        <ChevronRight className="w-3 h-3 text-slate-400" />
        <span className="text-slate-900 font-bold">2. Course</span>
        <ChevronRight className="w-3 h-3 text-slate-400" />
        <span className="text-indigo-600 font-bold">3. Syllabus &amp; Content</span>
      </div>
    </div>
  );
};

