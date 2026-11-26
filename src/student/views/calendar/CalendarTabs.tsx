import React from 'react';
import { Calendar as CalendarIcon, CalendarDays, ListFilter, AlertCircle, RefreshCw } from 'lucide-react';
import { CalendarTab } from '../../models/calendarModel';

interface CalendarTabsProps {
  activeTab: CalendarTab;
  onTabChange: (tab: CalendarTab) => void;
  onOpenSyncModal: () => void;
}

export const CalendarTabs: React.FC<CalendarTabsProps> = ({
  activeTab,
  onTabChange,
  onOpenSyncModal,
}) => {
  const tabs: { key: CalendarTab; label: string; icon: React.ReactNode; isAction?: boolean }[] = [
    {
      key: 'monthly',
      label: 'Monthly View',
      icon: <CalendarIcon className="w-4 h-4" />,
    },
    {
      key: 'weekly',
      label: 'Weekly View',
      icon: <CalendarDays className="w-4 h-4" />,
    },
    {
      key: 'list',
      label: 'List View',
      icon: <ListFilter className="w-4 h-4" />,
    },
    {
      key: 'deadlines',
      label: 'My Deadlines',
      icon: <AlertCircle className="w-4 h-4" />,
    },
  ];

  return (
    <div className="flex items-center justify-between border-b border-gray-200 mb-6 overflow-x-auto no-scrollbar gap-4">
      {/* Primary Subtabs */}
      <div className="flex items-center gap-2">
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

      {/* Sync Calendar button on right */}
      <button
        onClick={onOpenSyncModal}
        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all shrink-0 mb-2 cursor-pointer shadow-2xs"
      >
        <RefreshCw className="w-3.5 h-3.5 text-gray-500" />
        <span>Sync Calendar</span>
      </button>
    </div>
  );
};
