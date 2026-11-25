import React from 'react';
import {
  BarChart3,
  Users,
  MessageCircle,
  FileCheck2,
  Award,
  Download,
} from 'lucide-react';
import { ReportsAnalyticsTab } from '../../../models/reportsAnalyticsModel';

interface ReportsTabsProps {
  activeTab: ReportsAnalyticsTab;
  onChange: (tab: ReportsAnalyticsTab) => void;
}

export const ReportsTabs: React.FC<ReportsTabsProps> = ({
  activeTab,
  onChange,
}) => {
  const tabs: {
    key: ReportsAnalyticsTab;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'overview',
      label: 'Overview',
      icon: <BarChart3 className="w-3.5 h-3.5" />,
    },
    {
      key: 'learner-progress',
      label: 'Learner Progress',
      icon: <Users className="w-3.5 h-3.5" />,
    },
    {
      key: 'engagement',
      label: 'Engagement',
      icon: <MessageCircle className="w-3.5 h-3.5" />,
    },
    {
      key: 'assessment-results',
      label: 'Assessment Results',
      icon: <FileCheck2 className="w-3.5 h-3.5" />,
    },
    {
      key: 'program-performance',
      label: 'Program Performance',
      icon: <Award className="w-3.5 h-3.5" />,
    },
    {
      key: 'export-reports',
      label: 'Export Reports',
      icon: <Download className="w-3.5 h-3.5" />,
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

