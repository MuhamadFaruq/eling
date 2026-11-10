import { useState } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { FloatingBottomNav } from './components/FloatingBottomNav';
import { StudentDashboardView } from './student/views/StudentDashboardView';
import { LearningProgramView } from './student/views/LearningProgramView';
import { AdminDashboardView } from './admin/views/AdminDashboardView';
import { CourseContentView } from './admin/views/CourseContentView';
import { LearnersView } from './admin/views/LearnersView';
import { TutorsView } from './admin/views/TutorsView';
import { ClassesSchedulingView } from './admin/views/ClassesSchedulingView';
import { AssessmentView } from './admin/views/AssessmentView';
import { MasterFeedbackView } from './admin/views/MasterFeedbackView';
import { SmfMonitoringView } from './admin/views/SmfMonitoringView';
import { ReportsAnalyticsView } from './admin/views/ReportsAnalyticsView';
import { AnnouncementsView } from './admin/views/AnnouncementsView';
import { SettingsView } from './admin/views/SettingsView';
import { HelpSupportView } from './admin/views/HelpSupportView';
import { SuperadminDashboardView } from './superadmin/views/SuperadminDashboardView';
import { UserRole, NavItemKey } from './types';

export default function App() {
  const [currentRole, setCurrentRole] = useState<UserRole>('admin');
  const [activeNav, setActiveNav] = useState<NavItemKey>('program-management');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);

  const handleRoleChange = (newRole: UserRole) => {
    setCurrentRole(newRole);
    if (newRole === 'admin') {
      setActiveNav('program-management');
    } else if (newRole === 'student') {
      setActiveNav('home');
    } else {
      setActiveNav('home');
    }
  };

  const renderDashboardContent = () => {
    if (currentRole === 'admin') {
      switch (activeNav) {
        case 'course-content':
          return <CourseContentView />;
        case 'learners':
          return <LearnersView />;
        case 'tutors':
          return <TutorsView />;
        case 'classes-scheduling':
          return <ClassesSchedulingView />;
        case 'assessment':
          return <AssessmentView />;
        case 'masterfeedback':
          return <MasterFeedbackView />;
        case 'smf-monitoring':
          return <SmfMonitoringView />;
        case 'reports-analytics':
          return <ReportsAnalyticsView />;
        case 'announcements':
          return <AnnouncementsView />;
        case 'settings':
          return <SettingsView />;
        case 'help':
          return <HelpSupportView />;
        case 'program-management':
        case 'home':
        default:
          return <AdminDashboardView />;
      }
    }
    if (currentRole === 'superadmin') {
      return <SuperadminDashboardView />;
    }

    // Student Views
    switch (activeNav) {
      case 'learning-program':
        return <LearningProgramView />;
      case 'home':
      default:
        return <StudentDashboardView onNavigate={(nav) => setActiveNav(nav)} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans text-slate-800 antialiased">
      {/* Top Main Navbar with Hamburger Toggle */}
      <Header
        currentRole={currentRole}
        onRoleChange={handleRoleChange}
        onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
        isSidebarCollapsed={isSidebarCollapsed}
      />

      {/* Main Body: Seamless Sidebar & Content */}
      <div className="flex flex-1 items-start relative pb-8">
        {/* Sidebar with Icon-only Rail on Collapse + Hover to Auto-Expand */}
        <Sidebar
          activeKey={activeNav}
          onSelect={setActiveNav}
          currentRole={currentRole}
          isCollapsed={isSidebarCollapsed}
          isHovered={isSidebarHovered}
          onMouseEnter={() => {
            if (isSidebarCollapsed) setIsSidebarHovered(true);
          }}
          onMouseLeave={() => {
            setIsSidebarHovered(false);
          }}
        />

        {/* Dashboard Main View */}
        <main className="flex-1 min-w-0 bg-[#F8FAFC] p-2 sm:p-4">
          <div className="max-w-[1560px] mx-auto bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
            {renderDashboardContent()}
          </div>
        </main>
      </div>

      {/* Floating Bottom Navigation Dock (Visible only for student role) */}
      {currentRole === 'student' && (
        <FloatingBottomNav activeKey={activeNav} onSelect={setActiveNav} />
      )}
    </div>
  );
}
