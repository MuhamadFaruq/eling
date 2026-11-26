import React from 'react';
import {
  ListFilter,
  Gamepad2,
  FileText,
  Users,
  Trophy,
} from 'lucide-react';
import { AssessmentTab } from '../../models/assessmentTaskModel';

interface AssessmentTabsProps {
  activeTab: AssessmentTab;
  onSelect: (tab: AssessmentTab) => void;
}

export const AssessmentTabs: React.FC<AssessmentTabsProps> = ({
  activeTab,
  onSelect,
}) => {
  const tabs: {
    key: AssessmentTab;
    label: string;
    icon: React.ReactNode;
    color: string;
  }[] = [
    {
      key: 'form-focused',
      label: 'Form-focused Task',
      icon: <ListFilter className="w-3.5 h-3.5" />,
      color: 'text-emerald-700',
    },
    {
      key: 'quiz',
      label: 'Quiz',
      icon: <Gamepad2 className="w-3.5 h-3.5" />,
      color: 'text-indigo-700',
    },
    {
      key: 'individual',
      label: 'Individual Assignment',
      icon: <FileText className="w-3.5 h-3.5" />,
      color: 'text-purple-700',
    },
    {
      key: 'group',
      label: 'Group Assignment',
      icon: <Users className="w-3.5 h-3.5" />,
      color: 'text-rose-700',
    },
    {
      key: 'achievement',
      label: 'Achievement Test',
      icon: <Trophy className="w-3.5 h-3.5" />,
      color: 'text-amber-700',
    },
  ];

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 pb-2.5">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => onSelect(tab.key)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
              isActive
                ? 'bg-white text-slate-800 shadow-2xs border border-slate-200/80 ring-1 ring-slate-200'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <span className={isActive ? tab.color : 'text-slate-400'}>
              {tab.icon}
            </span>
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};
