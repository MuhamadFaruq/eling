import type { Tone } from '../views/ui/tones';

/* ============================================================================
 * 1. DASHBOARD (Page 31)
 * ========================================================================== */

export interface SystemActivityRow {
  id: string;
  dateTime: string;
  user: string;
  action: 'Updated' | 'Created' | 'Backup' | 'Security';
  actionTone: Tone;
  module: string;
  details: string;
  ipAddress: string;
  iconType: 'settings' | 'user' | 'database' | 'book' | 'shield';
}

export interface StorageSegment {
  label: string;
  sizeText: string;
  percent: number;
  tone: Tone;
}

export interface SecurityAlertItem {
  id: string;
  title: string;
  timestamp: string;
  tone: 'amber' | 'red' | 'blue';
}

export const dashboardUserDistribution = [
  { label: 'Learners', value: 68, tone: 'blue' as Tone, primaryText: '68%', secondaryText: '(968)' },
  { label: 'Tutors', value: 12, tone: 'purple' as Tone, primaryText: '12%', secondaryText: '(171)' },
  { label: 'Program Managers', value: 8, tone: 'green' as Tone, primaryText: '8%', secondaryText: '(114)' },
  { label: 'Institution Admins', value: 5, tone: 'amber' as Tone, primaryText: '5%', secondaryText: '(71)' },
  { label: 'System Admins', value: 2, tone: 'red' as Tone, primaryText: '2%', secondaryText: '(29)' },
  { label: 'Other Staff', value: 5, tone: 'slate' as Tone, primaryText: '5%', secondaryText: '(75)' },
];

export const dashboardPlatformActivity = {
  dau: [110, 130, 195, 175, 185, 198, 255, 228, 210, 320, 225, 205, 218, 255, 290, 355, 280],
  newRegs: [38, 45, 62, 52, 65, 42, 62, 70, 68, 68, 52, 60, 48, 82, 75, 92, 78],
  xLabels: [
    { index: 1, label: 'Mar 1' },
    { index: 4, label: 'Mar 8' },
    { index: 9, label: 'Mar 15' },
    { index: 12, label: 'Mar 22' },
    { index: 15, label: 'Mar 29' },
  ],
};

export const dashboardRecentActivities: SystemActivityRow[] = [
  {
    id: 'act-1',
    dateTime: 'Mar 15, 2025 14:22',
    user: 'Karin Sari Saputra',
    action: 'Updated',
    actionTone: 'blue',
    module: 'System Settings',
    details: 'Updated email configuration',
    ipAddress: '103.12.45.67',
    iconType: 'settings',
  },
  {
    id: 'act-2',
    dateTime: 'Mar 15, 2025 13:10',
    user: 'Admin USH',
    action: 'Created',
    actionTone: 'green',
    module: 'User Management',
    details: 'New tutor account created',
    ipAddress: '103.12.45.87',
    iconType: 'user',
  },
  {
    id: 'act-3',
    dateTime: 'Mar 15, 2025 11:05',
    user: 'System',
    action: 'Backup',
    actionTone: 'purple',
    module: 'System',
    details: 'Database backup completed',
    ipAddress: '-',
    iconType: 'database',
  },
  {
    id: 'act-4',
    dateTime: 'Mar 15, 2025 09:30',
    user: 'Program Manager',
    action: 'Updated',
    actionTone: 'blue',
    module: 'Program Catalogue',
    details: 'Updated course content',
    ipAddress: '103.12.45.89',
    iconType: 'book',
  },
  {
    id: 'act-5',
    dateTime: 'Mar 14, 2025 22:15',
    user: 'System',
    action: 'Security',
    actionTone: 'red',
    module: 'Authentication',
    details: 'Blocked login attempt',
    ipAddress: '185.203.12.4',
    iconType: 'shield',
  },
];

export const dashboardStorageSegments: StorageSegment[] = [
  { label: 'Learning Materials', sizeText: '2.4 GB (41%)', percent: 41, tone: 'blue' },
  { label: 'Assessment Files', sizeText: '1.2 GB (21%)', percent: 21, tone: 'purple' },
  { label: 'Feedback & Reports', sizeText: '0.8 GB (14%)', percent: 14, tone: 'amber' },
  { label: 'Other Files', sizeText: '1.4 GB (24%)', percent: 24, tone: 'slate' },
];

export const dashboardSystemServices = [
  'Application Server',
  'Database',
  'File Storage',
  'Email Service',
  'Backup Service',
  'External Integrations',
];

export const dashboardIntegrations = [
  { name: 'Email Service', status: 'Connected', icon: 'mail' as const },
  { name: 'Zoom Integration', status: 'Connected', icon: 'video' as const },
  { name: 'Google Drive', status: 'Connected', icon: 'cloud' as const },
  { name: 'TOEFL ITP API', status: 'Connected', icon: 'globe' as const },
];

export const dashboardSecurityAlerts: SecurityAlertItem[] = [
  {
    id: 'sa-1',
    title: '3 failed login attempts detected',
    timestamp: 'Mar 15, 2025 12:14',
    tone: 'amber',
  },
  {
    id: 'sa-2',
    title: 'Unusual access from new IP address',
    timestamp: 'Mar 14, 2025 22:30',
    tone: 'red',
  },
  {
    id: 'sa-3',
    title: 'SSL certificate expires in 14 days',
    timestamp: 'Mar 14, 2025 09:15',
    tone: 'blue',
  },
];

/* ============================================================================
 * 2. INSTITUTIONS (Page 32)
 * ========================================================================== */

export type InstitutionType = 'Higher Education' | 'Secondary School' | 'Language Center';
export type InstitutionStatus = 'Active' | 'Pending' | 'Inactive';

export interface InstitutionRecord {
  id: string;
  name: string;
  shortName?: string;
  logo: string;
  largeLogo?: string;
  type: InstitutionType;
  typeTone: Tone;
  fullTypeLabel: string;
  location: string;
  fullLocation: string;
  website: string;
  address: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  enrollments: number;
  activePrograms: number;
  activeUsers: number;
  totalClasses: number;
  status: InstitutionStatus;
  description: string;
}

