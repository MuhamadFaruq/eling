import React from 'react';
import { RecentActivityItem } from '../../models/adminModel';

interface RecentActivitiesTableProps {
  activities: RecentActivityItem[];
}

export const RecentActivitiesTable: React.FC<RecentActivitiesTableProps> = ({ activities }) => {
  const getStatusBadge = (status: RecentActivityItem['status']) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/50';
      case 'In Review':
        return 'bg-amber-50 text-amber-700 border border-amber-200/50';
      case 'Pending':
        return 'bg-slate-100 text-slate-600 border border-slate-200';
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
            <th className="pb-2.5">Date</th>
            <th className="pb-2.5">Participant</th>
            <th className="pb-2.5">Activity</th>
            <th className="pb-2.5 text-right">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {activities.map((row) => (
            <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
              <td className="py-3 text-slate-400 font-medium">{row.date}</td>
              <td className="py-3">
                <span className="font-bold text-slate-800 block">{row.participant}</span>
                <span className="text-[10px] text-slate-400">({row.role})</span>
              </td>
              <td className="py-3 text-slate-600 font-medium">{row.activity}</td>
              <td className="py-3 text-right">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadge(row.status)}`}>
                  {row.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
