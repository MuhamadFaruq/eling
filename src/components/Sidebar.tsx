import React from 'react';
import {
  Home,
  BookOpen,
  LayoutGrid,
  CheckSquare,
  MessageSquare,
  Users,
  Video,
  BarChart3,
  Calendar,
  HelpCircle,
  Landmark,
  BookOpenText,
  FileText,
  ClipboardList,
  Settings,
  ChartColumn,
  Headset,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
  UserCheck,
  Megaphone,
  Activity,
} from 'lucide-react';

import { NavItemKey, UserRole } from '../types';

interface SidebarProps {
  currentRole: UserRole;
  activeKey: NavItemKey;
  onSelect: (key: NavItemKey) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRole,
  activeKey,
  onSelect,
  isCollapsed,
  onToggleCollapse,
}) => {
  const isSuperadmin = currentRole === 'superadmin';
  const isRoleAdmin = currentRole === 'admin';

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
      key: 'meet-tutors',
      label: 'Meet Tutors',
      icon: <Users className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'e-talks',
      label: 'E-Talks',
      icon: <Video className="w-4 h-4 shrink-0" />,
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
      key: 'help',
      label: 'Help & Support',
      icon: <HelpCircle className="w-4 h-4 shrink-0" />,
    },
  ];

  // Navigation items for Admin (Matches the Program Management mockup)
  const adminNavItems: {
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
      key: 'program-management',
      label: 'Program Management',
      icon: <Layers className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'course-content',
      label: 'Course & Content',
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'learners',
      label: 'Learners',
      icon: <Users className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'tutors',
      label: 'Tutors',
      icon: <UserCheck className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'classes-scheduling',
      label: 'Classes & Scheduling',
      icon: <Calendar className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'assessment',
      label: 'Assessment',
      icon: <CheckSquare className="w-4 h-4 shrink-0" />,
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

  // Navigation items for Superadmin
  const superadminNavItems: {
    key: NavItemKey;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'dashboard',
      label: 'Dashboard',
      icon: <Home className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'institutions',
      label: 'Institutions',
      icon: <Landmark className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'user-management',
      label: 'User Management',
      icon: <Users className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'program-catalogue',
      label: 'Program Catalogue',
      icon: <BookOpenText className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'content-management',
      label: 'Content Management',
      icon: <FileText className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'assessment-library',
      label: 'Assessment Library',
      icon: <ClipboardList className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'system-settings',
      label: 'System Settings',
      icon: <Settings className="w-4 h-4 shrink-0" />,
    },
    {
      key: 'analytics',
      label: 'Analytics',
      icon: <ChartColumn className="w-4 h-4 shrink-0" />,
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

  // Select navigation based on role
  const navItems = isSuperadmin
    ? superadminNavItems
    : isRoleAdmin
      ? adminNavItems
      : studentNavItems;

  const activeClasses = isSuperadmin
    ? 'bg-[#EDE9FE] text-[#5B21B6] font-bold shadow-[0_1px_2px_rgba(91,33,182,0.08)]'
    : 'bg-[#E3F4EA] text-[#1E7E44] font-bold shadow-2xs';

  const activeIconClass = isSuperadmin
    ? 'text-[#5B21B6]'
    : 'text-[#1E7E44]';

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {!isCollapsed && (
        <div
          aria-hidden
          onClick={onToggleCollapse}
          className="fixed inset-0 top-14 bg-slate-900/25 backdrop-blur-[1px] z-20 md:hidden"
        />
      )}

      <aside
        className={`h-full overflow-y-auto overflow-x-hidden shrink-0 pt-3 pb-4 px-2.5 flex flex-col justify-between bg-white border-r border-slate-100/80 select-none transition-all duration-300 ease-in-out z-30 fixed md:static inset-y-14 md:inset-y-0 left-0 ${
          isCollapsed
            ? '-translate-x-full md:translate-x-0 w-52 md:w-16'
            : 'translate-x-0 w-52 shadow-xl md:shadow-none'
        }`}
      >
        {/* Top Navigation Items */}
        <nav aria-label="Main navigation" className="space-y-1">
          {navItems.map((item) => {
            const isActive = activeKey === item.key;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onSelect(item.key);

                  if (
                    typeof window !== 'undefined' &&
                    window.innerWidth < 768 &&
                    !isCollapsed
                  ) {
                    onToggleCollapse();
                  }
                }}
                title={isCollapsed ? item.label : undefined}
                aria-label={isCollapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative w-full flex items-center rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer ${
                  isCollapsed
                    ? 'px-0 py-2.5 justify-center'
                    : 'px-3 py-2.5 gap-3'
                } ${
                  isActive
                    ? activeClasses
                    : 'text-slate-700 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden
                    className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full ${
                      isSuperadmin ? 'bg-[#5B21B6]' : 'bg-[#1E7E44]'
                    }`}
                  />
                )}

                <span
                  className={`transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? activeIconClass : 'text-slate-600'
                  }`}
                >
                  {item.icon}
                </span>

                {!isCollapsed && (
                  <span className="truncate whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Section */}
        <div className="mt-4 pt-2 space-y-2.5">
          {/* Admin Help & Support */}
          {isRoleAdmin && (
            <button
              type="button"
              onClick={() => onSelect('help')}
              title={isCollapsed ? 'Help & Support' : undefined}
              className={`w-full flex items-center rounded-xl text-xs font-medium transition-all cursor-pointer ${
                isCollapsed
                  ? 'px-0 py-2.5 justify-center'
                  : 'px-3 py-2.5 gap-3'
              } ${
                activeKey === 'help'
                  ? 'bg-[#E3F4EA] text-[#1E7E44] font-bold shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <span
                className={
                  activeKey === 'help'
                    ? 'text-[#1E7E44]'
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

          {/* Student Mascot Card */}
          {!isCollapsed && !isSuperadmin && !isRoleAdmin && (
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
                  alt="Girl Learning at Laptop"
                  className="w-full max-h-36 sm:max-h-40 object-contain drop-shadow-xs hover:scale-105 transition-transform duration-300"
                />
              </div>
            </div>
          )}

          {/* Sidebar Collapse / Expand Toggle */}
          <button
            type="button"
            onClick={onToggleCollapse}
            title={
              isCollapsed
                ? 'Buka Sidebar'
                : 'Sembunyikan Teks Sidebar'
            }
            aria-label={
              isCollapsed
                ? 'Buka Sidebar'
                : 'Sembunyikan Teks Sidebar'
            }
            className={`w-full flex items-center rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100/80 border border-transparent hover:border-slate-200/70 transition-all cursor-pointer ${
              isCollapsed
                ? 'px-0 py-2.5 justify-center'
                : 'px-3 py-2 gap-2.5'
            }`}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-4 h-4 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4 shrink-0" />
                <span className="truncate whitespace-nowrap">
                  Hide Sidebar
                </span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};