export const initialInstitutionRecords: InstitutionRecord[] = [
  {
    id: 'inst-1',
    name: 'Universitas Sugeng Hartono',
    shortName: '(USH)',
    logo: '/image/superadmin/inst-ush.png',
    largeLogo: '/image/superadmin/inst-ush-lg.png',
    type: 'Higher Education',
    typeTone: 'blue',
    fullTypeLabel: 'Higher Education Institution',
    location: 'Solo, Jawa Tengah',
    fullLocation: 'Solo, Jawa Tengah, Indonesia',
    website: 'https://ush.ac.id',
    address: 'Jl. Pendidikan No. 1, Solo, Jawa Tengah, Indonesia',
    contactName: 'Dr. Budi Santoso',
    contactEmail: 'budi@ush.ac.id',
    contactPhone: '+62 271 123 4567',
    enrollments: 624,
    activePrograms: 8,
    activeUsers: 86,
    totalClasses: 15,
    status: 'Active',
    description:
      'Universitas Sugeng Hartono (USH) is a higher education institution committed to excellence in education, research, and community development.',
  },
  {
    id: 'inst-2',
    name: 'SMAK Pelita Nusantara Kasih',
    shortName: '(SMAK PNK)',
    logo: '/image/superadmin/inst-smak-pnk.png',
    type: 'Secondary School',
    typeTone: 'green',
    fullTypeLabel: 'Secondary Education Institution',
    location: 'Cirebon, Jawa Barat',
    fullLocation: 'Cirebon, Jawa Barat, Indonesia',
    website: 'https://pnk.sch.id',
    address: 'Jl. Perjuangan No. 24, Cirebon, Jawa Barat, Indonesia',
    contactName: 'Ibu Maria Lestari',
    contactEmail: 'maria@pnk.sch.id',
    contactPhone: '+62 231 456 7890',
    enrollments: 186,
    activePrograms: 5,
    activeUsers: 42,
    totalClasses: 8,
    status: 'Active',
    description:
      'SMAK Pelita Nusantara Kasih provides holistic secondary education with strong bilingual and international readiness programs.',
  },
  {
    id: 'inst-3',
    name: 'Institut Teknologi Mandiri',
    shortName: '(ITM)',
    logo: '/image/superadmin/inst-itm.png',
    type: 'Higher Education',
    typeTone: 'blue',
    fullTypeLabel: 'Higher Education Institution',
    location: 'Bandung, Jawa Barat',
    fullLocation: 'Bandung, Jawa Barat, Indonesia',
    website: 'https://itm.ac.id',
    address: 'Jl. Ganesha Raya No. 12, Bandung, Jawa Barat, Indonesia',
    contactName: 'Dr. Arif Nugroho',
    contactEmail: 'arif@itm.ac.id',
    contactPhone: '+62 22 765 4321',
    enrollments: 312,
    activePrograms: 6,
    activeUsers: 58,
    totalClasses: 11,
    status: 'Active',
    description:
      'Institut Teknologi Mandiri focuses on engineering, technology, and global academic communication skills.',
  },
  {
    id: 'inst-4',
    name: 'Universitas Cakrawala',
    logo: '/image/superadmin/inst-cakrawala.png',
    type: 'Higher Education',
    typeTone: 'blue',
    fullTypeLabel: 'Higher Education Institution',
    location: 'Jakarta',
    fullLocation: 'Jakarta, Indonesia',
    website: 'https://cakrawala.ac.id',
    address: 'Jl. Sudirman Kav. 45, Jakarta Selatan, Indonesia',
    contactName: 'Dr. Ratna Dewi',
    contactEmail: 'ratna@cakrawala.ac.id',
    contactPhone: '+62 21 555 0192',
    enrollments: 128,
    activePrograms: 4,
    activeUsers: 29,
    totalClasses: 6,
    status: 'Pending',
    description:
      'Universitas Cakrawala is a modern urban university preparing graduates for international workplaces.',
  },
  {
    id: 'inst-5',
    name: 'Global Language Center',
    logo: '/image/superadmin/inst-glc.png',
    type: 'Language Center',
    typeTone: 'purple',
    fullTypeLabel: 'Language Training Center',
    location: 'Yogyakarta',
    fullLocation: 'Yogyakarta, Indonesia',
    website: 'https://glc.id',
    address: 'Jl. Kaliurang Km 5.5, Yogyakarta, Indonesia',
    contactName: 'Mr. Daniel Lee',
    contactEmail: 'daniel@glc.id',
    contactPhone: '+62 274 889 102',
    enrollments: 98,
    activePrograms: 7,
    activeUsers: 34,
    totalClasses: 9,
    status: 'Active',
    description:
      'Global Language Center delivers intensive English, test preparation, and corporate language training.',
  },
  {
    id: 'inst-6',
    name: 'STKIP Nusantara',
    logo: '/image/superadmin/inst-stkip.png',
    type: 'Higher Education',
    typeTone: 'blue',
    fullTypeLabel: 'Higher Education Institution',
    location: 'Malang, Jawa Timur',
    fullLocation: 'Malang, Jawa Timur, Indonesia',
    website: 'https://stkipnus.ac.id',
    address: 'Jl. Veteran No. 8, Malang, Jawa Timur, Indonesia',
    contactName: 'Dr. Agus Pratama',
    contactEmail: 'agus@stkipnus.ac.id',
    contactPhone: '+62 341 512 900',
    enrollments: 210,
    activePrograms: 5,
    activeUsers: 48,
    totalClasses: 10,
    status: 'Active',
    description:
      'STKIP Nusantara specializes in teacher education and modern pedagogical competence.',
  },
  {
    id: 'inst-7',
    name: 'SMA Bina Bangsa',
    logo: '/image/superadmin/inst-sma-bina-bangsa.png',
    type: 'Secondary School',
    typeTone: 'green',
    fullTypeLabel: 'Secondary Education Institution',
    location: 'Bekasi, Jawa Barat',
    fullLocation: 'Bekasi, Jawa Barat, Indonesia',
    website: 'https://binabangsa.sch.id',
    address: 'Jl. Ahmad Yani No. 18, Bekasi, Jawa Barat, Indonesia',
    contactName: 'Ibu Yuniarti',
    contactEmail: 'yuni@binabangsa.sch.id',
    contactPhone: '+62 21 884 3210',
    enrollments: 95,
    activePrograms: 3,
    activeUsers: 19,
    totalClasses: 4,
    status: 'Inactive',
    description:
      'SMA Bina Bangsa integrates communicative English literacy into its senior high school curriculum.',
  },
  {
    id: 'inst-8',
    name: 'Politeknik Harapan Jaya',
    logo: '/image/superadmin/inst-polihar.png',
    type: 'Higher Education',
    typeTone: 'blue',
    fullTypeLabel: 'Higher Education Institution',
    location: 'Semarang, Jawa Tengah',
    fullLocation: 'Semarang, Jawa Tengah, Indonesia',
    website: 'https://phj.ac.id',
    address: 'Jl. Pemuda No. 110, Semarang, Jawa Tengah, Indonesia',
    contactName: 'Mr. Indra Kurniawan',
    contactEmail: 'indra@phj.ac.id',
    contactPhone: '+62 24 351 7788',
    enrollments: 176,
    activePrograms: 4,
    activeUsers: 39,
    totalClasses: 7,
    status: 'Active',
    description:
      'Politeknik Harapan Jaya prepares vocational graduates with strong workplace English proficiency.',
  },
];

/* ============================================================================
 * 3. USER MANAGEMENT (Page 33)
 * ========================================================================== */

export type ManagedUserRole =
  | 'Learner'
  | 'Tutor'
  | 'Program Manager'
  | 'Institution Admin'
  | 'System Admin';

export interface ManagedUserRecord {
  id: string;
  code: string;
  name: string;
  avatar?: string;
  largeAvatar?: string;
  email: string;
  phone: string;
  dob: string;
  gender: string;
  institutionName: string;
  institutionSubName?: string;
  institutionTypeLabel: string;
  institutionLogo: string;
  role: ManagedUserRole;
  roleTone: Tone;
  programEnrollment: string;
  batchInfo: string;
  status: 'Active' | 'Inactive';
  lastActiveDate: string;
  lastActiveTime: string;
  accountCreated: string;
  twoFactorEnabled: boolean;
}

