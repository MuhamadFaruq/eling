import React from 'react';
import {
  ArrowRight,
  Sparkles,
  Calendar,
  Users,
  FileText,
  UserCheck,
  Settings,
} from 'lucide-react';
import { RecentActivityTimelineItem } from '../../models/adminModel';

interface RecentActivitiesTimelineProps {
  activities: RecentActivityTimelineItem[];
  onViewAll?: () => void;
}

export const RecentActivitiesTimeline: React.FC<RecentActivitiesTimelineProps> = ({
  activities,
  onViewAll,
}) => {
  const getIconInfo = (type: RecentActivityTimelineItem['type']) => {
    switch (type) {
      case 'cohort':
        return {
          icon: <Sparkles className="w-3.5 h-3.5 text-white" />,
          bg: 'bg-emerald-500',
        };
      case 'schedule':
        return {
          icon: <Calendar className="w-3.5 h-3.5 text-white" />,
          bg: 'bg-blue-500',
        };
      case 'enrollment':
        return {
          icon: <Users className="w-3.5 h-3.5 text-white" />,
          bg: 'bg-purple-500',
        };
      case 'assessment':
        return {
          icon: <FileText className="w-3.5 h-3.5 text-white" />,
          bg: 'bg-rose-500',
        };
      case 'tutor':
        return {
          icon: <UserCheck className="w-3.5 h-3.5 text-white" />,
          bg: 'bg-amber-500',
        };
      case 'settings':
        return {
          icon: <Settings className="w-3.5 h-3.5 text-white" />,
          bg: 'bg-sky-600',
        };
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex flex-col justify-between h-full">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-extrabold text-sm text-slate-800 tracking-tight">
            Recent Activities
          </h3>
          <button
            onClick={onViewAll}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Timeline list */}
        <div className="relative pl-3.5 space-y-4">
          {/* Vertical connecting line */}
          <div className="absolute left-[21px] top-3 bottom-3 w-0.5 bg-slate-100 -z-0" />

          {activities.map((item) => {
            const { icon, bg } = getIconInfo(item.type);

            return (
              <div
                key={item.id}
                className="relative z-10 flex items-start gap-3 group"
              >
                {/* Dot / Icon */}
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 shadow-2xs ${bg}`}
                >
                  {icon}
                </div>

                {/* Content */}
                <div className="flex-1 flex items-start justify-between min-w-0 -mt-0.5">
                  <div className="pr-2">
                    <p className="text-xs font-bold text-slate-800 leading-snug">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium leading-snug">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap shrink-0">
                    {item.time}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

