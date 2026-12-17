import React from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { CalendarTab } from '../../models/calendarModel';

interface CalendarHeroProps {
  activeTab: CalendarTab;
}

export const CalendarHero: React.FC<CalendarHeroProps> = ({ activeTab }) => {
  const year = new Date().getFullYear();
  const academicYear = `${year}/${year + 1}`;
  const subtitleMap: Record<CalendarTab, string> = {
    monthly: 'Overview of your scheduled classes, assessments, and academic dates.',
    weekly: 'Focus on your upcoming sessions and tasks for this week.',
    list: 'Chronological list of all upcoming classes and academic milestones.',
    deadlines: 'Track assignment and assessment due dates so nothing slips.',
    sync: 'Connect your Elingway schedule with external calendar apps.',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
          <CalendarIcon className="w-5 h-5 stroke-[2]" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-tight">
              Calendar
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10.5px] font-semibold tabular-nums">
              {academicYear}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            {subtitleMap[activeTab] || subtitleMap.monthly}
          </p>
        </div>
      </div>
    </div>
  );
};
