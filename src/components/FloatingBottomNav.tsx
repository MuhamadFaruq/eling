import React from 'react';
import { Home, LayoutGrid, CheckSquare, MessageSquare, Bot, BarChart3, Calendar } from 'lucide-react';
import { NavItemKey, UserRole } from '../types';

interface FloatingBottomNavProps {
  currentRole?: UserRole;
  activeKey: NavItemKey;
  onSelect: (key: NavItemKey) => void;
}

export const FloatingBottomNav: React.FC<FloatingBottomNavProps> = ({ currentRole = 'student', activeKey, onSelect }) => {
  const studentItems: { key: NavItemKey; label: string; icon: React.ReactNode; color: string }[] = [
    {
      key: 'home',
      label: 'Home',
      icon: <Home className="w-4 h-4 text-white" />,
      color: 'bg-[#F2A900]',
    },
    {
      key: 'learnspace',
      label: 'LearnSpace',
      icon: <LayoutGrid className="w-4 h-4 text-white" />,
      color: 'bg-[#00B4D8]',
    },
    {
      key: 'assessment',
      label: 'Assessment Tasks',
      icon: <CheckSquare className="w-4 h-4 text-white" />,
      color: 'bg-[#8E44AD]',
    },
    {
      key: 'masterfeedback',
      label: 'MasterFeedback',
      icon: <MessageSquare className="w-4 h-4 text-white" />,
      color: 'bg-[#2F80ED]',
    },
    {
      key: 'meet-eling',
      label: 'Meet Eling',
      icon: <Bot className="w-4 h-4 text-white" />,
      color: 'bg-[#00BCD4]',
    },
    {
      key: 'progress',
      label: 'My Progress',
      icon: <BarChart3 className="w-4 h-4 text-white" />,
      color: 'bg-[#27AE60]',
    },
  ];

  const teacherItems: { key: NavItemKey; label: string; icon: React.ReactNode; color: string }[] = [
    {
      key: 'teacher-dashboard',
      label: 'Dashboard',
      icon: <Home className="w-4 h-4 text-white" />,
      color: 'bg-teal-600',
    },
    {
      key: 'teacher-classes',
      label: 'Classes',
      icon: <LayoutGrid className="w-4 h-4 text-white" />,
      color: 'bg-emerald-600',
    },
    {
      key: 'teacher-schedule',
      label: 'Schedule',
      icon: <Calendar className="w-4 h-4 text-white" />,
      color: 'bg-indigo-600',
    },
    {
      key: 'teacher-grading',
      label: 'Grading',
      icon: <CheckSquare className="w-4 h-4 text-white" />,
      color: 'bg-amber-600',
    },
    {
      key: 'teacher-feedback',
      label: 'Feedback Hub',
      icon: <MessageSquare className="w-4 h-4 text-white" />,
      color: 'bg-blue-600',
    },
  ];

  const items = currentRole === 'teacher' ? teacherItems : studentItems;

  return (
    <div
      className={`fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-1rem)] sm:w-auto max-w-[96vw] bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-2xl px-1.5 sm:px-3 py-1.5 shadow-lg grid ${
        items.length === 5 ? 'grid-cols-5' : 'grid-cols-6'
      } sm:flex items-center gap-0.5 sm:gap-2`}
    >
      {items.map((item) => {
        const isActive = activeKey === item.key;
        return (
          <button
            key={item.key}
            onClick={() => onSelect(item.key)}
            className={`flex flex-col items-center justify-center gap-0.5 sm:gap-1 px-1 sm:px-3 py-1 rounded-xl transition-all cursor-pointer min-w-0 ${
              isActive ? 'bg-slate-100/90' : 'hover:bg-slate-50/70'
            }`}
          >
            <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg ${item.color} flex items-center justify-center shadow-2xs shrink-0`}>
              {item.icon}
            </div>
            <span
              className={`text-[8.5px] sm:text-[9.5px] font-bold leading-tight text-center truncate w-full ${
                isActive ? 'text-slate-900' : 'text-slate-500'
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
