import React from 'react';
import { Play, HelpCircle, FileText, Users, ArrowRight } from 'lucide-react';
import { navigateTo } from '../../../lib/navigate';
import { UpcomingActivity } from '../../models/studentModel';

interface UpcomingActivitiesCardProps {
  activities: UpcomingActivity[];
}

export const UpcomingActivitiesCard: React.FC<UpcomingActivitiesCardProps> = ({ activities }) => {
  const getItemIcon = (type: UpcomingActivity['type']) => {
    switch (type) {
      case 'video':
        return (
          <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <Play className="w-3.5 h-3.5 fill-current" />
          </div>
        );
      case 'quiz':
        return (
          <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
            <HelpCircle className="w-3.5 h-3.5" />
          </div>
        );
      case 'assignment':
        return (
          <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <FileText className="w-3.5 h-3.5" />
          </div>
        );
      case 'group':
        return (
          <div className="w-7 h-7 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0">
            <Users className="w-3.5 h-3.5" />
          </div>
        );
    }
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-2xs hover:shadow-xs transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-xs text-slate-800">Upcoming Activities</h3>
        <button type="button" onClick={() => navigateTo('calendar')} className="text-[11px] font-semibold text-[#2D9CDB] hover:text-blue-700 flex items-center gap-0.5 cursor-pointer">
          <span>View Calendar</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="space-y-2.5">
        {activities.map((act) => (
          <div
            key={act.id}
            className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer group"
          >
            {getItemIcon(act.type)}
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold text-slate-800 truncate group-hover:text-emerald-700 transition-colors">
                {act.title}
              </h4>
              <p className="text-[10px] text-slate-400 font-medium">{act.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
