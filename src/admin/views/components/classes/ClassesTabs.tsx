import React from 'react';
import {
  Calendar,
  List,
  UserCheck,
  Monitor,
  RefreshCw,
  CalendarCheck,
} from 'lucide-react';
import { ClassesTab } from '../../../models/classesModel';

interface ClassesTabsProps {
  activeTab: ClassesTab;
  onChange: (tab: ClassesTab) => void;
}

export const ClassesTabs: React.FC<ClassesTabsProps> = ({
  activeTab,
  onChange,
}) => {
  const tabs: { key: ClassesTab; label: string; icon: React.ReactNode }[] = [
    {
      key: 'schedule-view',
      label: 'Schedule View',
      icon: <Calendar className="w-3.5 h-3.5" />,
    },
    {
      key: 'class-list',
      label: 'Class List',
      icon: <List className="w-3.5 h-3.5" />,
    },
    {
      key: 'tutor-assignment',
      label: 'Tutor Assignment',
      icon: <UserCheck className="w-3.5 h-3.5" />,
    },
    {
      key: 'room-platform',
      label: 'Room & Platform',
      icon: <Monitor className="w-3.5 h-3.5" />,
    },
    {
      key: 'recurring-classes',
      label: 'Recurring Classes',
      icon: <RefreshCw className="w-3.5 h-3.5" />,
    },
    {
      key: 'calendar-sync',
      label: 'Academic Calendar',
      icon: <CalendarCheck className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="border-b border-slate-200/80 flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={`relative flex items-center gap-1.5 px-2.5 pb-2.5 pt-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              isActive
                ? 'text-slate-900'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className={isActive ? 'text-indigo-600' : 'text-slate-400'}>
              {tab.icon}
            </span>
            <span>{tab.label}</span>
            {isActive && (
              <span
                aria-hidden
                className="absolute inset-x-1 bottom-0 h-[2px] rounded-full bg-indigo-600"
              />
            )}
          </button>
        );
      })}
    </div>
  );
};

