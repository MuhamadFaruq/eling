import React from 'react';
import {
  Megaphone,
  CheckCircle2,
  Calendar,
  FileEdit,
  Archive,
} from 'lucide-react';
import { AnnouncementsTab } from '../../../models/announcementsModel';

interface AnnouncementsTabsProps {
  activeTab: AnnouncementsTab;
  onChange: (tab: AnnouncementsTab) => void;
  counts: {
    all: number;
    published: number;
    scheduled: number;
    drafts: number;
    archived: number;
  };
}

export const AnnouncementsTabs: React.FC<AnnouncementsTabsProps> = ({
  activeTab,
  onChange,
  counts,
}) => {
  const tabs: {
    key: AnnouncementsTab;
    label: string;
    count: number;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'all',
      label: 'All',
      count: counts.all,
      icon: <Megaphone className="w-3.5 h-3.5" />,
    },
    {
      key: 'published',
      label: 'Published',
      count: counts.published,
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    {
      key: 'scheduled',
      label: 'Scheduled',
      count: counts.scheduled,
      icon: <Calendar className="w-3.5 h-3.5" />,
    },
    {
      key: 'drafts',
      label: 'Drafts',
      count: counts.drafts,
      icon: <FileEdit className="w-3.5 h-3.5" />,
    },
    {
      key: 'archived',
      label: 'Archived',
      count: counts.archived,
      icon: <Archive className="w-3.5 h-3.5" />,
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
            <span
              className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                isActive
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
};
