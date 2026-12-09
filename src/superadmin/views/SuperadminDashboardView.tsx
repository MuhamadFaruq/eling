import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Database,
  FileCheck2,
  FileText,
  Headset,
  Info,
  Landmark,
  Megaphone,
  Plus,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { NavItemKey } from '../../types';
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
} from './ui';

interface SuperadminDashboardViewProps {
  onNavigate?: (nav: NavItemKey) => void;
}

function formatUptime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '< 1m';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

function formatIdrShort(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'IDR 0';
  if (amount >= 1_000_000) {
    return `IDR ${(amount / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  return `IDR ${amount.toLocaleString('id-ID')}`;
}

export const SuperadminDashboardView: React.FC<SuperadminDashboardViewProps> = ({
  onNavigate,
}) => {
  const {
    isLoading,
    isRefreshing,
    errorMessage,
    refresh,
    userDistribution,
    roleBreakdown,
    platformActivity,
    pendingQueues,
    campusOverview,
    recentActivities,
    services,
    securityAlerts,
    health,
  } = useSuperadminDashboard();

  const activeCampusesCount = campusOverview.filter(
    (c) => String(c.status || 'Active').toLowerCase() === 'active'
  ).length;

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

  const renderServiceBadge = (
    status: 'operational' | 'not_configured' | 'degraded'
  ) => {
    if (status === 'operational') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 shrink-0">
          <span className="relative flex h-2 w-2" aria-hidden>
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          Operational
        </span>
      );
    }
    if (status === 'not_configured') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 shrink-0">
          <span className="inline-flex rounded-full h-2 w-2 bg-amber-500" aria-hidden />
          Not Configured
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 shrink-0">
        <span className="inline-flex rounded-full h-2 w-2 bg-rose-500" aria-hidden />
        Degraded
      </span>
    );
  };

  const actionQueueItems: Array<{
    key: string;
    label: string;
    count: number;
    subtext: string;
    nav: NavItemKey;
    icon: React.ReactNode;
    activeClass: string;
    iconActiveClass: string;
  }> = [
    {
      key: 'payments',
      label: 'Pending Payments (ACC)',
      count: pendingQueues.pendingPayments,
      subtext:
        pendingQueues.pendingPayments > 0
          ? `${formatIdrShort(pendingQueues.pendingPaymentsAmount)} awaiting review`
          : 'All payments verified',
      nav: 'payments',
      icon: <CreditCard className="w-4 h-4" />,
      activeClass: 'border-amber-200 bg-amber-50/60 hover:bg-amber-50',
      iconActiveClass: 'bg-amber-100 text-amber-700',
    },
    {
      key: 'proposals',
      label: 'Teacher Proposals',
      count: pendingQueues.pendingProposals,
      subtext:
        pendingQueues.pendingProposals > 0
          ? 'Curriculum requests pending'
          : 'No pending proposals',
      nav: 'content-management',
      icon: <Sparkles className="w-4 h-4" />,
      activeClass: 'border-purple-200 bg-purple-50/60 hover:bg-purple-50',
      iconActiveClass: 'bg-purple-100 text-purple-700',
    },
    {
      key: 'courses',
      label: 'Course Approvals',
      count: pendingQueues.pendingCourses,
      subtext:
        pendingQueues.pendingCourses > 0
          ? 'Courses awaiting publish ACC'
          : 'All courses reviewed',
      nav: 'content-management',
      icon: <FileCheck2 className="w-4 h-4" />,
      activeClass: 'border-blue-200 bg-blue-50/60 hover:bg-blue-50',
      iconActiveClass: 'bg-blue-100 text-blue-700',
    },
    {
      key: 'tickets',
      label: 'Open Support Tickets',
      count: pendingQueues.openTickets,
      subtext:
        pendingQueues.openTickets > 0
          ? 'Active helpdesk inquiries'
          : 'Support inbox clear',
      nav: 'support-helpdesk',
      icon: <Headset className="w-4 h-4" />,
      activeClass: 'border-rose-200 bg-rose-50/60 hover:bg-rose-50',
      iconActiveClass: 'bg-rose-100 text-rose-700',
    },
  ];

  return (
    <SuperadminPage
      aside={
        <>
          {/* Live System Health */}
          <Panel
            title="System Health"
            headerRight={
              <button
                type="button"
                onClick={refresh}
                disabled={isRefreshing || isLoading}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-slate-600 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer disabled:opacity-50"
                title="Refresh live telemetry"
              >
                <RefreshCw
                  className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
            }
          >
            {isLoading ? (
              <div className="space-y-2.5 animate-pulse">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between py-1">
                    <div className="h-3 w-28 bg-slate-100 rounded" />
                    <div className="h-3 w-16 bg-slate-100 rounded" />
                  </div>
                ))}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {services.map((service) => (
                  <li
                    key={service.key}
                    className="flex items-start justify-between gap-2 py-2 first:pt-0"
                  >
                    <div className="min-w-0">
                      <span className="text-slate-700 font-semibold block leading-tight">
                        {service.name}
                      </span>
                      <span className="text-[10.5px] text-slate-400 block mt-0.5 truncate">
                        {service.detail}
                      </span>
                    </div>
                    {renderServiceBadge(service.status)}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] space-y-1">
              <div className="flex items-center justify-between text-slate-600">
                <span className="font-medium">Server Uptime</span>
                <span className="font-extrabold text-slate-900 tabular-nums">
                  {isLoading ? '—' : formatUptime(health.uptimeSeconds)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span className="font-medium">Memory / DB Ping</span>
                <span className="font-bold text-slate-800 tabular-nums">
                  {isLoading
                    ? '—'
                    : `${health.memoryRssMb} MB • ${health.dbLatencyMs} ms`}
                </span>
              </div>
              <p className="text-slate-400 text-[10.5px] pt-0.5">
                Last checked: {health.lastCheckedLabel}
              </p>
            </div>
          </Panel>

          {/* Quick Actions */}
          <Panel title="Quick Actions">
            <QuickActionList
              actions={[
                {
                  label: 'Broadcast Announcement',
                  icon: <Megaphone />,
                  tone: 'green',
                  onClick: () => onNavigate?.('announcements'),
                },
                {
                  label:
                    pendingQueues.pendingPayments > 0
                      ? `Review Payments (${pendingQueues.pendingPayments})`
                      : 'Review Payments & ACC',
                  icon: <CreditCard />,
                  tone: 'amber',
                  onClick: () => onNavigate?.('payments'),
                },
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
                  label: 'View Security Logs',
                  icon: <FileText />,
                  tone: 'red',
                  onClick: () => onNavigate?.('logs-security'),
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
            {isLoading ? (
              <div className="space-y-2.5 animate-pulse">
                <div className="h-10 bg-slate-100 rounded-xl" />
                <div className="h-10 bg-slate-100 rounded-xl" />
              </div>
            ) : securityAlerts.length === 0 ? (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-emerald-900">All Clear</p>
                  <p className="text-[11px] text-emerald-700 mt-0.5 leading-snug">
                    No failed login or security incidents detected in recent audit logs.
                  </p>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {securityAlerts.map((alert) => (
                  <li
                    key={alert.id}
                    className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0"
                  >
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
                      <p className="text-xs font-semibold text-slate-800 leading-snug">
                        {alert.title}
                      </p>
                      <p className="text-[10.5px] text-slate-400 mt-0.5">
                        {alert.timestamp}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      }
    >
      {/* Hero Banner */}
      <PageHero
        icon={<ShieldCheck />}
        iconTone="purple"
        title="System Administration"
        description="Live multi-campus command center — monitor pending approvals, institution health, user activity, and system telemetry."
        image="/image/superadmin/hero-dashboard.png"
        imageAlt="Secure Scalable Reliable for Wider Impact"
      />

      {/* Live Error Banner (Never fail silently) */}
      {errorMessage && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
          >
            Retry Sync
          </button>
        </div>
      )}

      {/* 4 Clickable KPI Cards (Authoritative MySQL Telemetry — zero mock flash) */}
      <KpiGrid
        items={[
          {
            label: 'Total Institutions',
            value: String(health.totalInstitutions),
            subtitle: `${activeCampusesCount || health.totalInstitutions} active campus(es)`,
            icon: <Landmark />,
            tone: 'blue',
            isLoading,
            onClick: () => onNavigate?.('institutions'),
          },
          {
            label: 'Campus Users',
            value: health.totalUsers.toLocaleString('en-US'),
            subtitle: `${roleBreakdown.learners} learners • ${roleBreakdown.tutors} tutors`,
            icon: <Users />,
            tone: 'blue',
            isLoading,
            onClick: () => onNavigate?.('user-management'),
          },
          {
            label: 'Total Programs',
            value: String(health.totalPrograms),
            subtitle: 'Active curriculum catalog',
            icon: <BookOpen />,
            tone: 'green',
            isLoading,
            onClick: () => onNavigate?.('program-catalogue'),
          },
          {
            label: 'Courses & Classes',
            value: String(health.totalCourses),
            subtitle: `${health.totalClasses} active teaching classes`,
            icon: <FileText />,
            tone: 'purple',
            isLoading,
            onClick: () => onNavigate?.('course-content'),
          },
        ]}
      />

      {/* Action Center: Pending Operational Queues */}
      <Panel
        title="Action Center — Needs Attention"
        subtitle={
          isLoading
            ? 'Checking pending approvals and tickets...'
            : pendingQueues.totalPending > 0
              ? `${pendingQueues.totalPending} item(s) across the platform require Superadmin review.`
              : 'All operational queues are clear right now.'
        }
        headerRight={
          !isLoading && (
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                pendingQueues.totalPending > 0
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {pendingQueues.totalPending > 0
                ? `${pendingQueues.totalPending} Pending`
                : 'All Clear'}
            </span>
          )
        }
      >
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {actionQueueItems.map((q) => {
              const hasPending = q.count > 0;
              return (
                <button
                  key={q.key}
                  type="button"
                  onClick={() => onNavigate?.(q.nav)}
                  className={`group text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    hasPending
                      ? q.activeClass
                      : 'border-slate-100 bg-slate-50/60 hover:bg-slate-50 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        hasPending
                          ? q.iconActiveClass
                          : 'bg-white text-slate-400 border border-slate-100'
                      }`}
                    >
                      {q.icon}
                    </div>
                    <span
                      className={`text-lg font-black tabular-nums ${
                        hasPending ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {q.count}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-[11.5px] font-bold text-slate-800 truncate">
                        {q.label}
                      </p>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <p className="text-[10.5px] text-slate-500 mt-0.5 truncate">
                      {q.subtext}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Panel>

      {/* Multi-Campus Health Snapshot */}
      <Panel
        title="Multi-Campus Overview"
        subtitle="Live roster, classes, pending payments, and broadcasts per subscribed institution."
        action={{
          label: 'Manage Institutions',
          onClick: () => onNavigate?.('institutions'),
        }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[11.5px] border-separate border-spacing-0">
            <caption className="sr-only">Multi-campus overview</caption>
            <thead>
              <tr className="text-[10.5px] font-bold text-slate-600 text-left">
                <th scope="col" className="px-3 py-2 border-b border-slate-100">
                  Institution
                </th>
                <th scope="col" className="px-3 py-2 border-b border-slate-100 text-right">
                  Learners
                </th>
                <th scope="col" className="px-3 py-2 border-b border-slate-100 text-right">
                  Tutors
                </th>
                <th scope="col" className="px-3 py-2 border-b border-slate-100 text-right">
                  Classes
                </th>
                <th scope="col" className="px-3 py-2 border-b border-slate-100 text-right">
                  Pending ACC
                </th>
                <th scope="col" className="px-3 py-2 border-b border-slate-100 text-right">
                  Notices
                </th>
                <th scope="col" className="px-3 py-2 border-b border-slate-100 text-right">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={7} className="px-3 py-3 border-b border-slate-100">
                      <div className="h-4 bg-slate-100 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : campusOverview.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-8 text-center text-xs text-slate-400"
                  >
                    No institutions registered yet.
                  </td>
                </tr>
              ) : (
                campusOverview.map((campus) => (
                  <tr
                    key={campus.institutionId}
                    onClick={() => onNavigate?.('learners')}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                    title="Click to inspect Learners Roster"
                  >
                    <td className="px-3 py-2.5 border-b border-slate-100">
                      <div className="flex items-center gap-2.5 min-w-[180px]">
                        <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                          <Building2 className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 truncate">
                            {campus.name}
                          </p>
                          <p className="text-[10px] text-slate-400 font-medium">
                            {campus.type} • ID #{campus.institutionId}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 border-b border-slate-100 text-right font-bold text-slate-800 tabular-nums">
                      {campus.learnersCount}
                    </td>
                    <td className="px-3 py-2.5 border-b border-slate-100 text-right font-semibold text-slate-700 tabular-nums">
                      {campus.tutorsCount}
                    </td>
                    <td className="px-3 py-2.5 border-b border-slate-100 text-right font-semibold text-slate-700 tabular-nums">
                      {campus.classesCount}
                    </td>
                    <td className="px-3 py-2.5 border-b border-slate-100 text-right tabular-nums">
                      {campus.pendingPaymentsCount > 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10.5px] font-extrabold">
                          {campus.pendingPaymentsCount}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-medium">0</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 border-b border-slate-100 text-right font-medium text-slate-600 tabular-nums">
                      {campus.publishedAnnouncementsCount}
                    </td>
                    <td className="px-3 py-2.5 border-b border-slate-100 text-right whitespace-nowrap">
                      <Badge
                        tone={
                          String(campus.status).toLowerCase() === 'active'
                            ? 'green'
                            : 'amber'
                        }
                      >
                        {campus.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Charts Row: User Distribution & Platform Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel
          title="User Distribution"
          subtitle="Live users across subscribed institutions by role."
          className="lg:col-span-6 2xl:col-span-5"
        >
          {isLoading ? (
            <div className="h-[130px] rounded-xl bg-slate-100 animate-pulse" />
          ) : (
            <DonutChart
              centerValue={health.totalUsers.toLocaleString('en-US')}
              centerLabel="Users"
              slices={userDistribution}
            />
          )}
        </Panel>

        <Panel
          title="Platform Activity (7 Days)"
          subtitle="Audit events and distinct active users over the last 7 days."
          className="lg:col-span-6 2xl:col-span-7"
        >
          {isLoading ? (
            <div className="h-[175px] rounded-xl bg-slate-100 animate-pulse" />
          ) : (
            <LineChart
              series={[
                { label: 'Audit Events', tone: 'blue', values: platformActivity.dau },
                {
                  label: 'Active Users',
                  tone: 'green',
                  values: platformActivity.newRegs,
                },
              ]}
              xLabels={platformActivity.xLabels}
              yMax={platformActivity.yMax || 16}
              ySteps={4}
              callout={
                platformActivity.dau.length > 0
                  ? (() => {
                      const idx = platformActivity.dau.length - 1;
                      const label =
                        platformActivity.xLabels?.find((xl) => xl.index === idx)
                          ?.label ||
                        platformActivity.xLabels?.[
                          platformActivity.xLabels.length - 1
                        ]?.label ||
                        'Latest';
                      return {
                        index: idx,
                        title: label,
                        lines: [
                          {
                            label: 'Events',
                            value: String(platformActivity.dau[idx] ?? 0),
                            tone: 'blue' as const,
                          },
                          {
                            label: 'Active Users',
                            value: String(platformActivity.newRegs[idx] ?? 0),
                            tone: 'green' as const,
                          },
                        ],
                      };
                    })()
                  : undefined
              }
            />
          )}
        </Panel>
      </div>

      {/* Recent System Activities */}
      <Panel
        title="Recent System Activities"
        subtitle="Latest 8 audit events recorded across the platform."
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
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-3 py-3 border-b border-slate-100">
                      <div className="h-4 bg-slate-100 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : recentActivities.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-8 text-center text-xs text-slate-400"
                  >
                    No system audit activities recorded yet.
                  </td>
                </tr>
              ) : (
                recentActivities.map((row) => (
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </SuperadminPage>
  );
};
