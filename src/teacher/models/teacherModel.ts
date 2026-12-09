export interface TeacherKpi {
  id: string;
  label: string;
  value: string;
  change: string;
  isPositive: boolean;
  iconName: 'calendar' | 'users' | 'checkSquare' | 'clock';
}

export interface TeachingScheduleItem {
  id: string;
  className: string;
  classCode: string;
  program: string;
  topic: string;
  time: string;
  day: string;
  roomPlatform: string;
  meetingLink?: string;
  enrolledStudents: number;
  status: 'Upcoming' | 'Live Now' | 'Completed';
  scheduleDate?: string | null;
  pendingCount?: number;
}

export interface TeacherRubricCriterion {
  key: string;
  label: string;
  maxPoints: number;
  description?: string;
}

export interface TeacherRubricItem {
  id: string;
  title: string;
  skillCategory: string;
  cefrLevel: string;
  criteria: TeacherRubricCriterion[];
  maxScore: number;
  isDefault: boolean;
}

export interface StudentSubmissionItem {
  id: string;
  studentName: string;
  studentAvatar: string;
  studentId: string;
  classCode: string;
  taskTitle: string;
  taskType: 'Writing Essay' | 'Speaking Audio' | 'Grammar Quiz' | 'Final Project';
  submittedAt: string;
  status: 'Pending' | 'Graded' | 'Needs Revision';
  currentScore?: number;
  maxScore: number;
  notes?: string;
  rubricId?: number;
  rubricScores?: Record<string, number>;
  examSectionId?: string;
  fileAttachment?: string;
  fileId?: string;
}

export interface TeacherClassItem {
  id: string;
  classCode: string;
  className: string;
  program: string;
  scheduleDay: string;
  scheduleTime: string;
  mode: 'Online' | 'Hybrid' | 'Offline';
  enrolledCount: number;
  capacity: number;
  averageScore: number;
  syllabusProgress: number;
  activeModules: number;
  meetingLink?: string;
}

export const initialTeacherKpis: TeacherKpi[] = [
  { id: '1', label: 'Active Classes', value: '4 Classes', change: '+1 this semester', isPositive: true, iconName: 'calendar' },
  { id: '2', label: 'Total Assigned Students', value: '86 Students', change: '96% engagement rate', isPositive: true, iconName: 'users' },
  { id: '3', label: 'Pending Grading', value: '12 Tasks', change: '4 urgent today', isPositive: false, iconName: 'checkSquare' },
  { id: '4', label: 'Teaching Hours This Month', value: '38 Hours', change: 'Target: 40 hrs/mo', isPositive: true, iconName: 'clock' },
];

export const initialTeachingSchedule: TeachingScheduleItem[] = [
  {
    id: 'ts-1',
    className: 'TOEFL ITP Intensive A',
    classCode: 'TOEFL-01',
    program: 'TOEFL ITP Preparation',
    topic: 'Structure: Reduced Adjective Clauses & Inversion Drill',
    time: '08:00 - 09:30 WIB',
    day: 'Today (Wednesday)',
    roomPlatform: 'Zoom',
    meetingLink: 'https://zoom.us/j/elingways-toefl-01',
    enrolledStudents: 22,
    status: 'Live Now',
  },
  {
    id: 'ts-2',
    className: 'Academic English Readiness B',
    classCode: 'AER-02',
    program: 'Academic English Readiness',
    topic: 'Synthesizing Multiple Academic Sources in Literature Reviews',
    time: '13:00 - 14:30 WIB',
    day: 'Today (Wednesday)',
    roomPlatform: 'Zoom',
    meetingLink: 'https://zoom.us/j/elingways-aer-02',
    enrolledStudents: 24,
    status: 'Upcoming',
  },
  {
    id: 'ts-3',
    className: 'General English Evening C',
    classCode: 'GE-03',
    program: 'General English (USH)',
    topic: 'Oral Presentation: Pitching Business Innovation',
    time: '19:00 - 20:30 WIB',
    day: 'Tomorrow (Thursday)',
    roomPlatform: 'Zoom',
    meetingLink: 'https://zoom.us/j/elingways-ge-03',
    enrolledStudents: 20,
    status: 'Upcoming',
  },
];

