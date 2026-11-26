export interface LearningPathStep {
  id: number;
  stepNumber: number;
  title: string;
  subtitle: string;
  status: 'Completed' | 'In Progress' | 'Not Started';
  progress: number;
  thumbnail: string;
  actionText: 'View' | 'Continue →' | 'Start';
  actionPrimary?: boolean;
}

export interface EnrolledProgram {
  title: string;
  duration: string;
  category: string;
  level: string;
  description: string;
  progressPercent: number;
  daysRemaining: number;
  endDate: string;
  thumbnail: string;
}

export interface ProgramGoal {
  target: string;
  date: string;
}

export const defaultEnrolledProgram: EnrolledProgram = {
  title: 'TOEFL ITP Preparation Program',
  duration: '8 Weeks Program',
  category: 'General English',
  level: 'Intermediate Level',
  description:
    'Comprehensive preparation for TOEFL ITP with targeted practice, interactive materials, and personalized feedback.',
  progressPercent: 62,
  daysRemaining: 24,
  endDate: 'Apr 30, 2025',
  thumbnail: '/image/toefl-campus.webp',
};

export const defaultLearningPathSteps: LearningPathStep[] = [
  {
    id: 1,
    stepNumber: 1,
    title: 'Getting Started & Goal Setting',
    subtitle: 'Program orientation, diagnostic test, and personal learning goals.',
    status: 'Completed',
    progress: 100,
    thumbnail: '/image/step-1-goals.png',
    actionText: 'View',
  },
  {
    id: 2,
    stepNumber: 2,
    title: 'Listening Skills Development',
    subtitle: 'Strategies and practice for TOEFL ITP listening section.',
    status: 'Completed',
    progress: 100,
    thumbnail: '/image/step-2-headphones.png',
    actionText: 'View',
  },
  {
    id: 3,
    stepNumber: 3,
    title: 'Structure and Written Expression',
    subtitle: 'Grammar review and practice for TOEFL ITP.',
    status: 'In Progress',
    progress: 60,
    thumbnail: '/image/step-3-notebook.png',
    actionText: 'Continue →',
    actionPrimary: true,
  },
  {
    id: 4,
    stepNumber: 4,
    title: 'Reading Comprehension Strategies',
    subtitle: 'Reading techniques and question types.',
    status: 'Not Started',
    progress: 0,
    thumbnail: '/image/step-4-glasses.png',
    actionText: 'Start',
  },
  {
    id: 5,
    stepNumber: 5,
    title: 'Full-length Practice Tests',
    subtitle: 'Timed practice tests with detailed feedback.',
    status: 'Not Started',
    progress: 0,
    thumbnail: '/image/step-5-test.png',
    actionText: 'Start',
  },
];