export const initialManagedUsers: ManagedUserRecord[] = [
  {
    id: 'u-1',
    code: 'USH-STD-001',
    name: 'Andi Pratama',
    avatar: '/image/superadmin/user-andi.png',
    largeAvatar: '/image/superadmin/user-andi-lg.png',
    email: 'andi.pratama@ush.ac.id',
    phone: '+62 812 3456 7890',
    dob: 'May 12, 2003',
    gender: 'Male',
    institutionName: 'Universitas Sugeng',
    institutionSubName: 'Hartono (USH)',
    institutionTypeLabel: 'Higher Education Institution',
    institutionLogo: '/image/superadmin/inst-ush.png',
    role: 'Learner',
    roleTone: 'blue',
    programEnrollment: 'English for Academic Purposes (EAP)',
    batchInfo: 'Batch 2025 - Semester 2',
    status: 'Active',
    lastActiveDate: 'Mar 15, 2025',
    lastActiveTime: '14:20',
    accountCreated: 'Jan 20, 2025 10:15',
    twoFactorEnabled: false,
  },
  {
    id: 'u-2',
    code: 'USH-TUT-012',
    name: 'Siti Rahmawati',
    avatar: '/image/superadmin/user-siti.png',
    email: 'siti.rahmawati@ush.ac.id',
    phone: '+62 813 2211 9087',
    dob: 'August 24, 1994',
    gender: 'Female',
    institutionName: 'Universitas Sugeng',
    institutionSubName: 'Hartono (USH)',
    institutionTypeLabel: 'Higher Education Institution',
    institutionLogo: '/image/superadmin/inst-ush.png',
    role: 'Tutor',
    roleTone: 'purple',
    programEnrollment: 'General English & Academic Writing',
    batchInfo: 'Faculty Cohort 2025',
    status: 'Active',
    lastActiveDate: 'Mar 15, 2025',
    lastActiveTime: '13:05',
    accountCreated: 'Nov 04, 2024 09:00',
    twoFactorEnabled: true,
  },
  {
    id: 'u-3',
    code: 'USH-PM-003',
    name: 'Budi Santoso',
    avatar: '/image/superadmin/user-budi.png',
    email: 'budi@ush.ac.id',
    phone: '+62 271 123 4567',
    dob: 'March 03, 1982',
    gender: 'Male',
    institutionName: 'Universitas Sugeng',
    institutionSubName: 'Hartono (USH)',
    institutionTypeLabel: 'Higher Education Institution',
    institutionLogo: '/image/superadmin/inst-ush.png',
    role: 'Program Manager',
    roleTone: 'green',
    programEnrollment: 'TOEFL ITP Preparation & EAP',
    batchInfo: 'All Active Cohorts',
    status: 'Active',
    lastActiveDate: 'Mar 15, 2025',
    lastActiveTime: '11:42',
    accountCreated: 'Sep 12, 2024 08:30',
    twoFactorEnabled: true,
  },
  {
    id: 'u-4',
    code: 'PNK-STD-045',
    name: 'Maria Lestari',
    avatar: '/image/superadmin/user-maria.png',
    email: 'maria@pnk.sch.id',
    phone: '+62 857 9012 3344',
    dob: 'November 19, 2007',
    gender: 'Female',
    institutionName: 'SMAK Pelita',
    institutionSubName: 'Nusantara Kasih',
    institutionTypeLabel: 'Secondary Education Institution',
    institutionLogo: '/image/superadmin/inst-smak-pnk.png',
    role: 'Learner',
    roleTone: 'blue',
    programEnrollment: 'English for High School',
    batchInfo: 'Grade 11 - Batch A',
    status: 'Active',
    lastActiveDate: 'Mar 15, 2025',
    lastActiveTime: '10:18',
    accountCreated: 'Jan 10, 2025 14:00',
    twoFactorEnabled: false,
  },
  {
    id: 'u-5',
    code: 'GLC-ADM-001',
    name: 'Daniel Lee',
    avatar: '/image/superadmin/user-daniel.png',
    email: 'daniel@glc.id',
    phone: '+62 274 889 102',
    dob: 'July 08, 1988',
    gender: 'Male',
    institutionName: 'Global Language',
    institutionSubName: 'Center',
    institutionTypeLabel: 'Language Training Center',
    institutionLogo: '/image/superadmin/inst-glc.png',
    role: 'Institution Admin',
    roleTone: 'amber',
    programEnrollment: 'All GLC Programs',
    batchInfo: '2025 Partner Access',
    status: 'Active',
    lastActiveDate: 'Mar 15, 2025',
    lastActiveTime: '09:55',
    accountCreated: 'Oct 01, 2024 11:20',
    twoFactorEnabled: true,
  },
  {
    id: 'u-6',
    code: 'ITM-TUT-008',
    name: 'Rina Wijaya',
    avatar: '/image/superadmin/user-rina.png',
    email: 'rina@itm.ac.id',
    phone: '+62 811 2345 6789',
    dob: 'February 14, 1995',
    gender: 'Female',
    institutionName: 'Institut Teknologi',
    institutionSubName: 'Mandiri',
    institutionTypeLabel: 'Higher Education Institution',
    institutionLogo: '/image/superadmin/inst-itm.png',
    role: 'Tutor',
    roleTone: 'purple',
    programEnrollment: 'SNBT English Literacy',
    batchInfo: 'Batch 2025 - Engineering',
    status: 'Inactive',
    lastActiveDate: 'Mar 15, 2025',
    lastActiveTime: '16:12',
    accountCreated: 'Dec 05, 2024 13:10',
    twoFactorEnabled: false,
  },
  {
    id: 'u-7',
    code: 'USH-ADM-002',
    name: 'Agus Rahmat',
    email: 'agus@ush.ac.id',
    phone: '+62 812 9988 7766',
    dob: 'April 29, 1986',
    gender: 'Male',
    institutionName: 'Universitas Sugeng',
    institutionSubName: 'Hartono (USH)',
    institutionTypeLabel: 'Higher Education Institution',
    institutionLogo: '/image/superadmin/inst-ush.png',
    role: 'Institution Admin',
    roleTone: 'amber',
    programEnrollment: 'All USH Programs',
    batchInfo: 'Campus Administrator',
    status: 'Active',
    lastActiveDate: 'Mar 15, 2025',
    lastActiveTime: '08:45',
    accountCreated: 'Sep 15, 2024 09:45',
    twoFactorEnabled: true,
  },
  {
    id: 'u-8',
    code: 'PNK-PM-004',
    name: 'Dewi Anggraini',
    avatar: '/image/superadmin/user-dewi.png',
    email: 'dewi@pnk.sch.id',
    phone: '+62 815 6677 8899',
    dob: 'September 07, 1990',
    gender: 'Female',
    institutionName: 'SMAK Pelita',
    institutionSubName: 'Nusantara Kasih',
    institutionTypeLabel: 'Secondary Education Institution',
    institutionLogo: '/image/superadmin/inst-smak-pnk.png',
    role: 'Program Manager',
    roleTone: 'green',
    programEnrollment: 'Secondary Bilingual Track',
    batchInfo: 'Academic Year 2024/2025',
    status: 'Active',
    lastActiveDate: 'Mar 14, 2025',
    lastActiveTime: '17:30',
    accountCreated: 'Oct 18, 2024 10:00',
    twoFactorEnabled: true,
  },
];

/* ============================================================================
 * 4. PROGRAM CATALOGUE (Page 34)
 * ========================================================================== */

export type ProgramStatus = 'Active' | 'Draft' | 'Archived';

export interface CatalogueProgram {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  type: 'Language Program' | 'Test Preparation' | 'Professional Development' | 'Community Program';
  typeTone: Tone;
  level: 'Beginner - Advanced' | 'Intermediate - Advanced' | 'Beginner - Intermediate';
  levelTone: Tone;
  institutions: number;
  enrolled: number;
  status: ProgramStatus;
  lastUpdatedDate: string;
  lastUpdatedTime: string;
}

