import { useCallback, useEffect, useState } from 'react';
import {
  dashboardRecentActivities,
  SecurityAlertItem,
} from '../models/superadminModel';
import { superadminApi } from '../services/superadminApi';
import type { Tone } from '../views/ui';

export type RecentSystemActivityItem = (typeof dashboardRecentActivities)[number];

export interface LiveSuperadminHealth {
  uptimeSeconds: number;
  memoryRssMb: number;
  dbLatencyMs: number;
  nodeVersion: string;
  totalInstitutions: number;
  totalUsers: number;
  activeUsers: number;
  totalPrograms: number;
  totalCourses: number;
  totalClasses: number;
  lastCheckedLabel: string;
}

export interface RoleBreakdownCounts {
  learners: number;
  tutors: number;
  managers: number;
  admins: number;
  total: number;
}

export interface PendingQueuesData {
  pendingPayments: number;
  pendingPaymentsAmount: number;
  pendingProposals: number;
  pendingCourses: number;
  openTickets: number;
  totalPending: number;
}

export interface CampusOverviewRow {
  institutionId: number;
  name: string;
  shortName: string;
  type: string;
  status: string;
  learnersCount: number;
  tutorsCount: number;
  adminsCount: number;
  totalUsers: number;
  classesCount: number;
  pendingPaymentsCount: number;
  publishedAnnouncementsCount: number;
}

export interface LiveServiceStatus {
  key: string;
  name: string;
  status: 'operational' | 'not_configured' | 'degraded';
  detail: string;
}

export interface UserDistributionSlice {
  label: string;
  value: number;
  tone: Tone;
  primaryText: string;
  secondaryText: string;
}

export interface PlatformActivityData {
  dau: number[];
  newRegs: number[];
  xLabels: { index: number; label: string }[];
  yMax: number;
}

const OFFLINE_SERVICES: LiveServiceStatus[] = [
  {
    key: 'app',
    name: 'Application Server',
    status: 'degraded',
    detail: 'Unable to reach health endpoint',
  },
  {
    key: 'database',
    name: 'MySQL Database',
    status: 'degraded',
    detail: 'Connection status unavailable',
  },
];

function mapAuditRowToActivity(row: any): RecentSystemActivityItem {
  const isFailed = row.status === 'Failed';
  return {
    id: String(row.id),
    dateTime: `${row.date} ${row.time}`,
    user: row.user,
    action: row.action,
    actionTone: isFailed ? 'red' : row.iconTone || 'blue',
    module: row.tabGroup || 'System',
    details: row.details,
    ipAddress: row.ipAddress,
    iconType: isFailed
      ? 'shield'
      : row.iconType === 'user-plus'
        ? 'user'
        : row.iconType === 'file'
          ? 'book'
          : 'database',
  };
}

