export type LearnersTab =
  | 'learner-list'
  | 'progress-overview'
  | 'engagement'
  | 'completion'
  | 'at-risk';

export type LearnerStatus = 'Active' | 'At Risk' | 'Inactive';

export interface LearnerStatItem {
  id: string;
  label: string;
  value: string;
  change: string;
  isPositive: boolean;
  trend?: 'up' | 'down' | 'neutral';
  type: 'total' | 'active' | 'new' | 'at-risk';
}

export interface LearnerItem {
  id: string;
  name: string;
  email: string;
  studentId: string;
  avatar?: string;
  institutionId?: number;
  institutionName?: string;
  initials: string;
  initialsBg: string;
  program: string;
  classCode: string;
  tutorName?: string;
  progress: number;
  attendance?: number;
  avgScore?: number;
  status: LearnerStatus;
  lastActive: string;
  enrollmentDate: string;
  engagementScore: number;
  hasActivityData?: boolean;
  completedUnits: number;
  totalUnits: number;
}

export interface LearnerSummarySegment {
  label: LearnerStatus;
  count: number;
  percentage: number;
  colorHex: string;
  dotClass: string;
}

export const initialLearnerStats: LearnerStatItem[] = [
  {
    id: 'ls-1',
    label: 'Total Learners',
    value: '428',
    change: '+12% from last month',
    isPositive: true,
    type: 'total',
  },
  {
    id: 'ls-2',
    label: 'Active Learners',
    value: '391',
    change: '+10% from last month',
    isPositive: true,
    type: 'active',
  },
  {
    id: 'ls-3',
    label: 'New Learners',
    value: '37',
    change: '+24% from last month',
    isPositive: true,
    type: 'new',
  },
  {
    id: 'ls-4',
    label: 'At Risk Learners',
    value: '28',
    change: '+5% from last month',
    isPositive: false,
    type: 'at-risk',
  },
];

