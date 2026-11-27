import { useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import {
  initialAdminStats,
  initialProgramActions,
  initialProgramStatusList,
  initialRecentActivitiesList,
  initialMilestonesList,
  AdminStatItem,
  ProgramActionCard,
  ProgramStatusItem,
  RecentActivityTimelineItem,
  UpcomingMilestoneItem,
} from '../models/adminModel';

export function useAdminDashboard() {
  const [stats, setStats] = useState<AdminStatItem[]>(initialAdminStats);
  const [programActions] = useState<ProgramActionCard[]>(initialProgramActions);
  const [allPrograms, setAllPrograms] = useState<ProgramStatusItem[]>(initialProgramStatusList);
  const [programs, setPrograms] = useState<ProgramStatusItem[]>(initialProgramStatusList);
  const [activities, setActivities] = useState<RecentActivityTimelineItem[]>(initialRecentActivitiesList);
  const [milestones, setMilestones] = useState<UpcomingMilestoneItem[]>(initialMilestonesList);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

  useEffect(() => {
    adminApi.getOverview()
      .then((res) => {
        if (res?.success && res.data) {
          if (res.data.stats?.length) setStats(res.data.stats);
          if (res.data.programs?.length) {
            setAllPrograms(res.data.programs);
            setPrograms(res.data.programs);
          }
          if (res.data.activities?.length) setActivities(res.data.activities);
          if (res.data.milestones?.length) setMilestones(res.data.milestones);
        }
      })
      .catch(() => {
        // Graceful offline fallback
      });
  }, []);

  const handleSelectAction = (id: string) => {
    setActiveActionId(id === activeActionId ? null : id);
  };

  const handleFilterProgram = (status?: string) => {
    if (!status || status === 'All') {
      setPrograms(allPrograms);
    } else {
      setPrograms(allPrograms.filter((p) => p.status === status));
    }
  };

  const createProgram = async (input: {
    code?: string;
    name: string;
    period?: string;
    learners?: number;
    status?: 'Active' | 'Planning';
    progress?: number;
    tag?: string;
    badgeBg?: string;
  }) => {
    const res = await adminApi.createProgram(input);
    if (res?.success && res.data) {
      const created: ProgramStatusItem = {
        id: String(res.data.id),
        name: input.name,
        tag: input.tag || 'Core',
        badgeBg: input.badgeBg || 'bg-emerald-600',
        period: input.period || 'Semester 1 2026',
        learners: input.learners ?? 0,
        status: input.status || 'Active',
        progress: input.progress ?? 0,
      };
      setAllPrograms((prev) => [...prev, created]);
      setPrograms((prev) => [...prev, created]);
    }
    return res;
  };

  return {
    stats,
    programActions,
    programs,
    activities,
    milestones,
    activeActionId,
    handleSelectAction,
    handleFilterProgram,
    createProgram,
  };
}