export function useSuperadminDashboard() {
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [recentActivities, setRecentActivities] = useState<RecentSystemActivityItem[]>([]);
  const [securityAlerts, setSecurityAlerts] = useState<SecurityAlertItem[]>([]);
  const [userDistribution, setUserDistribution] = useState<UserDistributionSlice[]>([]);
  const [roleBreakdown, setRoleBreakdown] = useState<RoleBreakdownCounts>({
    learners: 0,
    tutors: 0,
    managers: 0,
    admins: 0,
    total: 0,
  });
  const [platformActivity, setPlatformActivity] = useState<PlatformActivityData>({
    dau: [],
    newRegs: [],
    xLabels: [],
    yMax: 16,
  });
  const [pendingQueues, setPendingQueues] = useState<PendingQueuesData>({
    pendingPayments: 0,
    pendingPaymentsAmount: 0,
    pendingProposals: 0,
    pendingCourses: 0,
    openTickets: 0,
    totalPending: 0,
  });
  const [campusOverview, setCampusOverview] = useState<CampusOverviewRow[]>([]);
  const [services, setServices] = useState<LiveServiceStatus[]>([]);
  const [health, setHealth] = useState<LiveSuperadminHealth>({
    uptimeSeconds: 0,
    memoryRssMb: 0,
    dbLatencyMs: 0,
    nodeVersion: '',
    totalInstitutions: 0,
    totalUsers: 0,
    activeUsers: 0,
    totalPrograms: 0,
    totalCourses: 0,
    totalClasses: 0,
    lastCheckedLabel: 'Syncing...',
  });

  const loadMetrics = useCallback(async (manual = false) => {
    if (manual) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);

    try {
      const res = await superadminApi.getHealthMetrics();
      if (!res?.success || !res.data) {
        throw new Error(res?.message || 'Failed to retrieve system health metrics.');
      }

      const d = res.data;
      const t = d.tables || {};
      const r = d.runtime || {};
      const rb = d.roleBreakdown || {};
      const pq = d.pendingQueues || {};
      const series = Array.isArray(d.activitySeries) ? d.activitySeries : [];

      const checkedTime =
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }) + ' WIB';

      setHealth({
        uptimeSeconds: Number(r.uptimeSeconds || 0),
        memoryRssMb: Number(r.memoryRssMb || 0),
        dbLatencyMs: Number(r.dbLatencyMs || 0),
        nodeVersion: String(r.nodeVersion || ''),
        totalInstitutions: Number(t.institutions ?? 0),
        totalUsers: Number(t.users ?? 0),
        activeUsers: Number(t.activeUsers ?? 0),
        totalPrograms: Number(t.programs ?? 0),
        totalCourses: Number(t.courses ?? 0),
        totalClasses: Number(t.teacherClasses ?? 0),
        lastCheckedLabel: checkedTime,
      });

      const nextBreakdown: RoleBreakdownCounts = {
        learners: Number(rb.learners || 0),
        tutors: Number(rb.tutors || 0),
        managers: Number(rb.managers || 0),
        admins: Number(rb.admins || 0),
        total: Number(rb.total || 0),
      };
      setRoleBreakdown(nextBreakdown);

      const totalRoles = Math.max(1, nextBreakdown.total);
      const roleSpecs: Array<{ label: string; count: number; tone: Tone }> = [
        { label: 'Learners', count: nextBreakdown.learners, tone: 'blue' },
        { label: 'Tutors', count: nextBreakdown.tutors, tone: 'purple' },
        { label: 'Program Managers', count: nextBreakdown.managers, tone: 'green' },
        { label: 'Institution Admins', count: nextBreakdown.admins, tone: 'amber' },
      ];
      setUserDistribution(
        roleSpecs
          .filter((s) => s.count > 0)
          .map((s) => {
            const pct = Math.round((s.count / totalRoles) * 100);
            return {
              label: s.label,
              value: Math.max(1, pct),
              tone: s.tone,
              primaryText: `${pct}%`,
              secondaryText: `(${s.count})`,
            };
          })
      );

      if (series.length > 0) {
        const events = series.map((pt: any) => Number(pt.events || 0));
        const activeUsers = series.map((pt: any) => Number(pt.activeUsers || 0));
        const peak = Math.max(8, ...events, ...activeUsers);
        const yMax = Math.ceil(peak / 4) * 4;
        setPlatformActivity({
          dau: events,
          newRegs: activeUsers,
          xLabels: series.map((pt: any, idx: number) => ({
            index: idx,
            label: String(pt.label || ''),
          })),
          yMax,
        });
      } else {
        setPlatformActivity({ dau: [], newRegs: [], xLabels: [], yMax: 16 });
      }

      const pendingPayments = Number(pq.pendingPayments || 0);
      const pendingProposals = Number(pq.pendingProposals || 0);
      const pendingCourses = Number(pq.pendingCourses || 0);
      const openTickets = Number(pq.openTickets || 0);
      setPendingQueues({
        pendingPayments,
        pendingPaymentsAmount: Number(pq.pendingPaymentsAmount || 0),
        pendingProposals,
        pendingCourses,
        openTickets,
        totalPending:
          pendingPayments + pendingProposals + pendingCourses + openTickets,
      });

      setCampusOverview(
        Array.isArray(d.campusOverview) ? (d.campusOverview as CampusOverviewRow[]) : []
      );
      setServices(
        Array.isArray(d.services) ? (d.services as LiveServiceStatus[]) : []
      );
      setRecentActivities(
        Array.isArray(d.recentActivities)
          ? d.recentActivities.map(mapAuditRowToActivity)
          : []
      );
      setSecurityAlerts(
        Array.isArray(d.securityAlerts)
          ? d.securityAlerts.map((a: any) => ({
              id: String(a.id),
              title: String(a.title || 'Failed login attempt detected'),
              timestamp: String(a.timestamp || ''),
              tone: 'red' as const,
            }))
          : []
      );
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Unable to load live platform telemetry from server.'
      );
      setServices(OFFLINE_SERVICES);
      setHealth((prev) => ({ ...prev, lastCheckedLabel: 'Offline' }));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadMetrics(false);
  }, [loadMetrics]);

  return {
    isLoading,
    isRefreshing,
    errorMessage,
    refresh: () => void loadMetrics(true),
    userDistribution,
    roleBreakdown,
    platformActivity,
    pendingQueues,
    campusOverview,
    recentActivities,
    services,
    securityAlerts,
    health,
  };
}
