import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { FloatingBottomNav } from './components/FloatingBottomNav';
import { CommandPalette, ToastProvider } from './superadmin/views/ui';
import {
  SuperadminProvider,
  useSuperadminStore,
} from './superadmin/controllers/SuperadminContext';
import { DEFAULT_NAV_BY_ROLE, NavItemKey, UserRole } from './types';

// Student Views
const StudentDashboardView = lazy(() =>
  import('./student/views/StudentDashboardView').then((m) => ({
    default: m.StudentDashboardView,
  })),
);

const LearningProgramView = lazy(() =>
  import('./student/views/LearningProgramView').then((m) => ({
    default: m.LearningProgramView,
  })),
);

// Admin Views
const AdminDashboardView = lazy(() =>
  import('./admin/views/AdminDashboardView').then((m) => ({
    default: m.AdminDashboardView,
  })),
);

const CourseContentView = lazy(() =>
  import('./admin/views/CourseContentView').then((m) => ({
    default: m.CourseContentView,
  })),
);

const LearnersView = lazy(() =>
  import('./admin/views/LearnersView').then((m) => ({
    default: m.LearnersView,
  })),
);

const TutorsView = lazy(() =>
  import('./admin/views/TutorsView').then((m) => ({
    default: m.TutorsView,
  })),
);

const ClassesSchedulingView = lazy(() =>
  import('./admin/views/ClassesSchedulingView').then((m) => ({
    default: m.ClassesSchedulingView,
  })),
);

const AssessmentView = lazy(() =>
  import('./admin/views/AssessmentView').then((m) => ({
    default: m.AssessmentView,
  })),
);

const MasterFeedbackView = lazy(() =>
  import('./admin/views/MasterFeedbackView').then((m) => ({
    default: m.MasterFeedbackView,
  })),
);

const SmfMonitoringView = lazy(() =>
  import('./admin/views/SmfMonitoringView').then((m) => ({
    default: m.SmfMonitoringView,
  })),
);

const ReportsAnalyticsView = lazy(() =>
  import('./admin/views/ReportsAnalyticsView').then((m) => ({
    default: m.ReportsAnalyticsView,
  })),
);

const AnnouncementsView = lazy(() =>
  import('./admin/views/AnnouncementsView').then((m) => ({
    default: m.AnnouncementsView,
  })),
);

const SettingsView = lazy(() =>
  import('./admin/views/SettingsView').then((m) => ({
    default: m.SettingsView,
  })),
);

const HelpSupportView = lazy(() =>
  import('./admin/views/HelpSupportView').then((m) => ({
    default: m.HelpSupportView,
  })),
);

// Superadmin Views
const SuperadminDashboardView = lazy(() =>
  import('./superadmin/views/SuperadminDashboardView').then((m) => ({
    default: m.SuperadminDashboardView,
  })),
);

const InstitutionsView = lazy(() =>
  import('./superadmin/views/InstitutionsView').then((m) => ({
    default: m.InstitutionsView,
  })),
);

const UserManagementView = lazy(() =>
  import('./superadmin/views/UserManagementView').then((m) => ({
    default: m.UserManagementView,
  })),
);

const ProgramCatalogueView = lazy(() =>
  import('./superadmin/views/ProgramCatalogueView').then((m) => ({
    default: m.ProgramCatalogueView,
  })),
);

const ContentManagementView = lazy(() =>
  import('./superadmin/views/ContentManagementView').then((m) => ({
    default: m.ContentManagementView,
  })),
);

const AssessmentLibraryView = lazy(() =>
  import('./superadmin/views/AssessmentLibraryView').then((m) => ({
    default: m.AssessmentLibraryView,
  })),
);

const SystemSettingsView = lazy(() =>
  import('./superadmin/views/SystemSettingsView').then((m) => ({
    default: m.SystemSettingsView,
  })),
);

const AnalyticsView = lazy(() =>
  import('./superadmin/views/AnalyticsView').then((m) => ({
    default: m.AnalyticsView,
  })),
);

const SupportHelpdeskView = lazy(() =>
  import('./superadmin/views/SupportHelpdeskView').then((m) => ({
    default: m.SupportHelpdeskView,
  })),
);

const LogsSecurityView = lazy(() =>
  import('./superadmin/views/LogsSecurityView').then((m) => ({
    default: m.LogsSecurityView,
  })),
);

// Read initial role and navigation from URL
function readInitialRoute(): { role: UserRole; nav: NavItemKey } {
  if (typeof window === 'undefined') {
    return { role: 'superadmin', nav: 'dashboard' };
  }

  const params = new URLSearchParams(window.location.search);
  const roleParam = params.get('role') as UserRole | null;

  const validRole: UserRole =
    roleParam === 'student' ||
    roleParam === 'admin' ||
    roleParam === 'superadmin'
      ? roleParam
      : 'superadmin';

  const navParam =
    (params.get('nav') as NavItemKey | null) ||
    DEFAULT_NAV_BY_ROLE[validRole];

  return {
    role: validRole,
    nav: navParam,
  };
}

