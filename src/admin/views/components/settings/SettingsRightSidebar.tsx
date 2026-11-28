import React from 'react';
import {
  Users,
  LayoutGrid,
  Bell,
  FileText,
  HelpCircle,
} from 'lucide-react';
import {
  AdminSettingsTab,
  StorageBreakdownItem,
} from '../../../models/settingsModel';

interface SettingsRightSidebarProps {
  storageBreakdown: StorageBreakdownItem[];
  onSwitchTab: (tab: AdminSettingsTab) => void;
  onContactSupport: () => void;
}

export const SettingsRightSidebar: React.FC<SettingsRightSidebarProps> = ({
  storageBreakdown,
  onSwitchTab,
  onContactSupport,
}) => {
  return (
    <div className="space-y-4">
      {/* 1. Quick Actions Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-800 tracking-tight mb-3">
          Quick Actions
        </h3>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onSwitchTab('user-management')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E8F1FD] hover:bg-[#D8E7FC] text-[#1D5EC4] text-xs font-bold transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>Manage Users</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('program-settings')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#E3F5EC] hover:bg-[#D1EFE0] text-[#117A4B] text-xs font-bold transition-colors cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>Configure Program Settings</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('notification-settings')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#FCE7F3] hover:bg-[#FBCFE8] text-[#BE185D] text-xs font-bold transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4 shrink-0" />
            <span>Set Notification Preferences</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('audit-log')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#F2ECFD] hover:bg-[#E7DCFC] text-[#6B21A8] text-xs font-bold transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>View Audit Log</span>
          </button>
        </div>
      </div>

      {/* 2. Storage Usage Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Storage Usage
          </h3>
          <span className="text-[11px] font-bold text-slate-500">Not metered</span>
        </div>

        <div className="space-y-1">
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="h-2 rounded-full bg-slate-300"
              style={{ width: '0%' }}
            />
          </div>
          <p className="text-[10.5px] font-medium text-slate-500">
            Storage metrics are not installed yet.
          </p>
        </div>

        <div className="space-y-2 pt-1 border-t border-slate-50">
          {storageBreakdown.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between text-[11px]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${item.dotClass}`}
                />
                <span className="font-medium text-slate-600 truncate">
                  {item.label}
                </span>
              </div>
              <span className="font-bold text-slate-800 shrink-0">
                {item.size}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. System Information Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-2.5">
        <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
          System Information
        </h3>

        <div className="space-y-2 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Elingway Version</span>
            <span className="font-bold text-slate-800">v2.1.0</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Last Updated</span>
            <span className="font-bold text-slate-800">Mar 1, 2025</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Server Status</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Operational
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Database</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Connected
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Next Maintenance</span>
            <span className="font-bold text-slate-800">
              Apr 5, 2025 02:00 WIB
            </span>
          </div>
        </div>
      </div>

      {/* 4. Need Help Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
        <div className="flex items-start gap-2.5">
          <HelpCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs font-extrabold text-slate-800">Need Help?</h3>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              Contact our support team if you need assistance with settings configuration.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onContactSupport}
          className="w-full py-2 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
        >
          Contact Support
        </button>
      </div>
    </div>
  );
};

