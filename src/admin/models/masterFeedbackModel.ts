export type AdminMasterFeedbackTab =
  | 'feedback-list'
  | 'feedback-templates'
  | 'feedback-analytics'
  | 'tutor-feedback'
  | 'settings';

export type FeedbackStatus = 'Feedback Given' | 'Pending' | 'Needs Follow Up';

export type ActivityBadgeColor =
  | 'blue'
  | 'pink'
  | 'purple'
  | 'amber'
  | 'emerald'
  | 'rose';

export interface FeedbackStatItem {
  id: string;
  label: string;
  value: string;
  change: string;
  isPositiveTrend: boolean;
  isArrowDown?: boolean;
  type: 'total' | 'learners' | 'rating' | 'response';
}

export interface FeedbackRecordItem {
  id: string;
  learnerName: string;
  studentId: string;
  avatar?: string;
  initials: string;
  initialsBg: string;
  activityTitle: string;
  activitySubtitle?: string;
  activityType: 'Writing' | 'Speaking' | 'Quiz' | 'Test' | 'Listening' | 'Presentation' | 'Discussion' | 'Project';
  activityColor: ActivityBadgeColor;
  program: string;
  classCode: string;
  submittedDate: string;
  submittedTime: string;
  status: FeedbackStatus;
  score: string;
  scoreNum: number;
  comment: string;
  order: number;
}

export interface MonthlyFeedbackOverviewPoint {
  month: string;
  given: number;
  pending: number;
  followUp: number;
}

export interface ActivityTypeBreakdownSegment {
  label: string;
  percentage: number;
  count?: number;
  colorHex: string;
  dotClass: string;
}

export interface RecentFeedbackBrief {
  id: string;
  learnerName: string;
  avatar?: string;
  initials: string;
  initialsBg: string;
  activity: string;
  timeAgo: string;
  scorePercent: number;
}

export interface FeedbackTemplateItem {
  id: string;
  title: string;
  category: string;
  snippet: string;
  usageCount: number;
}

export const initialFeedbackStats: FeedbackStatItem[] = [
  {
    id: 'fs-1',
    label: 'Total Feedback Given',
    value: '2,486',
    change: '+18% from last month',
    isPositiveTrend: true,
    type: 'total',
  },
  {
    id: 'fs-2',
    label: 'Learners with Feedback',
    value: '428',
    change: '+12% from last month',
    isPositiveTrend: true,
    type: 'learners',
  },
  {
    id: 'fs-3',
    label: 'Average Rating of Feedback',
    value: '4.8 / 5',
    change: '+0.3 from last month',
    isPositiveTrend: true,
    type: 'rating',
  },
  {
    id: 'fs-4',
    label: 'Average Response Time',
    value: '12 hours',
    change: '-20% from last month',
    isPositiveTrend: true,
    isArrowDown: true,
    type: 'response',
  },
];

