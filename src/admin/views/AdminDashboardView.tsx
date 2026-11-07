import React from 'react';
import { Calendar, ChevronDown, ArrowRight } from 'lucide-react';
import { useAdminDashboard } from '../controllers/useAdminDashboard';
import { AdminMetrics } from './components/AdminMetrics';
import { GroupProgress } from './components/GroupProgress';
import { RecentActivitiesTable } from './components/RecentActivitiesTable';
import { ElingInsightsCard } from './components/ElingInsightsCard';

export const AdminDashboardView: React.FC = () => {
  const {
    metrics,
    groupProgress,
    activities,
    insight,
    selectedSemester
  } = useAdminDashboard();

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Header bar for Program Management */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">
            Program Management Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Institutional overview for coordinators, academic admins, and faculty
          </p>
        </div>

        {/* Semester Filter */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{selectedSemester}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>
      </div>

      {/* Top Metrics Row */}
      <AdminMetrics metrics={metrics} />

      {/* Two Column Grid: Group Progress & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Participant Progress by Group */}
        <div className="lg:col-span-6 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-sm text-slate-800">Participant Progress by Group</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Performance tracking across user cohorts</p>
              </div>
              <button className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer">
                View All
              </button>
            </div>

            <GroupProgress items={groupProgress} />
          </div>

          <ElingInsightsCard insight={insight} />
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-6 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-sm text-slate-800">Recent Activities</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Real-time learning submissions & reviews</p>
            </div>
            <button className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer">
              <span>See All</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <RecentActivitiesTable activities={activities} />
        </div>
      </div>
    </div>
  );
};
