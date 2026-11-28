import React, { useState } from 'react';
import {
  LayoutGrid,
  Users,
  Lock,
  Bell,
  Plug,
  Settings,
  FileText,
  UserPlus,
} from 'lucide-react';
import {
  AdminUserAccount,
  AuditLogEntry,
} from '../../../models/settingsModel';

export const ProgramSettingsTabView: React.FC<{
  autoEnroll: boolean;
  elingCompanion: boolean;
  onChange: (key: 'autoEnroll' | 'elingCompanion', value: boolean) => void;
  onSave: () => void;
}> = ({ autoEnroll, elingCompanion, onChange, onSave }) => {

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <LayoutGrid className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            Program Configurations
          </h3>
          <p className="text-xs text-slate-500">
            Configure enrollment defaults and Eling AI companion rules.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-slate-800">
              Auto-Enroll New Cohort Learners
            </p>
            <p className="text-[11px] text-slate-500">
              Automatically grant LearnSpace &amp; SmartBook access upon registration.
            </p>
          </div>
          <input
            type="checkbox"
            checked={autoEnroll}
            onChange={(e) => onChange('autoEnroll', e.target.checked)}
            className="w-4 h-4 accent-emerald-600 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-slate-800">
              Enable Eling AI Companion Across All Courses
            </p>
            <p className="text-[11px] text-slate-500">
              Allow learners to initiate Meet Eling speaking &amp; writing practice.
            </p>
          </div>
          <input
            type="checkbox"
            checked={elingCompanion}
            onChange={(e) => onChange('elingCompanion', e.target.checked)}
            className="w-4 h-4 accent-emerald-600 cursor-pointer"
          />
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onSave}
          className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
        >
          Save Program Settings
        </button>
      </div>
    </div>
  );
};

export const UserManagementTabView: React.FC<{
  users: AdminUserAccount[];
  onInvite: (
    name: string,
    email: string,
    role: AdminUserAccount['role'],
    password: string
  ) => void;
}> = ({ users, onInvite }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminUserAccount['role']>('Coordinator');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.trim().length < 8) return;
    onInvite(name, email, role, password);
    setName('');
    setEmail('');
    setPassword('');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <Users className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            Institution Admin Users
          </h3>
          <p className="text-xs text-slate-500">
            Invite and manage coordinator &amp; academic admin accounts.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 bg-slate-50/70 p-3 rounded-xl border border-slate-100"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
        />
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password, 8+ characters"
          className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as AdminUserAccount['role'])}
          className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
        >
          <option value="Coordinator">Coordinator</option>
          <option value="Faculty Admin">Faculty Admin</option>
          <option value="Support Staff">Support Staff</option>
        </select>
        <button
          type="submit"
          className="px-3 py-1.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Invite</span>
        </button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-400 text-[10.5px]">
              <th className="pb-2.5 font-bold">Name</th>
              <th className="pb-2.5 font-bold">Email</th>
              <th className="pb-2.5 font-bold">Role</th>
              <th className="pb-2.5 font-bold">Last Login</th>
              <th className="pb-2.5 text-right font-bold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 font-bold text-slate-800">{u.name}</td>
                <td className="py-3 text-slate-500">{u.email}</td>
                <td className="py-3 font-semibold text-slate-700">{u.role}</td>
                <td className="py-3 text-slate-400">{u.lastLogin}</td>
                <td className="py-3 text-right">
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                      u.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {u.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const RolesPermissionsTabView: React.FC<{ onSave: () => void }> = ({
  onSave,
}) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
        <Lock className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Roles &amp; Access Permissions
        </h3>
        <p className="text-xs text-slate-500">
          Permission matrix for institutional staff roles.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {[
        {
          role: 'Program Manager',
          desc: 'Full access to programs, analytics, announcements, and institution settings.',
        },
        {
          role: 'Coordinator',
          desc: 'Manage learners, tutors, schedules, and SMF monitoring interventions.',
        },
        {
          role: 'Faculty Admin',
          desc: 'Review assessments, MasterFeedback rubrics, and course content.',
        },
      ].map((r) => (
        <div
          key={r.role}
          className="p-4 rounded-2xl border border-slate-100 space-y-1.5"
        >
          <p className="text-xs font-extrabold text-slate-800">{r.role}</p>
          <p className="text-[11px] text-slate-500 leading-relaxed">{r.desc}</p>
        </div>
      ))}
    </div>

    <div className="flex justify-end">
      <button
        type="button"
        onClick={onSave}
        className="px-4 py-2 rounded-xl bg-[#10B981] text-white text-xs font-bold cursor-pointer"
      >
        Role descriptions are fixed
      </button>
    </div>
  </div>
);

