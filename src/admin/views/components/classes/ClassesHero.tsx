import React from 'react';
import { Calendar } from 'lucide-react';

export const ClassesHero: React.FC = () => {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
          <Calendar className="w-5 h-5 stroke-[2]" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-tight">
              Classes &amp; Scheduling
            </h1>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10.5px] font-semibold">
              Multi-Campus
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            Organize cohorts, coordinate live sessions, and manage tutor assignments across institutions.
          </p>
        </div>
      </div>
    </div>
  );
};

