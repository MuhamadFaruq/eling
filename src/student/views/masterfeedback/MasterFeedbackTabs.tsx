import React from 'react';
import {
  BarChart2,
  MessageSquare,
  Sparkles,
  Users,
  Bot,
} from 'lucide-react';
import { MasterFeedbackTab } from '../../models/masterFeedbackModel';

interface MasterFeedbackTabsProps {
  activeTab: MasterFeedbackTab;
  onSelect: (tab: MasterFeedbackTab) => void;
}

export const MasterFeedbackTabs: React.FC<MasterFeedbackTabsProps> = ({
  activeTab,
  onSelect,
}) => {
  const tabs: {
    key: MasterFeedbackTab;
    label: string;
    icon: React.ReactNode;
    color: string;
  }[] = [
    {
      key: 'overview',
      label: 'Feedback Overview',
      icon: <BarChart2 className="w-3.5 h-3.5" />,
      color: 'text-emerald-700',
    },
    {
      key: 'my-feedback',
      label: 'My Feedback',
      icon: <MessageSquare className="w-3.5 h-3.5" />,
      color: 'text-purple-700',
    },
    {
      key: 'by-skill',
      label: 'Feedback by Skill',
      icon: <Sparkles className="w-3.5 h-3.5" />,
      color: 'text-blue-700',
    },
    {
      key: 'tutor-feedback',
      label: 'Tutor Feedback',
      icon: <Users className="w-3.5 h-3.5" />,
      color: 'text-rose-700',
    },
    {
      key: 'ai-feedback',
      label: 'AI Feedback (Eling AI)',
      icon: <Bot className="w-3.5 h-3.5" />,
      color: 'text-indigo-700',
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
