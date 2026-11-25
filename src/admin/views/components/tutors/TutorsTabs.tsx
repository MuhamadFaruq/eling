import React from 'react';
import {
  UserCheck,
  Calendar,
  BarChart3,
  MessageSquare,
  BookOpen,
} from 'lucide-react';
import { TutorsTab } from '../../../models/tutorsModel';

interface TutorsTabsProps {
  activeTab: TutorsTab;
  onChange: (tab: TutorsTab) => void;
}

export const TutorsTabs: React.FC<TutorsTabsProps> = ({
  activeTab,
  onChange,
}) => {
  const tabs: { key: TutorsTab; label: string; icon: React.ReactNode }[] = [
    {
      key: 'tutor-list',
      label: 'Tutor List',
      icon: <UserCheck className="w-3.5 h-3.5" />,
    },
    {
      key: 'teaching-schedule',
      label: 'Teaching Schedule',
      icon: <Calendar className="w-3.5 h-3.5" />,
    },
    {
      key: 'performance',
      label: 'Performance',
      icon: <BarChart3 className="w-3.5 h-3.5" />,
    },
    {
      key: 'feedback-evaluation',
      label: 'Feedback & Evaluation',
      icon: <MessageSquare className="w-3.5 h-3.5" />,
    },
    {
      key: 'tutor-development',
      label: 'Tutor Development',
      icon: <BookOpen className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="border-b border-slate-200/80 flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={`flex items-center gap-2 pb-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              isActive
                ? 'border-[#1E7E44] text-[#1E7E44]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className={isActive ? 'text-[#1E7E44]' : 'text-slate-400'}>
              {tab.icon}
            </span>
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};

