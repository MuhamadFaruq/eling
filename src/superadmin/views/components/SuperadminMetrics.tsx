import React from 'react';
import { Building2, Users, BookOpen, Layers } from 'lucide-react';
import { SuperadminMetric } from '../../models/superadminModel';

interface SuperadminMetricsProps {
  metrics: SuperadminMetric[];
}

export const SuperadminMetrics: React.FC<SuperadminMetricsProps> = ({ metrics }) => {
  const getIcon = (type: SuperadminMetric['type']) => {
    switch (type) {
      case 'institutions':
        return <Building2 className="w-5 h-5 text-indigo-600" />;
      case 'users':
        return <Users className="w-5 h-5 text-blue-600" />;
      case 'programs':
        return <BookOpen className="w-5 h-5 text-purple-600" />;
      case 'units':
        return <Layers className="w-5 h-5 text-amber-600" />;
    }
  };

  const getBg = (type: SuperadminMetric['type']) => {
    switch (type) {
      case 'institutions':
        return 'bg-indigo-50';
      case 'users':
        return 'bg-blue-50';
      case 'programs':
        return 'bg-purple-50';
      case 'units':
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
        </div>
      ))}
    </div>
  );
};
