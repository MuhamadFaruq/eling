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
      label: 'Syllabus (Units)',
      icon: <Layers className="w-3.5 h-3.5" />,
    },
    {
      key: 'materials-library',
      label: 'Content & Materials',
      icon: <FolderOpen className="w-3.5 h-3.5" />,
    },
    {
      key: 'question-bank',
      label: 'Question Bank',
      icon: <HelpCircle className="w-3.5 h-3.5" />,
    },
    {
      key: 'content-templates',
      label: 'Templates',
      icon: <LayoutTemplate className="w-3.5 h-3.5" />,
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
              isActive ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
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
