export type CourseContentTab =
  | 'courses'
  | 'learning-units'
  | 'materials-library'
  | 'question-bank'
  | 'content-templates';

export type CourseStatusFilter = 'All' | 'Published' | 'Pending Approval' | 'Draft' | 'Archived';

export type CourseBadgeColor =
  | 'blue'
  | 'indigo'
  | 'pink'
  | 'amber'
  | 'emerald'
  | 'cyan'
  | 'rose'
  | 'purple';

export interface CourseStatItem {
  id: string;
  label: string;
  value: string;
  subtext: string;
  isPositive?: boolean;
  type: 'courses' | 'units' | 'multimedia' | 'programs' | 'storage';
  progressPercent?: number;
}

export interface AdminCourseItem {
  id: string;
  title: string;
  category: string;
  categoryKey: string;
  categoryColor: CourseBadgeColor;
  program: string;
  description: string;
  unitsCount: number;
  materialsCount: number;
  progress: number;
  status: 'Published' | 'Pending Approval' | 'Draft' | 'Archived';
  thumbnail: string;
  updatedOrder: number;
}

export interface ContentCategoryItem {
  id: string;
  name: string;
  count: number;
  dotColor: string;
}

export interface RecentUploadItem {
  id: string;
  fileName: string;
  size: string;
  timeAgo: string;
  fileType: 'video' | 'pdf' | 'excel';
}

export interface LearningUnitItem {
  id: string;
  title: string;
  course: string;
  duration: string;
  materialsCount: number;
  status: 'Published' | 'Draft';
}

export interface MaterialLibraryItem {
  id: string;
  title: string;
  type: 'Video' | 'PDF' | 'Audio' | 'Presentation' | 'Spreadsheet';
  category: string;
  size: string;
  uploadedAt: string;
}

export interface QuestionBankItem {
  id: string;
  question: string;
  skill: 'Listening' | 'Reading' | 'Grammar' | 'Vocabulary' | 'Writing';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  program: string;
}

export interface ContentTemplateItem {
  id: string;
  title: string;
  description: string;
  unitsPreset: number;
  category: string;
}

export const initialCourseStats: CourseStatItem[] = [
  {
    id: 'st-courses',
    label: 'Total Courses',
    value: '24',
    subtext: '+3 from last month',
    isPositive: true,
    type: 'courses',
  },
  {
    id: 'st-units',
    label: 'Total Learning Units',
    value: '186',
    subtext: '+12 from last month',
    isPositive: true,
    type: 'units',
  },
  {
    id: 'st-multimedia',
    label: 'Multimedia Resources',
    value: '542',
    subtext: '+8 from last month',
    isPositive: true,
    type: 'multimedia',
  },
  {
    id: 'st-programs',
    label: 'Programs',
    value: '6',
    subtext: 'Active',
    isPositive: false,
    type: 'programs',
  },
  {
    id: 'st-storage',
    label: 'Storage Used',
    value: '12.4 GB',
    subtext: 'of 30 GB',
    type: 'storage',
    progressPercent: 41,
  },
];

