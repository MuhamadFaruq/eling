export type AssessmentTab =
  | 'form-focused'
  | 'quiz'
  | 'individual'
  | 'group'
  | 'achievement';

export interface FormFocusedTaskItem {
  id: number;
  unit: string;
  title: string;
  description: string;
  tags: string[];
  dueDate: string;
  estimatedTime: string;
  points: number;
  status: 'in-progress' | 'not-started' | 'locked';
  thumbnail: string;
}

export interface DeadlineItem {
  id: number;
  day: string;
  month: string;
  title: string;
  subtitle: string;
  status: 'in-progress' | 'not-started' | 'locked';
}

export interface QuizOption {
  key: string;
  text: string;
}

export interface QuizQuestionData {
  currentQuestion: number;
  totalQuestions: number;
  progressPercent: number;
  timeRemaining: string;
  prompt: string;
  options: QuizOption[];
  selectedOptionKey: string;
  attemptsUsed: number;
  maxAttempts: number;
  bestScore: string;
}

export interface GroupMember {
  name: string;
  role: 'Leader' | 'Member';
  avatar: string;
  isUser?: boolean;
}

export const defaultFormFocusedTasks: FormFocusedTaskItem[] = [
  {
    id: 1,
    unit: 'Unit 3',
    title: 'Grammar in Context: Present and Past Experiences',
    description:
      'Complete the interactive task to practice the use of present and past tenses in campus life situations.',
    tags: ['Grammar', 'Multiple Question Types', 'Auto-graded'],
    dueDate: '15 Mar 2025, 23:59',
    estimatedTime: '20 minutes',
    points: 100,
    status: 'in-progress',
    thumbnail: '/image/toefl-campus.webp',
  },
  {
    id: 2,
    unit: 'Unit 3',
    title: 'Vocabulary Practice: Campus Facilities',
    description:
      'Match the words with the correct pictures and complete the sentences.',
    tags: ['Vocabulary', 'Interactive', 'Auto-graded'],
    dueDate: '17 Mar 2025, 23:59',
    estimatedTime: '15 minutes',
    points: 80,
    status: 'not-started',
    thumbnail: '/image/video-facilities.png',
  },
  {
    id: 3,
    unit: 'Unit 3',
    title: 'Language Focus: Making and Responding to Suggestions',
    description:
      'Complete the exercises using appropriate expressions to make and respond to suggestions.',
    tags: ['Language Function', 'Drag and Drop', 'Auto-graded'],
    dueDate: '20 Mar 2025, 23:59',
    estimatedTime: '20 minutes',
    points: 100,
    status: 'not-started',
    thumbnail: '/image/girl.png',
  },
  {
    id: 4,
    unit: 'Unit 3',
    title: 'Form and Meaning: Modals for Possibility and Necessity',
    description:
      'Choose the correct modal verbs to complete the conversations.',
    tags: ['Grammar', 'Contextualized', 'Auto-graded'],
    dueDate: '22 Mar 2025, 23:59',
    estimatedTime: '15 minutes',
    points: 80,
    status: 'locked',
    thumbnail: '/image/video-classes.png',
  },
];

export const defaultDeadlines: DeadlineItem[] = [
  {
    id: 1,
    day: '15',
    month: 'Mar',
    title: 'Form-focused Task',
    subtitle: 'Grammar in Context',
    status: 'in-progress',
  },
  {
    id: 2,
    day: '17',
    month: 'Mar',
    title: 'Vocabulary Practice',
    subtitle: 'Campus Facilities',
    status: 'not-started',
  },
  {
    id: 3,
    day: '20',
    month: 'Mar',
    title: 'Language Focus',
    subtitle: 'Making Suggestions',
    status: 'not-started',
  },
  {
    id: 4,
    day: '22',
    month: 'Mar',
    title: 'Form and Meaning',
    subtitle: 'Modal Verbs',
    status: 'locked',
  },
];

export const defaultQuizData: QuizQuestionData = {
  currentQuestion: 3,
  totalQuestions: 10,
  progressPercent: 30,
  timeRemaining: '11:24',
  prompt:
    'Which of the following is the best meaning of the word "facility" in the context of a university?',
  options: [
    { key: 'A', text: 'A person who works at a university' },
    {
      key: 'B',
      text: 'A building or service provided for a particular purpose',
    },
    { key: 'C', text: 'A type of academic subject' },
    { key: 'D', text: 'A university admission requirement' },
  ],
  selectedOptionKey: 'B',
  attemptsUsed: 2,
  maxAttempts: 3,
  bestScore: '80 / 100',
};

export const defaultGroupMembers: GroupMember[] = [
  {
    name: 'Alya Santosa (You)',
    role: 'Leader',
    avatar: '/image/avatar-alya.png',
    isUser: true,
  },
  {
    name: 'Rina Putri',
    role: 'Member',
    avatar: '/image/avatar-rina.png',
  },
  {
    name: 'Dimas Arif',
    role: 'Member',
    avatar: '/image/girl.png',
  },
  {
    name: 'Siti Rahma',
    role: 'Member',
    avatar: '/image/avatar-alya.png',
  },
];
