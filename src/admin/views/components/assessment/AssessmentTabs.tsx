import React from 'react';
import {
  CheckSquare,
  HelpCircle,
  ClipboardCheck,
  ListChecks,
  BarChart3,
  Settings,
} from 'lucide-react';
import { AdminAssessmentTab } from '../../../models/assessmentModel';

interface AssessmentTabsProps {
  activeTab: AdminAssessmentTab;
  onChange: (tab: AdminAssessmentTab) => void;
}

export const AssessmentTabs: React.FC<AssessmentTabsProps> = ({
  activeTab,
  onChange,
}) => {
  const tabs: { key: AdminAssessmentTab; label: string; icon: React.ReactNode }[] = [
    {
      key: 'assessment-list',
      label: 'Assessment List',
      icon: <CheckSquare className="w-3.5 h-3.5" />,
    },
    {
      key: 'question-bank',
      label: 'Question Bank',
      icon: <HelpCircle className="w-3.5 h-3.5" />,
    },
    {
      key: 'grading-feedback',
      label: 'Grading & Feedback',
      icon: <ClipboardCheck className="w-3.5 h-3.5" />,
    },
    {
      key: 'rubrics',
      label: 'Rubrics',
      icon: <ListChecks className="w-3.5 h-3.5" />,
    },
    {
      key: 'results-analytics',
      label: 'Results & Analytics',
      icon: <BarChart3 className="w-3.5 h-3.5" />,
    },
    {
      key: 'settings',
      label: 'Settings',
      icon: <Settings className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="border-b border-slate-200/80 flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={`flex items-center gap-1.5 pb-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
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

