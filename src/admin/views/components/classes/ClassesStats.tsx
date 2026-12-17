import React from 'react';
import {
  Users,
  CalendarClock,
  Layers,
  BarChart3,
} from 'lucide-react';
import { ClassStatItem } from '../../../models/classesModel';

interface ClassesStatsProps {
  stats: ClassStatItem[];
}

export const ClassesStats: React.FC<ClassesStatsProps> = ({ stats }) => {
  const getIcon = (type: ClassStatItem['type']) => {
    switch (type) {
      case 'total':
        return <Layers className="w-4 h-4 text-slate-500" />;
      case 'scheduled':
        return <CalendarClock className="w-4 h-4 text-indigo-600" />;
      case 'active':
        return <BarChart3 className="w-4 h-4 text-emerald-600" />;
      case 'size':
        return <Users className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((stat) => (
        <div
          key={stat.id}
          className="bg-white rounded-xl border border-slate-200/80 px-4 py-3.5 hover:border-slate-300 transition-colors flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-500 leading-snug">
              {stat.label}
            </span>
            <span className="shrink-0" aria-hidden>
              {getIcon(stat.type)}
            </span>
          </div>

          <div>
            <span className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums leading-none block">
              {stat.value}
            </span>
            <p className="mt-1.5 text-[11px] font-medium text-slate-500 leading-snug">
              {stat.change}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