export const initialFeedbackRecords: FeedbackRecordItem[] = [
  {
    id: 'fb-1',
    learnerName: 'Alya Santosa',
    studentId: 'USH24-001',
    avatar: '/image/avatar-alya.png',
    initials: 'AS',
    initialsBg: 'bg-emerald-100 text-emerald-700',
    activityTitle: 'Writing',
    activitySubtitle: 'Essay 1',
    activityType: 'Writing',
    activityColor: 'blue',
    program: 'General English',
    classCode: 'GE-A1',
    submittedDate: 'Mar 17, 2025',
    submittedTime: '10:24',
    status: 'Feedback Given',
    score: '85 / 100',
    scoreNum: 85,
    comment: 'Clear thesis statement and strong paragraph transitions. Watch article usage in paragraph 3.',
    order: 1,
  },
  {
    id: 'fb-2',
    learnerName: 'Bima Pratama',
    studentId: 'USH24-002',
    avatar: '/image/worker.png',
    initials: 'BP',
    initialsBg: 'bg-blue-100 text-blue-700',
    activityTitle: 'Speaking',
    activitySubtitle: 'Self Introduction',
    activityType: 'Speaking',
    activityColor: 'pink',
    program: 'TOEFL ITP Prep',
    classCode: 'TOEFL-B1',
    submittedDate: 'Mar 17, 2025',
    submittedTime: '09:18',
    status: 'Feedback Given',
    score: '78 / 100',
    scoreNum: 78,
    comment: 'Confident delivery and natural pacing. Practice ending consonant clusters for clarity.',
    order: 2,
  },
  {
    id: 'fb-3',
    learnerName: 'Citra Lestari',
    studentId: 'USH24-003',
    avatar: '/image/avatar-rina.png',
    initials: 'CL',
    initialsBg: 'bg-amber-100 text-amber-700',
    activityTitle: 'Quiz',
    activitySubtitle: 'Unit 3',
    activityType: 'Quiz',
    activityColor: 'purple',
    program: 'Academic English',
    classCode: 'AE-A2',
    submittedDate: 'Mar 16, 2025',
    submittedTime: '21:45',
    status: 'Needs Follow Up',
    score: '-',
    scoreNum: 0,
    comment: 'Needs follow-up session on academic passive voice transformations.',
    order: 3,
  },
  {
    id: 'fb-4',
    learnerName: 'Dewi Rahayu',
    studentId: 'USH24-004',
    avatar: '/image/girl.png',
    initials: 'DR',
    initialsBg: 'bg-sky-100 text-sky-700',
    activityTitle: 'Grammar Test 1',
    activityType: 'Test',
    activityColor: 'amber',
    program: 'Business English',
    classCode: 'BE-01',
    submittedDate: 'Mar 15, 2025',
    submittedTime: '14:32',
    status: 'Feedback Given',
    score: '90 / 100',
    scoreNum: 90,
    comment: 'Excellent command of conditional sentences and business correspondence.',
    order: 4,
  },
  {
    id: 'fb-5',
    learnerName: 'Eko Wijaya',
    studentId: 'USH24-005',
    initials: 'EW',
    initialsBg: 'bg-rose-100 text-rose-700',
    activityTitle: 'Listening',
    activitySubtitle: 'Unit 4',
    activityType: 'Listening',
    activityColor: 'emerald',
    program: 'General English',
    classCode: 'GE-B1',
    submittedDate: 'Mar 15, 2025',
    submittedTime: '11:20',
    status: 'Pending',
    score: '-',
    scoreNum: 0,
    comment: '',
    order: 5,
  },
  {
    id: 'fb-6',
    learnerName: 'Fani Azzahra',
    studentId: 'USH24-006',
    avatar: '/image/sec1-maskot.png',
    initials: 'FA',
    initialsBg: 'bg-teal-100 text-teal-700',
    activityTitle: 'Presentation',
    activityType: 'Presentation',
    activityColor: 'purple',
    program: 'Digital English Village',
    classCode: 'DEV-01',
    submittedDate: 'Mar 14, 2025',
    submittedTime: '16:08',
    status: 'Feedback Given',
    score: '88 / 100',
    scoreNum: 88,
    comment: 'Strong visual storytelling and audience engagement.',
    order: 6,
  },
  {
    id: 'fb-7',
    learnerName: 'Galang Tirtana',
    studentId: 'USH24-007',
    initials: 'GT',
    initialsBg: 'bg-cyan-100 text-cyan-700',
    activityTitle: 'Discussion',
    activitySubtitle: 'Week 2',
    activityType: 'Discussion',
    activityColor: 'rose',
    program: 'English for Teachers',
    classCode: 'EFT-01',
    submittedDate: 'Mar 14, 2025',
    submittedTime: '13:21',
    status: 'Feedback Given',
    score: '80 / 100',
    scoreNum: 80,
    comment: 'Thoughtful classroom facilitation examples during group discussion.',
    order: 7,
  },
  {
    id: 'fb-8',
    learnerName: 'Hana Putri',
    studentId: 'USH24-008',
    initials: 'HP',
    initialsBg: 'bg-indigo-100 text-indigo-700',
    activityTitle: 'Final Project',
    activityType: 'Project',
    activityColor: 'amber',
    program: 'Academic English',
    classCode: 'AE-B1',
    submittedDate: 'Mar 13, 2025',
    submittedTime: '09:55',
    status: 'Pending',
    score: '-',
    scoreNum: 0,
    comment: '',
    order: 8,
  },
];

