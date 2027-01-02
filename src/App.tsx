import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ElingAssistant } from './components/eling/ElingAssistant';
import './components/eling/eling.css';
import type { ElingSendHandler } from './components/eling/types';
import { getAuthHeaders } from './lib/apiClient';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { FloatingBottomNav } from './components/FloatingBottomNav';
import { LoginModal, AuthUserProfile } from './components/LoginModal';
import { LogoutConfirmModal } from './components/LogoutConfirmModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicVerifyModal } from './components/PublicVerifyModal';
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
import { studentApi } from './student/services/studentApi';
import { teacherApi } from './teacher/services/teacherApi';
import { ANNOUNCEMENT_UNREAD_EVENT } from './lib/announcementShare';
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

function readSavedUser(): AuthUserProfile | null {
  if (typeof window === 'undefined') return null;
  if (!adminApi.getToken()) return null;

  const saved = localStorage.getItem('elingway_auth_user');
  if (!saved) return null;

  try {
    const u = JSON.parse(saved);
    if (
      u &&
      (u.role === 'student' ||
        u.role === 'teacher' ||
        u.role === 'admin' ||
        u.role === 'superadmin')
    ) {
      return u as AuthUserProfile;
    }
  } catch {
    // Invalid stored JSON
  }

  return null;
}

