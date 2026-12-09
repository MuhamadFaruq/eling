export type TutorsTab =
  | 'tutor-list'
  | 'teaching-schedule'
  | 'performance'
  | 'feedback-evaluation'
  | 'tutor-development';

export type TutorStatus = 'Active' | 'On Leave' | 'Inactive';

export type ExpertiseTagColor =
  | 'purple'
  | 'blue'
  | 'pink'
  | 'rose'
  | 'amber'
  | 'cyan'
  | 'emerald'
  | 'indigo'
  | 'orange';

export interface TutorExpertiseTag {
  label: string;
  color: ExpertiseTagColor;
}

export interface TutorStatItem {
  id: string;
  label: string;
  value: string;
  change: string;
  type: 'total' | 'active' | 'classes' | 'rating';
}

export interface TutorItem {
  id: string;
  tutorId?: string;
  name: string;
  email: string;
  phone?: string;
  specialization?: string;
  avatar?: string;
  institutionId?: number;
  institutionName?: string;
  initials: string;
  initialsBg: string;
  expertise: TutorExpertiseTag[];
  programs: string[];
  classesThisMonth: number;
  rating: number;
  status: TutorStatus;
  availability: string;
  feedbackCount: number;
}

export interface TutorSummarySegment {
  label: TutorStatus;
  count: number;
  percentage: number;
  colorHex: string;
  dotClass: string;
}

export interface TeachingScheduleSlot {
  id: string;
  tutorName: string;
  classCode: string;
  program: string;
  day: string;
  time: string;
  room: string;
}

export interface TutorFeedbackRecord {
  id: string;
  tutorName: string;
  program: string;
  rating: number;
  comment: string;
  date: string;
}

export interface TutorDevelopmentCourse {
  id: string;
  title: string;
  participantsCount: number;
  completionRate: number;
  category: string;
}

export const initialTutorStats: TutorStatItem[] = [
  {
    id: 'ts-1',
    label: 'Total Tutors',
    value: '28',
    change: '+4 from last month',
    type: 'total',
  },
  {
    id: 'ts-2',
    label: 'Active Tutors',
    value: '24',
    change: '+3 from last month',
    type: 'active',
  },
  {
    id: 'ts-3',
    label: 'Classes This Month',
    value: '186',
    change: '+12% from last month',
    type: 'classes',
  },
  {
    id: 'ts-4',
    label: 'Average Rating',
    value: '4.8 / 5',
    change: '+0.2 from last month',
    type: 'rating',
  },
];

export const initialTutorsList: TutorItem[] = [
  {
    id: 't1',
    name: 'Aditya Pratama, M.A.',
    email: 'aditya.p@elingway.id',
    avatar: '/image/worker.png',
    initials: 'AP',
    initialsBg: 'bg-blue-100 text-blue-700',
    expertise: [
      { label: 'Speaking', color: 'purple' },
      { label: 'IELTS', color: 'blue' },
    ],
    programs: ['General English', 'TOEFL IBT'],
    classesThisMonth: 12,
    rating: 4.9,
    status: 'Active',
    availability: 'Mon–Fri, 08:00–16:00',
    feedbackCount: 42,
  },
  {
    id: 't2',
    name: 'Alya Rahma, M.Ed.',
    email: 'alya.r@elingway.id',
    avatar: '/image/avatar-alya.png',
    initials: 'AR',
    initialsBg: 'bg-emerald-100 text-emerald-700',
    expertise: [
      { label: 'Writing', color: 'pink' },
      { label: 'Academic English', color: 'rose' },
    ],
    programs: ['Academic English', 'English for Teachers'],
    classesThisMonth: 16,
    rating: 4.8,
    status: 'Active',
    availability: 'Mon–Fri, 09:00–17:00',
    feedbackCount: 38,
  },
  {
    id: 't3',
    name: 'Bima Santoso, Ph.D.',
    email: 'bima.s@elingway.id',
    initials: 'BS',
    initialsBg: 'bg-indigo-100 text-indigo-700',
    expertise: [
      { label: 'Grammar', color: 'amber' },
      { label: 'Research Writing', color: 'purple' },
    ],
    programs: ['Academic English', 'Professional Development'],
    classesThisMonth: 10,
    rating: 4.7,
    status: 'Active',
    availability: 'Tue–Sat, 10:00–16:00',
    feedbackCount: 29,
  },
  {
    id: 't4',
    name: 'Citra Lestari, M.A.',
    email: 'citra.l@elingway.id',
    avatar: '/image/avatar-rina.png',
    initials: 'CL',
    initialsBg: 'bg-cyan-100 text-cyan-700',
    expertise: [
      { label: 'Listening', color: 'cyan' },
      { label: 'Conversation', color: 'emerald' },
    ],
    programs: ['General English', 'Digital English Village'],
    classesThisMonth: 18,
    rating: 4.9,
    status: 'Active',
    availability: 'Mon–Fri, 08:00–15:00',
    feedbackCount: 51,
  },
  {
    id: 't5',
    name: 'Dewi Anggraini, M.Ed.',
    email: 'dewi.a@elingway.id',
    avatar: '/image/girl.png',
    initials: 'DA',
    initialsBg: 'bg-sky-100 text-sky-700',
    expertise: [
      { label: 'TOEFL ITP', color: 'blue' },
      { label: 'Test Preparation', color: 'indigo' },
    ],
    programs: ['TOEFL ITP Preparation', 'SNBT English Literacy'],
    classesThisMonth: 20,
    rating: 4.8,
    status: 'Active',
    availability: 'Mon–Sat, 09:00–17:00',
    feedbackCount: 64,
  },
  {
    id: 't6',
    name: 'Fajar Nugroho, M.A.',
    email: 'fajar.n@elingway.id',
    initials: 'FN',
    initialsBg: 'bg-amber-100 text-amber-800',
    expertise: [
      { label: 'Business English', color: 'amber' },
      { label: 'Presentation Skills', color: 'orange' },
    ],
    programs: ['Business English', 'Corporate Training'],
    classesThisMonth: 8,
    rating: 4.6,
    status: 'On Leave',
    availability: 'On Academic Leave',
    feedbackCount: 21,
  },
  {
    id: 't7',
    name: 'Gracia Putri, M.Ed.',
    email: 'gracia.p@elingway.id',
    avatar: '/image/sec1-maskot.png',
    initials: 'GP',
    initialsBg: 'bg-pink-100 text-pink-700',
    expertise: [
      { label: 'Young Learners', color: 'pink' },
      { label: 'Reading', color: 'rose' },
    ],
    programs: ['General English', 'English for Teens'],
    classesThisMonth: 14,
    rating: 4.9,
    status: 'Active',
    availability: 'Mon–Fri, 10:00–18:00',
    feedbackCount: 36,
  },
  {
    id: 't8',
    name: 'Hendra Wijaya, M.A.',
    email: 'hendra.w@elingway.id',
    initials: 'HW',
    initialsBg: 'bg-purple-100 text-purple-700',
    expertise: [
      { label: 'Pronunciation', color: 'purple' },
      { label: 'Speaking', color: 'indigo' },
    ],
    programs: ['General English', 'Conversation Club'],
    classesThisMonth: 15,
    rating: 4.7,
    status: 'Active',
    availability: 'Tue–Sat, 08:00–16:00',
    feedbackCount: 33,
  },
];

