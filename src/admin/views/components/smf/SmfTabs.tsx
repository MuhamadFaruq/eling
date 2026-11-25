import React from 'react';
import {
  Activity,
  LayoutGrid,
  Users,
  Zap,
  FileText,
} from 'lucide-react';
import { SmfMonitoringTab } from '../../../models/smfMonitoringModel';

interface SmfTabsProps {
  activeTab: SmfMonitoringTab;
  onChange: (tab: SmfMonitoringTab) => void;
}

export const SmfTabs: React.FC<SmfTabsProps> = ({ activeTab, onChange }) => {
  const tabs: {
    key: SmfMonitoringTab;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'monitoring-overview',
      label: 'Monitoring Overview',
      icon: <Activity className="w-3.5 h-3.5" />,
    },
    {
      key: 'smf-dimensions',
      label: 'SMF Dimensions',
      icon: <LayoutGrid className="w-3.5 h-3.5" />,
    },
    {
      key: 'learner-progress',
      label: 'Learner Progress',
      icon: <Users className="w-3.5 h-3.5" />,
    },
    {
      key: 'intervention-followup',
      label: 'Intervention & Follow-up',
      icon: <Zap className="w-3.5 h-3.5" />,
    },
    {
      key: 'reports',
      label: 'Reports',
      icon: <FileText className="w-3.5 h-3.5" />,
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

