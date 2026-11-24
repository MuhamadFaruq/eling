import React from 'react';
import {
  Building2,
  LayoutGrid,
  Users,
  Lock,
  Bell,
  Plug,
  Settings,
  FileText,
} from 'lucide-react';
import { AdminSettingsTab } from '../../../models/settingsModel';

interface SettingsTabsProps {
  activeTab: AdminSettingsTab;
  onChange: (tab: AdminSettingsTab) => void;
}

export const SettingsTabs: React.FC<SettingsTabsProps> = ({
  activeTab,
  onChange,
}) => {
  const tabs: {
    key: AdminSettingsTab;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'institution-profile',
      label: 'Institution Profile',
      icon: <Building2 className="w-3.5 h-3.5" />,
    },
    {
      key: 'program-settings',
      label: 'Program Settings',
      icon: <LayoutGrid className="w-3.5 h-3.5" />,
    },
    {
      key: 'user-management',
      label: 'User Management',
      icon: <Users className="w-3.5 h-3.5" />,
    },
    {
      key: 'roles-permissions',
      label: 'Roles & Permissions',
      icon: <Lock className="w-3.5 h-3.5" />,
    },
    {
      key: 'notification-settings',
      label: 'Notification Settings',
      icon: <Bell className="w-3.5 h-3.5" />,
    },
    {
      key: 'integration',
      label: 'Integration',
      icon: <Plug className="w-3.5 h-3.5" />,
    },
    {
      key: 'system-preferences',
      label: 'System Preferences',
      icon: <Settings className="w-3.5 h-3.5" />,
    },
    {
      key: 'audit-log',
      label: 'Audit Log',
      icon: <FileText className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="border-b border-slate-200/80 flex items-center gap-4 sm:gap-5 overflow-x-auto no-scrollbar">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={`flex items-center gap-1.5 pb-2.5 text-[11.5px] font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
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

