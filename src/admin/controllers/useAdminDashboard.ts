import { useState } from 'react';
import {
  initialAdminMetrics,
  initialGroupProgress,
  initialRecentActivities,
  initialInsight,
  AdminMetric,
  GroupProgressItem,
  RecentActivityItem,
  ElingInsight
} from '../models/adminModel';

export function useAdminDashboard() {
  const [metrics] = useState<AdminMetric[]>(initialAdminMetrics);
  const [groupProgress] = useState<GroupProgressItem[]>(initialGroupProgress);
  const [activities, setActivities] = useState<RecentActivityItem[]>(initialRecentActivities);
  const [insight] = useState<ElingInsight>(initialInsight);
  const [selectedSemester, setSelectedSemester] = useState('Semester 2 (2024/2025)');

  const filterByStatus = (status?: string) => {
    if (!status) {
      setActivities(initialRecentActivities);
    } else {
      setActivities(initialRecentActivities.filter(a => a.status === status));
    }
  };

  return {
    metrics,
    groupProgress,
    activities,
    insight,
    selectedSemester,
    setSelectedSemester,
    filterByStatus
  };
}
