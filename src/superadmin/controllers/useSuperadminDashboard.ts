import { useState } from 'react';
import {
  initialSuperadminMetrics,
  initialInstitutions,
  initialCohortDistribution,
  initialSystemNotifications,
  SuperadminMetric,
  InstitutionItem,
  UserCohortDistribution,
  SystemNotificationItem
} from '../models/superadminModel';

export function useSuperadminDashboard() {
  const [metrics] = useState<SuperadminMetric[]>(initialSuperadminMetrics);
  const [institutions, setInstitutions] = useState<InstitutionItem[]>(initialInstitutions);
  const [cohortDistribution] = useState<UserCohortDistribution[]>(initialCohortDistribution);
  const [notifications] = useState<SystemNotificationItem[]>(initialSystemNotifications);
  const [timeRange, setTimeRange] = useState('Last 30 Days');

  const toggleInstitutionStatus = (id: string) => {
    setInstitutions(prev =>
      prev.map(item =>
        item.id === id
          ? { ...item, status: item.status === 'Active' ? 'Maintenance' : 'Active' }
          : item
      )
    );
  };

  return {
    metrics,
    institutions,
    cohortDistribution,
    notifications,
    timeRange,
    setTimeRange,
    toggleInstitutionStatus
  };
}