export const initialLearnersList: LearnerItem[] = [
  {
    id: 'lr-1',
    name: 'Alya Santosa',
    email: 'alya.s@elingway.id',
    studentId: 'USH24-001',
    avatar: '/image/avatar-alya.png',
    initials: 'AS',
    initialsBg: 'bg-emerald-100 text-emerald-700',
    program: 'General English',
    classCode: 'GE-A1',
    progress: 78,
    status: 'Active',
    lastActive: '2 hours ago',
    enrollmentDate: '2025-01-15',
    engagementScore: 92,
    completedUnits: 9,
    totalUnits: 12,
  },
  {
    id: 'lr-2',
    name: 'Bima Pratama',
    email: 'bima.p@elingway.id',
    studentId: 'USH24-002',
    avatar: '/image/worker.png',
    initials: 'BP',
    initialsBg: 'bg-blue-100 text-blue-700',
    program: 'TOEFL ITP Preparation',
    classCode: 'TOEFL-B1',
    progress: 62,
    status: 'Active',
    lastActive: '5 hours ago',
    enrollmentDate: '2025-02-01',
    engagementScore: 81,
    completedUnits: 6,
    totalUnits: 10,
  },
  {
    id: 'lr-3',
    name: 'Citra Lestari',
    email: 'citra.l@elingway.id',
    studentId: 'USH24-003',
    avatar: '/image/avatar-rina.png',
    initials: 'CL',
    initialsBg: 'bg-amber-100 text-amber-700',
    program: 'Academic English',
    classCode: 'AE-A2',
    progress: 85,
    status: 'Active',
    lastActive: '1 day ago',
    enrollmentDate: '2025-01-20',
    engagementScore: 94,
    completedUnits: 12,
    totalUnits: 14,
  },
  {
    id: 'lr-4',
    name: 'Dewi Rahayu',
    email: 'dewi.r@elingway.id',
    studentId: 'USH24-004',
    initials: 'DR',
    initialsBg: 'bg-sky-100 text-sky-700',
    program: 'Business English',
    classCode: 'BE-01',
    progress: 70,
    status: 'Active',
    lastActive: '12 hours ago',
    enrollmentDate: '2025-01-22',
    engagementScore: 86,
    completedUnits: 7,
    totalUnits: 10,
  },
  {
    id: 'lr-5',
    name: 'Eko Wijaya',
    email: 'eko.w@elingway.id',
    studentId: 'USH24-005',
    initials: 'EW',
    initialsBg: 'bg-rose-100 text-rose-700',
    program: 'General English',
    classCode: 'GE-B1',
    progress: 45,
    status: 'At Risk',
    lastActive: '3 days ago',
    enrollmentDate: '2025-01-18',
    engagementScore: 54,
    completedUnits: 5,
    totalUnits: 12,
  },
  {
    id: 'lr-6',
    name: 'Fani Azzahra',
    email: 'fani.a@elingway.id',
    studentId: 'USH24-006',
    avatar: '/image/girl.png',
    initials: 'FA',
    initialsBg: 'bg-teal-100 text-teal-700',
    program: 'Digital English Village',
    classCode: 'DEV-01',
    progress: 90,
    status: 'Active',
    lastActive: '4 hours ago',
    enrollmentDate: '2025-02-05',
    engagementScore: 96,
    completedUnits: 11,
    totalUnits: 12,
  },
  {
    id: 'lr-7',
    name: 'Galang Tirtana',
    email: 'galang.t@elingway.id',
    studentId: 'USH24-007',
    initials: 'GT',
    initialsBg: 'bg-cyan-100 text-cyan-700',
    program: 'English for Teachers',
    classCode: 'EFT-01',
    progress: 58,
    status: 'Active',
    lastActive: '1 day ago',
    enrollmentDate: '2025-02-10',
    engagementScore: 76,
    completedUnits: 5,
    totalUnits: 8,
  },
  {
    id: 'lr-8',
    name: 'Hana Putri',
    email: 'hana.p@elingway.id',
    studentId: 'USH24-008',
    avatar: '/image/sec1-maskot.png',
    initials: 'HP',
    initialsBg: 'bg-indigo-100 text-indigo-700',
    program: 'Academic English',
    classCode: 'AE-B1',
    progress: 88,
    status: 'Active',
    lastActive: '6 hours ago',
    enrollmentDate: '2025-01-25',
    engagementScore: 91,
    completedUnits: 12,
    totalUnits: 14,
  },
  {
    id: 'lr-9',
    name: 'Irvan Maulana',
    email: 'irvan.m@elingway.id',
    studentId: 'USH24-009',
    initials: 'IM',
    initialsBg: 'bg-amber-100 text-amber-800',
    program: 'TOEFL ITP Preparation',
    classCode: 'TOEFL-A2',
    progress: 32,
    status: 'At Risk',
    lastActive: '5 days ago',
    enrollmentDate: '2025-02-08',
    engagementScore: 42,
    completedUnits: 3,
    totalUnits: 10,
  },
  {
    id: 'lr-10',
    name: 'Jasmine Nabila',
    email: 'jasmine.n@elingway.id',
    studentId: 'USH24-010',
    initials: 'JN',
    initialsBg: 'bg-purple-100 text-purple-700',
    program: 'General English',
    classCode: 'GE-A1',
    progress: 76,
    status: 'Active',
    lastActive: '2 hours ago',
    enrollmentDate: '2025-01-16',
    engagementScore: 88,
    completedUnits: 9,
    totalUnits: 12,
  },
];

export const initialSummarySegments: LearnerSummarySegment[] = [
  {
    label: 'Active',
    count: 391,
    percentage: 91,
    colorHex: '#10B981',
    dotClass: 'bg-emerald-500',
  },
  {
    label: 'At Risk',
    count: 28,
    percentage: 7,
    colorHex: '#F43F5E',
    dotClass: 'bg-rose-500',
  },
  {
    label: 'Inactive',
    count: 9,
    percentage: 2,
    colorHex: '#CBD5E1',
    dotClass: 'bg-slate-300',
  },
];

