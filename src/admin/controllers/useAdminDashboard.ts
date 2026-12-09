import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { navigateTo } from '../../lib/navigate';
import { NavItemKey } from '../../types';
import {
  initialProgramActions,
  AdminStatItem,
  ProgramActionCard,
  ProgramStatusItem,
  RecentActivityTimelineItem,
  UpcomingMilestoneItem,
} from '../models/adminModel';

export type ProgramStatusFilter = 'All' | 'Active' | 'Planning';

export interface OverviewCampusOption {
  id: number;
  name: string;
}

export function useAdminDashboard(portalRole: 'admin' | 'superadmin' = 'admin') {
  const isSuperadmin = portalRole === 'superadmin';

  const [stats, setStats] = useState<AdminStatItem[]>([]);
  const [programActions] = useState<ProgramActionCard[]>(initialProgramActions);
  const [allPrograms, setAllPrograms] = useState<ProgramStatusItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<ProgramStatusFilter>('All');
  const [activities, setActivities] = useState<RecentActivityTimelineItem[]>([]);
  const [milestones, setMilestones] = useState<UpcomingMilestoneItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Superadmin multi-campus switcher ('all' = aggregated across all campuses)
  const [campusOptions, setCampusOptions] = useState<OverviewCampusOption[]>([]);
  const [selectedCampus, setSelectedCampus] = useState<'all' | number>(
    isSuperadmin ? 'all' : 1
  );

  useEffect(() => {
    if (!isSuperadmin) return;
    let active = true;
    adminApi
      .getLearnerCampusesSummary()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data?.campuses)) {
          setCampusOptions(
            res.data.campuses.map((c: any) => ({
              id: Number(c.institutionId),
              name: String(c.name || `Institution #${c.institutionId}`),
            }))
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isSuperadmin]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    const requestOpts = isSuperadmin
      ? selectedCampus === 'all'
        ? { allCampuses: true }
        : { institutionId: selectedCampus }
      : undefined;

    adminApi
      .getOverview(requestOpts)
      .then((res) => {
        if (!active) return;
        if (!res?.success || !res.data) {
          throw new Error(res?.message || 'Failed to load program overview.');
        }
        if (Array.isArray(res.data.stats)) setStats(res.data.stats);
        if (Array.isArray(res.data.programs)) setAllPrograms(res.data.programs);
        if (Array.isArray(res.data.activities)) setActivities(res.data.activities);
        if (Array.isArray(res.data.milestones)) setMilestones(res.data.milestones);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load program overview.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isSuperadmin, selectedCampus, refreshTick]);

  const refresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  const programs = useMemo(() => {
    if (statusFilter === 'All') return allPrograms;
    return allPrograms.filter((p) => p.status === statusFilter);
  }, [allPrograms, statusFilter]);

  const programStatusCounts = useMemo(
    () => ({
      All: allPrograms.length,
      Active: allPrograms.filter((p) => p.status === 'Active').length,
      Planning: allPrograms.filter((p) => p.status === 'Planning').length,
    }),
    [allPrograms]
  );

  const handleSelectAction = (id: string) => {
    const routeByAction: Record<string, NavItemKey> = {
      overview: isSuperadmin ? 'program-catalogue' : 'reports-analytics',
      details: isSuperadmin ? 'course-content' : 'assessment',
      cohort: 'learners',
      class: 'classes-scheduling',
      monitoring: 'smf-monitoring',
      settings: isSuperadmin ? 'system-settings' : 'settings',
    };
    const target = routeByAction[id];
    if (target) navigateTo(target);
  };

  const handleStatClick = (type: AdminStatItem['type']) => {
    switch (type) {
      case 'programs':
        navigateTo(isSuperadmin ? 'program-catalogue' : 'classes-scheduling');
        break;
      case 'learners':
        navigateTo('learners');
        break;
      case 'classes':
        navigateTo('classes-scheduling');
        break;
      case 'completion':
        navigateTo(isSuperadmin ? 'analytics' : 'reports-analytics');
        break;
    }
  };

  const handleViewAllPrograms = () => {
    navigateTo(isSuperadmin ? 'program-catalogue' : 'classes-scheduling');
  };

  const handleViewAllActivities = () => {
    navigateTo(isSuperadmin ? 'logs-security' : 'announcements');
  };

  const handleViewAllMilestones = () => {
    navigateTo(isSuperadmin ? 'assessment' : 'classes-scheduling');
  };

  return {
    isSuperadmin,
    stats,
    programActions,
    programs,
    programStatusCounts,
    statusFilter,
    setStatusFilter,
    activities,
    milestones,
    isLoading,
    error,
    refresh,
    campusOptions,
    selectedCampus,
    setSelectedCampus,
    handleSelectAction,
    handleStatClick,
    handleViewAllPrograms,
    handleViewAllActivities,
    handleViewAllMilestones,
  };
}
