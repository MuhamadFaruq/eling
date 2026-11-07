import { useState } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { FloatingBottomNav } from './components/FloatingBottomNav';
import { StudentDashboardView } from './student/views/StudentDashboardView';
import { LearningProgramView } from './student/views/LearningProgramView';
import { AdminDashboardView } from './admin/views/AdminDashboardView';
import { SuperadminDashboardView } from './superadmin/views/SuperadminDashboardView';
import { UserRole, NavItemKey } from './types';

export default function App() {
  const [currentRole, setCurrentRole] = useState<UserRole>('student');
  const [activeNav, setActiveNav] = useState<NavItemKey>('learning-program');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);

  const renderDashboardContent = () => {
    if (currentRole === 'admin') {
      return <AdminDashboardView />;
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
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 antialiased">
      {/* Top Main Navbar with Hamburger Toggle */}
      <Header
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
        isSidebarCollapsed={isSidebarCollapsed}
      />

      {/* Main Body: Seamless Sidebar & Content */}
      <div className="flex flex-1 items-start relative pb-16">
        {/* Sidebar with Icon-only Rail on Collapse + Hover to Auto-Expand */}
        <Sidebar
          activeKey={activeNav}
          onSelect={setActiveNav}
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
        <main className="flex-1 min-w-0 bg-slate-50/60 p-2 sm:p-4">
          <div className="max-w-[1540px] mx-auto bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
            {renderDashboardContent()}
          </div>
        </main>
      </div>

      {/* Floating Bottom Navigation Dock */}
      <FloatingBottomNav activeKey={activeNav} onSelect={setActiveNav} />
    </div>
  );
}