export const initialCataloguePrograms: CatalogueProgram[] = [
  {
    id: 'prog-1',
    title: 'General English Program',
    description: 'Comprehensive English learning for academic and professional needs.',
    thumbnail: '/image/superadmin/prog-general-english.png',
    type: 'Language Program',
    typeTone: 'blue',
    level: 'Beginner - Advanced',
    levelTone: 'green',
    institutions: 12,
    enrolled: 1248,
    status: 'Active',
    lastUpdatedDate: 'Mar 15, 2025',
    lastUpdatedTime: '10:42',
  },
  {
    id: 'prog-2',
    title: 'TOEFL ITP Preparation',
    description: 'Structured preparation for TOEFL ITP test with practice tests and feedback.',
    thumbnail: '/image/superadmin/prog-toefl-itp.png',
    type: 'Test Preparation',
    typeTone: 'purple',
    level: 'Intermediate - Advanced',
    levelTone: 'amber',
    institutions: 8,
    enrolled: 632,
    status: 'Active',
    lastUpdatedDate: 'Mar 14, 2025',
    lastUpdatedTime: '16:21',
  },
  {
    id: 'prog-3',
    title: 'TOEFL iBT Home-based',
    description: 'Online preparation for TOEFL iBT with real test simulations.',
    thumbnail: '/image/superadmin/prog-toefl-ibt.png',
    type: 'Test Preparation',
    typeTone: 'purple',
    level: 'Intermediate - Advanced',
    levelTone: 'amber',
    institutions: 6,
    enrolled: 421,
    status: 'Active',
    lastUpdatedDate: 'Mar 12, 2025',
    lastUpdatedTime: '09:15',
  },
  {
    id: 'prog-4',
    title: 'SNBT English Literacy',
    description: 'English literacy preparation for Indonesian university entrance test.',
    thumbnail: '/image/superadmin/prog-snbt.png',
    type: 'Test Preparation',
    typeTone: 'purple',
    level: 'Beginner - Intermediate',
    levelTone: 'blue',
    institutions: 10,
    enrolled: 586,
    status: 'Active',
    lastUpdatedDate: 'Mar 10, 2025',
    lastUpdatedTime: '14:30',
  },
  {
    id: 'prog-5',
    title: 'Academic English for Lecturers',
    description: 'English for academic purposes and EMI readiness.',
    thumbnail: '/image/superadmin/prog-academic-lecturers.png',
    type: 'Professional Development',
    typeTone: 'red',
    level: 'Intermediate - Advanced',
    levelTone: 'amber',
    institutions: 4,
    enrolled: 210,
    status: 'Active',
    lastUpdatedDate: 'Mar 8, 2025',
    lastUpdatedTime: '11:12',
  },
  {
    id: 'prog-6',
    title: 'English for High School',
    description: 'Communicative English program for senior high school students.',
    thumbnail: '/image/superadmin/prog-high-school.png',
    type: 'Language Program',
    typeTone: 'blue',
    level: 'Beginner - Intermediate',
    levelTone: 'green',
    institutions: 7,
    enrolled: 398,
    status: 'Draft',
    lastUpdatedDate: 'Mar 8, 2025',
    lastUpdatedTime: '09:45',
  },
  {
    id: 'prog-7',
    title: 'English & Mandarin Program',
    description: 'Integrated English and Mandarin language learning.',
    thumbnail: '/image/superadmin/prog-english-mandarin.png',
    type: 'Language Program',
    typeTone: 'blue',
    level: 'Beginner - Advanced',
    levelTone: 'green',
    institutions: 3,
    enrolled: 167,
    status: 'Active',
    lastUpdatedDate: 'Mar 1, 2025',
    lastUpdatedTime: '13:20',
  },
  {
    id: 'prog-8',
    title: 'Digital English Village',
    description: 'Community-based English learning with local cultural context.',
    thumbnail: '/image/superadmin/prog-digital-village.png',
    type: 'Community Program',
    typeTone: 'teal',
    level: 'Beginner - Intermediate',
    levelTone: 'green',
    institutions: 2,
    enrolled: 95,
    status: 'Active',
    lastUpdatedDate: 'Feb 28, 2025',
    lastUpdatedTime: '16:10',
  },
];

export const programCategories = [
  { label: 'Language Program', count: 18, tone: 'blue' as Tone },
  { label: 'Test Preparation', count: 9, tone: 'purple' as Tone },
  { label: 'Professional Development', count: 6, tone: 'red' as Tone },
  { label: 'School Program', count: 5, tone: 'green' as Tone },
  { label: 'Community Program', count: 4, tone: 'teal' as Tone },
  { label: 'Other', count: 6, tone: 'slate' as Tone },
];

/* ============================================================================
 * 5. CONTENT MANAGEMENT (Page 35)
 * ========================================================================== */

export type ContentItemType =
  | 'Video'
  | 'PDF'
  | 'Interactive'
  | 'Audio'
  | 'Quiz'
  | 'Template'
  | 'Reading'
  | 'Resource';

export interface ContentRecord {
  id: string;
  title: string;
  description: string;
  thumbnail?: string;
  type: ContentItemType;
  typeTone: Tone;
  tabGroup: 'Learning Materials' | 'Multimedia' | 'Assessments' | 'Supporting Resources' | 'Templates';
  program: string;
  lastUpdatedDate: string;
  lastUpdatedAuthor: string;
  status: 'Published' | 'Pending Approval' | 'Draft' | 'Archived';
  views: number;
  level: string;
  duration: string;
  fileSize: string;
}