export const initialTutorSummarySegments: TutorSummarySegment[] = [
  {
    label: 'Active',
    count: 24,
    percentage: 86,
    colorHex: '#10B981',
    dotClass: 'bg-emerald-500',
  },
  {
    label: 'On Leave',
    count: 2,
    percentage: 7,
    colorHex: '#F59E0B',
    dotClass: 'bg-amber-500',
  },
  {
    label: 'Inactive',
    count: 2,
    percentage: 7,
    colorHex: '#CBD5E1',
    dotClass: 'bg-slate-300',
  },
];

export const initialTeachingSchedule: TeachingScheduleSlot[] = [
  {
    id: 'sch-1',
    tutorName: 'Aditya Pratama, M.A.',
    classCode: 'GE-A1',
    program: 'General English',
    day: 'Monday & Wednesday',
    time: '09:00 – 10:30 AM',
    room: 'Room 204 / Virtual',
  },
  {
    id: 'sch-2',
    tutorName: 'Alya Rahma, M.Ed.',
    classCode: 'AE-A2',
    program: 'Academic English',
    day: 'Tuesday & Thursday',
    time: '10:00 – 11:30 AM',
    room: 'Room 108',
  },
  {
    id: 'sch-3',
    tutorName: 'Dewi Anggraini, M.Ed.',
    classCode: 'TOEFL-B1',
    program: 'TOEFL ITP Preparation',
    day: 'Monday – Friday',
    time: '01:00 – 02:30 PM',
    room: 'Language Lab B',
  },
  {
    id: 'sch-4',
    tutorName: 'Citra Lestari, M.A.',
    classCode: 'DEV-01',
    program: 'Digital English Village',
    day: 'Wednesday & Friday',
    time: '03:00 – 04:30 PM',
    room: 'Elingway Live Studio',
  },
];

export const initialTutorFeedbacks: TutorFeedbackRecord[] = [
  {
    id: 'fb-1',
    tutorName: 'Aditya Pratama, M.A.',
    program: 'General English',
    rating: 4.9,
    comment: 'Very engaging speaking prompts and clear pronunciation drills.',
    date: '10 Mar 2025',
  },
  {
    id: 'fb-2',
    tutorName: 'Dewi Anggraini, M.Ed.',
    program: 'TOEFL ITP Preparation',
    rating: 4.8,
    comment: 'Structured grammar strategies helped raise mock scores by 45 points.',
    date: '09 Mar 2025',
  },
  {
    id: 'fb-3',
    tutorName: 'Citra Lestari, M.A.',
    program: 'Digital English Village',
    rating: 4.9,
    comment: 'Patient and encouraging during interactive listening roleplays.',
    date: '08 Mar 2025',
  },
];

export const initialTutorDevelopment: TutorDevelopmentCourse[] = [
  {
    id: 'td-1',
    title: 'AI-Assisted Language Facilitation with Eling',
    participantsCount: 24,
    completionRate: 85,
    category: 'Pedagogy & AI',
  },
  {
    id: 'td-2',
    title: 'Formative Speaking Rubric Calibration',
    participantsCount: 20,
    completionRate: 72,
    category: 'Assessment',
  },
  {
    id: 'td-3',
    title: 'English Medium Instruction (EMI) Best Practices',
    participantsCount: 16,
    completionRate: 64,
    category: 'Faculty Training',
  },
];