export const initialMonthlyFeedbackOverview: MonthlyFeedbackOverviewPoint[] = [
  { month: 'Oct', given: 120, pending: 48, followUp: 32 },
  { month: 'Nov', given: 155, pending: 52, followUp: 36 },
  { month: 'Dec', given: 190, pending: 55, followUp: 38 },
  { month: 'Jan', given: 225, pending: 60, followUp: 42 },
  { month: 'Feb', given: 255, pending: 65, followUp: 46 },
  { month: 'Mar', given: 300, pending: 68, followUp: 52 },
];

export const initialActivityBreakdown: ActivityTypeBreakdownSegment[] = [
  { label: 'Writing', percentage: 32, colorHex: '#3B82F6', dotClass: 'bg-blue-500' },
  { label: 'Speaking', percentage: 18, colorHex: '#EC4899', dotClass: 'bg-pink-500' },
  { label: 'Quiz', percentage: 15, colorHex: '#8B5CF6', dotClass: 'bg-purple-500' },
  { label: 'Test', percentage: 14, colorHex: '#F59E0B', dotClass: 'bg-amber-500' },
  { label: 'Discussion', percentage: 11, colorHex: '#10B981', dotClass: 'bg-emerald-500' },
  { label: 'Other', percentage: 10, colorHex: '#CBD5E1', dotClass: 'bg-slate-300' },
];

export const initialRecentFeedbackBriefs: RecentFeedbackBrief[] = [
  {
    id: 'rf-1',
    learnerName: 'Alya Santosa',
    avatar: '/image/avatar-alya.png',
    initials: 'AS',
    initialsBg: 'bg-emerald-100 text-emerald-700',
    activity: 'Writing Essay 1',
    timeAgo: '2 hours ago',
    scorePercent: 85,
  },
  {
    id: 'rf-2',
    learnerName: 'Bima Pratama',
    avatar: '/image/worker.png',
    initials: 'BP',
    initialsBg: 'bg-blue-100 text-blue-700',
    activity: 'Speaking Practice 1',
    timeAgo: '4 hours ago',
    scorePercent: 78,
  },
  {
    id: 'rf-3',
    learnerName: 'Dewi Rahayu',
    avatar: '/image/girl.png',
    initials: 'DR',
    initialsBg: 'bg-sky-100 text-sky-700',
    activity: 'Grammar Test 1',
    timeAgo: '1 day ago',
    scorePercent: 90,
  },
];

export const initialFeedbackTemplates: FeedbackTemplateItem[] = [
  {
    id: 'ft-1',
    title: 'Academic Essay Structure & Cohesion',
    category: 'Writing',
    snippet: 'Strong thesis and topic sentences. Review transitional phrases between body paragraphs...',
    usageCount: 148,
  },
  {
    id: 'ft-2',
    title: 'Speaking Fluency & Pronunciation Encouragement',
    category: 'Speaking',
    snippet: 'Great confidence and natural intonation! Focus next on final consonant clarity...',
    usageCount: 112,
  },
  {
    id: 'ft-3',
    title: 'Grammar Remedial Follow-Up Prompt',
    category: 'Remedial',
    snippet: 'Let us schedule a short 15-minute Eling AI review on passive structures before Unit 4...',
    usageCount: 64,
  },
];

