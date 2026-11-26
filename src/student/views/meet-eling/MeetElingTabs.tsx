import React from 'react';
import {
  MessageSquare,
  Compass,
  Mic,
  PenTool,
  BookOpen,
  History,
} from 'lucide-react';
import { MeetElingTab } from '../../models/meetElingModel';

interface MeetElingTabsProps {
  activeTab: MeetElingTab;
  onSelect: (tab: MeetElingTab) => void;
}

export const MeetElingTabs: React.FC<MeetElingTabsProps> = ({
  activeTab,
  onSelect,
}) => {
  const tabs: {
    key: MeetElingTab;
    label: string;
    icon: React.ReactNode;
    color: string;
  }[] = [
    {
      key: 'chat',
      label: 'Chat with Eling',
      icon: <MessageSquare className="w-3.5 h-3.5" />,
      color: 'text-teal-700',
    },
    {
      key: 'scenarios',
      label: 'Practice Scenarios',
      icon: <Compass className="w-3.5 h-3.5" />,
      color: 'text-indigo-700',
    },
    {
      key: 'speaking',
      label: 'Speaking Practice',
      icon: <Mic className="w-3.5 h-3.5" />,
      color: 'text-amber-700',
    },
    {
      key: 'writing',
      label: 'Writing Assistant',
      icon: <PenTool className="w-3.5 h-3.5" />,
      color: 'text-purple-700',
    },
    {
      key: 'support',
      label: 'Learning Support',
      icon: <BookOpen className="w-3.5 h-3.5" />,
      color: 'text-blue-700',
    },
    {
      key: 'conversations',
      label: 'My Conversation',
      icon: <History className="w-3.5 h-3.5" />,
      color: 'text-rose-700',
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
