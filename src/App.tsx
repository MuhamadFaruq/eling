import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { FloatingBottomNav } from './components/FloatingBottomNav';
import { LoginModal, AuthUserProfile } from './components/LoginModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  AdminWelcomeModal,
  hasSeenAdminWelcome,
  markAdminWelcomeSeen,
} from './admin/views/components/AdminWelcomeModal';
import { CommandPalette, ToastProvider } from './superadmin/views/ui';
import {
  SuperadminProvider,
  useSuperadminStore,
} from './superadmin/controllers/SuperadminContext';
import { DEFAULT_NAV_BY_ROLE, NavItemKey, UserRole } from './types';
import { adminApi } from './admin/services/adminApi';
import { IS_DEMO_MODE } from './lib/appConfig';
import type { LearnSpaceTab } from './student/models/learnSpaceModel';
import type { AssessmentTab } from './student/models/assessmentTaskModel';
import type { MasterFeedbackTab } from './student/models/masterFeedbackModel';
import type { MeetElingTab } from './student/models/meetElingModel';
import type { MyProgressTab } from './student/models/myProgressModel';
import type { CalendarTab } from './student/models/calendarModel';
import type { HelpSupportTab } from './student/models/helpSupportModel';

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

const LearnSpaceView = lazy(() =>
  import('./student/views/LearnSpaceView').then((m) => ({
    default: m.LearnSpaceView,
  })),
);

const AssessmentTaskView = lazy(() =>
  import('./student/views/AssessmentTaskView').then((m) => ({
    default: m.AssessmentTaskView,
  })),
);

const MasterFeedbackView = lazy(() =>
  import('./student/views/MasterFeedbackView').then((m) => ({
    default: m.MasterFeedbackView,
  })),
);

const MeetElingView = lazy(() =>
  import('./student/views/MeetElingView').then((m) => ({
    default: m.MeetElingView,
  })),
);

const StudentETalksView = lazy(() =>
  import('./student/views/StudentETalksView').then((m) => ({
    default: m.StudentETalksView,
  })),
);

const MyProgressView = lazy(() =>
  import('./student/views/MyProgressView').then((m) => ({
    default: m.MyProgressView,
  })),
);

const CalendarView = lazy(() =>
  import('./student/views/calendar/CalendarView').then((m) => ({
    default: m.CalendarView,
  })),
);

const HelpSupportView = lazy(() =>
  import('./student/views/help/HelpSupportView').then((m) => ({
    default: m.HelpSupportView,
  })),
);

const StudentAnnouncementsView = lazy(() =>
  import('./student/views/announcements/StudentAnnouncementsView').then((m) => ({
    default: m.StudentAnnouncementsView,
  })),
);

// Public Website & Full-Page Login (Mockup Pages 1 & 2)
const PublicLandingPage = lazy(() =>
  import('./public/PublicLandingPage').then((m) => ({
    default: m.PublicLandingPage,
  })),
);