export const initialContentRecords: ContentRecord[] = [
  {
    id: 'cnt-1',
    title: 'Unit 1: Getting to Know Each Other',
    description: 'Introduction, greetings, and self-introduction in academic context.',
    thumbnail: '/image/superadmin/content-unit1.png',
    type: 'Video',
    typeTone: 'blue',
    tabGroup: 'Multimedia',
    program: 'General English Program',
    lastUpdatedDate: 'Mar 15, 2025',
    lastUpdatedAuthor: 'by R. Wijaya',
    status: 'Published',
    views: 1245,
    level: 'Beginner',
    duration: '15 minutes',
    fileSize: '120 MB',
  },
  {
    id: 'cnt-2',
    title: 'Academic Writing Guide',
    description: 'Structure and language for academic paragraphs.',
    thumbnail: '/image/superadmin/content-writing-guide.png',
    type: 'PDF',
    typeTone: 'red',
    tabGroup: 'Learning Materials',
    program: 'Academic English for Lecturers',
    lastUpdatedDate: 'Mar 14, 2025',
    lastUpdatedAuthor: 'by D. Lee',
    status: 'Published',
    views: 2340,
    level: 'Intermediate',
    duration: '25 pages',
    fileSize: '8.4 MB',
  },
  {
    id: 'cnt-3',
    title: 'Vocabulary Practice: Education',
    description: 'Interactive exercises with instant feedback.',
    thumbnail: '/image/superadmin/content-vocab-practice.png',
    type: 'Interactive',
    typeTone: 'purple',
    tabGroup: 'Learning Materials',
    program: 'SNBT English Literacy',
    lastUpdatedDate: 'Mar 12, 2025',
    lastUpdatedAuthor: 'by A. Pratama',
    status: 'Published',
    views: 980,
    level: 'Intermediate',
    duration: '20 minutes',
    fileSize: '14 MB',
  },
  {
    id: 'cnt-4',
    title: 'Listening Practice: Campus Life',
    description: 'Real conversation in university settings.',
    type: 'Audio',
    typeTone: 'green',
    tabGroup: 'Multimedia',
    program: 'General English Program',
    lastUpdatedDate: 'Mar 10, 2025',
    lastUpdatedAuthor: 'by M. Sari',
    status: 'Published',
    views: 1120,
    level: 'Beginner',
    duration: '12 minutes',
    fileSize: '18 MB',
  },
  {
    id: 'cnt-5',
    title: 'Quiz 1: Grammar Review',
    description: 'Multiple choice questions with auto-scoring.',
    type: 'Quiz',
    typeTone: 'amber',
    tabGroup: 'Assessments',
    program: 'TOEFL ITP Preparation',
    lastUpdatedDate: 'Mar 8, 2025',
    lastUpdatedAuthor: 'by B. Santoso',
    status: 'Published',
    views: 3560,
    level: 'Intermediate',
    duration: '30 minutes',
    fileSize: '2.1 MB',
  },
  {
    id: 'cnt-6',
    title: 'Lesson Plan Template',
    description: 'Template for creating lesson plans for tutors.',
    type: 'Template',
    typeTone: 'blue',
    tabGroup: 'Templates',
    program: 'Teacher Training Program',
    lastUpdatedDate: 'Mar 6, 2025',
    lastUpdatedAuthor: 'by Admin',
    status: 'Published',
    views: 812,
    level: 'All Levels',
    duration: '10 pages',
    fileSize: '1.6 MB',
  },
  {
    id: 'cnt-7',
    title: 'Cultural Note: Indonesian Academic Culture',
    description: 'Reading material with cultural insights.',
    thumbnail: '/image/superadmin/content-cultural-note.png',
    type: 'Reading',
    typeTone: 'purple',
    tabGroup: 'Learning Materials',
    program: 'Intercultural Communication',
    lastUpdatedDate: 'Mar 3, 2025',
    lastUpdatedAuthor: 'by I. Lestari',
    status: 'Draft',
    views: 320,
    level: 'Intermediate',
    duration: '15 minutes',
    fileSize: '4.5 MB',
  },
  {
    id: 'cnt-8',
    title: 'Supplementary Materials (Week 1–4)',
    description: 'Additional resources for self-study.',
    type: 'Resource',
    typeTone: 'green',
    tabGroup: 'Supporting Resources',
    program: 'English & Mandarin Program',
    lastUpdatedDate: 'Feb 28, 2025',
    lastUpdatedAuthor: 'by Admin',
    status: 'Published',
    views: 640,
    level: 'Beginner',
    duration: 'Self-paced',
    fileSize: '42 MB',
  },
];

export const contentCategories = [
  { label: 'Listening', count: 324, tone: 'green' as Tone },
  { label: 'Speaking', count: 286, tone: 'red' as Tone },
  { label: 'Reading', count: 312, tone: 'blue' as Tone },
  { label: 'Writing', count: 278, tone: 'purple' as Tone },
  { label: 'Grammar', count: 254, tone: 'indigo' as Tone },
  { label: 'Vocabulary', count: 198, tone: 'blue' as Tone },
  { label: 'Culture', count: 96, tone: 'slate' as Tone },
  { label: 'Other', count: 94, tone: 'slate' as Tone },
];

/* ============================================================================
 * 6. ASSESSMENT LIBRARY (Page 36)
 * ========================================================================== */

export type AssessmentType = 'Test Package' | 'Question Bank' | 'Quiz' | 'Rubric';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface AssessmentRecord {
  id: string;
  title: string;
  description: string;
  type: AssessmentType;
  typeTone: Tone;
  skills: { label: string; tone: Tone }[];
  program: string;
  itemsCount: number | null;
  difficulty: DifficultyLevel | null;
  difficultyTone?: Tone;
  status: 'Published' | 'Pending Approval' | 'Draft' | 'Archived';
  lastUpdatedDate: string;
  lastUpdatedAuthor: string;
}

export const initialAssessmentRecords: AssessmentRecord[] = [
  {
    id: 'as-1',
    title: 'TOEFL ITP Practice Set 1',
    description: 'Full-length TOEFL ITP practice test.',
    type: 'Test Package',
    typeTone: 'purple',
    skills: [
      { label: 'Reading', tone: 'blue' },
      { label: 'Listening', tone: 'green' },
    ],
    program: 'TOEFL ITP Preparation',
    itemsCount: 100,
    difficulty: 'Intermediate',
    difficultyTone: 'amber',
    status: 'Published',
    lastUpdatedDate: 'Mar 15, 2025',
    lastUpdatedAuthor: 'by B. Santoso',
  },
  {
    id: 'as-2',
    title: 'TOEFL iBT Listening Bank',
    description: 'Authentic listening questions with transcripts.',
    type: 'Question Bank',
    typeTone: 'blue',
    skills: [{ label: 'Listening', tone: 'blue' }],
    program: 'TOEFL iBT Preparation',
    itemsCount: 250,
    difficulty: 'Intermediate',
    difficultyTone: 'amber',
    status: 'Published',
    lastUpdatedDate: 'Mar 14, 2025',
    lastUpdatedAuthor: 'by R. Wijaya',
  },
  {
    id: 'as-3',
    title: 'Grammar Quiz Set A',
    description: 'Multiple choice and cloze items on essential grammar.',
    type: 'Quiz',
    typeTone: 'amber',
    skills: [{ label: 'Grammar', tone: 'purple' }],
    program: 'General English Program',
    itemsCount: 50,
    difficulty: 'Beginner',
    difficultyTone: 'green',
    status: 'Published',
    lastUpdatedDate: 'Mar 12, 2025',
    lastUpdatedAuthor: 'by D. Lee',
  },
  {
    id: 'as-4',
    title: 'Writing Rubric – Academic Essay',
    description: 'Analytic rubric for academic writing tasks.',
    type: 'Rubric',
    typeTone: 'red',
    skills: [{ label: 'Writing', tone: 'purple' }],
    program: 'Academic English for Lecturers',
    itemsCount: null,
    difficulty: null,
    status: 'Published',
    lastUpdatedDate: 'Mar 10, 2025',
    lastUpdatedAuthor: 'by M. Sari',
  },
  {
    id: 'as-5',
    title: 'Speaking Test Set B',
    description: 'Speaking prompts with rating criteria.',
    type: 'Test Package',
    typeTone: 'purple',
    skills: [{ label: 'Speaking', tone: 'purple' }],
    program: 'General English Program',
    itemsCount: 20,
    difficulty: 'Intermediate',
    difficultyTone: 'amber',
    status: 'Draft',
    lastUpdatedDate: 'Mar 8, 2025',
    lastUpdatedAuthor: 'by A. Pratama',
  },
  {
    id: 'as-6',
    title: 'Vocabulary Bank (Academic)',
    description: 'Academic word lists with contextual items.',
    type: 'Question Bank',
    typeTone: 'blue',
    skills: [{ label: 'Vocabulary', tone: 'teal' }],
    program: 'SNBT English Literacy',
    itemsCount: 300,
    difficulty: 'Advanced',
    difficultyTone: 'red',
    status: 'Published',
    lastUpdatedDate: 'Mar 6, 2025',
    lastUpdatedAuthor: 'by I. Lestari',
  },
  {
    id: 'as-7',
    title: 'Reading Comprehension Set',
    description: 'Passage-based comprehension questions.',
    type: 'Quiz',
    typeTone: 'amber',
    skills: [{ label: 'Reading', tone: 'purple' }],
    program: 'English for High School',
    itemsCount: 60,
    difficulty: 'Intermediate',
    difficultyTone: 'amber',
    status: 'Published',
    lastUpdatedDate: 'Mar 3, 2025',
    lastUpdatedAuthor: 'by Admin',
  },
  {
    id: 'as-8',
    title: 'Listening Diagnostic Test',
    description: 'Short diagnostic test for placement.',
    type: 'Test Package',
    typeTone: 'purple',
    skills: [{ label: 'Listening', tone: 'blue' }],
    program: 'Placement Test',
    itemsCount: 40,
    difficulty: 'Beginner',
    difficultyTone: 'green',
    status: 'Archived',
    lastUpdatedDate: 'Feb 28, 2025',
    lastUpdatedAuthor: 'by Admin',
  },
];

