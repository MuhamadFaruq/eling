import React from 'react';
import { LifeBuoy, FileQuestion, MessageSquare, PlayCircle, HelpCircle } from 'lucide-react';
import { HelpSupportTab } from '../../models/helpSupportModel';

interface HelpSupportTabsProps {
  activeTab: HelpSupportTab;
  onTabChange: (tab: HelpSupportTab) => void;
}

export const HelpSupportTabs: React.FC<HelpSupportTabsProps> = ({ activeTab, onTabChange }) => {
  const tabs: { key: HelpSupportTab; label: string; icon: React.ReactNode }[] = [
    {
      key: 'help-center',
      label: 'Help Center',
      icon: <LifeBuoy className="w-4 h-4" />,
    },
    {
      key: 'submit-request',
      label: 'Submit a Request',
      icon: <FileQuestion className="w-4 h-4" />,
    },
    {
      key: 'live-chat',
      label: 'Live Chat',
      icon: <MessageSquare className="w-4 h-4" />,
    },
    {
      key: 'tutorials-guides',
      label: 'Tutorials & Guides',
      icon: <PlayCircle className="w-4 h-4" />,
    },
    {
      key: 'faqs',
      label: 'FAQs',
      icon: <HelpCircle className="w-4 h-4" />,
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
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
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
