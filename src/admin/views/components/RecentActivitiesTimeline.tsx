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
  isLoading?: boolean;
  onViewAll?: () => void;
}

export const RecentActivitiesTimeline: React.FC<RecentActivitiesTimelineProps> = ({
  activities,
  isLoading = false,
  onViewAll,
}) => {
  const getIconInfo = (type: RecentActivityTimelineItem['type']) => {
    switch (type) {
      case 'cohort':
        return {
          icon: <Sparkles className="w-3.5 h-3.5 text-emerald-700" />,
          bg: 'bg-emerald-50',
        };
      case 'schedule':
        return {
          icon: <Calendar className="w-3.5 h-3.5 text-blue-700" />,
          bg: 'bg-blue-50',
        };
      case 'enrollment':
        return {
          icon: <Users className="w-3.5 h-3.5 text-teal-700" />,
          bg: 'bg-teal-50',
        };
      case 'assessment':
        return {
          icon: <FileText className="w-3.5 h-3.5 text-rose-700" />,
          bg: 'bg-rose-50',
        };
      case 'tutor':
        return {
          icon: <UserCheck className="w-3.5 h-3.5 text-amber-700" />,
          bg: 'bg-amber-50',
        };
      case 'settings':
      default:
        return {
          icon: <Settings className="w-3.5 h-3.5 text-slate-700" />,
          bg: 'bg-slate-100',
        };
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-extrabold text-sm text-slate-800 tracking-tight">
            Recent Activities
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Latest updates across classes, assessments, and cohorts
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md px-1.5 py-0.5"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Responsive 2-column Activity Grid (newest first) */}
      {isLoading && activities.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-16 rounded-xl bg-slate-100/80 animate-pulse border border-slate-100"
            />
          ))}
        </div>
      ) : activities.length === 0 ? (
        <div className="py-8 text-center rounded-xl border border-dashed border-slate-200">
          <p className="text-xs font-semibold text-slate-600">
            No recent activity recorded yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {activities.map((item) => {
            const { icon, bg } = getIconInfo(item.type);

            return (
              <div
                key={item.id}
                className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/40 hover:bg-slate-50 transition-colors"
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${bg}`}
                >
                  {icon}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-slate-800 leading-snug">
                      {item.title}
                    </p>
                    <span className="text-[10.5px] text-slate-400 font-medium whitespace-nowrap shrink-0">
                      {item.time}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium leading-snug mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