export const assessmentSkillFilters = [
  { label: 'Listening', count: 2184 },
  { label: 'Reading', count: 2342 },
  { label: 'Writing', count: 1856 },
  { label: 'Speaking', count: 1420 },
  { label: 'Grammar', count: 1978 },
  { label: 'Vocabulary', count: 1620 },
  { label: 'Pronunciation', count: 446 },
  { label: 'Integrated Skills', count: 400 },
];

export const sampleAssessmentPreview = {
  skillBadge: 'Reading Comprehension',
  difficultyBadge: 'Intermediate',
  passage:
    'The city council is considering a proposal to expand public transportation in order to reduce traffic congestion and improve air quality. According to the mayor, this initiative will also create new jobs ...',
  question: 'What is the main purpose of the proposal?',
  options: [
    { id: 'A', text: 'A. to increase the number of cars' },
    { id: 'B', text: 'B. to reduce traffic and improve air quality' },
    { id: 'C', text: 'C. to raise public transportation fares' },
    { id: 'D', text: 'D. to eliminate private vehicles' },
  ],
};

/* ============================================================================
 * 7. SYSTEM SETTINGS (Page 37)
 * ========================================================================== */

export interface GeneralSettingsForm {
  platformName: string;
  platformUrl: string;
  platformTagline: string;
  supportEmail: string;
  defaultLanguage: string;
  contactNumber: string;
  defaultTimezone: string;
  address: string;
}

export interface FeatureSettingItem {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
  tone: Tone;
  icon: 'globe' | 'video' | 'forum' | 'sparkles' | 'award' | 'smartphone';
}

export const initialGeneralSettings: GeneralSettingsForm = {
  platformName: 'Elingway',
  platformUrl: 'https://www.elingway.id',
  platformTagline: 'Learning Any Language Differently',
  supportEmail: 'support@elingway.id',
  defaultLanguage: 'English',
  contactNumber: '+62 271 123 4567',
  defaultTimezone: '(GMT+7) Asia/Jakarta',
  address: 'Jl. Pendidikan No. 1, Solo, Jawa Tengah, Indonesia',
};

export const initialFeatureSettings: FeatureSettingItem[] = [
  {
    id: 'feat-multilingual',
    title: 'Multilingual Support',
    description: 'Enable multiple interface languages.',
    enabled: true,
    tone: 'blue',
    icon: 'globe',
  },
  {
    id: 'feat-live-class',
    title: 'Live Class Integration',
    description: 'Enable live class features (E-Talks).',
    enabled: true,
    tone: 'blue',
    icon: 'video',
  },
  {
    id: 'feat-forum',
    title: 'Discussion Forum',
    description: 'Enable forum for learners and tutors.',
    enabled: true,
    tone: 'purple',
    icon: 'forum',
  },
  {
    id: 'feat-ai-feedback',
    title: 'AI-Powered Feedback',
    description: 'Enable AI-generated feedback.',
    enabled: true,
    tone: 'purple',
    icon: 'sparkles',
  },
  {
    id: 'feat-certification',
    title: 'Certification',
    description: 'Enable digital certificates for completed programs.',
    enabled: true,
    tone: 'amber',
    icon: 'award',
  },
  {
    id: 'feat-mobile',
    title: 'Mobile Access',
    description: 'Enable optimized mobile experience.',
    enabled: true,
    tone: 'blue',
    icon: 'smartphone',
  },
];

/* ============================================================================
 * 8. ANALYTICS (Page 38)
 * ========================================================================== */

export const analyticsActivityTrend = {
  totalUsers: [600, 720, 880, 910, 800, 1020, 1140, 1020, 1100, 1250, 1340, 1180, 1260, 1330, 1210, 1310, 1360, 1520, 1710],
  activeLearners: [310, 390, 480, 500, 410, 540, 630, 510, 590, 670, 780, 650, 710, 790, 670, 740, 700, 890, 1100],
  activeTutors: [110, 130, 170, 190, 150, 210, 250, 180, 210, 270, 320, 260, 290, 310, 280, 310, 290, 340, 460],
  xLabels: [
    { index: 0, label: 'Mar 1' },
    { index: 3, label: 'Mar 5' },
    { index: 6, label: 'Mar 10' },
    { index: 9, label: 'Mar 15' },
    { index: 12, label: 'Mar 20' },
    { index: 15, label: 'Mar 25' },
    { index: 18, label: 'Mar 31' },
  ],
};

export const analyticsRoleDistribution = [
  { label: 'Learners', value: 1316, tone: 'blue' as Tone, primaryText: '1,316', secondaryText: '(92.1%)' },
  { label: 'Tutors', value: 48, tone: 'purple' as Tone, primaryText: '48', secondaryText: '(3.4%)' },
  { label: 'Program Managers', value: 32, tone: 'green' as Tone, primaryText: '32', secondaryText: '(2.2%)' },
  { label: 'Institution Admins', value: 20, tone: 'amber' as Tone, primaryText: '20', secondaryText: '(1.4%)' },
  { label: 'System Admins', value: 12, tone: 'red' as Tone, primaryText: '12', secondaryText: '(0.8%)' },
];

export const analyticsTopInstitutions = [
  { rank: 1, name: 'Universitas Sugeng Hartono (USH)', logo: '/image/superadmin/inst-ush.png', users: 482, barPct: 86, tone: 'blue' as Tone },
  { rank: 2, name: 'SMAK Pelita Nusantara Kasih', logo: '/image/superadmin/inst-smak-pnk.png', users: 286, barPct: 58, tone: 'purple' as Tone },
  { rank: 3, name: 'Global Language Center', logo: '/image/superadmin/inst-glc.png', users: 198, barPct: 44, tone: 'green' as Tone },
  { rank: 4, name: 'Institut Teknologi Mandiri', logo: '/image/superadmin/inst-itm.png', users: 152, barPct: 35, tone: 'amber' as Tone },
  { rank: 5, name: 'Cirebon English School', logo: '/image/superadmin/inst-cirebon.png', users: 124, barPct: 28, tone: 'red' as Tone },
];

export const analyticsEnrollmentTrend = {
  values: [310, 440, 580, 540, 440, 530, 620, 640, 550, 610, 760, 680, 630, 540, 670, 650, 610, 700, 680, 790, 900, 970],
  xLabels: [
    { index: 0, label: 'Mar 1' },
    { index: 3, label: 'Mar 5' },
    { index: 7, label: 'Mar 10' },
    { index: 10, label: 'Mar 15' },
    { index: 14, label: 'Mar 20' },
    { index: 17, label: 'Mar 25' },
    { index: 21, label: 'Mar 31' },
  ],
};

export const analyticsContentUsage = [
  { category: 'Video', values: [7200, 4600, 2200] },
  { category: 'PDF', values: [4100, 2300, 1200] },
  { category: 'Interactive', values: [3100, 1700, 800] },
  { category: 'Audio', values: [2000, 1200, 650] },
  { category: 'Quiz', values: [4050, 2100, 1050] },
  { category: 'Reading', values: [2400, 1300, 600] },
  { category: 'Other', values: [1550, 800, 500] },
];

