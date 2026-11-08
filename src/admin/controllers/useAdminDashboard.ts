import { useState } from 'react';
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
  const [stats] = useState<AdminStatItem[]>(initialAdminStats);
  const [programActions] = useState<ProgramActionCard[]>(initialProgramActions);
  const [programs, setPrograms] = useState<ProgramStatusItem[]>(initialProgramStatusList);
  const [activities] = useState<RecentActivityTimelineItem[]>(initialRecentActivitiesList);
  const [milestones] = useState<UpcomingMilestoneItem[]>(initialMilestonesList);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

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
