import React, { useEffect, useState } from 'react';
import {
  Home,
  BookOpen,
  LayoutGrid,
  CheckSquare,
  MessageSquare,
  Users,
  BarChart3,
  Calendar,
  HelpCircle,
  Landmark,
  BookOpenText,
  CreditCard,
  FileText,
  ClipboardList,
  Settings,
  ChartColumn,
  Headset,
  ShieldCheck,
  Layers,
  UserCheck,
  Megaphone,
  Activity,
  Bot,
  Play,
  Gamepad2,
  BookMarked,
  ListFilter,
  Trophy,
  BarChart2,
  Sparkles,
  Compass,
  Mic,
  PenTool,
  History,
  LineChart,
  Target,
  LifeBuoy,
  FileQuestion,
  PlayCircle,
  CalendarCheck,
  Radio,
} from 'lucide-react';

import { NavItemKey, UserRole } from '../types';
import { LearnSpaceTab } from '../student/models/learnSpaceModel';
import { AssessmentTab } from '../student/models/assessmentTaskModel';
import { MasterFeedbackTab } from '../student/models/masterFeedbackModel';
import { MeetElingTab } from '../student/models/meetElingModel';
import { MyProgressTab } from '../student/models/myProgressModel';
import { HelpSupportTab } from '../student/models/helpSupportModel';

