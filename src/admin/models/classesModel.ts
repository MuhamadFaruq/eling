export type ClassesTab =
  | 'schedule-view'
  | 'class-list'
  | 'tutor-assignment'
  | 'room-platform'
  | 'recurring-classes'
  | 'calendar-sync';

export type ScheduleViewMode = 'day' | 'week' | 'month';

export type ClassStatus = 'Ongoing' | 'Scheduled' | 'Completed';

export type ClassMode = 'Online' | 'Hybrid' | 'Offline';

export type ScheduleCardColor =
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'pink'
  | 'purple'
  | 'sky';

export interface ClassStatItem {
  id: string;
  label: string;
  value: string;
  change: string;
  type: 'total' | 'scheduled' | 'active' | 'size';
}

export interface ScheduleEventItem {
  id: string;
  classId?: string;
  institutionId?: number;
  institutionName?: string;
  dayKey: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  scheduleDate?: string;
  startHour: number; // e.g., 8 = 08:00, 10 = 10:00
  durationHours: number; // e.g., 1.5
  timeLabel: string;
  title: string;
  code: string;
  tutor: string;
  program: string;
  mode: ClassMode;
  status: ClassStatus;
  roomOrPlatform?: string;
  meetingUrl?: string;
  color: ScheduleCardColor;
}

export interface ClassListItem {
  id: string;
  institutionId?: number;
  institutionName?: string;
  dateLabel: string;
  scheduleDate?: string;
  timeRange: string;
  startHour?: number;
  durationMinutes?: number;
  className: string;
  classCode: string;
  program: string;
  tutorName: string;
  tutorAvatar?: string;
  tutorInitials: string;
  tutorBg: string;
  mode: ClassMode;
  enrolled: string;
  enrolledCount?: number;
  capacity?: number;
  status: ClassStatus;
  roomOrPlatform: string;
  meetingUrl?: string;
  skillFocus?: string;
  topic?: string;
  notes?: string;
  cohort?: string;
}

export interface ClassRosterLearner {
  id: string;
  name: string;
  email: string;
  studentId: string;
  classCode: string;
  program: string;
  progress: number;
  status: string;
}

export interface RoomPlatformItem {
  id: string;
  name: string;
  type: 'Virtual Platform' | 'Physical Room';
  capacity: number;
  status: 'Available' | 'In Use' | 'Booked';
  nextSession: string;
}

export interface RecurringClassRule {
  id: string;
  className: string;
  program: string;
  tutor: string;
  pattern: string;
  timeRange: string;
  active: boolean;
}

export const initialClassStats: ClassStatItem[] = [
  {
    id: 'cs-1',
    label: 'Total Classes',
    value: '186',
    change: '+12% from last month',
    type: 'total',
  },
  {
    id: 'cs-2',
    label: 'Scheduled This Week',
    value: '42',
    change: '+8% from last week',
    type: 'scheduled',
  },
  {
    id: 'cs-3',
    label: 'Active Classes',
    value: '38',
    change: '+6% from last week',
    type: 'active',
  },
  {
    id: 'cs-4',
    label: 'Average Class Size',
    value: '18',
    change: '+2 from last month',
    type: 'size',
  },
];

