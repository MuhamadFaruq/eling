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
    <div className="flex items-center justify-between border-b border-slate-200/80 overflow-x-auto no-scrollbar gap-4">
      {/* Primary Subtabs */}
      <div className="flex items-center gap-1 sm:gap-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onTabChange(tab.key)}
              className={`relative flex items-center gap-1.5 px-3 pb-2.5 pt-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                isActive ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span className={isActive ? 'text-emerald-600' : 'text-slate-400'}>{tab.icon}</span>
              <span>{tab.label}</span>
              {isActive && (
                <span
                  aria-hidden
                  className="absolute inset-x-1 bottom-0 h-[2px] rounded-full bg-emerald-600"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Sync Calendar button on right */}
      <button
        type="button"
        onClick={onOpenSyncModal}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shrink-0 mb-1.5 cursor-pointer"
      >
        <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
        <span>Sync Calendar</span>
      </button>
    </div>
  );
};