interface SidebarProps {
  currentRole: UserRole;
  activeKey: NavItemKey;
  onSelect: (key: NavItemKey) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  learnSpaceSubTab?: LearnSpaceTab;
  onSelectLearnSpaceSubTab?: (tab: LearnSpaceTab) => void;
  assessmentSubTab?: AssessmentTab;
  onSelectAssessmentSubTab?: (tab: AssessmentTab) => void;
  masterFeedbackSubTab?: MasterFeedbackTab;
  onSelectMasterFeedbackSubTab?: (tab: MasterFeedbackTab) => void;
  meetElingSubTab?: MeetElingTab;
  onSelectMeetElingSubTab?: (tab: MeetElingTab) => void;
  progressSubTab?: MyProgressTab;
  onSelectProgressSubTab?: (tab: MyProgressTab) => void;
  helpSubTab?: HelpSupportTab;
  onSelectHelpSubTab?: (tab: HelpSupportTab) => void;
  unreadAnnouncementsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRole,
  activeKey,
  onSelect,
  isCollapsed,
  onToggleCollapse,
  learnSpaceSubTab = 'watch-explore',
  onSelectLearnSpaceSubTab,
  assessmentSubTab = 'form-focused',
  onSelectAssessmentSubTab,
  masterFeedbackSubTab = 'overview',
  onSelectMasterFeedbackSubTab,
  meetElingSubTab = 'chat',
  onSelectMeetElingSubTab,
  progressSubTab = 'overview',
  onSelectProgressSubTab,
  helpSubTab = 'help-center',
  onSelectHelpSubTab,
  unreadAnnouncementsCount = 0,
}) => {
  const isSuperadmin = currentRole === 'superadmin';
  const isRoleAdmin = currentRole === 'admin';
  const isStudent = currentRole === 'student';
  const isTeacher = currentRole === 'teacher';

  const [hoveredTip, setHoveredTip] = useState<{
    label: string;
    top: number;
    left: number;
  } | null>(null);

  useEffect(() => {
    if (!isCollapsed) setHoveredTip(null);
  }, [isCollapsed]);

  const showCollapsedTip = (label: string, el: HTMLElement) => {
    if (!isCollapsed) return;
    const rect = el.getBoundingClientRect();
    setHoveredTip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  // Navigation items for Teacher / Tutor
  const teacherNavItems: {
    key: NavItemKey;
    label: string;
    icon: React.ReactNode;
  }[] = [
      {
        key: 'teacher-dashboard',
        label: 'Tutor Dashboard',
        icon: <Home className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'teacher-classes',
        label: 'My Classes & Roster',
        icon: <Layers className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'teacher-attendance',
        label: 'Session Attendance',
        icon: <CalendarCheck className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'teacher-discussions',
        label: 'Course Discussions',
        icon: <MessageSquare className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'teacher-schedule',
        label: 'Teaching Calendar',
        icon: <Calendar className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'teacher-grading',
        label: 'Assessment & Grading',
        icon: <CheckSquare className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'teacher-feedback',
        label: 'MasterFeedback Hub',
        icon: <MessageSquare className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'teacher-students',
        label: 'Learners Directory',
        icon: <Users className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'teacher-materials',
        label: 'Teaching Materials',
        icon: <BookOpen className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'announcements',
        label: 'Announcements',
        icon: <Megaphone className="w-4 h-4 shrink-0" />,
      },
    ];

  // Navigation items for Student
  const studentNavItems: {
    key: NavItemKey;
    label: string;
    icon: React.ReactNode;
  }[] = [
      {
        key: 'home',
        label: 'Home',
        icon: <Home className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'learning-program',
        label: 'My Learning Program',
        icon: <BookOpen className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'learnspace',
        label: 'LearnSpace',
        icon: <LayoutGrid className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'assessment',
        label: 'Assessment Tasks',
        icon: <CheckSquare className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'masterfeedback',
        label: 'MasterFeedback',
        icon: <MessageSquare className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'meet-eling',
        label: 'Meet Eling',
        icon: <Bot className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'e-talks',
        label: 'Student ETalks',
        icon: <Radio className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'progress',
        label: 'My Progress',
        icon: <BarChart3 className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'calendar',
        label: 'Calendar',
        icon: <Calendar className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'announcements',
        label: 'Announcements',
        icon: <Megaphone className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'help',
        label: 'Help & Support',
        icon: <HelpCircle className="w-4 h-4 shrink-0" />,
      },
    ];

  // Sub-items for Student Views
  const learnSpaceSubItems = [
    { key: 'watch-explore' as const, label: 'Watch & Explore', icon: <Play className="w-3 h-3 fill-current" /> },
    { key: 'gamified' as const, label: 'Gamified Comprehension', icon: <Gamepad2 className="w-3 h-3" /> },
    { key: 'smartbook' as const, label: 'SmartBook', icon: <BookMarked className="w-3 h-3" /> },
  ];

  const assessmentSubItems = [
    { key: 'form-focused' as const, label: 'Form-focused Task', icon: <ListFilter className="w-3 h-3" /> },
    { key: 'quiz' as const, label: 'Quiz', icon: <Gamepad2 className="w-3 h-3" /> },
    { key: 'individual' as const, label: 'Individual Assignment', icon: <FileText className="w-3 h-3" /> },
    { key: 'group' as const, label: 'Group Assignment', icon: <Users className="w-3 h-3" /> },
    { key: 'achievement' as const, label: 'Achievement Test', icon: <Trophy className="w-3 h-3" /> },
  ];

  const masterFeedbackSubItems = [
    { key: 'overview' as const, label: 'Feedback Overview', icon: <BarChart2 className="w-3 h-3" /> },
    { key: 'my-feedback' as const, label: 'My Feedback', icon: <MessageSquare className="w-3 h-3" /> },
    { key: 'by-skill' as const, label: 'Feedback by Skill', icon: <Sparkles className="w-3 h-3" /> },
    { key: 'tutor-feedback' as const, label: 'Tutor Feedback', icon: <Users className="w-3 h-3" /> },
  ];

  const meetElingSubItems = [
    { key: 'chat' as const, label: 'Chat with Eling', icon: <MessageSquare className="w-3 h-3" /> },
    { key: 'scenarios' as const, label: 'Practice Scenarios', icon: <Compass className="w-3 h-3" /> },
    { key: 'speaking' as const, label: 'Speaking Practice', icon: <Mic className="w-3 h-3" /> },
    { key: 'writing' as const, label: 'Writing Assistant', icon: <PenTool className="w-3 h-3" /> },
    { key: 'support' as const, label: 'Learning Support', icon: <BookOpen className="w-3 h-3" /> },
    { key: 'conversations' as const, label: 'My Conversation', icon: <History className="w-3 h-3" /> },
  ];

  const progressSubItems = [
    { key: 'overview' as const, label: 'Progress Overview', icon: <BarChart2 className="w-3 h-3" /> },
    { key: 'skills' as const, label: 'Skills Progress', icon: <Sparkles className="w-3 h-3" /> },
    { key: 'assessment-results' as const, label: 'Assessment Results', icon: <CheckSquare className="w-3 h-3" /> },
    { key: 'analytics' as const, label: 'Learning Analytics', icon: <LineChart className="w-3 h-3" /> },
    { key: 'goals-plan' as const, label: 'Goals & Plan', icon: <Target className="w-3 h-3" /> },
  ];

  const helpSubItems = [
    { key: 'help-center' as const, label: 'Help Center', icon: <LifeBuoy className="w-3 h-3" /> },
    { key: 'submit-request' as const, label: 'Submit a Request', icon: <FileQuestion className="w-3 h-3" /> },
    { key: 'live-chat' as const, label: 'Live Chat', icon: <MessageSquare className="w-3 h-3" /> },
    { key: 'tutorials-guides' as const, label: 'Tutorials & Guides', icon: <PlayCircle className="w-3 h-3" /> },
    { key: 'faqs' as const, label: 'FAQs', icon: <HelpCircle className="w-3 h-3" /> },
  ];

  // Navigation items for Admin (Operational: Learners, Classes & Scheduling, MasterFeedback, Reports, Announcements, Settings)
  const adminNavItems: {
    key: NavItemKey;
    label: string;
    icon: React.ReactNode;
  }[] = [
      {
        key: 'home',
        label: 'Overview',
        icon: <Home className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'learners',
        label: 'Learners',
        icon: <Users className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'payment-status',
        label: 'Payment Status',
        icon: <CreditCard className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'classes-scheduling',
        label: 'Classes & Scheduling',
        icon: <Calendar className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'masterfeedback',
        label: 'MasterFeedback',
        icon: <MessageSquare className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'smf-monitoring',
        label: 'SMF Monitoring',
        icon: <Activity className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'reports-analytics',
        label: 'Reports & Analytics',
        icon: <BarChart3 className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'announcements',
        label: 'Announcements',
        icon: <Megaphone className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'settings',
        label: 'Settings',
        icon: <Settings className="w-4 h-4 shrink-0" />,
      },
    ];

  // Navigation items for Superadmin (Grouped Platform & Academic Control)
  const superadminNavItems: {
    key: NavItemKey;
    label: string;
    icon: React.ReactNode;
    section?: string;
  }[] = [
      {
        key: 'dashboard',
        label: 'Dashboard',
        icon: <Home className="w-4 h-4 shrink-0" />,
        section: 'Overview',
      },
      {
        key: 'institutions',
        label: 'Institutions',
        icon: <Landmark className="w-4 h-4 shrink-0" />,
        section: 'Tenants & People',
      },
      {
        key: 'user-management',
        label: 'User Management',
        icon: <Users className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'learners',
        label: 'Learners Roster',
        icon: <Users className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'tutors',
        label: 'Tutors Roster',
        icon: <UserCheck className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'program-management',
        label: 'Campus Overview',
        icon: <Layers className="w-4 h-4 shrink-0" />,
        section: 'Curriculum & Exams',
      },
      {
        key: 'program-catalogue',
        label: 'Program Catalogue & Pricing',
        icon: <BookOpenText className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'course-content',
        label: 'Course Builder',
        icon: <BookOpen className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'content-management',
        label: 'Course Approval Queue',
        icon: <FileText className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'classes-scheduling',
        label: 'Classes & Scheduling',
        icon: <Calendar className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'assessment',
        label: 'Assessment Monitor',
        icon: <CheckSquare className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'assessment-library',
        label: 'Exam & Question Bank',
        icon: <ClipboardList className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'payments',
        label: 'Payments & Access',
        icon: <CreditCard className="w-4 h-4 shrink-0" />,
        section: 'Finance & Quality',
      },
      {
        key: 'smf-monitoring',
        label: 'SMF Monitoring',
        icon: <Activity className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'analytics',
        label: 'Analytics & Reports',
        icon: <ChartColumn className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'announcements',
        label: 'Announcements',
        icon: <Megaphone className="w-4 h-4 shrink-0" />,
        section: 'Platform',
      },
      {
        key: 'system-settings',
        label: 'System Settings',
        icon: <Settings className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'support-helpdesk',
        label: 'Support & Helpdesk',
        icon: <Headset className="w-4 h-4 shrink-0" />,
      },
      {
        key: 'logs-security',
        label: 'Logs & Security',
        icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
      },
    ];

  const navItems: {
    key: NavItemKey;
    label: string;
    icon: React.ReactNode;
    section?: string;
  }[] = isSuperadmin
    ? superadminNavItems
    : isRoleAdmin
      ? adminNavItems
      : isTeacher
        ? teacherNavItems
        : studentNavItems;

  const activeClasses = isSuperadmin
    ? 'bg-[#EDE9FE] text-[#5B21B6] font-bold shadow-[0_2px_8px_-2px_rgba(91,33,182,0.18)]'
    : isTeacher
      ? 'bg-teal-50 text-teal-800 font-bold shadow-2xs'
      : 'bg-[#E3F4EA] text-[#1E7E44] font-bold shadow-2xs';

  const activeIconClass = isSuperadmin
    ? 'text-[#5B21B6]'
    : isTeacher
      ? 'text-teal-600'
      : 'text-[#1E7E44]';

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {!isCollapsed && (
        <div
          aria-hidden
          onClick={onToggleCollapse}
          className="fixed inset-0 top-14 bg-white/40 backdrop-blur-md z-20 md:hidden"
        />
      )}

      <aside
        onScroll={() => {
          if (hoveredTip) setHoveredTip(null);
        }}
        className={`h-full overflow-y-auto overflow-x-hidden shrink-0 pt-3 pb-4 px-2.5 flex flex-col justify-between bg-white border-r border-slate-100/80 select-none transition-all duration-300 ease-in-out z-30 fixed md:static inset-y-14 md:inset-y-0 left-0 ${isCollapsed
          ? '-translate-x-full md:translate-x-0 w-52 md:w-16'
          : 'translate-x-0 w-56 shadow-xl md:shadow-none'
          }`}
      >
        {/* Top Navigation Items */}
        <nav aria-label="Main navigation" className="space-y-1">
          {navItems.map((item) => {
            const isPayments = isSuperadmin && item.key === 'payments';
            const isActive =
              activeKey === item.key ||
              (isPayments && activeKey === 'payment-types');
            const isLearnSpace = isStudent && item.key === 'learnspace';
            const isAssessment = isStudent && item.key === 'assessment';
            const isMasterFeedback = isStudent && item.key === 'masterfeedback';
            const isMeetEling = isStudent && item.key === 'meet-eling';
            const isProgress = isStudent && item.key === 'progress';
            const isHelp = isStudent && item.key === 'help';

            return (
              <div key={item.key} className="space-y-1">
                {item.section && !isCollapsed && (
                  <p className="px-3 pt-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {item.section}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setHoveredTip(null);
                    onSelect(item.key);

                    if (
                      typeof window !== 'undefined' &&
                      window.innerWidth < 768 &&
                      !isCollapsed
                    ) {
                      onToggleCollapse();
                    }
                  }}
                  onMouseEnter={(e) => showCollapsedTip(item.label, e.currentTarget)}
                  onMouseLeave={() => setHoveredTip(null)}
                  onFocus={(e) => showCollapsedTip(item.label, e.currentTarget)}
                  onBlur={() => setHoveredTip(null)}
                  aria-label={isCollapsed ? item.label : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative w-full flex items-center rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer ${isCollapsed
                    ? 'px-0 py-2.5 justify-center'
                    : 'px-3 py-2.5 gap-3'
                    } ${isActive
                      ? activeClasses
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                >
                  {isActive && (
                    <span
                      aria-hidden
                      className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full ${isSuperadmin ? 'bg-[#5B21B6]' : 'bg-[#1E7E44]'
                        }`}
                    />
                  )}

                  <span
                    className={`relative transition-transform duration-200 group-hover:scale-110 ${isActive ? activeIconClass : 'text-slate-600'
                      }`}
                  >
                    {item.icon}
                    {isCollapsed &&
                      item.key === 'announcements' &&
                      unreadAnnouncementsCount > 0 && (
                        <span
                          aria-label={`${unreadAnnouncementsCount} unread announcements`}
                          className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center ring-2 ring-white"
                        >
                          {unreadAnnouncementsCount > 9 ? '9+' : unreadAnnouncementsCount}
                        </span>
                      )}
                  </span>

                  {!isCollapsed && (
                    <span className="truncate whitespace-nowrap flex-1 text-left">
                      {item.label}
                    </span>
                  )}

                  {!isCollapsed &&
                    item.key === 'announcements' &&
                    unreadAnnouncementsCount > 0 && (
                      <span
                        aria-label={`${unreadAnnouncementsCount} unread announcements`}
                        className="ml-auto px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none shrink-0"
                      >
                        {unreadAnnouncementsCount > 99 ? '99+' : unreadAnnouncementsCount}
                      </span>
                    )}
                </button>

                {/* Sub-items for Superadmin Payments & Access */}
                {isPayments && isActive && !isCollapsed && (
                  <div className="pl-6 pr-1 space-y-1 animate-in fade-in duration-200">
                    {[
                      { key: 'payments' as const, label: 'Payments & ACC', icon: <CreditCard className="w-3 h-3" /> },
                      { key: 'payment-types' as const, label: 'Payment Types', icon: <Landmark className="w-3 h-3" /> },
                    ].map((sub) => {
                      const isSubActive = activeKey === sub.key;
                      return (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => onSelect(sub.key)}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer text-left ${isSubActive
                            ? 'text-[#5B21B6] bg-purple-50 font-bold'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                            }`}
                        >
                          <span className="shrink-0">{sub.icon}</span>
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Sub-items for LearnSpace */}
                {isLearnSpace && isActive && !isCollapsed && (
                  <div className="pl-6 pr-1 space-y-1 animate-in fade-in duration-200">
                    {learnSpaceSubItems.map((sub) => {
                      const isSubActive = learnSpaceSubTab === sub.key;
                      return (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => {
                            onSelect('learnspace');
                            onSelectLearnSpaceSubTab?.(sub.key);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer text-left ${isSubActive
                            ? 'text-[#1E7E44] bg-[#E3F4EA]/70 font-bold'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                            }`}
                        >
                          <span className="shrink-0">{sub.icon}</span>
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Sub-items for Assessment Tasks */}
                {isAssessment && isActive && !isCollapsed && (
                  <div className="pl-6 pr-1 space-y-1 animate-in fade-in duration-200">
                    {assessmentSubItems.map((sub) => {
                      const isSubActive = assessmentSubTab === sub.key;
                      return (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => {
                            onSelect('assessment');
                            onSelectAssessmentSubTab?.(sub.key);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer text-left ${isSubActive
                            ? 'text-[#1E7E44] bg-[#E3F4EA]/70 font-bold'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                            }`}
                        >
                          <span className="shrink-0">{sub.icon}</span>
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Sub-items for MasterFeedback */}
                {isMasterFeedback && isActive && !isCollapsed && (
                  <div className="pl-6 pr-1 space-y-1 animate-in fade-in duration-200">
                    {masterFeedbackSubItems.map((sub) => {
                      const isSubActive = masterFeedbackSubTab === sub.key;
                      return (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => {
                            onSelect('masterfeedback');
                            onSelectMasterFeedbackSubTab?.(sub.key);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer text-left ${isSubActive
                            ? 'text-[#1E7E44] bg-[#E3F4EA]/70 font-bold'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                            }`}
                        >
                          <span className="shrink-0">{sub.icon}</span>
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Sub-items for Meet Eling */}
                {isMeetEling && isActive && !isCollapsed && (
                  <div className="pl-6 pr-1 space-y-1 animate-in fade-in duration-200">
                    {meetElingSubItems.map((sub) => {
                      const isSubActive = meetElingSubTab === sub.key;
                      return (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => {
                            onSelect('meet-eling');
                            onSelectMeetElingSubTab?.(sub.key);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer text-left ${isSubActive
                            ? 'text-[#1E7E44] bg-[#E3F4EA]/70 font-bold'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                            }`}
                        >
                          <span className="shrink-0">{sub.icon}</span>
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Sub-items for My Progress */}
                {isProgress && isActive && !isCollapsed && (
                  <div className="pl-6 pr-1 space-y-1 animate-in fade-in duration-200">
                    {progressSubItems.map((sub) => {
                      const isSubActive = progressSubTab === sub.key;
                      return (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => {
                            onSelect('progress');
                            onSelectProgressSubTab?.(sub.key);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer text-left ${isSubActive
                            ? 'text-[#1E7E44] bg-[#E3F4EA]/70 font-bold'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                            }`}
                        >
                          <span className="shrink-0">{sub.icon}</span>
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Sub-items for Help & Support */}
                {isHelp && isActive && !isCollapsed && (
                  <div className="pl-6 pr-1 space-y-1 animate-in fade-in duration-200">
                    {helpSubItems.map((sub) => {
                      const isSubActive = helpSubTab === sub.key;
                      return (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => {
                            onSelect('help');
                            onSelectHelpSubTab?.(sub.key);
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer text-left ${isSubActive
                            ? 'text-[#1E7E44] bg-[#E3F4EA]/70 font-bold'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                            }`}
                        >
                          <span className="shrink-0">{sub.icon}</span>
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Section */}
        {((isRoleAdmin || isTeacher) || (isTeacher && !isCollapsed) || (isStudent && !isCollapsed)) && (
          <div className="mt-4 pt-2 space-y-2.5">
            {/* Admin / Teacher Help & Support */}
            {(isRoleAdmin || isTeacher) && (
              <button
                type="button"
                onClick={() => {
                  setHoveredTip(null);
                  onSelect('help');
                }}
                onMouseEnter={(e) => showCollapsedTip('Help & Support', e.currentTarget)}
                onMouseLeave={() => setHoveredTip(null)}
                onFocus={(e) => showCollapsedTip('Help & Support', e.currentTarget)}
                onBlur={() => setHoveredTip(null)}
                aria-label={isCollapsed ? 'Help & Support' : undefined}
                className={`w-full flex items-center rounded-xl text-xs font-medium transition-all cursor-pointer ${isCollapsed
                  ? 'px-0 py-2.5 justify-center'
                  : 'px-3 py-2.5 gap-3'
                  } ${activeKey === 'help'
                    ? 'bg-teal-50 text-teal-800 font-bold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
              >
                <span
                  className={
                    activeKey === 'help'
                      ? 'text-teal-600'
                      : 'text-slate-400'
                  }
                >
                  <HelpCircle className="w-4 h-4 shrink-0" />
                </span>

                {!isCollapsed && (
                  <span className="truncate whitespace-nowrap">
                    Help & Support
                  </span>
                )}
              </button>
            )}

            {/* Teacher Educator Card */}
            {isTeacher && !isCollapsed && (
              <div className="rounded-2xl bg-gradient-to-b from-teal-50 to-emerald-50 border border-teal-100/90 p-3.5 relative overflow-hidden flex flex-col shadow-2xs">
                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-teal-900 leading-tight">
                    Educator Workspace
                  </h4>
                  <p className="text-[10.5px] text-teal-700 font-semibold mt-0.5 leading-snug">
                    Inspire, Teach & Empower!
                  </p>
                </div>
                <div className="mt-2 flex justify-center">
                  <img
                    src="/image/hero-eling-robot-cropped.jpeg"
                    alt="Educator Mascot"
                    className="w-16 h-16 rounded-xl object-cover drop-shadow-sm border border-teal-200"
                  />
                </div>
              </div>
            )}

            {/* Student Mascot Card */}
            {isStudent && !isCollapsed && (
              <div className="rounded-2xl bg-gradient-to-b from-[#EBF5EF] to-[#D9ECE0] border border-emerald-100/90 p-3.5 relative overflow-hidden flex flex-col shadow-2xs">
                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-[#0D4D2B] leading-tight">
                    Your Learning Journey
                  </h4>
                  <p className="text-[10.5px] text-[#196B3E] font-semibold mt-0.5 leading-snug">
                    Better Skills, Brighter Future!
                  </p>
                </div>
                <div className="mt-2 flex justify-center">
                  <img
                    src="/image/girl.png"
                    alt="Student Mascot"
                    className="w-20 h-20 object-contain drop-shadow-sm"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Floating Hover Tooltip when Sidebar is Collapsed */}
      {isCollapsed && hoveredTip && (
        <div
          role="tooltip"
          style={{ top: hoveredTip.top, left: hoveredTip.left }}
          className="hidden md:flex fixed z-[90] -translate-y-1/2 items-center pointer-events-none animate-in fade-in duration-150"
        >
          <span
            aria-hidden
            className="w-2 h-2 rotate-45 bg-[#111C4E] -mr-1 shrink-0 rounded-[1px]"
          />
          <span className="px-3 py-1.5 rounded-lg bg-[#111C4E] text-white text-xs font-semibold shadow-lg whitespace-nowrap">
            {hoveredTip.label}
          </span>
        </div>
      )}
    </>
  );
};
