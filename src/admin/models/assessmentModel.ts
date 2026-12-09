export type AdminAssessmentTab =
  | 'assessment-list'
  | 'question-bank'
  | 'grading-feedback'
  | 'rubrics'
  | 'results-analytics'
  | 'settings';

export type AssessmentType = string;

export type AssessmentStatus = 'Active' | 'Closed' | 'Scheduled' | 'Draft';

export interface AssessmentStatItem {
  id: string;
  label: string;
  value: string;
  change: string;
  type: 'total' | 'taken' | 'score' | 'completion';
}

export interface AdminAssessmentItem {
  id: string;
  title: string;
  subtitle?: string;
  iconBg: string;
  type: AssessmentType;
  program: string;
  classCode: string;
  dueDate: string;
  dueTime: string;
  submissions: string;
  avgScore: string;
  avgScoreNum: number;
  status: AssessmentStatus;
  order: number;
}

export interface AssessmentOverviewSegment {
  label: AssessmentType;
  count: number;
  percentage: number;
  colorHex: string;
  dotClass: string;
}

export interface ScoreTrendPoint {
  month: string;
  score: number;
}

export interface RecentSubmissionItem {
  id: string;
  learnerName: string;
  avatar?: string;
  initials: string;
  initialsBg: string;
  studentIdCode?: string;
  assessmentTitle: string;
  taskType?: string;
  classCode?: string;
  groupName?: string;
  directAnswer?: string;
  fileAttachment?: string;
  fileId?: string;
  aiFeedbackDraft?: string;
  timeAgo: string;
  score: number | null;
  maxScore?: number;
  status?: 'Pending' | 'Graded' | 'Needs Revision';
  notes?: string;
  gradedBy?: string;
}

export interface RubricItem {
  id: string;
  title: string;
  skill: string;
  criteriaCount: number;
  maxPoints: number;
  lastUpdated: string;
}

export const initialAssessmentStats: AssessmentStatItem[] = [
  {
    id: 'as-1',
    label: 'Total Assessments',
    value: '56',
    change: '+8 from last month',
    type: 'total',
  },
  {
    id: 'as-2',
    label: 'Assessments Taken',
    value: '2,486',
    change: '+18% from last month',
    type: 'taken',
  },
  {
    id: 'as-3',
    label: 'Average Score',
    value: '78%',
    change: '+5% from last month',
    type: 'score',
  },
  {
    id: 'as-4',
    label: 'Completion Rate',
    value: '92%',
    change: '+6% from last month',
    type: 'completion',
  },
];

export const initialAssessmentsList: AdminAssessmentItem[] = [
  {
    id: 'a1',
    title: 'Unit 3 Quiz:',
    subtitle: 'Listening Comprehension',
    iconBg: 'bg-purple-500',
    type: 'Quiz',
    program: 'General English',
    classCode: 'GE-A1',
    dueDate: 'Mar 18, 2025',
    dueTime: '23:59',
    submissions: '18/20',
    avgScore: '82%',
    avgScoreNum: 82,
    status: 'Active',
    order: 1,
  },
  {
    id: 'a2',
    title: 'Speaking Practice 1:',
    subtitle: 'Self Introduction',
    iconBg: 'bg-emerald-500',
    type: 'Form-focused Task',
    program: 'General English',
    classCode: 'GE-B1',
    dueDate: 'Mar 20, 2025',
    dueTime: '23:59',
    submissions: '15/18',
    avgScore: '76%',
    avgScoreNum: 76,
    status: 'Active',
    order: 2,
  },
  {
    id: 'a3',
    title: 'Writing Assignment:',
    subtitle: 'My Learning Journey',
    iconBg: 'bg-blue-500',
    type: 'Individual Assignment',
    program: 'Academic English',
    classCode: 'AE-A2',
    dueDate: 'Mar 22, 2025',
    dueTime: '23:59',
    submissions: '14/18',
    avgScore: '80%',
    avgScoreNum: 80,
    status: 'Active',
    order: 3,
  },
  {
    id: 'a4',
    title: 'Grammar Test 1',
    iconBg: 'bg-amber-500',
    type: 'Achievement Test',
    program: 'General English',
    classCode: 'GE-A1',
    dueDate: 'Mar 25, 2025',
    dueTime: '23:59',
    submissions: '20/20',
    avgScore: '85%',
    avgScoreNum: 85,
    status: 'Closed',
    order: 4,
  },
  {
    id: 'a5',
    title: 'TOEFL ITP Practice Test',
    iconBg: 'bg-indigo-600',
    type: 'Achievement Test',
    program: 'TOEFL ITP Prep',
    classCode: 'TOEFL-B1',
    dueDate: 'Mar 27, 2025',
    dueTime: '23:59',
    submissions: '18/20',
    avgScore: '72%',
    avgScoreNum: 72,
    status: 'Active',
    order: 5,
  },
  {
    id: 'a6',
    title: 'Unit 4 Quiz:',
    subtitle: 'Vocabulary in Context',
    iconBg: 'bg-rose-500',
    type: 'Quiz',
    program: 'General English',
    classCode: 'GE-A1',
    dueDate: 'Apr 1, 2025',
    dueTime: '23:59',
    submissions: '0/20',
    avgScore: '-',
    avgScoreNum: 0,
    status: 'Scheduled',
    order: 6,
  },
  {
    id: 'a7',
    title: 'Midterm Exam',
    iconBg: 'bg-sky-500',
    type: 'Achievement Test',
    program: 'Business English',
    classCode: 'BE-01',
    dueDate: 'Apr 10, 2025',
    dueTime: '23:59',
    submissions: '-',
    avgScore: '-',
    avgScoreNum: 0,
    status: 'Draft',
    order: 7,
  },
  {
    id: 'a8',
    title: 'Final Project:',
    subtitle: 'Digital Storytelling',
    iconBg: 'bg-emerald-500',
    type: 'Individual Assignment',
    program: 'Digital English Village',
    classCode: 'DEV-01',
    dueDate: 'Apr 18, 2025',
    dueTime: '23:59',
    submissions: '-',
    avgScore: '-',
    avgScoreNum: 0,
    status: 'Draft',
    order: 8,
  },
  {
    id: 'a9',
    title: 'Presentation Assessment',
    iconBg: 'bg-pink-500',
    type: 'Group Assignment',
    program: 'English for Teachers',
    classCode: 'EFT-01',
    dueDate: 'Apr 25, 2025',
    dueTime: '23:59',
    submissions: '-',
    avgScore: '-',
    avgScoreNum: 0,
    status: 'Draft',
    order: 9,
  },
  {
    id: 'a10',
    title: 'Unit 5 Quiz:',
    subtitle: 'Reading Strategies',
    iconBg: 'bg-purple-500',
    type: 'Quiz',
    program: 'General English',
    classCode: 'GE-B1',
    dueDate: 'May 2, 2025',
    dueTime: '23:59',
    submissions: '-',
    avgScore: '-',
    avgScoreNum: 0,
    status: 'Scheduled',
    order: 10,
  },
];

