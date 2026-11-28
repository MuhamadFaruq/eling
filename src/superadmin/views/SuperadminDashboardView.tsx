import React, { useMemo } from 'react';
import {
  AlertCircle,
  BookOpen,
  Database,
  FileText,
  Info,
  Landmark,
  Plus,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { SuperadminNavKey } from '../../types';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { useSuperadminDashboard } from '../controllers/useSuperadminDashboard';
import {
  Badge,
  DonutChart,
  KpiGrid,
  LineChart,
  PageHero,
  Panel,
  QuickActionList,
  SuperadminPage,
  useToast,
} from './ui';

interface SuperadminDashboardViewProps {
  onNavigate?: (nav: SuperadminNavKey) => void;
}

export const SuperadminDashboardView: React.FC<SuperadminDashboardViewProps> = ({ onNavigate }) => {
  const notify = useToast();
  const { institutions, users, programs } = useSuperadminStore();
  const {
    userDistribution,
    platformActivity,
    recentActivities,
    systemServices,
    securityAlerts,
    health,
  } = useSuperadminDashboard();

  const liveCounts = useMemo(() => {
    return {
      institutions: String(institutions.length),
      users: users.length.toLocaleString('en-US'),
      programs: String(programs.length),
      courses: String(health.totalCourses),
    };
  }, [institutions.length, users.length, programs.length, health.totalCourses]);

  const activityIcon = (type: (typeof recentActivities)[number]['iconType']) => {
    switch (type) {
      case 'settings':
        return <Settings className="w-3.5 h-3.5 text-blue-600" />;
      case 'user':
        return <Users className="w-3.5 h-3.5 text-blue-600" />;
      case 'database':
        return <Database className="w-3.5 h-3.5 text-blue-600" />;
      case 'book':
        return <BookOpen className="w-3.5 h-3.5 text-emerald-600" />;
      case 'shield':
        return <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />;
    }
  };

  return (
    <SuperadminPage
      aside={
        <>
          {/* System Status */}
          <Panel
            title="System Status"
            action={{
              label: 'View Details',
              onClick: () => onNavigate?.('system-settings'),
            }}
          >
            <ul className="divide-y divide-slate-100 text-xs">
              {systemServices.map((service) => (
                <li key={service} className="flex items-center justify-between py-2 first:pt-0">
                  <span className="text-slate-700 font-medium">{service}</span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
                    <span className="relative flex h-2 w-2" aria-hidden>
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    Operational
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px]">
              <p className="font-semibold text-slate-700">
                Uptime: <span className="font-extrabold text-slate-900">99.9%</span> ({Math.max(1, Math.round(health.uptimeSeconds / 60))}m • {health.memoryRssMb} MB)
              </p>
              <p className="text-slate-400 mt-0.5">Last checked: {health.lastCheckedLabel}</p>
            </div>
          </Panel>

          {/* Quick Actions */}
          <Panel title="Quick Actions">
            <QuickActionList
              actions={[
                {
                  label: 'Add New Institution',
                  icon: <Plus />,
                  tone: 'blue',
                  onClick: () => onNavigate?.('institutions'),
                },
                {
                  label: 'Create User Account',
                  icon: <UserPlus />,
                  tone: 'purple',
                  onClick: () => onNavigate?.('user-management'),
                },
                {
                  label: 'Manage Program Catalogue',
                  icon: <BookOpen />,
                  tone: 'green',
                  onClick: () => onNavigate?.('program-catalogue'),
                },
                {
                  label: 'Configure System Settings',
                  icon: <Settings />,
                  tone: 'amber',
                  onClick: () => onNavigate?.('system-settings'),
                },
                {
                  label: 'View System Logs',
                  icon: <FileText />,
                  tone: 'red',
                  onClick: () => onNavigate?.('logs-security'),
                },
                {
                  label: 'Run Backup Now',
                  icon: <Database />,
                  tone: 'red',
                  onClick: () => notify('Database backup is not configured on this server.', 'info'),
                },
              ]}
            />
          </Panel>

          {/* Security Alerts */}
          <Panel
            title="Security Alerts"
            action={{
              label: 'View All',
              onClick: () => onNavigate?.('logs-security'),
            }}
          >
            <ul className="divide-y divide-slate-100">
              {securityAlerts.map((alert) => (
                <li key={alert.id} className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      alert.tone === 'amber'
                        ? 'bg-amber-500 text-white'
                        : alert.tone === 'red'
                          ? 'bg-rose-500 text-white'
                          : 'bg-blue-600 text-white'
                    }`}
                    aria-hidden
                  >
                    {alert.tone === 'blue' ? (
                      <Info className="w-3.5 h-3.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 leading-snug">{alert.title}</p>
                    <p className="text-[10.5px] text-slate-400 mt-0.5">{alert.timestamp}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      }
    >
      {/* Hero Banner */}
      <PageHero
        icon={<ShieldCheck />}
        iconTone="purple"
        title="System Administration"
        description="Manage platform operations, users, institutions, and system configurations to ensure a reliable, secure, and scalable Elingway platform."
        image="/image/superadmin/hero-dashboard.png"
        imageAlt="Secure Scalable Reliable for Wider Impact"
      />

      {/* 4 KPI Cards */}
      <KpiGrid
        items={[
          {
            label: 'Total Institutions',
            value: liveCounts.institutions,
            icon: <Landmark />,
            tone: 'blue',
            trend: { direction: 'up', value: '+2', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Total Users',
            value: liveCounts.users,
            icon: <Users />,
            tone: 'blue',
            trend: { direction: 'up', value: '+12%', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Total Programs',
            value: liveCounts.programs,
            icon: <BookOpen />,
            tone: 'green',
            trend: { direction: 'up', value: '+8%', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Total Courses',
            value: liveCounts.courses,
            icon: <FileText />,
            tone: 'purple',
            trend: { direction: 'up', value: '+15%', text: 'from last month', tone: 'green' },
          },
        ]}
      />

      {/* Charts Row: User Distribution & Platform Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel
          title="User Distribution"
          subtitle="Total users across institutions by role."
          className="lg:col-span-6 2xl:col-span-5"
        >
          <DonutChart centerValue={liveCounts.users} centerLabel="Users" slices={userDistribution} />
        </Panel>

        <Panel
          title="Platform Activity"
          subtitle="User logins and active usage in the last 30 days."
          className="lg:col-span-6 2xl:col-span-7"
        >
          <LineChart
            series={[
              { label: 'Daily Active Users', tone: 'blue', values: platformActivity.dau },
              { label: 'New Registrations', tone: 'green', values: platformActivity.newRegs },
            ]}
            xLabels={platformActivity.xLabels}
            yMax={400}
            ySteps={4}
            callout={(() => {
              const idx = Math.max(0, (platformActivity.dau?.length || 1) - 1);
              const label =
                platformActivity.xLabels?.find((xl) => xl.index === idx)?.label ||
                platformActivity.xLabels?.[platformActivity.xLabels.length - 1]?.label ||
                'Latest';
              return {
                index: idx,
                title: label,
                lines: [
                  {
                    label: 'DAU',
                    value: String(platformActivity.dau?.[idx] ?? 0),
                    tone: 'blue' as const,
                  },
                  {
                    label: 'New',
                    value: String(platformActivity.newRegs?.[idx] ?? 0),
                    tone: 'green' as const,
                  },
                ],
              };
            })()}
          />
        </Panel>
      </div>

      {/* Recent System Activities */}
      <Panel
        title="Recent System Activities"
        subtitle="Latest important activities across the platform."
        action={{
          label: 'View All Activities',
          onClick: () => onNavigate?.('logs-security'),
        }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[11.5px] border-separate border-spacing-0">
            <caption className="sr-only">Recent system activities</caption>
            <thead>
              <tr className="text-[10.5px] font-bold text-slate-700 text-left">
                <th scope="col" className="px-3 py-2 border-b border-slate-100">
                  Date &amp; Time
                </th>
                <th scope="col" className="px-3 py-2 border-b border-slate-100">
                  User
                </th>
                <th scope="col" className="px-3 py-2 border-b border-slate-100">
                  Action
                </th>
                <th scope="col" className="px-3 py-2 border-b border-slate-100">
                  Module
                </th>
                <th scope="col" className="px-3 py-2 border-b border-slate-100">
                  Details
                </th>
                <th scope="col" className="px-3 py-2 border-b border-slate-100">
                  IP Address
                </th>
              </tr>
            </thead>
            <tbody>
              {recentActivities.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/80">
                  <td className="px-3 py-2.5 border-b border-slate-100 text-slate-600 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2">
                      {activityIcon(row.iconType)}
                      <span>{row.dateTime}</span>
                    </span>
                  </td>
                  <td className="px-3 py-2.5 border-b border-slate-100 font-medium text-slate-700 whitespace-nowrap">
                    {row.user}
                  </td>
                  <td className="px-3 py-2.5 border-b border-slate-100 whitespace-nowrap">
                    <Badge tone={row.actionTone}>{row.action}</Badge>
                  </td>
                  <td className="px-3 py-2.5 border-b border-slate-100 text-slate-600 whitespace-nowrap">
                    {row.module}
                  </td>
                  <td className="px-3 py-2.5 border-b border-slate-100 text-slate-600">
                    {row.details}
                  </td>
                  <td className="px-3 py-2.5 border-b border-slate-100 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                    {row.ipAddress}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </SuperadminPage>
  );
};
