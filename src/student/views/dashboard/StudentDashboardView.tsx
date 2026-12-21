import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useStudentDashboard } from '../../controllers/useStudentDashboard';
import { HeroBanner } from './HeroBanner';
import { MeetElingCard } from './MeetElingCard';
import { ProgramCard } from './ProgramCard';
import { ProgressCard } from './ProgressCard';
import { UpcomingActivitiesCard } from './UpcomingActivitiesCard';
import { StudentSmfActionCard } from './StudentSmfActionCard';
import { NavItemKey } from '../../../types';

interface StudentDashboardViewProps {
  onNavigate?: (nav: NavItemKey) => void;
}

export const StudentDashboardView: React.FC<StudentDashboardViewProps> = ({ onNavigate }) => {
  const { programs, activities, metrics } = useStudentDashboard();
  const studentFirstName = (() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('elingway_auth_user') : null;
      const parsed = raw ? JSON.parse(raw) : null;
      const fullName = String(parsed?.name || '').trim();
      return fullName ? fullName.split(/\s+/)[0] : 'Student';
    } catch {
      return 'Student';
    }
  })();

  return (
    <div className="p-4 lg:p-6 space-y-5">
      {/* Top Grid: Hero Banner (Left), Meet Eling (Middle), My Progress (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Welcome Back Card */}
        <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-center">
          <HeroBanner studentName={studentFirstName} />
        </div>

        {/* Meet Eling AI Card */}
        <div className="lg:col-span-3 xl:col-span-3">
          <MeetElingCard studentName={studentFirstName} />
        </div>

        {/* My Progress Card */}
        <div className="lg:col-span-3 xl:col-span-3">
          <ProgressCard metrics={metrics} />
        </div>
      </div>

      {/* SMF Mandatory Checklist (Feedback Wajib, Logbook, Bukti Kelas Live) */}
      <StudentSmfActionCard />

      {/* Bottom Grid: My Learning Program (Spans 9 cols) & Upcoming Activities (3 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 9 Columns: My Learning Program */}
        <div className="lg:col-span-9 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-slate-800">My Learning Program</h3>
            <button
              onClick={() => onNavigate && onNavigate('learning-program')}
              className="text-xs font-semibold text-[#2D9CDB] hover:text-blue-700 flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {programs.map((program) => (
              <div
                key={program.id}
                onClick={() => onNavigate && onNavigate('learning-program')}
                className="cursor-pointer"
              >
                <ProgramCard program={program} />
              </div>
            ))}
          </div>
        </div>

        {/* Right 3 Columns: Upcoming Activities */}
        <div className="lg:col-span-3">
          <UpcomingActivitiesCard activities={activities} />
        </div>
      </div>
    </div>
  );
};
