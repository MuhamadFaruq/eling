import React from 'react';
import { Megaphone, Users, UserCheck, Eye } from 'lucide-react';
import { AnnouncementStatItem } from '../../../models/announcementsModel';

interface AnnouncementsStatsProps {
  stats: AnnouncementStatItem[];
  isLoading?: boolean;
}

export const AnnouncementsStats: React.FC<AnnouncementsStatsProps> = ({
  stats,
  isLoading = false,
}) => {
  const getConfig = (type: AnnouncementStatItem['type']) => {
    switch (type) {
      case 'total':
        return {
          icon: <Megaphone className="w-5 h-5 text-emerald-600" />,
          bg: 'bg-emerald-100/80',
        };
      case 'learners':
        return {
          icon: <Users className="w-5 h-5 text-blue-600" />,
          bg: 'bg-blue-100/80',
        };
      case 'tutors':
        return {
          icon: <UserCheck className="w-5 h-5 text-amber-600" />,
          bg: 'bg-amber-100/80',
        };
      case 'all-users':
        return {
          icon: <Eye className="w-5 h-5 text-indigo-600" />,
          bg: 'bg-indigo-100/80',
        };
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5 animate-pulse"
          >
            <div className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />
            <div className="space-y-2 flex-1 min-w-0">
              <div className="h-3 w-24 bg-slate-100 rounded" />
              <div className="h-6 w-12 bg-slate-200 rounded" />
              <div className="h-2.5 w-28 bg-slate-100 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {stats.map((stat) => {
        const cfg = getConfig(stat.type);

        return (
          <div
            key={stat.id}
            className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs hover:shadow-sm transition-all flex items-center gap-3.5"
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg}`}
            >
              {cfg.icon}
            </div>

            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-slate-500 block truncate">
                {stat.label}
              </span>
              <span className="text-2xl font-black text-slate-800 leading-tight block mt-0.5">
                {stat.value}
              </span>
              <span className="mt-1 block text-[10.5px] font-semibold text-slate-400 truncate">
                {stat.change}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
