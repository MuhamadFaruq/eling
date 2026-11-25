import React from 'react';
import {
  BookOpen,
  Layers,
  FolderOpen,
  HelpCircle,
  LayoutTemplate,
} from 'lucide-react';
import { CourseContentTab } from '../../../models/courseContentModel';

interface CourseContentTabsProps {
  activeTab: CourseContentTab;
  onChange: (tab: CourseContentTab) => void;
}

export const CourseContentTabs: React.FC<CourseContentTabsProps> = ({
  activeTab,
  onChange,
}) => {
  const tabs: { key: CourseContentTab; label: string; icon: React.ReactNode }[] = [
    { key: 'courses', label: 'Courses', icon: <BookOpen className="w-3.5 h-3.5" /> },
    {
      key: 'learning-units',
      label: 'Learning Units',
      icon: <Layers className="w-3.5 h-3.5" />,
    },
    {
      key: 'materials-library',
      label: 'Materials Library',
      icon: <FolderOpen className="w-3.5 h-3.5" />,
    },
    {
      key: 'question-bank',
      label: 'Question Bank',
      icon: <HelpCircle className="w-3.5 h-3.5" />,
    },
    {
      key: 'content-templates',
      label: 'Content Templates',
      icon: <LayoutTemplate className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="border-b border-slate-200/80 flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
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
