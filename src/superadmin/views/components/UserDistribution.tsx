import React from 'react';
import { UserCohortDistribution } from '../../models/superadminModel';

interface UserDistributionProps {
  distribution: UserCohortDistribution[];
  totalUsers?: string;
}

export const UserDistribution: React.FC<UserDistributionProps> = ({ distribution, totalUsers = '1,248' }) => {
  return (
    <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-bold text-sm text-slate-800">User Distribution</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Total across all institutions: {totalUsers}</p>
        </div>
      </div>

      <div className="space-y-3">
        {distribution.map((item) => (
          <div key={item.id} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
              <span className="text-slate-600 font-medium">{item.label}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800">{item.count}</span>
              <span className="text-[11px] text-slate-400">({item.percentage})</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
