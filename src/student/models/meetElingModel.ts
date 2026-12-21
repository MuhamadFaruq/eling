export type MeetElingTab =
  | 'chat'
  | 'scenarios'
  | 'speaking'
  | 'writing'
  | 'support'
  | 'conversations';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'eling';
  text: string;
  time: string;
  sources?: { title: string; unitLabel: string; type: string }[];
  scenario?: {
    title: string;
    description: string;
  };
  options?: string[];
}

export interface PracticeScenarioItem {
  id: number;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  category: string;
  description: string;
  thumbnail: string;
}

export interface PracticeModeItem {
  id: string;
  label: string;
  iconName: string;
  color: string;
  tabTarget?: MeetElingTab;
}

export const defaultChatMessages: ChatMessage[] = [
  {
    id: 'm1',
    sender: 'eling',
    text: "Hi Alya! 👋 I'm Eling, your AI learning companion. How can I help you today? You can ask me questions, practice English, get feedback, or explore learning materials. Here are some suggestions to get started:",
    time: '10:24 AM',
  },
  {
    id: 'm2',
    sender: 'user',
    text: 'Can you help me practice a conversation for asking directions at a tourist attraction?',
    time: '10:25 AM',
  },
  {
    id: 'm3',
    sender: 'eling',
    text: "Of course! Let's practice asking for and giving directions. I'll give you a role, and we can have a conversation. I'll also provide feedback on your language use, vocabulary, and fluency.",
    time: '10:25 AM',
    scenario: {
      title: 'Practice Scenario: Asking for Directions',
      description:
        'You are a tourist. Ask for directions to a museum. I will be the local guide. Let\'s begin!',
    },
  },
];

export const defaultScenarios: PracticeScenarioItem[] = [
  {
    id: 1,
    title: 'Asking for Directions at a Tourist Attraction',
    level: 'Beginner',
    category: 'Travel & Culture',
    description: 'Practice asking polite directions and understanding landmarks.',
    thumbnail: '/image/toefl-campus.webp',
  },
  {
    id: 2,
    title: 'Talking to a Lecturer during Office Hours',
    level: 'Intermediate',
    category: 'Academic',
    description: 'Ask for clarification on course assignments and essay guidelines.',
    thumbnail: '/image/video-classes.png',
  },
  {
    id: 3,
    title: 'Group Discussion on a Project',
    level: 'Advanced',
    category: 'Academic',
    description: 'Share opinions, agree, disagree, and delegate project tasks.',
    thumbnail: '/image/video-campus-life.webp',
  },
  {
    id: 4,
    title: 'Ordering Food at a Restaurant',
    level: 'Intermediate',
    category: 'Daily Life',
    description: 'Order meals, ask about ingredients, and request the bill.',
    thumbnail: '/image/video-daily.png',
  },
  {
    id: 5,
    title: 'Airport Check-in',
    level: 'Advanced',
    category: 'Travel & Culture',
    description: 'Check luggage, request seat preferences, and navigate gate info.',
    thumbnail: '/image/video-extra.png',
  },
  {
    id: 6,
    title: 'Job Interview Practice',
    level: 'Advanced',
    category: 'Work & Career',
    description: 'Answer behavioral questions, introduce strengths and experiences.',
    thumbnail: '/image/video-facilities.png',
  },
];

export const defaultPracticeModes: PracticeModeItem[] = [
  { id: 'conversation', label: 'Conversation Practice', iconName: 'MessageSquare', color: 'bg-[#00B4D8]', tabTarget: 'chat' },
  { id: 'writing', label: 'Writing Assistant', iconName: 'PenTool', color: 'bg-[#8B5CF6]', tabTarget: 'writing' },
  { id: 'grammar', label: 'Grammar Help', iconName: 'BookOpen', color: 'bg-[#2563EB]', tabTarget: 'support' },
  { id: 'vocabulary', label: 'Vocabulary Builder', iconName: 'GraduationCap', color: 'bg-[#EF4444]', tabTarget: 'scenarios' },
  { id: 'pronunciation', label: 'Pronunciation Practice', iconName: 'Headphones', color: 'bg-[#F59E0B]', tabTarget: 'speaking' },
  { id: 'quiz', label: 'Quiz Preparation', iconName: 'Award', color: 'bg-[#06B6D4]', tabTarget: 'support' },
  { id: 'roleplay', label: 'Role-play Scenarios', iconName: 'Users', color: 'bg-[#10B981]', tabTarget: 'scenarios' },
  { id: 'custom', label: 'Custom Topic', iconName: 'Sparkles', color: 'bg-[#6366F1]', tabTarget: 'chat' },
];
