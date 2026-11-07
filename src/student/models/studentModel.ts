export interface LearningProgram {
  id: number;
  title: string;
  badge: string;
  icon: string;
  progress: number;
  status: 'In Progress' | 'Not Started' | 'Completed';
  action: 'Continue' | 'Start';
}

export interface UpcomingActivity {
  id: number;
  type: 'video' | 'quiz' | 'assignment' | 'group';
  title: string;
  time: string;
}

export interface StudentProgressMetrics {
  overallPercentage: number;
  completedUnits: number;
  totalUnits: number;
  averageScore: number;
  learningStreakDays: number;
}

export interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
}

export const initialPrograms: LearningProgram[] = [
  {
    id: 1,
    title: 'Academic English Readiness',
    badge: 'USH Program',
    icon: '/image/prog-academic.png',
    progress: 65,
    status: 'In Progress',
    action: 'Continue',
  },
  {
    id: 2,
    title: 'English for Discussion & Presentation',
    badge: 'SHINE',
    icon: '/image/prog-shine.png',
    progress: 40,
    status: 'In Progress',
    action: 'Continue',
  },
  {
    id: 3,
    title: 'TOEFL Preparation',
    badge: 'TRIUMPH',
    icon: '/image/prog-triumph.png',
    progress: 20,
    status: 'In Progress',
    action: 'Continue',
  },
  {
    id: 4,
    title: 'Cross-Cultural Communication',
    badge: 'GLORY',
    icon: '/image/prog-glory.png',
    progress: 0,
    status: 'Not Started',
    action: 'Start',
  },
];

export const initialActivities: UpcomingActivity[] = [
  {
    id: 1,
    type: 'video',
    title: 'Watch & Explore: Campus Life',
    time: 'Today, 10:00',
  },
  {
    id: 2,
    type: 'quiz',
    title: 'Quiz: Unit 3 Vocabulary',
    time: 'Tomorrow, 09:00',
  },
  {
    id: 3,
    type: 'assignment',
    title: 'Individual Assignment: My Study Experience',
    time: 'Fri, 15 Mar, 14:00',
  },
  {
    id: 4,
    type: 'group',
    title: 'Group Assignment: Cross-Cultural Project',
    time: 'Mon, 18 Mar, 10:00',
  },
];

export const initialStudentMetrics: StudentProgressMetrics = {
  overallPercentage: 65,
  completedUnits: 8,
  totalUnits: 12,
  averageScore: 78,
  learningStreakDays: 6,
};
