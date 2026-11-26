export type MyProgressTab =
  | 'overview'
  | 'skills'
  | 'assessment-results'
  | 'analytics'
  | 'goals-plan';

export interface LearningComponentProgress {
  id: string;
  name: string;
  percentage: number;
  color: string;
  bgColor: string;
  iconName: string;
}

export interface ActivityTimelineItem {
  id: string;
  title: string;
  subtitle: string;
  timestamp: string;
  type: 'assignment' | 'etalks' | 'quiz' | 'feedback' | 'smartbook';
}

export interface SkillTrendPoint {
  week: string; // W1, W2, etc.
  grammar: number;
  vocabulary: number;
  reading: number;
  listening: number;
  speaking: number;
  writing: number;
}

export interface AssessmentPerformanceItem {
  id: string;
  title: string;
  type: string;
  scoreText: string;
  isGood?: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  subtitle: string;
  progress: number;
  targetDate: string;
  status: 'On Track' | 'In Progress' | 'Needs Attention';
}

export interface AIRecommendationItem {
  id: string;
  title: string;
  description: string;
  badge?: string;
  actionText: string;
}

export interface BadgeItem {
  id: string;
  title: string;
  icon: string;
  color: string;
  bgColor: string;
  isUnlocked: boolean;
}

export interface SkillDetailItem {
  id: string;
  name: string;
  percentage: number;
  level: 'Intermediate' | 'Developing' | 'Advanced';
  levelBadgeColor: string;
  description: string;
  color: string;
}

export interface AssessmentRecord {
  id: string;
  title: string;
  unit: string;
  type: 'Quiz' | 'Assignment' | 'Speaking' | 'Group Assignment' | 'Achievement Test';
  score: string;
  feedback: 'Excellent' | 'Well Done' | 'Good' | 'Satisfactory';
  feedbackColor: string;
  date: string;
}

export interface TimeSpentWeek {
  week: string;
  learnSpace: number; // hours
  assessment: number;
  meetEling: number;
  others: number;
}

export interface LearningPlanTask {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  completed: boolean;
}
