export interface HelpCategoryItem {
  id: string;
  title: string;
  description: string;
  articleCount: number;
  theme: 'blue' | 'emerald' | 'purple' | 'amber' | 'rose' | 'teal' | 'indigo';
  iconType:
    | 'book'
    | 'settings'
    | 'layers'
    | 'users'
    | 'chart'
    | 'analytics'
    | 'wrench';
}

export interface RecommendedArticleItem {
  id: string;
  rank: number;
  title: string;
  summary: string;
  category: string;
  content: string;
  badgeClass: string;
}

export interface SupportTicketItem {
  id: string;
  ticketCode: string;
  subject: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  lastUpdated: string;
  description: string;
}

export interface VideoTutorialItem {
  id: string;
  title: string;
  duration: string;
  thumbnail: string;
}

export interface UserGuideItem {
  id: string;
  title: string;
  meta: string;
  format: 'PDF' | 'XLSX';
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SystemServiceStatus {
  name: string;
  status: 'Operational' | 'Degraded';
}

export const popularHelpQueries = [
  'Create a program',
  'Add learners',
  'Schedule a class',
  'Generate report',
  'Manage assessment',
];

export const initialHelpCategories: HelpCategoryItem[] = [
  {
    id: 'hc-1',
    title: 'Getting Started',
    description: 'Learn the basics of Elingway.',
    articleCount: 12,
    theme: 'blue',
    iconType: 'book',
  },
  {
    id: 'hc-2',
    title: 'Program Management',
    description: 'Set up and manage your programs.',
    articleCount: 18,
    theme: 'emerald',
    iconType: 'settings',
  },
  {
    id: 'hc-3',
    title: 'Course & Content',
    description: 'Manage courses, materials, and LearnSpace.',
    articleCount: 16,
    theme: 'purple',
    iconType: 'layers',
  },
  {
    id: 'hc-4',
    title: 'Learners & Tutors',
    description: 'Add and manage learners, tutors, and groups.',
    articleCount: 14,
    theme: 'amber',
    iconType: 'users',
  },
  {
    id: 'hc-5',
    title: 'Assessment & Feedback',
    description: 'Create assessments and use MasterFeedback.',
    articleCount: 12,
    theme: 'rose',
    iconType: 'chart',
  },
  {
    id: 'hc-6',
    title: 'Reports & Analytics',
    description: 'Generate and interpret reports.',
    articleCount: 10,
    theme: 'teal',
    iconType: 'analytics',
  },
  {
    id: 'hc-7',
    title: 'Technical Support',
    description: 'Account, system, and troubleshooting.',
    articleCount: 15,
    theme: 'indigo',
    iconType: 'wrench',
  },
];

export const initialRecommendedArticles: RecommendedArticleItem[] = [
  {
    id: 'art-1',
    rank: 1,
    title: 'How to Create a New Program',
    summary: 'Step-by-step guide to set up a program for your institution.',
    category: 'Program Management',
    content:
      'Navigate to Program Management > Program Overview, click Create Program, assign period dates, link cohorts, and publish to learners.',
    badgeClass: 'bg-blue-600 text-white',
  },
  {
    id: 'art-2',
    rank: 2,
    title: 'Adding Learners to a Program',
    summary: 'Learn how to enroll learners individually or in bulk.',
    category: 'Learners & Tutors',
    content:
      'Open Learners > Quick Actions > Import Learners (CSV) for batch enrollments, or use Add New Learner for individual student onboarding.',
    badgeClass: 'bg-emerald-500 text-white',
  },
  {
    id: 'art-3',
    rank: 3,
    title: 'Setting Up Classes and Schedule',
    summary: 'Create classes, set schedules, and assign tutors.',
    category: 'Classes & Scheduling',
    content:
      'Open Classes & Scheduling, select + Create Class or Create Recurring Class, pick a time slot, assign an active tutor, and reserve a room or virtual studio.',
    badgeClass: 'bg-purple-600 text-white',
  },
  {
    id: 'art-4',
    rank: 4,
    title: 'Creating and Managing Assessments',
    summary: 'Build quizzes, assignments, and tests with rubrics.',
    category: 'Assessment & Feedback',
    content:
      'Use Assessment > + Create Assessment to configure quizzes or speaking tasks, import items from Question Bank, and attach standardized rubrics.',
    badgeClass: 'bg-amber-500 text-white',
  },
  {
    id: 'art-5',
    rank: 5,
    title: 'Using MasterFeedback',
    summary: 'Provide feedback and track learner improvement.',
    category: 'Assessment & Feedback',
    content:
      'In MasterFeedback, filter Pending submissions, click View to enter rubric scores and actionable comments, or enable Eling AI draft suggestions.',
    badgeClass: 'bg-rose-500 text-white',
  },
];

export const initialSupportTickets: SupportTicketItem[] = [
  {
    id: 'tk-1',
    ticketCode: '#ELW-0421',
    subject: 'Issue with report download',
    status: 'Open',
    lastUpdated: 'Mar 15, 2025 10:24',
    description: 'PDF export takes longer than usual for Semester 2 dataset.',
  },
  {
    id: 'tk-2',
    ticketCode: '#ELW-0387',
    subject: 'Request feature enhancement',
    status: 'In Progress',
    lastUpdated: 'Mar 12, 2025 14:10',
    description: 'Add batch WhatsApp reminder toggle for upcoming classes.',
  },
  {
    id: 'tk-3',
    ticketCode: '#ELW-0310',
    subject: 'Login access for tutor',
    status: 'Resolved',
    lastUpdated: 'Mar 5, 2025 09:30',
    description: 'SSO provisioning for new visiting English faculty member.',
  },
  {
    id: 'tk-4',
    ticketCode: '#ELW-0298',
    subject: 'Assessment rubric setup',
    status: 'Resolved',
    lastUpdated: 'Feb 28, 2025 16:45',
    description: 'Configured CEFR B1 speaking rubric weights.',
  },
  {
    id: 'tk-5',
    ticketCode: '#ELW-0275',
    subject: 'Data sync issue',
    status: 'Closed',
    lastUpdated: 'Feb 20, 2025 11:20',
    description: 'Completed initial SIAKAD student roster synchronization.',
  },
];

export const initialVideoTutorials: VideoTutorialItem[] = [
  {
    id: 'vid-1',
    title: 'Getting Started with Elingway',
    duration: '3:25',
    thumbnail: '/image/hero-welcome-banner.webp',
  },
  {
    id: 'vid-2',
    title: 'Creating a Program and Classes',
    duration: '4:10',
    thumbnail: '/image/learning program.webp',
  },
  {
    id: 'vid-3',
    title: 'Managing Learners and Tutors',
    duration: '5:32',
    thumbnail: '/image/toefl-campus.webp',
  },
];

export const initialUserGuides: UserGuideItem[] = [
  {
    id: 'ug-1',
    title: 'Administrator User Guide',
    meta: 'PDF, 2.5 MB',
    format: 'PDF',
  },
  {
    id: 'ug-2',
    title: 'Quick Start Guide',
    meta: 'PDF, 1.2 MB',
    format: 'PDF',
  },
  {
    id: 'ug-3',
    title: 'Template Files',
    meta: 'XLSX, 0.8 MB',
    format: 'XLSX',
  },
];

export const initialFaqs: FaqItem[] = [
  {
    id: 'fq-1',
    question: 'How do I create a new program?',
    answer:
      'Go to Program Management, click Program Overview, and select Create Program to configure dates, curriculum, and cohorts.',
  },
  {
    id: 'fq-2',
    question: 'How can I add learners in bulk?',
    answer:
      'Open the Learners page and click Import Learners (CSV) in the Quick Actions panel on the right.',
  },
  {
    id: 'fq-3',
    question: 'How do I schedule a class?',
    answer:
      'Visit Classes & Scheduling and click + Create Class or Create Recurring Class to set weekly time slots.',
  },
  {
    id: 'fq-4',
    question: 'How do I use MasterFeedback?',
    answer:
      'Navigate to MasterFeedback, filter Pending submissions, and click View to score and provide personalized comments.',
  },
  {
    id: 'fq-5',
    question: 'How do I generate a report?',
    answer:
      'Open Reports & Analytics and click Generate Report in Quick Actions to export PDF, CSV, or XLSX summaries.',
  },
  {
    id: 'fq-6',
    question: 'What browsers are supported?',
    answer:
      'Elingway supports the latest two versions of Google Chrome, Microsoft Edge, Firefox, and Apple Safari.',
  },
];

export const initialSystemServices: SystemServiceStatus[] = [
  { name: 'Elingway Platform', status: 'Operational' },
  { name: 'LearnSpace', status: 'Operational' },
  { name: 'Assessment System', status: 'Operational' },
  { name: 'Reports & Analytics', status: 'Operational' },
  { name: 'Mobile Access', status: 'Operational' },
];