export const initialAdminCourses: AdminCourseItem[] = [
  {
    id: 'c1',
    title: 'General English A1–A2',
    category: 'General English',
    categoryKey: 'Grammar',
    categoryColor: 'blue',
    program: 'Elingway General English',
    description: 'Build a strong foundation in English communication skills.',
    unitsCount: 12,
    materialsCount: 45,
    progress: 78,
    status: 'Published',
    thumbnail: '/image/hero.webp',
    updatedOrder: 1,
  },
  {
    id: 'c2',
    title: 'TOEFL ITP Preparation',
    category: 'TOEFL ITP',
    categoryKey: 'Test Preparation',
    categoryColor: 'indigo',
    program: 'TOEFL ITP Preparation',
    description: 'Comprehensive preparation for the TOEFL ITP test.',
    unitsCount: 10,
    materialsCount: 62,
    progress: 82,
    status: 'Published',
    thumbnail: '/image/toefl-campus.webp',
    updatedOrder: 2,
  },
  {
    id: 'c3',
    title: 'Academic English',
    category: 'Academic English',
    categoryKey: 'Writing',
    categoryColor: 'pink',
    program: 'Academic English',
    description: 'Essential skills for academic communication.',
    unitsCount: 14,
    materialsCount: 48,
    progress: 70,
    status: 'Published',
    thumbnail: '/image/learning program.webp',
    updatedOrder: 3,
  },
  {
    id: 'c4',
    title: 'Business English',
    category: 'Business English',
    categoryKey: 'Professional Development',
    categoryColor: 'amber',
    program: 'Business English',
    description: 'Develop professional communication skills for the global workplace.',
    unitsCount: 10,
    materialsCount: 38,
    progress: 75,
    status: 'Published',
    thumbnail: '/image/hero-welcome-banner.webp',
    updatedOrder: 4,
  },
  {
    id: 'c5',
    title: 'English for Teachers',
    category: 'English for Teachers',
    categoryKey: 'Professional Development',
    categoryColor: 'emerald',
    program: 'English for Teachers',
    description: 'Practical English skills for classroom instruction.',
    unitsCount: 8,
    materialsCount: 32,
    progress: 80,
    status: 'Published',
    thumbnail: '/image/hero-alya-clean.webp',
    updatedOrder: 5,
  },
  {
    id: 'c6',
    title: 'Digital English Village',
    category: 'Digital English Village',
    categoryKey: 'Culture & Communication',
    categoryColor: 'cyan',
    program: 'Digital English Village',
    description: 'Contextual English learning for non-metropolitan communities.',
    unitsCount: 12,
    materialsCount: 40,
    progress: 25,
    status: 'Draft',
    thumbnail: '/image/prog-hero-banner.webp',
    updatedOrder: 6,
  },
  {
    id: 'c7',
    title: 'English Conversation',
    category: 'Speaking Practice',
    categoryKey: 'Speaking',
    categoryColor: 'rose',
    program: 'Elingway General English',
    description: 'Improve fluency through real-life speaking practice.',
    unitsCount: 9,
    materialsCount: 36,
    progress: 60,
    status: 'Published',
    thumbnail: '/image/hero_laptop.webp',
    updatedOrder: 7,
  },
  {
    id: 'c8',
    title: 'SNBT English Literacy',
    category: 'Test Preparation',
    categoryKey: 'Reading',
    categoryColor: 'blue',
    program: 'Academic English',
    description: 'Prepare for the SNBT English literacy test.',
    unitsCount: 10,
    materialsCount: 42,
    progress: 50,
    status: 'Draft',
    thumbnail: '/image/hero_full.webp',
    updatedOrder: 8,
  },
  {
    id: 'c9',
    title: 'EMI for Lecturers',
    category: 'Professional Development',
    categoryKey: 'Professional Development',
    categoryColor: 'purple',
    program: 'English for Teachers',
    description: 'English Medium Instruction training for non-English lecturers.',
    unitsCount: 8,
    materialsCount: 28,
    progress: 40,
    status: 'Published',
    thumbnail: '/image/sidebar-mascot-card.webp',
    updatedOrder: 9,
  },
];

export const initialContentCategories: ContentCategoryItem[] = [
  { id: 'cat-1', name: 'Listening', count: 124, dotColor: 'bg-amber-400' },
  { id: 'cat-2', name: 'Reading', count: 98, dotColor: 'bg-cyan-500' },
  { id: 'cat-3', name: 'Speaking', count: 86, dotColor: 'bg-emerald-500' },
  { id: 'cat-4', name: 'Writing', count: 92, dotColor: 'bg-rose-500' },
  { id: 'cat-5', name: 'Grammar', count: 76, dotColor: 'bg-purple-500' },
  { id: 'cat-6', name: 'Vocabulary', count: 88, dotColor: 'bg-yellow-500' },
  { id: 'cat-7', name: 'Test Preparation', count: 64, dotColor: 'bg-orange-500' },
  { id: 'cat-8', name: 'Culture & Communication', count: 52, dotColor: 'bg-violet-500' },
  { id: 'cat-9', name: 'Professional Development', count: 48, dotColor: 'bg-blue-500' },
  { id: 'cat-10', name: 'Other', count: 36, dotColor: 'bg-slate-400' },
];

