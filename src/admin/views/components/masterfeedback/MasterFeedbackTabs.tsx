import React from 'react';
import {
  MessageSquareText,
  FileText,
  BarChart3,
  MessageCircle,
  Settings,
} from 'lucide-react';
import { AdminMasterFeedbackTab } from '../../../models/masterFeedbackModel';

interface MasterFeedbackTabsProps {
  activeTab: AdminMasterFeedbackTab;
  onChange: (tab: AdminMasterFeedbackTab) => void;
}

export const MasterFeedbackTabs: React.FC<MasterFeedbackTabsProps> = ({
  activeTab,
  onChange,
}) => {
  const tabs: {
    key: AdminMasterFeedbackTab;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'feedback-list',
      label: 'Feedback List',
      icon: <MessageSquareText className="w-3.5 h-3.5" />,
    },
    {
      key: 'feedback-templates',
      label: 'Feedback Templates',
      icon: <FileText className="w-3.5 h-3.5" />,
    },
    {
      key: 'feedback-analytics',
      label: 'Feedback Analytics',
      icon: <BarChart3 className="w-3.5 h-3.5" />,
    },
    {
      key: 'tutor-feedback',
      label: 'Tutor Feedback',
      icon: <MessageCircle className="w-3.5 h-3.5" />,
    },
    {
      key: 'settings',
      label: 'Settings',
      icon: <Settings className="w-3.5 h-3.5" />,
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

