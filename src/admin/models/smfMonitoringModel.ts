export type SmfMonitoringTab =
  | 'monitoring-overview'
  | 'smf-dimensions'
  | 'learner-progress'
  | 'intervention-followup'
  | 'reports';

export interface SmfStatItem {
  id: string;
  label: string;
  value: string;
  change: string;
  type: 'learners' | 'completion' | 'score' | 'time';
}

export interface SmfPillarItem {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  color: 'blue' | 'purple' | 'emerald' | 'rose' | 'amber';
}

export interface SmfPhaseItem {
  id: string;
  name: 'Preparation' | 'Exploration' | 'Adjustment' | 'Mastery';
  description: string;
  color: 'blue' | 'purple' | 'emerald' | 'amber';
  completionRate: number;
  averageScore: number;
}

export interface SmfDimensionSubIndicator {
  label: string;
  score: number;
}

export interface SmfDimensionCardItem {
  id: string;
  code: 'MOELAS' | 'FUSPOEL' | 'OSEL-OSE';
  fullTitle: string;
  score: number;
  delta: string;
  color: 'blue' | 'rose' | 'amber';
  subIndicators: SmfDimensionSubIndicator[];
}

export interface SmfInsightItem {
  id: string;
  rank: number;
  text: string;
  badgeColor: string;
}

export interface DataCompletenessItem {
  label: string;
  percentage: number;
  dotClass: string;
}

export interface SmfAlertItem {
  id: string;
  text: string;
  severity: 'danger' | 'warning' | 'info' | 'success';
}

export interface SmfInterventionItem {
  id: string;
  title: string;
  targetGroup: string;
  phase: string;
  status: 'Active' | 'Scheduled' | 'Completed';
}

export const initialSmfStats: SmfStatItem[] = [
  {
    id: 'smf-st-1',
    label: 'Total Learners',
    value: '428',
    change: '+12% from last month',
    type: 'learners',
  },
  {
    id: 'smf-st-2',
    label: 'Completion Rate',
    value: '78%',
    change: '+8% from last month',
    type: 'completion',
  },
  {
    id: 'smf-st-3',
    label: 'Average Assessment Score',
    value: '82 / 100',
    change: '+6% from last month',
    type: 'score',
  },
  {
    id: 'smf-st-4',
    label: 'Average Learning Time',
    value: '6.2 hours',
    change: '+15% from last month',
    type: 'time',
  },
];

export const initialSmfPillars: SmfPillarItem[] = [
  {
    id: 'pil-1',
    number: 1,
    title: '1. Targeted Content Delivery',
    subtitle: 'Recorded Video, Animated Presentation, Podcast, SmartBook',
    color: 'blue',
  },
  {
    id: 'pil-2',
    number: 2,
    title: '2. Diverse Assessment Strategies',
    subtitle: 'Formative & Summative Assessment',
    color: 'purple',
  },
  {
    id: 'pil-3',
    number: 3,
    title: '3. Personalized Formative Feedback',
    subtitle: 'MasterFeedback',
    color: 'emerald',
  },
  {
    id: 'pil-4',
    number: 4,
    title: '4. Engagement Optimization',
    subtitle: 'E-Talks, Meet Tutors',
    color: 'rose',
  },
  {
    id: 'pil-5',
    number: 5,
    title: '5. Comprehensive Learning Evaluation',
    subtitle: 'Progress & Analytics',
    color: 'amber',
  },
];

export const initialSmfPhases: SmfPhaseItem[] = [
  {
    id: 'ph-1',
    name: 'Preparation',
    description: 'Set goals and get ready',
    color: 'blue',
    completionRate: 92,
    averageScore: 78,
  },
  {
    id: 'ph-2',
    name: 'Exploration',
    description: 'Learn and practise',
    color: 'purple',
    completionRate: 78,
    averageScore: 82,
  },
  {
    id: 'ph-3',
    name: 'Adjustment',
    description: 'Receive feedback and improve',
    color: 'emerald',
    completionRate: 70,
    averageScore: 85,
  },
  {
    id: 'ph-4',
    name: 'Mastery',
    description: 'Achieve outcomes',
    color: 'amber',
    completionRate: 65,
    averageScore: 88,
  },
];