export const initialScheduleEvents: ScheduleEventItem[] = [
  {
    id: 'ev-1',
    dayKey: 'Mon',
    startHour: 8,
    durationHours: 1.8,
    timeLabel: '08:00–09:30',
    title: 'General English',
    code: 'GE-A1',
    tutor: 'Bima Santoso',
    program: 'General English',
    mode: 'Online',
    status: 'Ongoing',
    color: 'blue',
  },
  {
    id: 'ev-2',
    dayKey: 'Mon',
    startHour: 10.2,
    durationHours: 1.8,
    timeLabel: '10:00–11:30',
    title: 'Conversation Club',
    code: 'CC-01',
    tutor: 'Gracia Putri',
    program: 'General English',
    mode: 'Online',
    status: 'Ongoing',
    color: 'emerald',
  },
  {
    id: 'ev-3',
    dayKey: 'Mon',
    startHour: 14.8,
    durationHours: 1.8,
    timeLabel: '15:00–16:30',
    title: 'Presentation Skills',
    code: 'PS-01',
    tutor: 'Fajar Nugroho',
    program: 'Business English',
    mode: 'Hybrid',
    status: 'Scheduled',
    color: 'amber',
  },
  {
    id: 'ev-4',
    dayKey: 'Tue',
    startHour: 8,
    durationHours: 1.8,
    timeLabel: '08:00–09:30',
    title: 'TOEFL ITP Prep',
    code: 'TOEFL-B1',
    tutor: 'Alya Rahma',
    program: 'TOEFL ITP',
    mode: 'Online',
    status: 'Scheduled',
    color: 'pink',
  },
  {
    id: 'ev-5',
    dayKey: 'Tue',
    startHour: 11,
    durationHours: 1.8,
    timeLabel: '11:00–12:30',
    title: 'Digital English Village',
    code: 'DEV-01',
    tutor: 'Hendra Wijaya',
    program: 'Academic English',
    mode: 'Online',
    status: 'Scheduled',
    color: 'purple',
  },
  {
    id: 'ev-6',
    dayKey: 'Tue',
    startHour: 14.8,
    durationHours: 1.8,
    timeLabel: '15:00–16:30',
    title: 'Test Preparation',
    code: 'SNBT-01',
    tutor: 'Dewi Anggraini',
    program: 'TOEFL ITP',
    mode: 'Offline',
    status: 'Scheduled',
    color: 'sky',
  },
  {
    id: 'ev-7',
    dayKey: 'Wed',
    startHour: 8,
    durationHours: 1.8,
    timeLabel: '08:00–09:30',
    title: 'Academic English',
    code: 'AE-A2',
    tutor: 'Citra Lestari',
    program: 'Academic English',
    mode: 'Online',
    status: 'Ongoing',
    color: 'purple',
  },
  {
    id: 'ev-8',
    dayKey: 'Wed',
    startHour: 13,
    durationHours: 1.8,
    timeLabel: '13:00–14:30',
    title: 'IELTS Preparation',
    code: 'IELTS-B1',
    tutor: 'Aditya Pratama',
    program: 'TOEFL ITP',
    mode: 'Hybrid',
    status: 'Scheduled',
    color: 'pink',
  },
  {
    id: 'ev-9',
    dayKey: 'Thu',
    startHour: 9,
    durationHours: 1.8,
    timeLabel: '09:00–10:30',
    title: 'Business English',
    code: 'BE-01',
    tutor: 'Fajar Nugroho',
    program: 'Business English',
    mode: 'Hybrid',
    status: 'Scheduled',
    color: 'emerald',
  },
  {
    id: 'ev-10',
    dayKey: 'Thu',
    startHour: 13,
    durationHours: 1.8,
    timeLabel: '13:00–14:30',
    title: 'Research Writing',
    code: 'RW-01',
    tutor: 'Bima Santoso',
    program: 'Academic English',
    mode: 'Online',
    status: 'Scheduled',
    color: 'sky',
  },
  {
    id: 'ev-11',
    dayKey: 'Thu',
    startHour: 15,
    durationHours: 1.8,
    timeLabel: '15:00–16:30',
    title: 'General English',
    code: 'GE-B1',
    tutor: 'Citra Lestari',
    program: 'General English',
    mode: 'Online',
    status: 'Scheduled',
    color: 'emerald',
  },
  {
    id: 'ev-12',
    dayKey: 'Fri',
    startHour: 8,
    durationHours: 1.8,
    timeLabel: '08:00–09:30',
    title: 'English for Teachers',
    code: 'EFT-01',
    tutor: 'Dewi Anggraini',
    program: 'English for Teachers',
    mode: 'Hybrid',
    status: 'Scheduled',
    color: 'amber',
  },
  {
    id: 'ev-13',
    dayKey: 'Fri',
    startHour: 12.2,
    durationHours: 1.8,
    timeLabel: '12:00–13:30',
    title: 'Young Learners',
    code: 'YL-01',
    tutor: 'Alya Rahma',
    program: 'General English',
    mode: 'Offline',
    status: 'Scheduled',
    color: 'purple',
  },
];

