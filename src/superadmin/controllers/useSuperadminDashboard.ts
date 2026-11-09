import {
  dashboardIntegrations,
  dashboardPlatformActivity,
  dashboardRecentActivities,
  dashboardSecurityAlerts,
  dashboardStorageSegments,
  dashboardSystemServices,
  dashboardUserDistribution,
} from '../models/superadminModel';

export function useSuperadminDashboard() {
  return {
    userDistribution: dashboardUserDistribution,
    platformActivity: dashboardPlatformActivity,
    recentActivities: dashboardRecentActivities,
    storageSegments: dashboardStorageSegments,
    systemServices: dashboardSystemServices,
    integrations: dashboardIntegrations,
    securityAlerts: dashboardSecurityAlerts,
  };
}