export const initialOverviewSegments: AssessmentOverviewSegment[] = [
  {
    label: 'Quiz',
    count: 22,
    percentage: 39,
    colorHex: '#8B5CF6',
    dotClass: 'bg-purple-500',
  },
  {
    label: 'Individual Assignment',
    count: 12,
    percentage: 21,
    colorHex: '#3B82F6',
    dotClass: 'bg-blue-500',
  },
  {
    label: 'Form-focused Task',
    count: 8,
    percentage: 14,
    colorHex: '#10B981',
    dotClass: 'bg-emerald-500',
  },
  {
    label: 'Achievement Test',
    count: 10,
    percentage: 18,
    colorHex: '#F59E0B',
    dotClass: 'bg-amber-500',
  },
  {
    label: 'Group Assignment',
    count: 4,
    percentage: 7,
    colorHex: '#F43F5E',
    dotClass: 'bg-rose-500',
  },
];

export const initialScoreTrend6Months: ScoreTrendPoint[] = [
  { month: 'Oct', score: 56 },
  { month: 'Nov', score: 66 },
  { month: 'Dec', score: 74 },
  { month: 'Jan', score: 80 },
  { month: 'Feb', score: 85 },
  { month: 'Mar', score: 89 },
];

export const initialScoreTrend12Months: ScoreTrendPoint[] = [
  { month: 'Apr', score: 48 },
  { month: 'Jun', score: 54 },
  { month: 'Aug', score: 61 },
  { month: 'Oct', score: 68 },
  { month: 'Dec', score: 78 },
  { month: 'Mar', score: 89 },
];

export const initialRecentSubmissions: RecentSubmissionItem[] = [
  {
    id: 'rs-1',
    learnerName: 'Alya Santosa',
    avatar: '/image/avatar-alya.png',
    initials: 'AS',
    initialsBg: 'bg-emerald-100 text-emerald-700',
    assessmentTitle: 'Unit 3 Quiz',
    timeAgo: '2 hours ago',
    score: 85,
  },
  {
    id: 'rs-2',
    learnerName: 'Bima Pratama',
    avatar: '/image/worker.png',
    initials: 'BP',
    initialsBg: 'bg-blue-100 text-blue-700',
    assessmentTitle: 'Speaking Practice 1',
    timeAgo: '4 hours ago',
    score: 78,
  },
  {
    id: 'rs-3',
    learnerName: 'Citra Lestari',
    avatar: '/image/avatar-rina.png',
    initials: 'CL',
    initialsBg: 'bg-amber-100 text-amber-700',
    assessmentTitle: 'Writing Assignment',
    timeAgo: '5 hours ago',
    score: 82,
  },
  {
    id: 'rs-4',
    learnerName: 'Dewi Rahayu',
    avatar: '/image/girl.png',
    initials: 'DR',
    initialsBg: 'bg-purple-100 text-purple-700',
    assessmentTitle: 'Grammar Test 1',
    timeAgo: '7 hours ago',
    score: 90,
  },
];

export const initialRubricsList: RubricItem[] = [
  {
    id: 'rb-1',
    title: 'Academic Essay Analytical Rubric',
    skill: 'Writing',
    criteriaCount: 5,
    maxPoints: 100,
    lastUpdated: '10 Mar 2025',
  },
  {
    id: 'rb-2',
    title: 'CEFR B1–B2 Speaking Fluency Rubric',
    skill: 'Speaking',
    criteriaCount: 4,
    maxPoints: 100,
    lastUpdated: '08 Mar 2025',
  },
  {
    id: 'rb-3',
    title: 'Presentation & Delivery Evaluation',
    skill: 'Presentation',
    criteriaCount: 6,
    maxPoints: 100,
    lastUpdated: '05 Mar 2025',
  },
];

