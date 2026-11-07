import React from 'react';
import { Users, UserCheck, CheckCircle2, Award } from 'lucide-react';
import { AdminMetric } from '../../models/adminModel';

interface AdminMetricsProps {
  metrics: AdminMetric[];
}

export const AdminMetrics: React.FC<AdminMetricsProps> = ({ metrics }) => {
  const getIcon = (type: AdminMetric['type']) => {
    switch (type) {
      case 'participants':
        return <Users className="w-5 h-5 text-blue-600" />;
      case 'active':
        return <UserCheck className="w-5 h-5 text-emerald-600" />;
      case 'completion':
        return <CheckCircle2 className="w-5 h-5 text-teal-600" />;
      case 'score':
        return <Award className="w-5 h-5 text-amber-600" />;
    }
  };

  const getBg = (type: AdminMetric['type']) => {
    switch (type) {
      case 'participants':
        return 'bg-blue-50';
      case 'active':
        return 'bg-emerald-50';
      case 'completion':
        return 'bg-teal-50';
      case 'score':
        return 'bg-amber-50';
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((m, i) => (
        <div key={i} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs hover:shadow-sm transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{m.label}</span>
            <div className={`p-2 rounded-xl ${getBg(m.type)}`}>{getIcon(m.type)}</div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-800">{m.value}</span>
            {m.badge && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                {m.badge}
              </span>
            )}
          </div>
          <p className="mt-1 text-[11px] text-slate-400 font-medium">{m.sub}</p>
        </div>
      ))}
    </div>
  );
};
