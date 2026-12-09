import React from 'react';
import {
  Users,
  GraduationCap,
  UserPlus,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { LearnerStatItem } from '../../../models/learnersModel';

interface LearnersStatsProps {
  stats: LearnerStatItem[];
  isLoading?: boolean;
  activeStatType?: LearnerStatItem['type'] | null;
  onSelectStat?: (type: LearnerStatItem['type']) => void;
}

export const LearnersStats: React.FC<LearnersStatsProps> = ({
  stats,
  isLoading = false,
  activeStatType = null,
  onSelectStat,
}) => {
  const getIconConfig = (type: LearnerStatItem['type']) => {
    switch (type) {
      case 'total':
        return {
          icon: <Users className="w-5 h-5 text-blue-600" />,
          bg: 'bg-blue-100/80',
        };
      case 'active':
        return {
          icon: <GraduationCap className="w-5 h-5 text-emerald-600" />,
          bg: 'bg-emerald-100/80',
        };
      case 'new':
        return {
          icon: <UserPlus className="w-5 h-5 text-amber-600" />,
          bg: 'bg-amber-100/80',
        };
      case 'at-risk':
        return {
          icon: <AlertTriangle className="w-5 h-5 text-rose-600" />,
          bg: 'bg-rose-100/80',
        };
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs flex items-center gap-3.5 animate-pulse"
          >
            <div className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />
            <div className="flex-1 space-y-2 min-w-0">
              <div className="h-3 w-20 bg-slate-100 rounded" />
              <div className="h-6 w-12 bg-slate-200/80 rounded" />
              <div className="h-2.5 w-24 bg-slate-100 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {stats.map((stat) => {
        const { icon, bg } = getIconConfig(stat.type);
        const isActive = activeStatType === stat.type;
        const interactiveClass = onSelectStat
          ? isActive
            ? 'border-emerald-300 ring-2 ring-emerald-500/20 bg-emerald-50/20 cursor-pointer text-left'
            : 'border-slate-100 hover:border-slate-200 hover:shadow-sm cursor-pointer text-left'
          : 'border-slate-100 hover:shadow-sm';

        const cardBody = (
          <>
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${bg}`}
            >
              {icon}
            </div>

            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-slate-500 block truncate">
                {stat.label}
              </span>
              <span className="text-2xl font-black text-slate-800 leading-tight block mt-0.5">
                {stat.value}
              </span>
              <div
                className={`mt-1 flex items-center gap-1 text-[10.5px] font-semibold ${
                  stat.trend === 'neutral'
                    ? 'text-slate-400'
                    : stat.isPositive
                      ? 'text-emerald-600 font-bold'
                      : 'text-rose-600 font-bold'
                }`}
              >
                {stat.trend === 'up' && (
                  <ArrowUp className="w-3 h-3 stroke-[2.5] shrink-0" />
                )}
                {stat.trend === 'down' && (
                  <ArrowDown className="w-3 h-3 stroke-[2.5] shrink-0" />
                )}
                <span className="truncate">{stat.change}</span>
              </div>
            </div>
          </>
        );

        if (onSelectStat) {
          return (
            <button
              key={stat.id}
              type="button"
              onClick={() => onSelectStat(stat.type)}
              aria-pressed={isActive}
              className={`bg-white rounded-2xl border p-4 shadow-xs transition-all flex items-center gap-3.5 w-full ${interactiveClass}`}
            >
              {cardBody}
            </button>
          );
        }

        return (
          <div
            key={stat.id}
            className={`bg-white rounded-2xl border p-4 shadow-xs transition-all flex items-center gap-3.5 ${interactiveClass}`}
          >
            {cardBody}
          </div>
        );
      })}
    </div>
  );
};