export const analyticsTopContentItems = [
  {
    rank: 1,
    title: 'Unit 1: Getting to Know Each Other',
    thumbnail: '/image/superadmin/content-unit1.png',
    badge: 'Video',
    tone: 'blue' as Tone,
    metric: '5,420 views',
  },
  {
    rank: 2,
    title: 'TOEFL ITP Practice Set 1',
    thumbnail: '/image/superadmin/prog-toefl-itp.png',
    badge: 'Test Package',
    tone: 'purple' as Tone,
    metric: '3,860 attempts',
  },
  {
    rank: 3,
    title: 'Grammar Quiz Set A',
    thumbnail: '/image/superadmin/prog-general-english.png',
    badge: 'Quiz',
    tone: 'amber' as Tone,
    metric: '3,210 attempts',
  },
  {
    rank: 4,
    title: 'Academic Writing Guide',
    thumbnail: '/image/superadmin/content-writing-guide.png',
    badge: 'PDF',
    tone: 'red' as Tone,
    metric: '2,890 views',
  },
  {
    rank: 5,
    title: 'Listening Practice: Campus Life',
    badge: 'Audio',
    tone: 'green' as Tone,
    metric: '2,410 plays',
  },
];

export const analyticsAssessmentPerformance = [
  { label: 'TOEFL ITP\nPreparation', barValue: 74, lineValue: 76 },
  { label: 'TOEFL iBT\nPreparation', barValue: 72, lineValue: 61 },
  { label: 'SNBT English\nLiteracy', barValue: 95, lineValue: 78 },
  { label: 'General English\nProgram', barValue: 78, lineValue: 53 },
  { label: 'Academic English\nfor Lecturers', barValue: 78, lineValue: 60 },
];

export const analyticsPlatformAccess = [
  { label: 'Web (Desktop)', value: 58.3, tone: 'blue' as Tone, primaryText: '58.3%' },
  { label: 'Web (Mobile)', value: 28.6, tone: 'green' as Tone, primaryText: '28.6%' },
  { label: 'Mobile App (iOS)', value: 8.4, tone: 'purple' as Tone, primaryText: '8.4%' },
  { label: 'Mobile App (Android)', value: 4.7, tone: 'amber' as Tone, primaryText: '4.7%' },
];

/* ============================================================================
 * 9. SUPPORT & HELPDESK (Page 39)
 * ========================================================================== */

export type TicketPriority = 'High' | 'Medium' | 'Low';
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export interface SupportTicketRecord {
  id: string;
  ticketCode: string;
  subject: string;
  description: string;
  userName: string;
  userRole: string;
  userInstitution: string;
  category:
    | 'Technical Issue'
    | 'Account Access'
    | 'Certification'
    | 'Content Issue'
    | 'Institution Setup'
    | 'Assessment'
    | 'Feature Request'
    | 'Data Update';
  categoryTone: Tone;
  priority: TicketPriority;
  priorityTone: Tone;
  status: TicketStatus;
  statusTone: Tone;
  createdDate: string;
  createdTime: string;
}

export const initialSupportTickets: SupportTicketRecord[] = [
  {
    id: 'tkt-1',
    ticketCode: '#TKT-0243',
    subject: 'Cannot access E-Talks',
    description: 'I get an error message when joining the E-Talks session.',
    userName: 'Rina Wijaya',
    userRole: 'Learner',
    userInstitution: 'USH',
    category: 'Technical Issue',
    categoryTone: 'blue',
    priority: 'High',
    priorityTone: 'red',
    status: 'Open',
    statusTone: 'red',
    createdDate: 'Mar 15, 2025',
    createdTime: '10:24',
  },
  {
    id: 'tkt-2',
    ticketCode: '#TKT-0242',
    subject: 'Reset my password',
    description: 'I forgot my password and cannot log in to my account.',
    userName: 'Deni Pratama',
    userRole: 'Learner',
    userInstitution: 'SMAK PNK',
    category: 'Account Access',
    categoryTone: 'purple',
    priority: 'Medium',
    priorityTone: 'amber',
    status: 'In Progress',
    statusTone: 'amber',
    createdDate: 'Mar 15, 2025',
    createdTime: '09:18',
  },
  {
    id: 'tkt-3',
    ticketCode: '#TKT-0241',
    subject: 'Certificate not generated',
    description: 'I have completed the course but the certificate is not available.',
    userName: 'Siti Rahma',
    userRole: 'Learner',
    userInstitution: 'Global Language Center',
    category: 'Certification',
    categoryTone: 'green',
    priority: 'Medium',
    priorityTone: 'amber',
    status: 'Resolved',
    statusTone: 'green',
    createdDate: 'Mar 14, 2025',
    createdTime: '16:45',
  },
  {
    id: 'tkt-4',
    ticketCode: '#TKT-0240',
    subject: 'Video not playing',
    description: 'The learning video cannot be played on my mobile device.',
    userName: 'Ahmad Fauzi',
    userRole: 'Learner',
    userInstitution: 'USH',
    category: 'Content Issue',
    categoryTone: 'blue',
    priority: 'High',
    priorityTone: 'red',
    status: 'In Progress',
    statusTone: 'amber',
    createdDate: 'Mar 14, 2025',
    createdTime: '14:12',
  },
  {
    id: 'tkt-5',
    ticketCode: '#TKT-0239',
    subject: 'Add new institution',
    description: 'We would like to register our institution to use Elingway.',
    userName: 'Lestari Ningsih',
    userRole: 'Institution Admin',
    userInstitution: 'SMAK PNK',
    category: 'Institution Setup',
    categoryTone: 'amber',
    priority: 'High',
    priorityTone: 'red',
    status: 'Open',
    statusTone: 'red',
    createdDate: 'Mar 13, 2025',
    createdTime: '11:36',
  },
  {
    id: 'tkt-6',
    ticketCode: '#TKT-0238',
    subject: 'Error in quiz submission',
    description: 'I get an error when submitting the quiz.',
    userName: 'Budi Santoso',
    userRole: 'Learner',
    userInstitution: 'Cirebon English School',
    category: 'Assessment',
    categoryTone: 'purple',
    priority: 'Medium',
    priorityTone: 'amber',
    status: 'Resolved',
    statusTone: 'green',
    createdDate: 'Mar 12, 2025',
    createdTime: '13:05',
  },
  {
    id: 'tkt-7',
    ticketCode: '#TKT-0237',
    subject: 'Request new feature',
    description: 'It would be helpful to have an offline download option.',
    userName: 'Maya Sari',
    userRole: 'Program Manager',
    userInstitution: 'USH',
    category: 'Feature Request',
    categoryTone: 'amber',
    priority: 'Low',
    priorityTone: 'blue',
    status: 'Closed',
    statusTone: 'slate',
    createdDate: 'Mar 12, 2025',
    createdTime: '09:22',
  },
  {
    id: 'tkt-8',
    ticketCode: '#TKT-0236',
    subject: 'Institution data update',
    description: 'We need to update our contact information.',
    userName: 'Fajar Aditya',
    userRole: 'Institution Admin',
    userInstitution: 'Global Language Center',
    category: 'Data Update',
    categoryTone: 'green',
    priority: 'Low',
    priorityTone: 'blue',
    status: 'Resolved',
    statusTone: 'green',
    createdDate: 'Mar 11, 2025',
    createdTime: '15:48',
  },
];

