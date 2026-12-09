export interface AdminStatItem {
  id: string;
  label: string;
  value: string;
  change: string;
  isPositive: boolean;
  type: 'programs' | 'learners' | 'classes' | 'completion';
}

export interface ProgramActionCard {
  id: string;
  title: string;
  description: string;
  icon: 'package' | 'file' | 'users' | 'calendar' | 'chart' | 'settings';
  color: 'emerald' | 'purple' | 'pink' | 'blue' | 'amber' | 'violet';
}

export interface ProgramStatusItem {
  id: string;
  code?: string;
  name: string;
  period: string;
  learners: number;
  classesCount?: number;
  status: 'Active' | 'Planning' | 'Completed';
  progress: number;
  tag: string;
  badgeBg: string;
}

export interface RecentActivityTimelineItem {
  id: string;
  title: string;
  subtitle: string;
  time: string;
  type: 'cohort' | 'schedule' | 'enrollment' | 'assessment' | 'tutor' | 'settings';
}

export interface UpcomingMilestoneItem {
  id: string;
  month: string;
  day: string;
  title: string;
  program: string;
  time: string;
  color: 'purple' | 'emerald' | 'amber' | 'blue' | 'pink';
}

export const initialAdminStats: AdminStatItem[] = [
  {
    id: '1',
    label: 'Active Programs',
    value: '6',
    change: '+2 from last semester',
    isPositive: true,
    type: 'programs',
  },
  {
    id: '2',
    label: 'Total Learners',
    value: '428',
    change: '+12% from last month',
    isPositive: true,
    type: 'learners',
  },
  {
    id: '3',
    label: 'Ongoing Classes',
    value: '24',
    change: '+4 from last week',
    isPositive: true,
    type: 'classes',
  },
  {
    id: '4',
    label: 'Average Completion Rate',
    value: '78%',
    change: '+6% from last semester',
    isPositive: true,
    type: 'completion',
  },
];

export const initialProgramActions: ProgramActionCard[] = [
  {
    id: 'overview',
    title: 'Program Overview',
    description: 'View all programs, status, and key information.',
    icon: 'package',
    color: 'emerald',
  },
  {
    id: 'details',
    title: 'Program Details',
    description: 'Manage curriculum, schedule, and settings.',
    icon: 'file',
    color: 'purple',
  },
  {
    id: 'cohort',
    title: 'Cohort Management',
    description: 'Manage learner groups and enrollment.',
    icon: 'users',
    color: 'pink',
  },
  {
    id: 'class',
    title: 'Class Management',
    description: 'Schedule classes and assign tutors.',
    icon: 'calendar',
    color: 'blue',
  },
  {
    id: 'monitoring',
    title: 'Program Monitoring',
    description: 'Track progress and key indicators.',
    icon: 'chart',
    color: 'amber',
  },
  {
    id: 'settings',
    title: 'Program Settings',
    description: 'Configure program preferences and integrations.',
    icon: 'settings',
    color: 'violet',
  },
];

export const initialProgramStatusList: ProgramStatusItem[] = [
  {
    id: 'p1',
    name: 'Elingway General English',
    period: 'Jan - Jun 2025',
    learners: 120,
    status: 'Active',
    progress: 76,
    tag: 'Elingway GE',
    badgeBg: 'bg-blue-600',
  },
  {
    id: 'p2',
    name: 'TOEFL ITP Preparation',
    period: 'Feb - May 2025',
    learners: 86,
    status: 'Active',
    progress: 82,
    tag: 'TOEFL ITP',
    badgeBg: 'bg-indigo-900',
  },
  {
    id: 'p3',
    name: 'Academic English',
    period: 'Mar - Aug 2025',
    learners: 64,
    status: 'Active',
    progress: 70,
    tag: 'TOEFL ITP',
    badgeBg: 'bg-teal-700',
  },
  {
    id: 'p4',
    name: 'Business English',
    period: 'Jan - Jul 2025',
    learners: 58,
    status: 'Active',
    progress: 75,
    tag: 'Business',
    badgeBg: 'bg-sky-600',
  },
  {
    id: 'p5',
    name: 'English for Teachers',
    period: 'Feb - Jun 2025',
    learners: 52,
    status: 'Active',
    progress: 80,
    tag: 'Eng Teachers',
    badgeBg: 'bg-slate-700',
  },
  {
    id: 'p6',
    name: 'Digital English Village',
    period: 'Mar - Aug 2025',
    learners: 48,
    status: 'Planning',
    progress: 25,
    tag: 'DEV Club',
    badgeBg: 'bg-blue-500',
  },
];

export const initialRecentActivitiesList: RecentActivityTimelineItem[] = [
  {
    id: 'a1',
    title: 'New cohort created',
    subtitle: 'Cohort: TOEFL ITP Batch 3',
    time: 'Today, 10:24 AM',
    type: 'cohort',
  },
  {
    id: 'a2',
    title: 'Class schedule updated',
    subtitle: 'Program: Academic English',
    time: 'Yesterday, 04:15 PM',
    type: 'schedule',
  },
  {
    id: 'a3',
    title: 'New learners enrolled',
    subtitle: 'Program: Business English',
    time: 'Yesterday, 11:30 AM',
    type: 'enrollment',
  },
  {
    id: 'a4',
    title: 'Assessment published',
    subtitle: 'Program: General English',
    time: '10 Mar 2025',
    type: 'assessment',
  },
  {
    id: 'a5',
    title: 'Tutor assigned',
    subtitle: 'Class: GE-S1-03',
    time: '9 Mar 2025',
    type: 'tutor',
  },
  {
    id: 'a6',
    title: 'Program settings updated',
    subtitle: 'Program: English for Teachers',
    time: '8 Mar 2025',
    type: 'settings',
  },
];

export const initialMilestonesList: UpcomingMilestoneItem[] = [
  {
    id: 'm1',
    month: 'MAR',
    day: '14',
    title: 'Program Review Meeting',
    program: 'Elingway General English',
    time: '10:00 - 11:00 AM',
    color: 'purple',
  },
  {
    id: 'm2',
    month: 'MAR',
    day: '18',
    title: 'New Cohort Launch',
    program: 'TOEFL ITP Preparation',
    time: '09:00 - 10:00 AM',
    color: 'emerald',
  },
  {
    id: 'm3',
    month: 'MAR',
    day: '22',
    title: 'Assessment Release',
    program: 'Academic English',
    time: '02:00 - 03:00 PM',
    color: 'amber',
  },
  {
    id: 'm4',
    month: 'MAR',
    day: '26',
    title: 'Progress Report Submission',
    program: 'Business English',
    time: '05:00 PM',
    color: 'blue',
  },
  {
    id: 'm5',
    month: 'APR',
    day: '01',
    title: 'Program Evaluation',
    program: 'English for Teachers',
    time: '10:00 - 12:00 PM',
    color: 'pink',
  },
];
