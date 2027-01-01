export type MasterFeedbackTab =
  | 'overview'
  | 'my-feedback'
  | 'by-skill'
  | 'tutor-feedback'
  | 'ai-feedback';

export interface RecentFeedbackCard {
  id: number;
  category: 'Form-focused Task' | 'Quiz' | 'Individual Assignment' | 'Speaking Practice';
  categoryColor: string;
  date: string;
  title: string;
  summary: string;
  authorName: string;
  authorRole: string;
  authorAvatar: string;
  isAI?: boolean;
}

export interface SkillScore {
  name: string;
  score: number;
  color: string;
}

export interface DetailedFeedbackData {
  title: string;
  unit: string;
  date: string;
  scoreText: string;
  scorePercent: number;
  overallComment: string;
  strengths: string[];
  improvements: string[];
  performanceBreakdown: { label: string; scoreRatio: string; percent: number; color: string }[];
  suggestions: string[];
}

export interface TutorItem {
  id: string;
  name: string;
  role: string;
  avatar: string;
  rating?: number;
  active?: boolean;
}

export const defaultRecentFeedback: RecentFeedbackCard[] = [
  {
    id: 1,
    category: 'Form-focused Task',
    categoryColor: 'bg-rose-50 text-rose-700 border-rose-200',
    date: '20 Mar 2025',
    title: 'Grammar in Context',
    summary:
      'Good use of past tense. Pay attention to subject-verb agreement in negative sentences.',
    authorName: 'Ms. Rina Putri',
    authorRole: 'English Tutor',
    authorAvatar: '/image/avatar-rina.png',
  },
  {
    id: 2,
    category: 'Quiz',
    categoryColor: 'bg-blue-50 text-blue-700 border-blue-200',
    date: '18 Mar 2025',
    title: 'Vocabulary Practice',
    summary:
      'You have a good range of vocabulary. Try to use more precise words in academic contexts.',
    authorName: 'Eling AI',
    authorRole: 'AI Co-Facilitator',
    authorAvatar: '/image/brand/mascot-pose-01.webp',
    isAI: true,
  },
  {
    id: 3,
    category: 'Individual Assignment',
    categoryColor: 'bg-purple-50 text-purple-700 border-purple-200',
    date: '15 Mar 2025',
    title: 'Campus Observation Report',
    summary:
      'Well-organized ideas and good use of linking words. Revise some sentence structures for clarity.',
    authorName: 'Mr. Dimas Arif',
    authorRole: 'English Tutor',
    authorAvatar: '/image/girl.png',
  },
  {
    id: 4,
    category: 'Speaking Practice',
    categoryColor: 'bg-amber-50 text-amber-700 border-amber-200',
    date: '12 Mar 2025',
    title: 'Meet Eling Session',
    summary:
      'Your fluency has improved. Try to expand your answers with more details and examples.',
    authorName: 'Eling AI',
    authorRole: 'AI Co-Facilitator',
    authorAvatar: '/image/brand/mascot-pose-01.webp',
    isAI: true,
  },
];

export const defaultSkillScores: SkillScore[] = [
  { name: 'Grammar', score: 80, color: 'bg-teal-500' },
  { name: 'Vocabulary', score: 75, color: 'bg-blue-500' },
  { name: 'Reading', score: 82, color: 'bg-purple-500' },
  { name: 'Listening', score: 76, color: 'bg-amber-500' },
  { name: 'Speaking', score: 72, color: 'bg-rose-500' },
  { name: 'Writing', score: 85, color: 'bg-pink-500' },
];

export const defaultDetailedFeedback: DetailedFeedbackData = {
  title: 'Vocabulary Practice: Campus Facilities',
  unit: 'Unit 3: Campus Life',
  date: '18 March 2025',
  scoreText: 'Score: 8 / 10 (80%)',
  scorePercent: 80,
  overallComment:
    'You have a good range of vocabulary related to campus facilities. You can identify the correct words in most contexts. To further improve, try to use more precise vocabulary, especially for less common facilities and services.',
  strengths: [
    'Good understanding of common campus facilities.',
    'Able to distinguish between similar meanings (e.g., library vs. reading room).',
    'Consistent score in contextual items.',
  ],
  improvements: [
    'Need more practice with less common facilities (e.g., student union, research lab).',
    'Pay attention to word form (noun, verb, adjective).',
    'Try to use new vocabulary in real sentences.',
  ],
  performanceBreakdown: [
    { label: 'Multiple Choice (6/7)', scoreRatio: '6/7', percent: 86, color: 'bg-teal-500' },
    { label: 'Matching (1/2)', scoreRatio: '1/2', percent: 50, color: 'bg-blue-500' },
    { label: 'Gap-fill (1/1)', scoreRatio: '1/1', percent: 100, color: 'bg-purple-600' },
  ],
  suggestions: [
    'Review vocabulary list: Campus Facilities.',
    'Try the SmartBook for additional practice.',
    'Use the new words in a short paragraph about your campus.',
  ],
};

export const defaultTutors: TutorItem[] = [
  {
    id: 'tutor-1',
    name: 'Ms. Rina Putri',
    role: 'English Tutor',
    avatar: '/image/avatar-rina.png',
    rating: 4.9,
    active: true,
  },
  {
    id: 'tutor-2',
    name: 'Mr. Dimas Arif',
    role: 'English Tutor',
    avatar: '/image/girl.png',
    rating: 4.8,
    active: false,
  },
];
