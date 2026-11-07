export interface SuperadminMetric {
  label: string;
  value: string;
  badge?: string;
  type: 'institutions' | 'users' | 'programs' | 'units';
}

export interface InstitutionItem {
  id: string;
  name: string;
  type: string;
  status: 'Active' | 'Pending' | 'Maintenance';
  users: number;
  programs: number;
  avgCompletion: string;
}

export interface UserCohortDistribution {
  id: string;
  label: string;
  count: number;
  percentage: string;
  color: string;
}

export interface SystemNotificationItem {
  id: string;
  title: string;
  time: string;
  type: 'institution' | 'content' | 'maintenance' | 'user';
}

export const initialSuperadminMetrics: SuperadminMetric[] = [
  { label: 'Total Institutions', value: '2', type: 'institutions' },
  { label: 'Total Users', value: '1,248', badge: '+12%', type: 'users' },
  { label: 'Total Programs', value: '18', type: 'programs' },
  { label: 'Total Learning Units', value: '126', type: 'units' },
];

export const initialInstitutions: InstitutionItem[] = [
  {
    id: '1',
    name: 'Universitas Sugeng Hartono (USH)',
    type: 'Higher Education',
    status: 'Active',
    users: 842,
    programs: 12,
    avgCompletion: '64%',
  },
  {
    id: '2',
    name: 'SMAK Pelita Nusantara Kasih',
    type: 'Secondary Education',
    status: 'Active',
    users: 406,
    programs: 6,
    avgCompletion: '58%',
  },
];

export const initialCohortDistribution: UserCohortDistribution[] = [
  { id: '1', label: 'Students', count: 780, percentage: '62%', color: 'bg-blue-500' },
  { id: '2', label: 'Lecturers', count: 180, percentage: '14%', color: 'bg-teal-500' },
  { id: '3', label: 'Staff', count: 120, percentage: '10%', color: 'bg-amber-500' },
  { id: '4', label: 'Teachers', count: 90, percentage: '7%', color: 'bg-purple-500' },
  { id: '5', label: 'Others', count: 78, percentage: '6%', color: 'bg-slate-400' },
];

export const initialSystemNotifications: SystemNotificationItem[] = [
  { id: '1', title: 'New institution onboarding', time: '5 hours ago', type: 'institution' },
  { id: '2', title: 'Content update completed', time: '1 day ago', type: 'content' },
  { id: '3', title: 'Scheduled system maintenance', time: '2 days ago', type: 'maintenance' },
  { id: '4', title: 'New user batch registered', time: '3 days ago', type: 'user' },
];
