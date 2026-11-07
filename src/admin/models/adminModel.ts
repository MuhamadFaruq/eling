export interface AdminMetric {
  label: string;
  value: string;
  badge?: string;
  sub: string;
  type: 'participants' | 'active' | 'completion' | 'score';
}

export interface GroupProgressItem {
  id: string;
  group: string;
  progress: number;
  color: string;
}

export interface RecentActivityItem {
  id: string;
  date: string;
  participant: string;
  role: string;
  activity: string;
  status: 'Completed' | 'In Review' | 'Pending';
}

export interface ElingInsight {
  title: string;
  description: string;
  actionText: string;
}

export const initialAdminMetrics: AdminMetric[] = [
  { label: 'Total Participants', value: '406', sub: 'View Details', type: 'participants' },
  { label: 'Active Participants', value: '372', badge: '92%', sub: 'View Details', type: 'active' },
  { label: 'Program Completion', value: '58%', sub: 'On track', type: 'completion' },
  { label: 'Average Assessment Score', value: '76%', sub: 'Across 4 programs', type: 'score' },
];

export const initialGroupProgress: GroupProgressItem[] = [
  { id: '1', group: 'Teachers (n=58)', progress: 71, color: 'bg-emerald-500' },
  { id: '2', group: 'Students (n=298)', progress: 62, color: 'bg-teal-500' },
  { id: '3', group: 'Staff (n=50)', progress: 54, color: 'bg-cyan-500' },
];

export const initialRecentActivities: RecentActivityItem[] = [
  { id: '1', date: '12 Mar', participant: 'Rina Febriani', role: 'Student', activity: 'Quiz - Unit 3', status: 'Completed' },
  { id: '2', date: '12 Mar', participant: 'Dr. Hadi Pratama', role: 'Teacher', activity: 'Group Assignment', status: 'In Review' },
  { id: '3', date: '11 Mar', participant: 'Tim Admin Akademik', role: 'Admin', activity: 'Learning Content Updated', status: 'Completed' },
  { id: '4', date: '11 Mar', participant: 'Sari Dewi', role: 'Staff', activity: 'Form-focused Task', status: 'Completed' },
];

export const initialInsight: ElingInsight = {
  title: 'Eling Insights',
  description: 'Based on recent data, 24% of participants still need additional support in academic writing.',
  actionText: 'Recommend Follow-up Program',
};