export const initialPendingSubmissions: StudentSubmissionItem[] = [
  {
    id: 'sub-1',
    studentName: 'Rina Wijaya',
    studentAvatar: '/image/avatar-rina.png',
    studentId: 'USH24-001',
    classCode: 'TOEFL-01',
    taskTitle: 'Essay: The Impact of Artificial Intelligence in Higher Education',
    taskType: 'Writing Essay',
    submittedAt: '2 hours ago',
    status: 'Pending',
    maxScore: 100,
    notes: 'Draft 2 with revised thesis statement and improved paragraph coherence.',
  },
  {
    id: 'sub-2',
    studentName: 'Alya Rahmawati',
    studentAvatar: '/image/avatar-alya.png',
    studentId: 'USH24-004',
    classCode: 'TOEFL-01',
    taskTitle: 'Audio Pronunciation: Intonation in Compound & Complex Sentences',
    taskType: 'Speaking Audio',
    submittedAt: '4 hours ago',
    status: 'Pending',
    maxScore: 100,
    notes: '2-minute MP3 recording focused on linking words.',
  },
  {
    id: 'sub-3',
    studentName: 'Budi Santoso',
    studentAvatar: '/image/avatar-student-1.png',
    studentId: 'USH24-012',
    classCode: 'AER-02',
    taskTitle: 'Mid-Term Research Abstract Analysis',
    taskType: 'Writing Essay',
    submittedAt: 'Yesterday, 21:15',
    status: 'Pending',
    maxScore: 100,
  },
  {
    id: 'sub-4',
    studentName: 'Siti Nurhaliza',
    studentAvatar: '/image/avatar-student-2.png',
    studentId: 'USH24-018',
    classCode: 'GE-03',
    taskTitle: 'Form-Focused Grammar Quiz: Subject-Verb Inversion',
    taskType: 'Grammar Quiz',
    submittedAt: 'Yesterday, 18:30',
    status: 'Graded',
    currentScore: 92,
    maxScore: 100,
    notes: 'Excellent work identifying negative adverb inversion patterns.',
  },
];

export const initialTeacherClasses: TeacherClassItem[] = [
  {
    id: 'c-1',
    classCode: 'TOEFL-01',
    className: 'TOEFL ITP Intensive Class A',
    program: 'TOEFL ITP Preparation',
    scheduleDay: 'Mon, Wed',
    scheduleTime: '08:00 - 09:30 WIB',
    mode: 'Online',
    enrolledCount: 22,
    capacity: 25,
    averageScore: 540,
    syllabusProgress: 68,
    activeModules: 6,
  },
  {
    id: 'c-2',
    classCode: 'AER-02',
    className: 'Academic English Readiness Class B',
    program: 'Academic English Readiness',
    scheduleDay: 'Wed, Fri',
    scheduleTime: '13:00 - 14:30 WIB',
    mode: 'Online',
    enrolledCount: 24,
    capacity: 25,
    averageScore: 84,
    syllabusProgress: 52,
    activeModules: 5,
  },
  {
    id: 'c-3',
    classCode: 'GE-03',
    className: 'General English Intermediate C',
    program: 'General English (USH)',
    scheduleDay: 'Tue, Thu',
    scheduleTime: '19:00 - 20:30 WIB',
    mode: 'Hybrid',
    enrolledCount: 20,
    capacity: 20,
    averageScore: 88,
    syllabusProgress: 80,
    activeModules: 8,
  },
  {
    id: 'c-4',
    classCode: 'DEV-04',
    className: 'Digital English Village Speaking Clinic',
    program: 'Digital English Village (DEV)',
    scheduleDay: 'Saturday',
    scheduleTime: '10:00 - 12:00 WIB',
    mode: 'Online',
    enrolledCount: 20,
    capacity: 30,
    averageScore: 90,
    syllabusProgress: 40,
    activeModules: 4,
  },
];