export const initialSmfDimensions: SmfDimensionCardItem[] = [
  {
    id: 'dim-1',
    code: 'MOELAS',
    fullTitle: 'Monitoring for Online English Language Assessment Scale',
    score: 4.2,
    delta: '+0.3',
    color: 'blue',
    subIndicators: [
      { label: 'Clarity of Monitoring', score: 4.3 },
      { label: 'Consistency', score: 4.1 },
      { label: 'Usefulness', score: 4.2 },
      { label: 'Fairness', score: 4.0 },
    ],
  },
  {
    id: 'dim-2',
    code: 'FUSPOEL',
    fullTitle:
      'Feedback, Usefulness, Satisfaction, and Perception for Online English Learning',
    score: 4.3,
    delta: '+0.4',
    color: 'rose',
    subIndicators: [
      { label: 'Feedback Quality', score: 4.4 },
      { label: 'Usefulness', score: 4.3 },
      { label: 'Satisfaction', score: 4.2 },
      { label: 'Perception', score: 4.3 },
    ],
  },
  {
    id: 'dim-3',
    code: 'OSEL-OSE',
    fullTitle:
      'Online Self-Regulated English Learning - Online Student Engagement',
    score: 4.0,
    delta: '+0.2',
    color: 'amber',
    subIndicators: [
      { label: 'Behavioral Engagement', score: 4.1 },
      { label: 'Emotional Engagement', score: 3.9 },
      { label: 'Cognitive Engagement', score: 4.0 },
      { label: 'Self-Regulation', score: 4.1 },
    ],
  },
];

export const initialTopInsights: SmfInsightItem[] = [
  {
    id: 'ins-1',
    rank: 1,
    text: 'Completion rate increased by 8% compared to last month.',
    badgeColor: 'bg-amber-400',
  },
  {
    id: 'ins-2',
    rank: 2,
    text: 'Feedback response time decreased by 20%.',
    badgeColor: 'bg-emerald-500',
  },
  {
    id: 'ins-3',
    rank: 3,
    text: 'Engagement in Meet Tutors is high, especially in Week 2–3.',
    badgeColor: 'bg-sky-500',
  },
  {
    id: 'ins-4',
    rank: 4,
    text: 'Learners need more support during the Adjustment phase.',
    badgeColor: 'bg-rose-500',
  },
];

export const initialDataCompleteness: DataCompletenessItem[] = [
  { label: 'Learning Activities', percentage: 98, dotClass: 'bg-emerald-500' },
  { label: 'Assessments', percentage: 95, dotClass: 'bg-sky-500' },
  { label: 'Feedback', percentage: 88, dotClass: 'bg-purple-500' },
  { label: 'Engagement Data', percentage: 85, dotClass: 'bg-amber-500' },
  { label: 'Questionnaire Data', percentage: 92, dotClass: 'bg-teal-500' },
];

export const initialSmfAlerts: SmfAlertItem[] = [
  {
    id: 'al-1',
    text: '12 learners at risk of not completing the current unit',
    severity: 'danger',
  },
  {
    id: 'al-2',
    text: 'Feedback pending for 8 assignments',
    severity: 'warning',
  },
  {
    id: 'al-3',
    text: 'Low engagement in E-Talks (Week 3)',
    severity: 'info',
  },
  {
    id: 'al-4',
    text: 'Good progress in GE-A1 (Completion rate ↑ 15%)',
    severity: 'success',
  },
];

export const initialSmfInterventions: SmfInterventionItem[] = [
  {
    id: 'int-1',
    title: 'Adjustment Phase Writing Clinic',
    targetGroup: 'GE-B1 & AE-A2 Learners (< 70%)',
    phase: 'Adjustment',
    status: 'Active',
  },
  {
    id: 'int-2',
    title: 'E-Talks Speaking Engagement Boost',
    targetGroup: '12 At-Risk Learners',
    phase: 'Exploration',
    status: 'Scheduled',
  },
  {
    id: 'int-3',
    title: 'Automated MasterFeedback SLA Reminder',
    targetGroup: 'All Active Tutors',
    phase: 'Adjustment',
    status: 'Completed',
  },
];

