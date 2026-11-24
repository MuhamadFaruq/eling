export type AnnouncementsTab =
  | 'all'
  | 'scheduled'
  | 'drafts'
  | 'archived';

export type AnnouncementAudience = 'All Learners' | 'All Tutors' | 'All Users';

export type AnnouncementCategory =
  | 'Academic'
  | 'System'
  | 'Learning Content'
  | 'Reminder'
  | 'General'
  | 'Event'
  | 'Survey';

export type AnnouncementStatus =
  | 'Published'
  | 'Scheduled'
  | 'Draft'
  | 'Archived';

export interface AnnouncementStatItem {
  id: string;
  label: string;
  value: string;
  change: string;
  type: 'total' | 'learners' | 'tutors' | 'all-users';
}

export interface AnnouncementItem {
  id: string;
  title: string;
  preview: string;
  iconType:
    | 'calendar'
    | 'monitor'
    | 'book'
    | 'file'
    | 'users'
    | 'mic'
    | 'chart'
    | 'megaphone';
  iconBg: string;
  audiences: AnnouncementAudience[];
  category: AnnouncementCategory;
  publishDate: string;
  publishTime: string;
  status: AnnouncementStatus;
}

export interface AnnouncementTemplateItem {
  id: string;
  title: string;
  category: AnnouncementCategory;
  audience: AnnouncementAudience;
  preview: string;
}

export const initialAnnouncementStats: AnnouncementStatItem[] = [
  {
    id: 'an-1',
    label: 'Total Announcements',
    value: '24',
    change: '+14% from last month',
    type: 'total',
  },
  {
    id: 'an-2',
    label: 'Sent to Learners',
    value: '18',
    change: '+20% from last month',
    type: 'learners',
  },
  {
    id: 'an-3',
    label: 'Sent to Tutors',
    value: '5',
    change: '+0% from last month',
    type: 'tutors',
  },
  {
    id: 'an-4',
    label: 'Sent to All Users',
    value: '1',
    change: '+100% from last month',
    type: 'all-users',
  },
];

export const initialAnnouncementsList: AnnouncementItem[] = [
  {
    id: 'ann-1',
    title: 'Midterm Exam Schedule',
    preview:
      'Please find the schedule for the midterm exam for all classes...',
    iconType: 'calendar',
    iconBg: 'bg-rose-50 text-rose-600 border-rose-100',
    audiences: ['All Learners', 'All Tutors'],
    category: 'Academic',
    publishDate: 'Mar 15, 2025',
    publishTime: '09:00',
    status: 'Published',
  },
  {
    id: 'ann-2',
    title: 'Platform Maintenance',
    preview:
      'The Elingway platform will be under maintenance on March 20, 2...',
    iconType: 'monitor',
    iconBg: 'bg-blue-50 text-blue-600 border-blue-100',
    audiences: ['All Users'],
    category: 'System',
    publishDate: 'Mar 14, 2025',
    publishTime: '14:30',
    status: 'Published',
  },
  {
    id: 'ann-3',
    title: 'New Material Available: Unit 4',
    preview:
      'Unit 4 is now available in your LearnSpace. Start exploring...',
    iconType: 'book',
    iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    audiences: ['All Learners'],
    category: 'Learning Content',
    publishDate: 'Mar 12, 2025',
    publishTime: '10:00',
    status: 'Published',
  },
  {
    id: 'ann-4',
    title: 'Reminder: Assignment 2 Due',
    preview:
      "Don't forget to submit Assignment 2 before the deadline...",
    iconType: 'file',
    iconBg: 'bg-sky-50 text-sky-600 border-sky-100',
    audiences: ['All Learners'],
    category: 'Reminder',
    publishDate: 'Mar 10, 2025',
    publishTime: '08:00',
    status: 'Published',
  },
  {
    id: 'ann-5',
    title: 'Welcome to New Tutors!',
    preview:
      "Let's welcome our new tutors who will be joining the program this sem...",
    iconType: 'users',
    iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    audiences: ['All Tutors'],
    category: 'General',
    publishDate: 'Mar 8, 2025',
    publishTime: '10:00',
    status: 'Published',
  },
  {
    id: 'ann-6',
    title: 'E-Talks Session: Study Strategies',
    preview:
      'Join our next E-Talks session on effective study strategies...',
    iconType: 'mic',
    iconBg: 'bg-purple-50 text-purple-600 border-purple-100',
    audiences: ['All Learners'],
    category: 'Event',
    publishDate: 'Mar 5, 2025',
    publishTime: '15:00',
    status: 'Scheduled',
  },
  {
    id: 'ann-7',
    title: 'Survey: Learning Experience',
    preview:
      'We value your feedback! Please complete this short survey...',
    iconType: 'chart',
    iconBg: 'bg-teal-50 text-teal-600 border-teal-100',
    audiences: ['All Learners'],
    category: 'Survey',
    publishDate: 'Mar 3, 2025',
    publishTime: '09:00',
    status: 'Published',
  },
  {
    id: 'ann-8',
    title: 'Holiday Notice',
    preview:
      'There will be no classes on March 29, 2025, in observance of the national...',
    iconType: 'megaphone',
    iconBg: 'bg-rose-50 text-rose-500 border-rose-100',
    audiences: ['All Users'],
    category: 'General',
    publishDate: 'Feb 28, 2025',
    publishTime: '11:00',
    status: 'Published',
  },
];

export const initialAnnouncementTemplates: AnnouncementTemplateItem[] = [
  {
    id: 'tpl-1',
    title: 'Exam & Assessment Reminder',
    category: 'Academic',
    audience: 'All Learners',
    preview: 'Please review your exam schedule and prepare your Eling AI study checklist before the session.',
  },
  {
    id: 'tpl-2',
    title: 'Scheduled System Maintenance',
    category: 'System',
    audience: 'All Users',
    preview: 'Scheduled platform maintenance will occur on Sunday from 01:00–03:00 WIB.',
  },
  {
    id: 'tpl-3',
    title: 'E-Talks Live Event Invitation',
    category: 'Event',
    audience: 'All Learners',
    preview: 'Join this week’s interactive E-Talks session with international guest speakers!',
  },
];