export const initialClassList: ClassListItem[] = [
  {
    id: 'cl-1',
    dateLabel: 'Mar 17, 2025',
    timeRange: '08:00 – 09:30',
    className: 'General English A1',
    classCode: 'GE-A1',
    program: 'General English',
    tutorName: 'Bima Santoso',
    tutorInitials: 'BS',
    tutorBg: 'bg-blue-100 text-blue-700',
    mode: 'Online',
    enrolled: '18/20',
    status: 'Ongoing',
    roomOrPlatform: 'Elingway Live Room A',
  },
  {
    id: 'cl-2',
    dateLabel: 'Mar 17, 2025',
    timeRange: '10:00 – 11:30',
    className: 'Conversation Club',
    classCode: 'CC-01',
    program: 'General English',
    tutorName: 'Gracia Putri',
    tutorAvatar: '/image/sec1-maskot.png',
    tutorInitials: 'GP',
    tutorBg: 'bg-pink-100 text-pink-700',
    mode: 'Online',
    enrolled: '15/20',
    status: 'Ongoing',
    roomOrPlatform: 'Zoom Virtual Studio 2',
  },
  {
    id: 'cl-3',
    dateLabel: 'Mar 17, 2025',
    timeRange: '15:00 – 16:30',
    className: 'Presentation Skills',
    classCode: 'PS-01',
    program: 'Business English',
    tutorName: 'Fajar Nugroho',
    tutorAvatar: '/image/worker.png',
    tutorInitials: 'FN',
    tutorBg: 'bg-amber-100 text-amber-800',
    mode: 'Hybrid',
    enrolled: '12/20',
    status: 'Scheduled',
    roomOrPlatform: 'Room 204 + Zoom',
  },
  {
    id: 'cl-4',
    dateLabel: 'Mar 18, 2025',
    timeRange: '08:00 – 09:30',
    className: 'TOEFL ITP Preparation',
    classCode: 'TOEFL-B1',
    program: 'TOEFL ITP',
    tutorName: 'Alya Rahma',
    tutorAvatar: '/image/avatar-alya.png',
    tutorInitials: 'AR',
    tutorBg: 'bg-emerald-100 text-emerald-700',
    mode: 'Online',
    enrolled: '20/20',
    status: 'Scheduled',
    roomOrPlatform: 'Elingway Live Room B',
  },
  {
    id: 'cl-5',
    dateLabel: 'Mar 18, 2025',
    timeRange: '11:00 – 12:30',
    className: 'Digital English Village',
    classCode: 'DEV-01',
    program: 'Academic English',
    tutorName: 'Hendra Wijaya',
    tutorInitials: 'HW',
    tutorBg: 'bg-purple-100 text-purple-700',
    mode: 'Online',
    enrolled: '16/20',
    status: 'Scheduled',
    roomOrPlatform: 'Zoom Virtual Studio 1',
  },
  {
    id: 'cl-6',
    dateLabel: 'Mar 19, 2025',
    timeRange: '08:00 – 09:30',
    className: 'Academic English',
    classCode: 'AE-A2',
    program: 'Academic English',
    tutorName: 'Citra Lestari',
    tutorAvatar: '/image/avatar-rina.png',
    tutorInitials: 'CL',
    tutorBg: 'bg-cyan-100 text-cyan-700',
    mode: 'Online',
    enrolled: '19/20',
    status: 'Ongoing',
    roomOrPlatform: 'Elingway Live Room A',
  },
];

export const initialRoomsPlatforms: RoomPlatformItem[] = [
  {
    id: 'rp-1',
    name: 'Elingway Live Room A',
    type: 'Virtual Platform',
    capacity: 40,
    status: 'In Use',
    nextSession: 'Mar 17, 13:00 (IELTS Prep)',
  },
  {
    id: 'rp-2',
    name: 'Zoom Virtual Studio 1',
    type: 'Virtual Platform',
    capacity: 100,
    status: 'Booked',
    nextSession: 'Mar 18, 11:00 (DEV-01)',
  },
  {
    id: 'rp-3',
    name: 'Room 204 (USH Campus)',
    type: 'Physical Room',
    capacity: 25,
    status: 'Available',
    nextSession: 'Mar 17, 15:00 (PS-01)',
  },
  {
    id: 'rp-4',
    name: 'Language Lab B',
    type: 'Physical Room',
    capacity: 30,
    status: 'Available',
    nextSession: 'Mar 19, 10:00 (TOEFL Audio)',
  },
];

export const initialRecurringRules: RecurringClassRule[] = [
  {
    id: 'rec-1',
    className: 'General English A1 (GE-A1)',
    program: 'General English',
    tutor: 'Bima Santoso',
    pattern: 'Every Monday & Thursday',
    timeRange: '08:00 – 09:30',
    active: true,
  },
  {
    id: 'rec-2',
    className: 'TOEFL ITP Preparation (TOEFL-B1)',
    program: 'TOEFL ITP',
    tutor: 'Alya Rahma',
    pattern: 'Every Tuesday & Friday',
    timeRange: '08:00 – 09:30',
    active: true,
  },
  {
    id: 'rec-3',
    className: 'Conversation Club (CC-01)',
    program: 'General English',
    tutor: 'Gracia Putri',
    pattern: 'Every Monday',
    timeRange: '10:00 – 11:30',
    active: true,
  },
];

