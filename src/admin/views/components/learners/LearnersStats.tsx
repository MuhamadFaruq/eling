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
}

export const LearnersStats: React.FC<LearnersStatsProps> = ({ stats }) => {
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

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {stats.map((stat) => {
        const { icon, bg } = getIconConfig(stat.type);

        return (
          <div
            key={stat.id}
            className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs hover:shadow-sm transition-all flex items-center gap-3.5"
          >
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
                className={`mt-1 flex items-center gap-1 text-[10.5px] font-bold ${
                  stat.isPositive ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {stat.isPositive ? (
                  <ArrowUp className="w-3 h-3 stroke-[2.5] shrink-0" />
                ) : (
                  <ArrowDown className="w-3 h-3 stroke-[2.5] shrink-0" />
                )}
                <span className="truncate">{stat.change}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

