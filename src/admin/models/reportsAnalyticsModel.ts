export type ReportsAnalyticsTab =
  | 'overview'
  | 'learner-progress'
  | 'engagement'
  | 'assessment-results'
  | 'program-performance'
  | 'export-reports';

export interface ReportStatItem {
  id: string;
  label: string;
  value: string;
  change: string;
  type: 'learners' | 'completion' | 'time' | 'score';
  sparkline: number[];
}

export interface ProgressSeriesItem {
  program: string;
  latestPercent: number;
  colorHex: string;
  dotClass: string;
  points: number[]; // Oct, Nov, Dec, Jan, Feb, Mar
}

export interface ProgramBarItem {
  label: string;
  shortLabel: string;
  value: number;
  barColor: string;
}

export interface EngagementSegmentItem {
  label: string;
  percentage: number;
  colorHex: string;
  dotClass: string;
}

export interface TopClassItem {
  id: string;
  rank: number;
  className: string;
  program: string;
  learners: number;
  completionRate: number;
  avgScore: string;
  engagementPercent: number;
  engagementLevel: 'High' | 'Medium' | 'Low';
}

export interface RecentReportFile {
  id: string;
  title: string;
  date: string;
  format: 'PDF' | 'CSV' | 'XLSX';
  iconColor: 'rose' | 'blue' | 'emerald' | 'amber';
}

export const initialReportStats: ReportStatItem[] = [
  {
    id: 'rs-1',
    label: 'Total Learners',
    value: '428',
    change: '+12% from last month',
    type: 'learners',
    sparkline: [25, 40, 32, 58, 52, 74, 88],
  },
  {
    id: 'rs-2',
    label: 'Course Completion Rate',
    value: '78%',
    change: '+8% from last month',
    type: 'completion',
    sparkline: [30, 48, 38, 62, 55, 76, 85],
  },
  {
    id: 'rs-3',
    label: 'Average Learning Time',
    value: '6.2 hours',
    change: '+15% from last month',
    type: 'time',
    sparkline: [22, 35, 30, 52, 48, 68, 86],
  },
  {
    id: 'rs-4',
    label: 'Average Assessment Score',
    value: '82 / 100',
    change: '+6% from last month',
    type: 'score',
    sparkline: [34, 46, 40, 60, 56, 75, 84],
  },
];

export const progressMonths = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];

export const initialProgressSeries: ProgressSeriesItem[] = [
  {
    program: 'General English',
    latestPercent: 82,
    colorHex: '#10B981',
    dotClass: 'bg-emerald-500',
    points: [42, 52, 62, 72, 78, 82],
  },
  {
    program: 'TOEFL ITP Prep',
    latestPercent: 76,
    colorHex: '#3B82F6',
    dotClass: 'bg-blue-500',
    points: [36, 46, 56, 65, 72, 76],
  },
  {
    program: 'Academic English',
    latestPercent: 68,
    colorHex: '#8B5CF6',
    dotClass: 'bg-purple-500',
    points: [28, 36, 45, 53, 60, 68],
  },
  {
    program: 'Digital English Village',
    latestPercent: 74,
    colorHex: '#F59E0B',
    dotClass: 'bg-amber-500',
    points: [26, 35, 44, 54, 64, 74],
  },
];

export const initialProgramCompletionBars: ProgramBarItem[] = [
  {
    label: 'General English',
    shortLabel: 'General English',
    value: 85,
    barColor: 'bg-[#10B981]',
  },
  {
    label: 'TOEFL ITP Prep',
    shortLabel: 'TOEFL ITP Prep',
    value: 78,
    barColor: 'bg-[#38BDF8]',
  },
  {
    label: 'Academic English',
    shortLabel: 'Academic English',
    value: 72,
    barColor: 'bg-[#A855F7]',
  },
  {
    label: 'Digital English Village',
    shortLabel: 'Digital English Village',
    value: 65,
    barColor: 'bg-[#FBBF24]',
  },
  {
    label: 'English for Teachers',
    shortLabel: 'English for Teachers',
    value: 90,
    barColor: 'bg-[#FB7185]',
  },
];

