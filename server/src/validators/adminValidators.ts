import { z } from 'zod';

// Auth Validators
export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['admin', 'program_manager', 'tutor', 'superadmin']).default('admin'),
  phone: z.string().optional(),
});

// Learner Validators
export const learnerQuerySchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  search: z.string().optional(),
  program: z.string().optional(),
  status: z.string().optional(),
  sortBy: z.enum(['name', 'progress', 'avg_score', 'join_date', 'id']).optional(),
  sortOrder: z.enum(['ASC', 'DESC', 'asc', 'desc']).optional(),
});

export const createLearnerSchema = z.object({
  learnerId: z.string().optional(),
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email is required'),
  avatar: z.string().url().optional(),
  program: z.string().min(1, 'Program is required'),
  className: z.string().min(1, 'Class is required'),
  status: z.enum(['Active', 'At Risk', 'Inactive']).default('Active'),
});

export const updateLearnerSchema = createLearnerSchema.partial();

// Course Validators
export const createCourseSchema = z.object({
  title: z.string().min(3, 'Course title is required'),
  category: z.string().min(2, 'Category is required'),
  categoryKey: z.string().default('general'),
  categoryColor: z.string().default('blue'),
  program: z.string().min(2, 'Program name is required'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  unitsCount: z.number().int().min(0).default(0),
  materialsCount: z.number().int().min(0).default(0),
  status: z.enum(['Published', 'Draft', 'Archived']).default('Draft'),
  thumbnail: z.string().optional(),
});

// Class Validators
export const createClassSchema = z.object({
  name: z.string().min(2, 'Class name is required'),
  program: z.string().min(2, 'Program is required'),
  tutor: z.string().min(2, 'Tutor name is required'),
  tutorAvatar: z.string().optional(),
  scheduleDay: z.string().min(2, 'Schedule day is required'),
  scheduleTime: z.string().min(2, 'Schedule time is required'),
  mode: z.enum(['Online', 'Hybrid', 'Offline']).default('Online'),
  capacity: z.number().int().min(1).default(20),
  room: z.string().optional(),
});

// Assessment Validators
export const createAssessmentSchema = z.object({
  title: z.string().min(3, 'Title is required'),
  type: z.enum(['Quiz', 'Speaking', 'Assignment', 'Test', 'Other']).default('Quiz'),
  program: z.string().min(2, 'Program is required'),
  className: z.string().min(2, 'Class is required'),
  dueDate: z.string().min(3, 'Due date is required'),
  totalSubmissions: z.number().int().min(1).default(20),
  status: z.enum(['Active', 'Closed', 'Scheduled', 'Draft']).default('Scheduled'),
});

// Announcement Validators
export const createAnnouncementSchema = z.object({
  title: z.string().min(3, 'Title is required'),
  content: z.string().min(5, 'Content is required'),
  audience: z.string().default('All Users'),
  type: z.string().default('General'),
  status: z.enum(['Published', 'Scheduled', 'Draft']).default('Published'),
  publishDate: z.string().optional(),
});
