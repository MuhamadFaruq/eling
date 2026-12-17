export type CalendarTab = 'monthly' | 'weekly' | 'list' | 'deadlines' | 'sync';

export type EventCategory =
  | 'all'
  | 'quiz'
  | 'assignment'
  | 'group-work'
  | 'achievement'
  | 'meet-eling'
  | 'e-talks'
  | 'other';

export interface CalendarEvent {
  id: string;
  title: string;
  category: EventCategory;
  categoryLabel: string;
  unit?: string;
  date: string; // YYYY-MM-DD
  dayNumber: number;
  month: number; // 0-indexed, 2 for March
  year: number;
  timeText: string;
  duration?: string;
  description?: string;
  topics?: string[];
  relatedMaterials?: string;
  status: 'upcoming' | 'completed' | 'overdue';
  actionUrl?: string;
  actionText?: string;
  classCode?: string;
  className?: string;
  roomPlatform?: string;
  meetingLink?: string;
}

export interface WeeklyTimeSlot {
  time: string; // "08:00", "09:00", etc.
  events: {
    dayOfWeek: number; // 0 (Mon) to 6 (Sun)
    event: CalendarEvent;
  }[];
}

export interface DeadlineGroup {
  groupName: 'overdue' | 'this-week' | 'next-two-weeks' | 'later';
  title: string;
  count: number;
  color: string;
  events: CalendarEvent[];
}