function AppShell() {
  const initialRoute = readInitialRoute();

  const [currentRole, setCurrentRole] = useState<UserRole>(
    initialRoute.role,
  );

  const [activeNav, setActiveNav] = useState<NavItemKey>(
    initialRoute.nav,
  );

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  const mainRef = useRef<HTMLElement>(null);

  const { setCommandPaletteOpen } = useSuperadminStore();

  // Synchronize URL with current role and navigation
  useEffect(() => {
    mainRef.current?.scrollTo({
      top: 0,
      behavior: 'smooth',
    });

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);

      url.searchParams.set('role', currentRole);
      url.searchParams.set('nav', activeNav);

      window.history.replaceState({}, '', url.toString());
    }
  }, [currentRole, activeNav]);

  // Handle browser back and forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const next = readInitialRoute();

      setCurrentRole(next.role);
      setActiveNav(next.nav);
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const handleRoleChange = (role: UserRole) => {
    setCurrentRole(role);
    setActiveNav(DEFAULT_NAV_BY_ROLE[role]);
  };

  // Render dashboard based on selected role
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
      switch (activeNav) {
        case 'institutions':
          return <InstitutionsView />;

        case 'user-management':
          return <UserManagementView />;

        case 'program-catalogue':
          return <ProgramCatalogueView />;

        case 'content-management':
          return <ContentManagementView />;

        case 'assessment-library':
          return <AssessmentLibraryView />;

        case 'system-settings':
          return <SystemSettingsView />;

        case 'analytics':
          return <AnalyticsView />;

        case 'support-helpdesk':
          return <SupportHelpdeskView />;

        case 'logs-security':
          return <LogsSecurityView />;

        case 'dashboard':
        default:
          return (
            <SuperadminDashboardView
              onNavigate={(nav) => setActiveNav(nav)}
            />
          );
      }
    }

    // Student Views
    switch (activeNav) {
      case 'learning-program':
        return <LearningProgramView />;

      case 'home':
      default:
        return (
          <StudentDashboardView
            onNavigate={(nav) => setActiveNav(nav)}
          />
        );
    }
  };

  return (
    <div className="h-screen overflow-hidden bg-slate-50 flex flex-col font-sans text-slate-800 antialiased">
      {/* Top Main Navbar */}
      <Header
        currentRole={currentRole}
        onRoleChange={handleRoleChange}
        onToggleSidebar={() =>
          setIsSidebarCollapsed((prev) => !prev)
        }
        isSidebarCollapsed={isSidebarCollapsed}
        onOpenSearch={() => setCommandPaletteOpen(true)}
      />

      {/* Main Body */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* Sidebar */}
        <Sidebar
          currentRole={currentRole}
          activeKey={activeNav}
          onSelect={setActiveNav}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() =>
            setIsSidebarCollapsed((prev) => !prev)
          }
        />

        {/* Dashboard Main View */}
        <main
          ref={mainRef}
          className={`flex-1 min-w-0 h-full overflow-y-auto bg-slate-50/60 p-2 sm:p-4 ${
            currentRole !== 'superadmin' ? 'pb-20' : 'pb-6'
          }`}
        >
          <div
            key={`${currentRole}-${activeNav}`}
            className="animate-page-enter max-w-[1540px] mx-auto bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden"
          >
            <Suspense
              fallback={
                <div className="p-6 space-y-4">
                  <div className="h-28 rounded-2xl bg-slate-100/80 animate-pulse" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="h-24 rounded-2xl bg-slate-100/80 animate-pulse" />
                    <div className="h-24 rounded-2xl bg-slate-100/80 animate-pulse" />
                    <div className="h-24 rounded-2xl bg-slate-100/80 animate-pulse" />
                    <div className="h-24 rounded-2xl bg-slate-100/80 animate-pulse" />
                  </div>

                  <div className="h-96 rounded-2xl bg-slate-100/80 animate-pulse" />
                </div>
              }
            >
              {renderDashboardContent()}
            </Suspense>
          </div>
        </main>
      </div>

      {/* Floating Bottom Navigation Dock */}
      {currentRole !== 'superadmin' && (
        <FloatingBottomNav
          activeKey={activeNav}
          onSelect={setActiveNav}
        />
      )}

      {/* Global Command Palette */}
      <CommandPalette
        onNavigate={(nav) => {
          setCurrentRole('superadmin');
          setActiveNav(nav);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <SuperadminProvider>
        <AppShell />
      </SuperadminProvider>
    </ToastProvider>
  );
}