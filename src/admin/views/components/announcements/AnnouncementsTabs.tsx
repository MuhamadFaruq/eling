import React from 'react';
import { Megaphone, Calendar, FileEdit, Archive } from 'lucide-react';
import { AnnouncementsTab } from '../../../models/announcementsModel';

interface AnnouncementsTabsProps {
  activeTab: AnnouncementsTab;
  onChange: (tab: AnnouncementsTab) => void;
}

export const AnnouncementsTabs: React.FC<AnnouncementsTabsProps> = ({
  activeTab,
  onChange,
}) => {
  const tabs: {
    key: AnnouncementsTab;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'all',
      label: 'All Announcements',
      icon: <Megaphone className="w-3.5 h-3.5" />,
    },
    {
      key: 'scheduled',
      label: 'Scheduled',
      icon: <Calendar className="w-3.5 h-3.5" />,
    },
    {
      key: 'drafts',
      label: 'Drafts',
      icon: <FileEdit className="w-3.5 h-3.5" />,
    },
    {
      key: 'archived',
      label: 'Archived',
      icon: <Archive className="w-3.5 h-3.5" />,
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