export const NotificationSettingsTabView: React.FC<{
  emailAlerts: boolean;
  weeklyDigest: boolean;
  onChange: (key: 'emailAlerts' | 'weeklyDigest', value: boolean) => void;
  onSave: () => void;
}> = ({ emailAlerts, weeklyDigest, onChange, onSave }) => {

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
          <Bell className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800">
            Notification Preferences
          </h3>
          <p className="text-xs text-slate-500">
            Choose which automated alerts reach your inbox.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-slate-800">
              SMF At-Risk Learner Email Alerts
            </p>
            <p className="text-[11px] text-slate-500">
              Receive instant email notifications when learners fall behind schedule.
            </p>
          </div>
          <input
            type="checkbox"
            checked={emailAlerts}
            onChange={(e) => onChange('emailAlerts', e.target.checked)}
            className="w-4 h-4 accent-emerald-600 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 cursor-pointer">
          <div>
            <p className="text-xs font-bold text-slate-800">
              Weekly Program Summary Digest
            </p>
            <p className="text-[11px] text-slate-500">
              Sent every Monday at 08:00 WIB with cohort KPIs.
            </p>
          </div>
          <input
            type="checkbox"
            checked={weeklyDigest}
            onChange={(e) => onChange('weeklyDigest', e.target.checked)}
            className="w-4 h-4 accent-emerald-600 cursor-pointer"
          />
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onSave}
          className="px-4 py-2 rounded-xl bg-[#10B981] text-white text-xs font-bold cursor-pointer"
        >
          Save Notifications
        </button>
      </div>
    </div>
  );
};

export const IntegrationTabView: React.FC<{ onToggle: (name: string) => void }> = ({
  onToggle,
}) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
        <Plug className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          Connected Integrations
        </h3>
        <p className="text-xs text-slate-500">
          External SSO, video conferencing, and SIS connectors.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {[
        { name: 'Google Workspace SSO', status: 'Not installed' },
        { name: 'Zoom Meeting SDK', status: 'Not installed' },
        { name: 'USH Academic SIAKAD', status: 'Not installed' },
        { name: 'Microsoft Teams', status: 'Not installed' },
      ].map((app) => (
        <div
          key={app.name}
          className="p-4 rounded-2xl border border-slate-100 flex items-center justify-between"
        >
          <span className="text-xs font-bold text-slate-800">{app.name}</span>
          <button
            type="button"
            onClick={() => onToggle(app.name)}
            className="px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer flex items-center gap-1 bg-slate-100 text-slate-700"
          >
            <span>{app.status}</span>
          </button>
        </div>
      ))}
    </div>
  </div>
);

export const SystemPreferencesTabView: React.FC<{
  sessionTimeout: string;
  backupSchedule: string;
  onChange: (key: 'sessionTimeout' | 'backupSchedule', value: string) => void;
  onSave: () => void;
}> = ({ sessionTimeout, backupSchedule, onChange, onSave }) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
        <Settings className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">
          System Preferences
        </h3>
        <p className="text-xs text-slate-500">
          Security session timeout, automated backups, and data retention.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Session Timeout
        </label>
        <select
          value={sessionTimeout}
          onChange={(e) => onChange('sessionTimeout', e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
        >
          <option>60 minutes</option>
          <option>30 minutes</option>
          <option>4 hours</option>
        </select>
      </div>
      <div>
        <label className="block text-[11px] font-bold text-slate-700 mb-1">
          Automated Backup Schedule
        </label>
        <select
          value={backupSchedule}
          onChange={(e) => onChange('backupSchedule', e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
        >
          <option>Not configured</option>
          <option>Daily at 02:00 WIB</option>
          <option>Weekly on Sunday</option>
        </select>
      </div>
    </div>

    <div className="flex justify-end">
      <button
        type="button"
        onClick={onSave}
        className="px-4 py-2 rounded-xl bg-[#10B981] text-white text-xs font-bold cursor-pointer"
      >
        Save System Preferences
      </button>
    </div>
  </div>
);

export const AuditLogTabView: React.FC<{ logs: AuditLogEntry[] }> = ({
  logs,
}) => (
  <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
        <FileText className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-extrabold text-slate-800">Audit Log</h3>
        <p className="text-xs text-slate-500">
          Chronological log of configuration changes across this institution.
        </p>
      </div>
    </div>

    <div className="divide-y divide-slate-100">
      {logs.map((log) => (
        <div
          key={log.id}
          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
        >
          <div>
            <p className="font-bold text-slate-800">{log.action}</p>
            <p className="text-[11px] text-slate-500">
              {log.actor} &bull; {log.module}
            </p>
          </div>
          <span className="text-[10.5px] font-semibold text-slate-400">
            {log.timestamp}
          </span>
        </div>
      ))}
    </div>
  </div>
);

