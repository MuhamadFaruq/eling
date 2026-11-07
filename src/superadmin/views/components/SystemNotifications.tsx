import React from 'react';
import { Building2, CheckCircle2, Bell, Users, ArrowRight } from 'lucide-react';
import { SystemNotificationItem } from '../../models/superadminModel';

interface SystemNotificationsProps {
  notifications: SystemNotificationItem[];
}

export const SystemNotifications: React.FC<SystemNotificationsProps> = ({ notifications }) => {
  const getIcon = (type: SystemNotificationItem['type']) => {
    switch (type) {
      case 'institution':
        return <Building2 className="w-4 h-4 text-emerald-600" />;
      case 'content':
        return <CheckCircle2 className="w-4 h-4 text-blue-600" />;
      case 'maintenance':
        return <Bell className="w-4 h-4 text-amber-600" />;
      case 'user':
        return <Users className="w-4 h-4 text-purple-600" />;
    }
  };

  return (
    <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-bold text-sm text-slate-800">System Notifications</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Platform audit & alerts</p>
        </div>
        <button className="text-xs font-semibold text-purple-600 hover:text-purple-700 flex items-center gap-1 cursor-pointer">
          <span>See All</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="space-y-3">
        {notifications.map((notif) => (
          <div key={notif.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 shrink-0">
              {getIcon(notif.type)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-700 truncate">{notif.title}</p>
              <p className="text-[10px] text-slate-400">{notif.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