export const initialEngagementSegments: EngagementSegmentItem[] = [
  {
    label: 'Content Access',
    percentage: 28,
    colorHex: '#10B981',
    dotClass: 'bg-emerald-500',
  },
  {
    label: 'Assessments',
    percentage: 22,
    colorHex: '#38BDF8',
    dotClass: 'bg-sky-400',
  },
  {
    label: 'MasterFeedback',
    percentage: 18,
    colorHex: '#8B5CF6',
    dotClass: 'bg-purple-500',
  },
  {
    label: 'E-Talks',
    percentage: 16,
    colorHex: '#F59E0B',
    dotClass: 'bg-amber-500',
  },
  {
    label: 'Meet Tutors',
    percentage: 10,
    colorHex: '#EC4899',
    dotClass: 'bg-pink-500',
  },
  {
    label: 'Other Activities',
    percentage: 6,
    colorHex: '#CBD5E1',
    dotClass: 'bg-slate-300',
  },
];

export const initialAssessmentPerformanceBars: ProgramBarItem[] = [
  { label: 'Quiz', shortLabel: 'Quiz', value: 78, barColor: 'bg-[#34D399]' },
  {
    label: 'Assignment',
    shortLabel: 'Assignment',
    value: 82,
    barColor: 'bg-[#38BDF8]',
  },
  {
    label: 'Speaking',
    shortLabel: 'Speaking',
    value: 76,
    barColor: 'bg-[#C084FC]',
  },
  { label: 'Test', shortLabel: 'Test', value: 80, barColor: 'bg-[#FBBF24]' },
  {
    label: 'Final Project',
    shortLabel: 'Final Project',
    value: 85,
    barColor: 'bg-[#FB7185]',
  },
];

export const initialTopPerformingClasses: TopClassItem[] = [
  {
    id: 'tc-1',
    rank: 1,
    className: 'GE-A1 (Morning)',
    program: 'General English',
    learners: 24,
    completionRate: 92,
    avgScore: '86 / 100',
    engagementPercent: 88,
    engagementLevel: 'High',
  },
  {
    id: 'tc-2',
    rank: 2,
    className: 'TOEFL-B1 (Batch 2)',
    program: 'TOEFL ITP Prep',
    learners: 20,
    completionRate: 90,
    avgScore: '84 / 100',
    engagementPercent: 85,
    engagementLevel: 'High',
  },
  {
    id: 'tc-3',
    rank: 3,
    className: 'AE-A2 (Evening)',
    program: 'Academic English',
    learners: 18,
    completionRate: 88,
    avgScore: '81 / 100',
    engagementPercent: 72,
    engagementLevel: 'Medium',
  },
  {
    id: 'tc-4',
    rank: 4,
    className: 'DEV-01 (Cirebon)',
    program: 'Digital English Village',
    learners: 16,
    completionRate: 85,
    avgScore: '79 / 100',
    engagementPercent: 68,
    engagementLevel: 'Medium',
  },
  {
    id: 'tc-5',
    rank: 5,
    className: 'EFT-01 (Teachers)',
    program: 'English for Teachers',
    learners: 15,
    completionRate: 83,
    avgScore: '78 / 100',
    engagementPercent: 65,
    engagementLevel: 'Medium',
  },
];

export const initialRecentReports: RecentReportFile[] = [
  {
    id: 'rep-1',
    title: 'Monthly Learning Report',
    date: 'Mar 1, 2025',
    format: 'PDF',
    iconColor: 'rose',
  },
  {
    id: 'rep-2',
    title: 'Assessment Results Summary',
    date: 'Feb 28, 2025',
    format: 'PDF',
    iconColor: 'blue',
  },
  {
    id: 'rep-3',
    title: 'Engagement Analytics',
    date: 'Feb 26, 2025',
    format: 'PDF',
    iconColor: 'emerald',
  },
  {
    id: 'rep-4',
    title: 'Program Performance Report',
    date: 'Jan 31, 2025',
    format: 'PDF',
    iconColor: 'amber',
  },
];

