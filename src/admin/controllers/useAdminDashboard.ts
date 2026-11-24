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
  const [programs, setPrograms] = useState<ProgramStatusItem[]>(initialProgramStatusList);
  const [activities, setActivities] = useState<RecentActivityTimelineItem[]>(initialRecentActivitiesList);
  const [milestones, setMilestones] = useState<UpcomingMilestoneItem[]>(initialMilestonesList);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

  useEffect(() => {
    adminApi.getOverview()
      .then((res) => {
        if (res?.success && res.data) {
          if (res.data.stats?.length) setStats(res.data.stats);
          if (res.data.programs?.length) setPrograms(res.data.programs);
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
      setPrograms(initialProgramStatusList);
    } else {
      setPrograms(initialProgramStatusList.filter((p) => p.status === status));
    }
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
  };
}
