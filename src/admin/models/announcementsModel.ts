export type AnnouncementsTab =
  | 'all'
  | 'published'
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

export type AnnouncementDateRange =
  | 'All Time'
  | 'This Month'
  | 'Last 3 Months'
  | 'Last 6 Months';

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
  audienceRaw: string;
  category: AnnouncementCategory;
  publishDate: string;
  publishDateIso: string | null;
  publishTime: string;
  scheduledAt?: string | null;
  targetProgram?: string | null;
  targetClass?: string | null;
  isPinned: boolean;
  authorName: string;
  viewsCount: number;
  isRead?: boolean;
  createdAt?: string | null;
  status: AnnouncementStatus;
  institutionId?: number;
  institutionName?: string;
}

export interface AnnouncementTemplateItem {
  id: string;
  title: string;
  category: AnnouncementCategory;
  audience: AnnouncementAudience;
  preview: string;
  isPinned?: boolean;
}

export const ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = [
  'Academic',
  'System',
  'Learning Content',
  'Reminder',
  'General',
  'Event',
  'Survey',
];

export const initialAnnouncementTemplates: AnnouncementTemplateItem[] = [
  {
    id: 'tpl-1',
    title: 'Exam & Assessment Reminder',
    category: 'Academic',
    audience: 'All Learners',
    preview:
      'Please review your upcoming assessment schedule and prepare your Eling AI study checklist before the exam session begins.',
    isPinned: true,
  },
  {
    id: 'tpl-2',
    title: 'Scheduled System Maintenance',
    category: 'System',
    audience: 'All Users',
    preview:
      'Scheduled platform maintenance will take place on Sunday from 01:00–03:00 WIB. Please save any ongoing work prior to the window.',
    isPinned: true,
  },
  {
    id: 'tpl-3',
    title: 'E-Talks Live Event Invitation',
    category: 'Event',
    audience: 'All Learners',
    preview:
      'Join this week’s interactive E-Talks speaking session with guest facilitators. Attendance links are available in your class schedule.',
  },
  {
    id: 'tpl-4',
    title: 'Tutor Grading & Feedback Deadline',
    category: 'Reminder',
    audience: 'All Tutors',
    preview:
      'Kindly finalize all student assignment scores and MasterFeedback notes by Friday at 17:00 WIB ahead of weekly cohort review.',
  },
];