export const supportCategoriesList = [
  { label: 'Technical Issue', count: 68, tone: 'blue' as Tone, icon: 'settings' as const },
  { label: 'Account Access', count: 54, tone: 'purple' as Tone, icon: 'lock' as const },
  { label: 'Content Issue', count: 42, tone: 'blue' as Tone, icon: 'video' as const },
  { label: 'Assessment', count: 28, tone: 'blue' as Tone, icon: 'file' as const },
  { label: 'Certification', count: 18, tone: 'green' as Tone, icon: 'award' as const },
  { label: 'Institution Setup', count: 16, tone: 'amber' as Tone, icon: 'landmark' as const },
  { label: 'Billing & Payment', count: 12, tone: 'amber' as Tone, icon: 'card' as const },
  { label: 'Feature Request', count: 11, tone: 'amber' as Tone, icon: 'bulb' as const },
  { label: 'Other', count: 14, tone: 'slate' as Tone, icon: 'dots' as const },
];

export const knowledgeBaseArticles = [
  {
    id: 'kb-1',
    title: 'Getting Started with Elingway',
    description: 'Learn the basics of using the platform.',
    tone: 'blue' as Tone,
    icon: 'book' as const,
  },
  {
    id: 'kb-2',
    title: 'Managing Your Account',
    description: 'How to update your profile and settings.',
    tone: 'purple' as Tone,
    icon: 'user' as const,
  },
  {
    id: 'kb-3',
    title: 'Using E-Talks and Meet Tutors',
    description: 'Guide to join live sessions.',
    tone: 'green' as Tone,
    icon: 'video' as const,
  },
  {
    id: 'kb-4',
    title: 'Troubleshooting Video Playback',
    description: 'Common solutions for video issues.',
    tone: 'amber' as Tone,
    icon: 'play' as const,
  },
  {
    id: 'kb-5',
    title: 'Certificate and Completion',
    description: 'How to access your digital certificate.',
    tone: 'red' as Tone,
    icon: 'award' as const,
  },
];

/* ============================================================================
 * 10. LOGS & SECURITY (Page 40)
 * ========================================================================== */

export interface SecurityLogRecord {
  id: string;
  date: string;
  time: string;
  user: string;
  role: string;
  action: string;
  actionDanger?: boolean;
  details: string;
  ipAddress: string;
  status: 'Success' | 'Failed';
  iconType: 'login' | 'edit' | 'user-plus' | 'shield-alert' | 'file' | 'institution' | 'database' | 'download';
  iconTone: Tone;
  tabGroup: 'Activity Logs' | 'Login History' | 'Security Events' | 'Access Control' | 'Audit Trail';
}

export const initialSecurityLogs: SecurityLogRecord[] = [
  {
    id: 'log-1',
    date: 'Mar 15, 2025',
    time: '14:32:18',
    user: 'Rina Wijaya',
    role: 'Learner',
    action: 'Login',
    details: 'User logged in successfully via web (Chrome, Windows)',
    ipAddress: '180.245.12.34',
    status: 'Success',
    iconType: 'login',
    iconTone: 'green',
    tabGroup: 'Login History',
  },
  {
    id: 'log-2',
    date: 'Mar 15, 2025',
    time: '13:20:45',
    user: 'Budi Santoso',
    role: 'Tutor',
    action: 'Update Content',
    details: "Edited content: 'Grammar Quiz Set A'",
    ipAddress: '114.79.88.21',
    status: 'Success',
    iconType: 'edit',
    iconTone: 'purple',
    tabGroup: 'Audit Trail',
  },
  {
    id: 'log-3',
    date: 'Mar 15, 2025',
    time: '11:05:12',
    user: 'Admin Elingway',
    role: 'System Admin',
    action: 'Create User',
    details: 'Created new user account: Maya Sari (Learner)',
    ipAddress: '180.245.11.90',
    status: 'Success',
    iconType: 'user-plus',
    iconTone: 'blue',
    tabGroup: 'Access Control',
  },
  {
    id: 'log-4',
    date: 'Mar 15, 2025',
    time: '09:48:33',
    user: 'Unknown',
    role: '-',
    action: 'Failed Login',
    actionDanger: true,
    details: 'Invalid password attempt (3rd attempt)',
    ipAddress: '103.241.67.12',
    status: 'Failed',
    iconType: 'shield-alert',
    iconTone: 'red',
    tabGroup: 'Security Events',
  },
  {
    id: 'log-5',
    date: 'Mar 14, 2025',
    time: '21:14:07',
    user: 'Deni Pratama',
    role: 'Learner',
    action: 'Access Content',
    details: "Viewed material: 'Listening Practice'",
    ipAddress: '36.72.198.45',
    status: 'Success',
    iconType: 'file',
    iconTone: 'green',
    tabGroup: 'Activity Logs',
  },
  {
    id: 'log-6',
    date: 'Mar 14, 2025',
    time: '18:02:11',
    user: 'Siti Rahma',
    role: 'Institution Admin',
    action: 'Update Institution',
    details: 'Updated institution profile: Global Language Center',
    ipAddress: '114.79.88.21',
    status: 'Success',
    iconType: 'institution',
    iconTone: 'amber',
    tabGroup: 'Audit Trail',
  },
  {
    id: 'log-7',
    date: 'Mar 14, 2025',
    time: '16:33:28',
    user: 'System',
    role: '-',
    action: 'Backup',
    details: 'Automatic database backup completed',
    ipAddress: 'System',
    status: 'Success',
    iconType: 'database',
    iconTone: 'blue',
    tabGroup: 'Audit Trail',
  },
  {
    id: 'log-8',
    date: 'Mar 14, 2025',
    time: '14:21:19',
    user: 'Ahmad Fauzi',
    role: 'Learner',
    action: 'Download',
    details: 'Downloaded certificate: TOEFL ITP Practice Set 1',
    ipAddress: '180.245.10.77',
    status: 'Success',
    iconType: 'download',
    iconTone: 'purple',
    tabGroup: 'Activity Logs',
  },
];

export const loginActivityLast7Days = {
  values: [122, 80, 108, 138, 114, 102, 142],
  xLabels: [
    { index: 0, label: 'Mar 9' },
    { index: 1, label: 'Mar 10' },
    { index: 2, label: 'Mar 11' },
    { index: 3, label: 'Mar 12' },
    { index: 4, label: 'Mar 13' },
    { index: 5, label: 'Mar 14' },
    { index: 6, label: 'Mar 15' },
  ],
};

export const recentSecurityEvents = [
  {
    id: 'rse-1',
    title: 'Multiple failed login attempts',
    subtitle: 'IP: 103.241.67.12',
    timestamp: 'Mar 15, 2025 11:05',
    severity: 'High' as const,
    tone: 'red' as Tone,
  },
  {
    id: 'rse-2',
    title: 'Unusual access location',
    subtitle: 'User: Deni Pratama',
    timestamp: 'Mar 14, 2025 19:22',
    severity: 'Medium' as const,
    tone: 'amber' as Tone,
  },
  {
    id: 'rse-3',
    title: 'Suspicious file upload',
    subtitle: 'User: Unknown',
    timestamp: 'Mar 13, 2025 17:18',
    severity: 'High' as const,
    tone: 'red' as Tone,
  },
  {
    id: 'rse-4',
    title: 'New device login',
    subtitle: 'User: Rina Wijaya',
    timestamp: 'Mar 13, 2025 09:14',
    severity: 'Low' as const,
    tone: 'blue' as Tone,
  },
  {
    id: 'rse-5',
    title: 'Permission change',
    subtitle: 'User: Admin Elingway',
    timestamp: 'Mar 12, 2025 15:33',
    severity: 'Medium' as const,
    tone: 'amber' as Tone,
  },
];