// Read initial role and navigation from saved authenticated user and URL nav
function readInitialRoute(savedUser: AuthUserProfile | null): { role: UserRole; nav: NavItemKey } {
  if (typeof window === 'undefined') {
    return { role: 'student', nav: 'home' };
  }

  const params = new URLSearchParams(window.location.search);
  const validRole: UserRole = savedUser?.role ?? 'student';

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
  const initialUser = readSavedUser();
  const initialRoute = readInitialRoute(initialUser);

  const [currentRole, setCurrentRole] = useState<UserRole>(
    initialRoute.role,
  );

  const [activeNav, setActiveNav] = useState<NavItemKey>(
    initialRoute.nav,
  );

  // Authentication State
  const [currentUser, setCurrentUser] = useState<AuthUserProfile | null>(initialUser);

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [showAdminWelcome, setShowAdminWelcome] = useState(false);
  const [appScreen, setAppScreen] = useState<'public' | 'login' | 'portal'>(() => {
    if (typeof window !== 'undefined') {
      const view = new URLSearchParams(window.location.search).get('view');
      if (view === 'public') return 'public';
      if (view === 'login') return 'login';
    }
    return initialUser ? 'portal' : 'public';
  });

  // Student Sub-Tab states
  const [learnSpaceSubTab, setLearnSpaceSubTab] = useState<LearnSpaceTab>('watch-explore');
  const [assessmentSubTab, setAssessmentSubTab] = useState<AssessmentTab | null>(null);
  const [masterFeedbackSubTab, setMasterFeedbackSubTab] = useState<MasterFeedbackTab>('overview');
  const [meetElingSubTab, setMeetElingSubTab] = useState<MeetElingTab>('chat');
  const [progressSubTab, setProgressSubTab] = useState<MyProgressTab>('overview');
  const [calendarSubTab, setCalendarSubTab] = useState<CalendarTab>('monthly');
  const [helpSubTab, setHelpSubTab] = useState<HelpSupportTab>('help-center');

  const [attendanceFocus, setAttendanceFocus] = useState<{ classCode: string; sessionDate: string } | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [unreadAnnouncementsCount, setUnreadAnnouncementsCount] = useState(0);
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

  // Fetch live unread announcement count for Student & Teacher sidebar badges
  useEffect(() => {
    if (!sessionReady || appScreen !== 'portal' || !currentUser) {
      setUnreadAnnouncementsCount(0);
      return;
    }
    if (currentRole !== 'student' && currentRole !== 'teacher') {
      setUnreadAnnouncementsCount(0);
      return;
    }

    let active = true;
    const fetchCount = async () => {
      try {
        const res =
          currentRole === 'student'
            ? await studentApi.getAnnouncementUnreadCount()
            : await teacherApi.getAnnouncementUnreadCount();
        if (active && res?.success && typeof res.data?.unreadCount === 'number') {
          setUnreadAnnouncementsCount(res.data.unreadCount);
        }
      } catch {
        // Non-blocking badge fetch
      }
    };

    void fetchCount();
    const onUnreadChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ unreadCount?: number }>).detail;
      if (typeof detail?.unreadCount === 'number') {
        setUnreadAnnouncementsCount(Math.max(0, detail.unreadCount));
      }
    };
    window.addEventListener(ANNOUNCEMENT_UNREAD_EVENT, onUnreadChanged);
    return () => {
      active = false;
      window.removeEventListener(ANNOUNCEMENT_UNREAD_EVENT, onUnreadChanged);
    };
  }, [sessionReady, appScreen, currentRole, currentUser]);

  // Verify persisted session against /api/auth/me on mount/reload
  useEffect(() => {
    const token = adminApi.getToken();
    if (!token) {
      localStorage.removeItem('elingway_auth_user');
      setCurrentUser(null);
      setSessionReady(true);
      return;
    }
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
          setCurrentRole(dbRole);
        } else {
          adminApi.clearToken();
          localStorage.removeItem('elingway_auth_user');
          setCurrentUser(null);
          setAppScreen('login');
        }
      })
      .catch(() => {
        if (!active) return;
        adminApi.clearToken();
        localStorage.removeItem('elingway_auth_user');
        setCurrentUser(null);
        setAppScreen('login');
      })
      .finally(() => {
        if (active) setSessionReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const portalHistoryInitializedRef = useRef(false);
  const isPopStateNavRef = useRef(false);

  // Synchronize URL & browser history stack so Back navigates menus inside portal,
  // and only triggers Logout confirmation when leaving the portal root.
  useEffect(() => {
    mainRef.current?.scrollTo({
      top: 0,
      behavior: 'smooth',
    });

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);

      if (appScreen === 'portal' && currentUser) {
        url.searchParams.delete('view');
        url.searchParams.set('role', currentRole);
        url.searchParams.set('nav', activeNav);

        if (isPopStateNavRef.current) {
          isPopStateNavRef.current = false;
        } else if (!portalHistoryInitializedRef.current) {
          portalHistoryInitializedRef.current = true;
          // Base exit sentinel at portal entry so pressing Back from the first menu triggers confirmation
          window.history.replaceState({ elingwayExitSentinel: true }, '', url.toString());
          window.history.pushState(
            { elingwayPortalPage: true, role: currentRole, nav: activeNav },
            '',
            url.toString()
          );
        } else {
          const cur = window.history.state as {
            elingwayPortalPage?: boolean;
            role?: UserRole;
            nav?: NavItemKey;
          } | null;
          if (!(cur?.elingwayPortalPage && cur.role === currentRole && cur.nav === activeNav)) {
            window.history.pushState(
              { elingwayPortalPage: true, role: currentRole, nav: activeNav },
              '',
              url.toString()
            );
          }
        }
      } else {
        portalHistoryInitializedRef.current = false;
        isPopStateNavRef.current = false;
        url.searchParams.delete('role');
        url.searchParams.delete('nav');
        if (appScreen === 'public') {
          url.searchParams.set('view', 'public');
        } else {
          url.searchParams.delete('view');
        }
        window.history.replaceState({}, '', url.toString());
      }
    }
  }, [appScreen, currentUser, currentRole, activeNav]);

  // Allow Back/Forward between in-portal menus; prompt logout confirmation only when exiting portal
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (appScreen === 'portal' && currentUser) {
        const st = event.state as {
          elingwayPortalPage?: boolean;
          elingwayExitSentinel?: boolean;
          role?: UserRole;
          nav?: NavItemKey;
        } | null;

        if (st?.elingwayPortalPage && st.nav) {
          isPopStateNavRef.current = true;
          if (st.role && st.role !== currentRole && (IS_DEMO_MODE || st.role === currentUser.role)) {
            setCurrentRole(st.role);
          }
          setActiveNav(st.nav);
          return;
        }

        // User stepped back past the first portal page (exit sentinel) -> keep portal page and ask confirmation
        const url = new URL(window.location.href);
        url.searchParams.delete('view');
        url.searchParams.set('role', currentRole);
        url.searchParams.set('nav', activeNav);
        window.history.pushState(
          { elingwayPortalPage: true, role: currentRole, nav: activeNav },
          '',
          url.toString()
        );
        setIsLogoutConfirmOpen(true);
        return;
      }

      const savedUser = readSavedUser();
      const next = readInitialRoute(savedUser);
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
  }, [appScreen, currentUser, currentRole, activeNav]);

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
        .catch(() => { });
      return;
    }
    setCurrentRole(role);
    setActiveNav(DEFAULT_NAV_BY_ROLE[role]);
  };

  const handleLoginSuccess = (user: AuthUserProfile) => {
    setCurrentUser(user);
    setSessionNotice(null);
    setSessionReady(true);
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

  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    const onSessionExpired = () => {
      localStorage.removeItem('elingway_auth_user');
      setCurrentUser(null);
      setShowAdminWelcome(false);
      setSessionNotice('Your session has expired or was revoked. Please sign in again.');
      setIsLoginModalOpen(true);
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    window.addEventListener('elingway:session-expired', onSessionExpired);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('elingway:session-expired', onSessionExpired);
    };
  }, []);

  const dismissAdminWelcome = () => {
    if (currentUser) markAdminWelcomeSeen(currentUser.id);
    setShowAdminWelcome(false);
  };

  const handleLogout = () => {
    setIsLogoutConfirmOpen(false);
    adminApi.logout();
    localStorage.removeItem('elingway_auth_user');
    setCurrentUser(null);
    setShowAdminWelcome(false);
    setAppScreen('login');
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
          return <AnnouncementsView portalRole="teacher" />;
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
          return <LearnersView portalRole="admin" />;
        case 'payment-status':
          return <AdminPaymentStatusView />;
        case 'masterfeedback':
          return <AdminMasterFeedbackView />;
        case 'smf-monitoring':
          return <SmfMonitoringView />;
        case 'reports-analytics':
          return <ReportsAnalyticsView />;
        case 'announcements':
          return <AnnouncementsView portalRole="admin" />;
        case 'settings':
          return <SettingsView />;
        case 'help':
          return <AdminHelpSupportView />;
        case 'classes-scheduling':
          return <ClassesSchedulingView canManageTeachers={false} />;
        case 'home':
        default:
          return <AdminDashboardView portalRole="admin" />;
      }
    }

    if (currentRole === 'superadmin') {
      switch (activeNav) {
        case 'institutions':
          return <InstitutionsView />;

        case 'user-management':
          return <UserManagementView />;

        case 'program-management':
          return <AdminDashboardView portalRole="superadmin" />;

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
          return <LearnersView portalRole="superadmin" />;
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

        case 'announcements':
          return <AnnouncementsView portalRole="superadmin" />;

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
            onOpenLearnSpace={() => setActiveNav('learnspace')}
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

  const isAssessmentActive =
    appScreen === 'portal' && currentRole === 'student' && activeNav === 'assessment';

  const elingContext = useMemo(
    () => ({
      page:
        appScreen === 'public'
          ? '/'
          : appScreen === 'login'
            ? '/login'
            : `/${currentRole}/${activeNav}`,
      role: appScreen === 'portal' ? currentRole : 'public',
      assessment: isAssessmentActive,
    }),
    [appScreen, currentRole, activeNav, isAssessmentActive]
  );

  const elingEnabled = (import.meta as any)?.env?.VITE_ELING_ENABLED !== 'false';

  const sanitizeElingText = useCallback((text: string) => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\s*[—–]\s*/g, ', ')
      .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }, []);

  const handleElingSendMessage = useCallback<ElingSendHandler>(async (request, callbacks) => {
    const response = await fetch('/api/eling/chat', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(request),
    });

    if (response.ok) {
      const data = (await response.json()) as Record<string, unknown>;
      const text = sanitizeElingText(String(data.reply ?? data.text ?? data.message ?? ''));
      if (!text) throw new Error('Eling chat endpoint returned no reply');
      callbacks.onToken?.(text);
      const rawMood = data.mood;
      const mood =
        rawMood === 'talk' || rawMood === 'happy' || rawMood === 'confused' || rawMood === 'sleep'
          ? rawMood
          : 'talk';
      return { text, mood };
    }

    // Graceful fallback if backend deployment has not yet picked up /api/eling/chat (HTTP 404)
    if (response.status === 404) {
      if (appScreen === 'portal' && currentRole === 'student' && currentUser) {
        const studentRes = await fetch('/api/student/ai-chat', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            message: request.message,
            contextModule: request.context.page || 'meet-eling',
            unitTitle: request.context.unit,
          }),
        });
        if (studentRes.ok) {
          const json = (await studentRes.json()) as { data?: { aiReply?: string } };
          const text = sanitizeElingText(String(json?.data?.aiReply || ''));
          if (text) {
            callbacks.onToken?.(text);
            return { text, mood: 'talk' };
          }
        }
      }

      const mappedHistory = request.history.slice(-8).map((h) => ({
        sender: h.role === 'user' ? 'visitor' : 'eling',
        text: h.content.slice(0, 600),
      }));
      const publicRes = await fetch('/api/public/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: request.message.slice(0, 400),
          history: mappedHistory,
        }),
      });
      if (publicRes.ok) {
        const json = (await publicRes.json()) as { data?: { reply?: string } };
        const text = sanitizeElingText(String(json?.data?.reply || ''));
        if (text) {
          callbacks.onToken?.(text);
          return { text, mood: 'talk' };
        }
      }
    }

    throw new Error(`Eling chat endpoint ${response.status}`);
  }, [appScreen, currentRole, currentUser, sanitizeElingText]);

  const renderScreen = () => {
    if (appScreen === 'public') {
      return (
        <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
          <PublicLandingPage
            onOpenLogin={() => setAppScreen('login')}
          />
        </Suspense>
      );
    }

    if (appScreen === 'login' || !currentUser) {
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
        onLogout={() => setIsLogoutConfirmOpen(true)}
      />

      {/* Main Body */}
      {isOffline && (
        <div
          role="status"
          className="bg-amber-500 text-slate-950 text-xs font-bold px-4 py-1.5 text-center shrink-0"
        >
          You are currently offline. Changes cannot be saved until your internet connection returns.
        </div>
      )}
      {sessionNotice && (
        <div
          role="alert"
          className="bg-rose-600 text-white text-xs font-bold px-4 py-1.5 text-center shrink-0 flex items-center justify-center gap-3"
        >
          <span>{sessionNotice}</span>
          <button
            type="button"
            onClick={() => setSessionNotice(null)}
            className="underline hover:opacity-80 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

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
            if (key === 'assessment') {
              setAssessmentSubTab(null);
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
          unreadAnnouncementsCount={unreadAnnouncementsCount}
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
          className={`flex-1 min-w-0 h-full overflow-y-auto bg-slate-50/60 p-2 sm:p-4 ${currentRole !== 'superadmin' ? 'pb-20' : 'pb-6'
            }`}
        >
          <div
            key={`${currentRole}-${activeNav}`}
            className="animate-page-enter max-w-[1540px] mx-auto bg-white rounded-2xl border border-slate-100 shadow-xs overflow-x-clip"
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
              <ErrorBoundary key={`${currentRole}-${activeNav}`}>
                {renderDashboardContent()}
              </ErrorBoundary>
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
            if (key === 'assessment') {
              setAssessmentSubTab(null);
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

      <LogoutConfirmModal
        isOpen={isLogoutConfirmOpen}
        userName={currentUser?.name}
        onCancel={() => setIsLogoutConfirmOpen(false)}
        onConfirm={handleLogout}
      />
    </div>
    );
  };

  return (
    <>
      {renderScreen()}
      <ElingAssistant
        key={currentUser ? `eling-user-${currentUser.id}` : 'eling-guest'}
        enabled={elingEnabled}
        locale="en"
        assetBasePath="/eling"
        assessment={isAssessmentActive}
        context={elingContext}
        onSendMessage={handleElingSendMessage}
      />
    </>
  );
}

export default function App() {
  const [verifyCode, setVerifyCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const code = new URLSearchParams(window.location.search).get('verify');
    return code && code.trim() ? code.trim() : null;
  });

  const handleCloseVerify = () => {
    setVerifyCode(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('verify');
      window.history.replaceState({}, '', url.toString());
    }
  };

  return (
    <ErrorBoundary>
      <ToastProvider>
        <SuperadminProvider>
          <AppShell />
          {verifyCode && (
            <PublicVerifyModal code={verifyCode} onClose={handleCloseVerify} />
          )}
        </SuperadminProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