const LoginPage = lazy(() =>
  import('./public/LoginPage').then((m) => ({
    default: m.LoginPage,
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

const AdminPaymentStatusView = lazy(() =>
  import('./admin/views/PaymentStatusView').then((m) => ({
    default: m.PaymentStatusView,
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

const AdminMasterFeedbackView = lazy(() =>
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

const AdminHelpSupportView = lazy(() =>
  import('./admin/views/HelpSupportView').then((m) => ({
    default: m.HelpSupportView,
  })),
);

// Teacher Views
const TeacherDashboardView = lazy(() =>
  import('./teacher/views/TeacherDashboardView').then((m) => ({
    default: m.TeacherDashboardView,
  })),
);

const TeacherClassesView = lazy(() =>
  import('./teacher/views/TeacherClassesView').then((m) => ({
    default: m.TeacherClassesView,
  })),
);

const TeacherGradingView = lazy(() =>
  import('./teacher/views/TeacherGradingView').then((m) => ({
    default: m.TeacherGradingView,
  })),
);

const TeacherFeedbackView = lazy(() =>
  import('./teacher/views/TeacherFeedbackView').then((m) => ({
    default: m.TeacherFeedbackView,
  })),
);

const TeacherScheduleView = lazy(() =>
  import('./teacher/views/TeacherScheduleView').then((m) => ({
    default: m.TeacherScheduleView,
  })),
);

const TeacherStudentsView = lazy(() =>
  import('./teacher/views/TeacherStudentsView').then((m) => ({
    default: m.TeacherStudentsView,
  })),
);

const TeacherMaterialsView = lazy(() =>
  import('./teacher/views/TeacherMaterialsView').then((m) => ({
    default: m.TeacherMaterialsView,
  })),
);

const TeacherAttendanceView = lazy(() =>
  import('./teacher/views/TeacherAttendanceView').then((m) => ({
    default: m.TeacherAttendanceView,
  })),
);

const TeacherDiscussionsView = lazy(() =>
  import('./teacher/views/TeacherDiscussionsView').then((m) => ({
    default: m.TeacherDiscussionsView,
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
const PaymentManagementView = lazy(() =>
  import('./superadmin/views/PaymentManagementView').then((m) => ({
    default: m.PaymentManagementView,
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

// Read initial role and navigation from URL or LocalStorage
function readInitialRoute(): { role: UserRole; nav: NavItemKey } {
  if (typeof window === 'undefined') {
    return { role: 'student', nav: 'home' };
  }

  const params = new URLSearchParams(window.location.search);
  const roleParam = params.get('role') as UserRole | null;

  let validRole: UserRole = 'student';

  if (roleParam === 'student' || roleParam === 'teacher' || roleParam === 'admin' || roleParam === 'superadmin') {
    validRole = roleParam;
  } else {
    // Check saved user in localStorage
    const saved = localStorage.getItem('elingway_auth_user');
    if (saved) {
      try {
        const u = JSON.parse(saved);
        if (u.role === 'student' || u.role === 'teacher' || u.role === 'admin' || u.role === 'superadmin') {
          validRole = u.role;
        }
      } catch {
        // Fallback to student
      }
    }
  }

  let navParam =
    (params.get('nav') as NavItemKey | null) ||
    DEFAULT_NAV_BY_ROLE[validRole];

  if ((navParam as string) === 'etalks' || (navParam as string) === 'student-etalks') {
    navParam = 'e-talks';
  }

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

  // Authentication State
  const [currentUser, setCurrentUser] = useState<AuthUserProfile | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('elingway_auth_user');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          return null;
        }
      }
    }
    return null;
  });

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [showAdminWelcome, setShowAdminWelcome] = useState(false);
  const [appScreen, setAppScreen] = useState<'public' | 'login' | 'portal'>(() => {
    if (typeof window !== 'undefined') {
      const view = new URLSearchParams(window.location.search).get('view');
      if (view === 'public') return 'public';
      if (view === 'login') return 'login';
    }
    return !IS_DEMO_MODE && !currentUser ? 'public' : 'portal';
  });

  // Student Sub-Tab states
  const [learnSpaceSubTab, setLearnSpaceSubTab] = useState<LearnSpaceTab>('watch-explore');
  const [assessmentSubTab, setAssessmentSubTab] = useState<AssessmentTab>('form-focused');
  const [masterFeedbackSubTab, setMasterFeedbackSubTab] = useState<MasterFeedbackTab>('overview');
  const [meetElingSubTab, setMeetElingSubTab] = useState<MeetElingTab>('chat');
  const [progressSubTab, setProgressSubTab] = useState<MyProgressTab>('overview');
  const [calendarSubTab, setCalendarSubTab] = useState<CalendarTab>('monthly');
  const [helpSubTab, setHelpSubTab] = useState<HelpSupportTab>('help-center');

  const [attendanceFocus, setAttendanceFocus] = useState<{ classCode: string; sessionDate: string } | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  const mainRef = useRef<HTMLElement>(null);

  const { setCommandPaletteOpen, hydrateSuperadminState } = useSuperadminStore();

  useEffect(() => {
    if (currentRole === 'superadmin') {
      hydrateSuperadminState();
    }
  }, [currentRole, hydrateSuperadminState]);

  // Verify persisted session against /api/auth/me on mount/reload
  useEffect(() => {
    const token = adminApi.getToken();
    if (!token) return;
    let active = true;
    adminApi
      .getMe()
      .then((res) => {
        if (!active) return;
        if (res?.success && res.data) {
          const dbRole: UserRole =
            res.data.role === 'tutor'
              ? 'teacher'
              : res.data.role === 'program_manager'
              ? 'admin'
              : res.data.role;
          const verifiedUser: AuthUserProfile = {
            id: res.data.id,
            name: res.data.name,
            email: res.data.email,
            role: dbRole,
            avatarUrl: res.data.avatar_url || undefined,
            institutionId: res.data.institution_id,
          };
          localStorage.setItem('elingway_auth_user', JSON.stringify(verifiedUser));
          setCurrentUser(verifiedUser);
        } else if (!IS_DEMO_MODE) {
          adminApi.clearToken();
          localStorage.removeItem('elingway_auth_user');
          setCurrentUser(null);
          setIsLoginModalOpen(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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

    const handleInAppNavigate = (event: Event) => {
      const nav = (event as CustomEvent<NavItemKey>).detail;
      if (nav) setActiveNav(nav);
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('elingway:navigate', handleInAppNavigate);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('elingway:navigate', handleInAppNavigate);
    };
  }, []);

  const DEMO_ROLE_CREDENTIALS: Record<UserRole, { email: string; password: string; name: string; avatar: string }> = {
    student: { email: 'rina@student.ush.ac.id', password: 'student123', name: 'Rina Wijaya', avatar: '/image/avatar-rina.png' },
    teacher: { email: 'maya@tutor.ush.ac.id', password: 'tutor123', name: 'Dr. Maya Lin, M.Hum.', avatar: '/image/avatar-tutor-1.png' },
    admin: { email: 'karin@ush.ac.id', password: 'password123', name: 'Karin Sari Saputra', avatar: '/image/avatar-alya.png' },
    superadmin: { email: 'superadmin@elingway.id', password: 'admin123', name: 'Super Administrator', avatar: '/image/superadmin/avatar-karin.png' },
  };

  const loginForRole = (role: UserRole) => {
    const cred = DEMO_ROLE_CREDENTIALS[role];
    return adminApi.login(cred.email, cred.password).then((res) => {
      if (!res?.success || !res.data?.user) return false;
      const profile: AuthUserProfile = {
        id: res.data.user.id || role,
        name: res.data.user.name || cred.name,
        email: res.data.user.email || cred.email,
        role,
      };
      setCurrentUser(profile);
      localStorage.setItem('elingway_auth_user', JSON.stringify(profile));
      return true;
    });
  };

  const handleRoleChange = (role: UserRole, skipDemoLogin = false) => {
    if (IS_DEMO_MODE && !skipDemoLogin) {
      loginForRole(role)
        .then((ok) => {
          if (!ok) return;
          setCurrentRole(role);
          setActiveNav(DEFAULT_NAV_BY_ROLE[role]);
        })
        .catch(() => {});
      return;
    }
    setCurrentRole(role);
    setActiveNav(DEFAULT_NAV_BY_ROLE[role]);
  };

  useEffect(() => {
    if (!IS_DEMO_MODE) {
      setSessionReady(true);
      return;
    }
    const cred = DEMO_ROLE_CREDENTIALS[currentRole];
    if (currentUser?.role === currentRole && currentUser.email === cred.email) {
      setSessionReady(true);
      return;
    }
    loginForRole(currentRole)
      .catch(() => false)
      .finally(() => setSessionReady(true));
    // Align the saved account with the role already open in the address bar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLoginSuccess = (user: AuthUserProfile) => {
    setCurrentUser(user);
    handleRoleChange(user.role, true);
    if (user.role === 'admin' && !hasSeenAdminWelcome(user.id)) {
      setShowAdminWelcome(true);
    }
  };

  useEffect(() => {
    if (!sessionReady || currentRole !== 'admin' || !currentUser) return;
    if (hasSeenAdminWelcome(currentUser.id)) return;
    setShowAdminWelcome(true);
  }, [sessionReady, currentRole, currentUser]);

  const dismissAdminWelcome = () => {
    if (currentUser) markAdminWelcomeSeen(currentUser.id);
    setShowAdminWelcome(false);
  };

  const handleLogout = () => {
    adminApi.logout();
    localStorage.removeItem('elingway_auth_user');
    setCurrentUser(null);
    setShowAdminWelcome(false);
    setAppScreen('public');
  };

  // Render dashboard based on selected role
  const renderDashboardContent = () => {
    if (!sessionReady) {
      return <div className="p-6 text-sm text-slate-500">Opening your account…</div>;
    }
    if (currentRole === 'teacher') {
      switch (activeNav) {
        case 'teacher-classes':
          return (
            <TeacherClassesView
              onNavigate={(nav) => setActiveNav(nav)}
            />
          );
        case 'teacher-attendance':
          return (
            <TeacherAttendanceView
              initialClassCode={attendanceFocus?.classCode}
              initialDate={attendanceFocus?.sessionDate}
            />
          );
        case 'teacher-discussions':
          return <TeacherDiscussionsView />;
        case 'teacher-schedule':
          return (
            <TeacherScheduleView
              onOpenAttendance={(classCode, sessionDate) => {
                setAttendanceFocus({ classCode, sessionDate });
                setActiveNav('teacher-attendance');
              }}
            />
          );
        case 'teacher-grading':
          return <TeacherGradingView />;
        case 'teacher-feedback':
          return <TeacherFeedbackView />;
        case 'teacher-students':
          return (
            <TeacherStudentsView
              onNavigate={(nav) => setActiveNav(nav)}
            />
          );
        case 'teacher-materials':
          return <TeacherMaterialsView />;
        case 'announcements':
          return <AnnouncementsView />;
        case 'help':
          return <AdminHelpSupportView />;
        case 'teacher-dashboard':
        default:
          return (
            <TeacherDashboardView
              onNavigate={(nav) => setActiveNav(nav)}
            />
          );
      }
    }

    if (currentRole === 'admin') {
      switch (activeNav) {
        case 'learners':
          return <LearnersView />;
        case 'payment-status':
          return <AdminPaymentStatusView />;
        case 'masterfeedback':
          return <AdminMasterFeedbackView />;
        case 'smf-monitoring':
          return <SmfMonitoringView />;
        case 'reports-analytics':
          return <ReportsAnalyticsView />;
        case 'announcements':
          return <AnnouncementsView />;
        case 'settings':
          return <SettingsView />;
        case 'help':
          return <AdminHelpSupportView />;
        case 'classes-scheduling':
        case 'home':
        default:
          return <ClassesSchedulingView canManageTeachers={false} />;
      }
    }

    if (currentRole === 'superadmin') {
      switch (activeNav) {
        case 'institutions':
          return <InstitutionsView />;

        case 'user-management':
          return <UserManagementView />;

        case 'program-management':
          return <AdminDashboardView />;

        case 'program-catalogue':
          return <ProgramCatalogueView />;

        case 'payments':
          return <PaymentManagementView mode="payments" />;

        case 'payment-types':
          return <PaymentManagementView mode="methods" />;

        case 'course-content':
          return <CourseContentView />;

        case 'content-management':
          return <ContentManagementView />;

        case 'learners':
          return <LearnersView />;
        case 'payment-status':
          return <AdminPaymentStatusView />;

        case 'tutors':
          return <TutorsView />;

        case 'classes-scheduling':
          return <ClassesSchedulingView canManageTeachers={true} />;

        case 'assessment':
          return <AssessmentView />;

        case 'assessment-library':
          return <AssessmentLibraryView />;

        case 'smf-monitoring':
          return <SmfMonitoringView />;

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
      case 'help':
        return (
          <HelpSupportView
            currentSubTab={helpSubTab}
            onSubTabChange={setHelpSubTab}
          />
        );

      case 'announcements':
        return <StudentAnnouncementsView />;

      case 'calendar':
        return (
          <CalendarView
            currentSubTab={calendarSubTab}
            onSubTabChange={setCalendarSubTab}
            onNavigateToQuiz={() => {
              setActiveNav('assessment');
              setAssessmentSubTab('quiz');
            }}
          />
        );

      case 'progress':
        return (
          <MyProgressView
            currentSubTab={progressSubTab}
            onSubTabChange={setProgressSubTab}
            onNavigateToCalendar={() => setActiveNav('calendar')}
            onStartSpeakingPractice={() => {
              setActiveNav('meet-eling');
              setMeetElingSubTab('speaking');
            }}
          />
        );

      case 'meet-eling':
        return (
          <MeetElingView
            currentSubTab={meetElingSubTab}
            onSubTabChange={setMeetElingSubTab}
          />
        );

      case 'e-talks':
        return <StudentETalksView />;

      case 'masterfeedback':
        return (
          <MasterFeedbackView
            currentSubTab={masterFeedbackSubTab}
            onSubTabChange={setMasterFeedbackSubTab}
          />
        );

      case 'assessment':
        return (
          <AssessmentTaskView
            currentSubTab={assessmentSubTab}
            onSubTabChange={setAssessmentSubTab}
          />
        );

      case 'learnspace':
        return (
          <LearnSpaceView
            currentSubTab={learnSpaceSubTab}
            onSubTabChange={setLearnSpaceSubTab}
          />
        );

      case 'learning-program':
        return <LearningProgramView onNavigate={(nav) => setActiveNav(nav)} />;

      case 'home':
      default:
        return (
          <StudentDashboardView
            onNavigate={(nav) => setActiveNav(nav)}
          />
        );
    }
  };

  if (appScreen === 'public') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
        <PublicLandingPage
          onOpenLogin={() => setAppScreen('login')}
          onEnterDemoDashboard={IS_DEMO_MODE ? () => setAppScreen('portal') : undefined}
        />
      </Suspense>
    );
  }

  if (appScreen === 'login') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
        <LoginPage
          onLoginSuccess={(u) => {
            handleLoginSuccess(u);
            setAppScreen('portal');
          }}
          onBackToPublic={() => setAppScreen('public')}
        />
      </Suspense>
    );
  }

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
        onNavigate={(nav) => setActiveNav(nav)}
        currentUser={currentUser}
        onOpenLogin={() => setAppScreen('login')}
        onLogout={handleLogout}
      />

      {/* Main Body */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* Sidebar */}
        <Sidebar
          currentRole={currentRole}
          activeKey={activeNav}
          onSelect={(key) => {
            setActiveNav(key);
            if (key === 'learnspace' && !learnSpaceSubTab) {
              setLearnSpaceSubTab('watch-explore');
            }
            if (key === 'assessment' && !assessmentSubTab) {
              setAssessmentSubTab('form-focused');
            }
            if (key === 'masterfeedback' && !masterFeedbackSubTab) {
              setMasterFeedbackSubTab('overview');
            }
            if (key === 'meet-eling' && !meetElingSubTab) {
              setMeetElingSubTab('chat');
            }
            if (key === 'progress' && !progressSubTab) {
              setProgressSubTab('overview');
            }
            if (key === 'help' && !helpSubTab) {
              setHelpSubTab('help-center');
            }
          }}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() =>
            setIsSidebarCollapsed((prev) => !prev)
          }
          learnSpaceSubTab={learnSpaceSubTab}
          onSelectLearnSpaceSubTab={(tab) => {
            setActiveNav('learnspace');
            setLearnSpaceSubTab(tab);
          }}
          assessmentSubTab={assessmentSubTab}
          onSelectAssessmentSubTab={(tab) => {
            setActiveNav('assessment');
            setAssessmentSubTab(tab);
          }}
          masterFeedbackSubTab={masterFeedbackSubTab}
          onSelectMasterFeedbackSubTab={(tab) => {
            setActiveNav('masterfeedback');
            setMasterFeedbackSubTab(tab);
          }}
          meetElingSubTab={meetElingSubTab}
          onSelectMeetElingSubTab={(tab) => {
            setActiveNav('meet-eling');
            setMeetElingSubTab(tab);
          }}
          progressSubTab={progressSubTab}
          onSelectProgressSubTab={(tab) => {
            setActiveNav('progress');
            setProgressSubTab(tab);
          }}
          helpSubTab={helpSubTab}
          onSelectHelpSubTab={(tab) => {
            setActiveNav('help');
            setHelpSubTab(tab);
          }}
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

      {/* Floating Bottom Navigation Dock (Student & Teacher) */}
      {(currentRole === 'student' || currentRole === 'teacher') && (
        <FloatingBottomNav
          currentRole={currentRole}
          activeKey={activeNav}
          onSelect={(key) => {
            setActiveNav(key);
            if (key === 'learnspace' && !learnSpaceSubTab) {
              setLearnSpaceSubTab('watch-explore');
            }
            if (key === 'assessment' && !assessmentSubTab) {
              setAssessmentSubTab('form-focused');
            }
            if (key === 'masterfeedback' && !masterFeedbackSubTab) {
              setMasterFeedbackSubTab('overview');
            }
            if (key === 'meet-eling' && !meetElingSubTab) {
              setMeetElingSubTab('chat');
            }
            if (key === 'progress' && !progressSubTab) {
              setProgressSubTab('overview');
            }
          }}
        />
      )}

      {/* Global Command Palette */}
      <CommandPalette
        onNavigate={(nav) => {
          setCurrentRole('superadmin');
          setActiveNav(nav);
        }}
      />

      {/* Global Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => {
          if (IS_DEMO_MODE || currentUser) {
            setIsLoginModalOpen(false);
          }
        }}
        onLoginSuccess={handleLoginSuccess}
        allowClose={IS_DEMO_MODE || Boolean(currentUser)}
      />

      <AdminWelcomeModal
        isOpen={showAdminWelcome && currentRole === 'admin' && !isLoginModalOpen}
        adminName={currentUser?.name || 'Admin'}
        onClose={dismissAdminWelcome}
        onNavigate={(nav) => setActiveNav(nav)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <SuperadminProvider>
          <AppShell />
        </SuperadminProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
