import React from 'react';
import { useAdminDashboard } from '../controllers/useAdminDashboard';
import { AdminHeroSection } from './components/AdminHeroSection';
import { AdminStatCards } from './components/AdminStatCards';
import { ProgramManagementCards } from './components/ProgramManagementCards';
import { ProgramStatusTable } from './components/ProgramStatusTable';
import { RecentActivitiesTimeline } from './components/RecentActivitiesTimeline';
import { UpcomingMilestonesList } from './components/UpcomingMilestonesList';

export const AdminDashboardView: React.FC = () => {
  const {
    stats,
    programActions,
    programs,
    activities,
    milestones,
    activeActionId,
    handleSelectAction,
  } = useAdminDashboard();

  return (
    <div className="p-4 sm:p-5 lg:p-6 space-y-5 bg-[#F8FAFC]">
      {/* 1. Hero Banner with hero_laptop.jpg & Quote Card */}
      <AdminHeroSection />

      {/* 2. Top 4 Stat Overview Cards */}
      <AdminStatCards stats={stats} />

      {/* 3. Program Management Quick Actions (6 Cards) */}
      <ProgramManagementCards
        cards={programActions}
        activeActionId={activeActionId}
        onSelectAction={handleSelectAction}
      />

      {/* 4. Bottom Grid: Program Status (5 cols), Recent Activities (4 cols), Milestones (3 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Program Status Table */}
        <div className="lg:col-span-5">
          <ProgramStatusTable programs={programs} />
        </div>

        {/* Center: Recent Activities Timeline */}
        <div className="lg:col-span-4">
          <RecentActivitiesTimeline activities={activities} />
        </div>

        {/* Right: Upcoming Milestones */}
        <div className="lg:col-span-3">
          <UpcomingMilestonesList milestones={milestones} />
        </div>
      </div>
    </div>
  );
};
