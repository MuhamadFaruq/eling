import React from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { useSuperadminDashboard } from '../controllers/useSuperadminDashboard';
import { SuperadminMetrics } from './components/SuperadminMetrics';
import { InstitutionOverview } from './components/InstitutionOverview';
import { UserDistribution } from './components/UserDistribution';
import { SystemNotifications } from './components/SystemNotifications';

export const SuperadminDashboardView: React.FC = () => {
  const {
    metrics,
    institutions,
    cohortDistribution,
    notifications,
    timeRange,
    toggleInstitutionStatus
  } = useSuperadminDashboard();

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">
            System Administration Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Core network oversight for Elingway Central Operations
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{timeRange}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>
      </div>

      {/* Top Metrics Row */}
      <SuperadminMetrics metrics={metrics} />

      {/* Main Grid: Institutions (8 cols) & User Dist + System Notifs (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <InstitutionOverview
            institutions={institutions}
            onToggleStatus={toggleInstitutionStatus}
          />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <UserDistribution distribution={cohortDistribution} />
          <SystemNotifications notifications={notifications} />
        </div>
      </div>
    </div>
  );
};