import React from 'react';
import {
  Users,
  BarChart3,
  Activity,
  CheckSquare,
  AlertTriangle,
} from 'lucide-react';
import { LearnersTab } from '../../../models/learnersModel';

interface LearnersTabsProps {
  activeTab: LearnersTab;
  onChange: (tab: LearnersTab) => void;
  atRiskCount?: number;
}

export const LearnersTabs: React.FC<LearnersTabsProps> = ({
  activeTab,
  onChange,
  atRiskCount,
}) => {
  const tabs: { key: LearnersTab; label: string; icon: React.ReactNode }[] = [
    { key: 'learner-list', label: 'Learner List', icon: <Users className="w-3.5 h-3.5" /> },
    {
      key: 'progress-overview',
      label: 'Progress Overview',
      icon: <BarChart3 className="w-3.5 h-3.5" />,
    },
    { key: 'engagement', label: 'Engagement', icon: <Activity className="w-3.5 h-3.5" /> },
    { key: 'completion', label: 'Completion', icon: <CheckSquare className="w-3.5 h-3.5" /> },
    {
      key: 'at-risk',
      label: 'At Risk Learners',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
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
            {tab.key === 'at-risk' && typeof atRiskCount === 'number' && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                  atRiskCount > 0
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {atRiskCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

