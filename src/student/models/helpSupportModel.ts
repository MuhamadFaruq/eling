export type HelpSupportTab =
  | 'help-center'
  | 'submit-request'
  | 'live-chat'
  | 'tutorials-guides'
  | 'faqs';

export interface HelpCategory {
  id: string;
  title: string;
  description: string;
  iconName: string;
  color: string;
  bgColor: string;
  articlesCount: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'support';
  senderName: string;
  avatar?: string;
  text: string;
  time: string;
}

export interface TutorialGuideItem {
  id: string;
  title: string;
  description: string;
  duration: string;
  category: 'Getting Started' | 'Platform Features' | 'Assessment' | 'Technical';
  thumbnailUrl?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category:
    | 'All Categories'
    | 'Account & Login'
    | 'Learning Content'
    | 'Assessment & Grading'
    | 'Technical Issues'
    | 'Meet Eling'
    | 'Certificates & Achievements'
    | 'Other';
}
