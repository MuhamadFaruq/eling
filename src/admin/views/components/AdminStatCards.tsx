import React from 'react';
import { GraduationCap, Users, FileText, BarChart3, ArrowUp } from 'lucide-react';
import { AdminStatItem } from '../../models/adminModel';

interface AdminStatCardsProps {
  stats: AdminStatItem[];
  isLoading?: boolean;
  onSelectStat?: (type: AdminStatItem['type']) => void;
}

export const AdminStatCards: React.FC<AdminStatCardsProps> = ({
  stats,
  isLoading = false,
  onSelectStat,
}) => {
  const getIcon = (type: AdminStatItem['type']) => {
    switch (type) {
      case 'programs':
        return <GraduationCap className="w-5 h-5 text-emerald-700" />;
      case 'learners':
        return <Users className="w-5 h-5 text-blue-700" />;
      case 'classes':
        return <FileText className="w-5 h-5 text-teal-700" />;
      case 'completion':
        return <BarChart3 className="w-5 h-5 text-amber-700" />;
    }
  };

  const getBg = (type: AdminStatItem['type']) => {
    switch (type) {
      case 'programs':
        return 'bg-emerald-50';
      case 'learners':
        return 'bg-blue-50';
      case 'classes':
        return 'bg-teal-50';
      case 'completion':
        return 'bg-amber-50';
    }
  };

  if (isLoading && stats.length === 0) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 h-[96px] animate-pulse flex items-center gap-3.5"
          >
            <div className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24 bg-slate-100 rounded" />
              <div className="h-6 w-14 bg-slate-100 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const showPositiveTrend =
          stat.isPositive && String(stat.change || '').trim().startsWith('+');

        return (
          <button
            key={stat.id}
            type="button"
            onClick={() => onSelectStat?.(stat.type)}
            className="w-full text-left bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs hover:shadow-sm hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-all flex items-center gap-3.5 cursor-pointer"
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${getBg(stat.type)}`}
            >
              {getIcon(stat.type)}
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-slate-500 block leading-tight truncate">
                {stat.label}
              </span>
              <span className="text-2xl sm:text-[26px] font-black text-slate-800 leading-tight block mt-0.5 tabular-nums">
                {stat.value}
              </span>
              <div
                className={`flex items-center gap-1 text-[11px] mt-1 ${
                  showPositiveTrend
                    ? 'font-bold text-emerald-600'
                    : 'font-medium text-slate-500'
                }`}
              >
                {showPositiveTrend && <ArrowUp className="w-3 h-3 stroke-[2.5] shrink-0" />}
                <span className="truncate">{stat.change}</span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
