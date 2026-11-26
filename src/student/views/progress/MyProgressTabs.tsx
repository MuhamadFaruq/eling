import React from 'react';
import { LayoutGrid, Sparkles, CheckSquare, LineChart, Target } from 'lucide-react';
import { MyProgressTab } from '../../models/myProgressModel';

interface MyProgressTabsProps {
  activeTab: MyProgressTab;
  onTabChange: (tab: MyProgressTab) => void;
}

export const MyProgressTabs: React.FC<MyProgressTabsProps> = ({ activeTab, onTabChange }) => {
  const tabs: { key: MyProgressTab; label: string; icon: React.ReactNode }[] = [
    {
      key: 'overview',
      label: 'Progress Overview',
      icon: <LayoutGrid className="w-4 h-4" />,
    },
    {
      key: 'skills',
      label: 'Skills Progress',
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      key: 'assessment-results',
      label: 'Assessment Results',
      icon: <CheckSquare className="w-4 h-4" />,
    },
    {
      key: 'analytics',
      label: 'Learning Analytics',
      icon: <LineChart className="w-4 h-4" />,
    },
    {
      key: 'goals-plan',
      label: 'Goals & Plan',
      icon: <Target className="w-4 h-4" />,
    },
  ];

  return (
    <div className="flex items-center gap-2 border-b border-gray-200 mb-6 overflow-x-auto no-scrollbar">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
              isActive
                ? 'border-teal-500 text-teal-700 bg-teal-50/50 rounded-t-lg'
                : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
            }`}
          >
            <span className={isActive ? 'text-teal-600' : 'text-gray-400'}>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};