export const initialRecentUploads: RecentUploadItem[] = [
  {
    id: 'up-1',
    fileName: 'Unit 3 - Listening Practice.mp4',
    size: '38 MB',
    timeAgo: '2 hours ago',
    fileType: 'video',
  },
  {
    id: 'up-2',
    fileName: 'Academic Writing Guide.pdf',
    size: '2.4 MB',
    timeAgo: '5 hours ago',
    fileType: 'pdf',
  },
  {
    id: 'up-3',
    fileName: 'Speaking Rubric.xlsx',
    size: '1.1 MB',
    timeAgo: '1 day ago',
    fileType: 'excel',
  },
];

export const initialLearningUnits: LearningUnitItem[] = [
  {
    id: 'lu-1',
    title: 'Unit 1: Everyday Greetings & Introductions',
    course: 'General English A1–A2',
    duration: '45 mins',
    materialsCount: 5,
    status: 'Published',
  },
  {
    id: 'lu-2',
    title: 'Unit 2: Structure & Written Expression Basics',
    course: 'TOEFL ITP Preparation',
    duration: '60 mins',
    materialsCount: 8,
    status: 'Published',
  },
  {
    id: 'lu-3',
    title: 'Unit 3: Paragraph Cohesion & Academic Tone',
    course: 'Academic English',
    duration: '50 mins',
    materialsCount: 6,
    status: 'Published',
  },
  {
    id: 'lu-4',
    title: 'Unit 4: Delivering Effective Presentations',
    course: 'Business English',
    duration: '55 mins',
    materialsCount: 4,
    status: 'Draft',
  },
];

export const initialMaterialsLibrary: MaterialLibraryItem[] = [
  {
    id: 'ml-1',
    title: 'Unit 3 - Listening Practice.mp4',
    type: 'Video',
    category: 'Listening',
    size: '38 MB',
    uploadedAt: '2 hours ago',
  },
  {
    id: 'ml-2',
    title: 'Academic Writing Guide.pdf',
    type: 'PDF',
    category: 'Writing',
    size: '2.4 MB',
    uploadedAt: '5 hours ago',
  },
  {
    id: 'ml-3',
    title: 'Speaking Rubric.xlsx',
    type: 'Spreadsheet',
    category: 'Speaking',
    size: '1.1 MB',
    uploadedAt: '1 day ago',
  },
  {
    id: 'ml-4',
    title: 'TOEFL Listening Section Audio Pack.mp3',
    type: 'Audio',
    category: 'Test Preparation',
    size: '24 MB',
    uploadedAt: '3 days ago',
  },
];

export const initialQuestionBank: QuestionBankItem[] = [
  {
    id: 'qb-1',
    question: 'Choose the correct verb tense for academic passive voice statements.',
    skill: 'Grammar',
    difficulty: 'Intermediate',
    program: 'Academic English',
  },
  {
    id: 'qb-2',
    question: 'Identify the main idea of the campus conversation transcript.',
    skill: 'Listening',
    difficulty: 'Intermediate',
    program: 'TOEFL ITP Preparation',
  },
  {
    id: 'qb-3',
    question: 'Select the most appropriate formal closing for an executive email.',
    skill: 'Writing',
    difficulty: 'Beginner',
    program: 'Business English',
  },
];

export const initialContentTemplates: ContentTemplateItem[] = [
  {
    id: 'ct-1',
    title: 'Standard 12-Unit Language Course',
    description: 'Balanced weekly modules with video, smartbook reading, and quiz.',
    unitsPreset: 12,
    category: 'General English',
  },
  {
    id: 'ct-2',
    title: 'Intensive Test Preparation Blueprint',
    description: 'Pre-test diagnostics, skill drills, and full mock exam template.',
    unitsPreset: 10,
    category: 'Test Preparation',
  },
  {
    id: 'ct-3',
    title: 'Speaking Club & Eling AI Scenario Pack',
    description: 'Interactive roleplay prompts with rubric-based speaking feedback.',
    unitsPreset: 8,
    category: 'Speaking',
  },
];

