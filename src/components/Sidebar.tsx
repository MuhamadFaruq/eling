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
  Layers,
  UserCheck,
  Megaphone,
  Settings,
  Activity,
} from 'lucide-react';
import { NavItemKey, UserRole } from '../types';

interface SidebarProps {
  activeKey: NavItemKey;
  onSelect: (key: NavItemKey) => void;
  isCollapsed: boolean;
  isHovered: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  currentRole?: UserRole;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeKey,
  onSelect,
  isCollapsed,
  isHovered,
  onMouseEnter,
  onMouseLeave,
  currentRole = 'admin',
}) => {
  const isExpanded = !isCollapsed || isHovered;

  // Navigation items for Student
  const studentNavItems: { key: NavItemKey; label: string; icon: React.ReactNode }[] = [
    { key: 'home', label: 'Home', icon: <Home className="w-4 h-4 shrink-0" /> },
    { key: 'learning-program', label: 'My Learning Program', icon: <BookOpen className="w-4 h-4 shrink-0" /> },
    { key: 'learnspace', label: 'LearnSpace', icon: <LayoutGrid className="w-4 h-4 shrink-0" /> },
    { key: 'assessment', label: 'Assessment Tasks', icon: <CheckSquare className="w-4 h-4 shrink-0" /> },
    { key: 'masterfeedback', label: 'MasterFeedback', icon: <MessageSquare className="w-4 h-4 shrink-0" /> },
    { key: 'meet-tutors', label: 'Meet Tutors', icon: <Users className="w-4 h-4 shrink-0" /> },
    { key: 'e-talks', label: 'E-Talks', icon: <Video className="w-4 h-4 shrink-0" /> },
    { key: 'progress', label: 'My Progress', icon: <BarChart3 className="w-4 h-4 shrink-0" /> },
    { key: 'calendar', label: 'Calendar', icon: <Calendar className="w-4 h-4 shrink-0" /> },
    { key: 'help', label: 'Help & Support', icon: <HelpCircle className="w-4 h-4 shrink-0" /> },
  ];

  // Navigation items for Admin (Matches the Program Management mockup)
  const adminNavItems: { key: NavItemKey; label: string; icon: React.ReactNode }[] = [
    { key: 'home', label: 'Home', icon: <Home className="w-4 h-4 shrink-0" /> },
    { key: 'program-management', label: 'Program Management', icon: <Layers className="w-4 h-4 shrink-0" /> },
    { key: 'course-content', label: 'Course & Content', icon: <BookOpen className="w-4 h-4 shrink-0" /> },
    { key: 'learners', label: 'Learners', icon: <Users className="w-4 h-4 shrink-0" /> },
    { key: 'tutors', label: 'Tutors', icon: <UserCheck className="w-4 h-4 shrink-0" /> },
    { key: 'classes-scheduling', label: 'Classes & Scheduling', icon: <Calendar className="w-4 h-4 shrink-0" /> },
    { key: 'assessment', label: 'Assessment', icon: <CheckSquare className="w-4 h-4 shrink-0" /> },
    { key: 'masterfeedback', label: 'MasterFeedback', icon: <MessageSquare className="w-4 h-4 shrink-0" /> },
    { key: 'smf-monitoring', label: 'SMF Monitoring', icon: <Activity className="w-4 h-4 shrink-0" /> },
    { key: 'reports-analytics', label: 'Reports & Analytics', icon: <BarChart3 className="w-4 h-4 shrink-0" /> },
    { key: 'announcements', label: 'Announcements', icon: <Megaphone className="w-4 h-4 shrink-0" /> },
    { key: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
  ];

  const isRoleAdmin = currentRole === 'admin';
  const currentNavItems = isRoleAdmin ? adminNavItems : studentNavItems;

  return (
    <aside
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto shrink-0 pt-3 pb-6 px-2.5 flex flex-col justify-between transition-all duration-300 ease-in-out select-none ${
        isExpanded ? 'w-56' : 'w-16'
      } ${
        isCollapsed && isHovered
          ? 'shadow-xl bg-white/98 z-30 border-r border-slate-200/80'
          : 'bg-white'
      }`}
    >
      {/* Top Nav Items */}
      <nav className="space-y-1">
        {currentNavItems.map((item) => {
          const isActive = activeKey === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onSelect(item.key)}
              title={!isExpanded ? item.label : undefined}
              className={`w-full flex items-center rounded-xl text-xs font-medium transition-all cursor-pointer ${
                isExpanded ? 'px-3 py-2 gap-3' : 'px-0 py-2.5 justify-center'
              } ${
                isActive
                  ? 'bg-[#E3F4EA] text-[#1E7E44] font-bold shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <span className={isActive ? 'text-[#1E7E44]' : 'text-slate-400'}>
                {item.icon}
              </span>
              {isExpanded && (
                <span className="truncate whitespace-nowrap animate-in fade-in duration-150">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Section */}
      {isRoleAdmin ? (
        <div className="pt-4 border-t border-slate-100">
          <button
            onClick={() => onSelect('help')}
            title={!isExpanded ? 'Help & Support' : undefined}
            className={`w-full flex items-center rounded-xl text-xs font-medium transition-all cursor-pointer ${
              isExpanded ? 'px-3 py-2 gap-3' : 'px-0 py-2.5 justify-center'
            } ${
              activeKey === 'help'
                ? 'bg-[#E3F4EA] text-[#1E7E44] font-bold shadow-2xs'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <span className={activeKey === 'help' ? 'text-[#1E7E44]' : 'text-slate-400'}>
              <HelpCircle className="w-4 h-4 shrink-0" />
            </span>
            {isExpanded && (
              <span className="truncate whitespace-nowrap animate-in fade-in duration-150">
                Help & Support
              </span>
            )}
          </button>
        </div>
      ) : (
        /* Student Mascot Card */
        isExpanded && (
          <div className="mt-4 pt-2">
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
          </div>
        )
      )}
    </aside>
  );
};
