import React from 'react';
import { GraduationCap, Users, FileText, BarChart3, ArrowUp } from 'lucide-react';
import { AdminStatItem } from '../../models/adminModel';

interface AdminStatCardsProps {
  stats: AdminStatItem[];
}

export const AdminStatCards: React.FC<AdminStatCardsProps> = ({ stats }) => {
  const getIcon = (type: AdminStatItem['type']) => {
    switch (type) {
      case 'programs':
        return <GraduationCap className="w-5 h-5 text-purple-600" />;
      case 'learners':
        return <Users className="w-5 h-5 text-blue-600" />;
      case 'classes':
        return <FileText className="w-5 h-5 text-emerald-600" />;
      case 'completion':
        return <BarChart3 className="w-5 h-5 text-amber-600" />;
    }
  };

  const getBg = (type: AdminStatItem['type']) => {
    switch (type) {
      case 'programs':
        return 'bg-purple-100/70';
      case 'learners':
        return 'bg-blue-100/70';
      case 'classes':
        return 'bg-emerald-100/70';
      case 'completion':
        return 'bg-amber-100/70';
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <div
          key={stat.id}
          className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs hover:shadow-sm transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${getBg(stat.type)}`}>
              {getIcon(stat.type)}
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 block leading-tight">
                {stat.label}
              </span>
              <span className="text-2xl sm:text-[26px] font-black text-slate-800 leading-tight block mt-0.5">
                {stat.value}
              </span>
              <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 mt-1">
                <ArrowUp className="w-3 h-3 stroke-[2.5]" />
                <span>{stat.change}</span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

