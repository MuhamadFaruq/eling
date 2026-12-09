import React from 'react';
import { AlertCircle, Building2, RefreshCw } from 'lucide-react';
import { useAdminDashboard } from '../controllers/useAdminDashboard';
import { AdminHeroSection } from './components/AdminHeroSection';
import { AdminStatCards } from './components/AdminStatCards';
import { ProgramManagementCards } from './components/ProgramManagementCards';
import { ProgramStatusTable } from './components/ProgramStatusTable';
import { RecentActivitiesTimeline } from './components/RecentActivitiesTimeline';
import { UpcomingMilestonesList } from './components/UpcomingMilestonesList';

interface AdminDashboardViewProps {
  portalRole?: 'admin' | 'superadmin';
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  portalRole = 'admin',
}) => {
  const {
    isSuperadmin,
    stats,
    programActions,
    programs,
    programStatusCounts,
    statusFilter,
    setStatusFilter,
    activities,
    milestones,
    isLoading,
    error,
    refresh,
    campusOptions,
    selectedCampus,
    setSelectedCampus,
    handleSelectAction,
    handleStatClick,
    handleViewAllPrograms,
    handleViewAllActivities,
    handleViewAllMilestones,
  } = useAdminDashboard(portalRole);

  return (
    <div className="p-4 sm:p-5 lg:p-6 space-y-5 bg-[#F8FAFC]">
      {/* 1. Hero Banner with hero_laptop.webp & Quote Card */}
      <AdminHeroSection />

      {/* Superadmin Multi-Campus Scope Bar + Refresh */}
      {isSuperadmin && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200/80 rounded-2xl px-4 py-2.5 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-800 leading-tight">
                Campus Scope
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {selectedCampus === 'all'
                  ? 'Viewing aggregated programs, learners, and live activity across all campuses'
                  : `Scoped to ${
                      campusOptions.find((c) => c.id === selectedCampus)?.name ||
                      `Institution #${selectedCampus}`
                    }`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={String(selectedCampus)}
              onChange={(e) => {
                const v = e.target.value;
                setSelectedCampus(v === 'all' ? 'all' : Number(v));
              }}
              aria-label="Select campus scope"
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
            >
              <option value="all">All Campuses (Aggregated)</option>
              {campusOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={isLoading}
              onClick={refresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      )}

      {/* Error State with Retry */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* 2. Top 4 Stat Overview Cards */}
      <AdminStatCards
        stats={stats}
        isLoading={isLoading}
        onSelectStat={handleStatClick}
      />

      {/* 3. Program Management Quick Actions (3x2 Grid) */}
      <ProgramManagementCards
        cards={programActions}
        onSelectAction={handleSelectAction}
      />

      {/* 4. Program Status (7 cols) & Upcoming Milestones (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-7">
          <ProgramStatusTable
            programs={programs}
            isLoading={isLoading}
            statusFilter={statusFilter}
            statusCounts={programStatusCounts}
            onStatusFilterChange={setStatusFilter}
            onViewAll={handleViewAllPrograms}
            onSelectProgram={handleViewAllPrograms}
          />
        </div>

        <div className="xl:col-span-5">
          <UpcomingMilestonesList
            milestones={milestones}
            isLoading={isLoading}
            onViewAll={handleViewAllMilestones}
            onSelectMilestone={handleViewAllMilestones}
          />
        </div>
      </div>

      {/* 5. Full-width Recent Activities */}
      <RecentActivitiesTimeline
        activities={activities}
        isLoading={isLoading}
        onViewAll={handleViewAllActivities}
      />
    </div>
  );
};
