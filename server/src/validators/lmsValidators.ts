import { z } from 'zod';

export const updateClassProgressSchema = z.object({
  syllabusProgress: z.number().int().min(0).max(100),
});

export const gradeSubmissionSchema = z.object({
  score: z.number().min(0).max(100),
  notes: z.string().optional().default(''),
  status: z.enum(['Graded', 'Needs Revision', 'Pending']).optional().default('Graded'),
});

export const createTeacherFeedbackSchema = z.object({
  studentName: z.string().min(2, 'Student name is required'),
  studentEmail: z.string().optional(),
  studentAvatar: z.string().optional(),
  classCode: z.string().min(2, 'Class code is required'),
  category: z.string().min(2, 'Category is required'),
  text: z.string().min(3, 'Feedback text must be at least 3 characters'),
});

export const createMaterialSchema = z.object({
  title: z.string().min(3, 'Material title is required'),
  classCode: z.string().min(2, 'Class code is required'),
  program: z.string().optional(),
  type: z.string().optional(),
  size: z.string().optional(),
  iconType: z.enum(['pdf', 'audio', 'worksheet', 'rubric']).optional(),
  fileId: z.string().uuid().optional(),
});

export const submitAssignmentSchema = z.object({
  taskTitle: z.string().min(3, 'Task title is required'),
  classCode: z.string().optional().default('TOEFL-01'),
  taskType: z
    .enum(['Writing Essay', 'Speaking Audio', 'Grammar Quiz', 'Final Project', 'Individual Assignment'])
    .optional()
    .default('Individual Assignment'),
  fileAttachment: z.string().min(1, 'File attachment name is required'),
  notes: z.string().optional(),
  fileId: z.string().uuid().optional(),
});

export const updateStepProgressSchema = z.object({
  status: z.enum(['Completed', 'In Progress', 'Not Started']),
  progress: z.number().int().min(0).max(100),
});

export const saveQuizAttemptSchema = z.object({
  selectedOption: z.string().nullable().optional(),
  currentQuestion: z.number().int().min(1).default(1),
  score: z.number().int().min(0).max(100).nullable().optional(),
  attemptsUsed: z.number().int().min(1).optional(),
});

// Superadmin & Auth Hardening Validators
export const SUPERADMIN_COLLECTION_KEYS = [
  'institutions',
  'users',
  'programs',
  'contentRecords',
  'assessmentRecords',
  'tickets',
  'generalSettings',
  'featureSettings',
  'catalogCategories',
] as const;

export const superadminCollectionKeySchema = z.enum(SUPERADMIN_COLLECTION_KEYS);

export const saveSuperadminCollectionSchema = z.object({
  data: z.any(),
  expectedVersion: z.number().int().min(0).optional(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(10, 'Refresh token is required'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'Current password must be at least 6 characters'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(6, 'Reset token is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const createStudentTicketSchema = z.object({
  subject: z.string().min(3, 'Subject must be at least 3 characters'),
  category: z.string().min(2).default('General'),
  description: z.string().min(5, 'Description must be at least 5 characters').optional(),
});

export const createStudentGoalSchema = z.object({
  title: z.string().min(2, 'Goal title must be at least 2 characters'),
  subtitle: z.string().optional(),
  targetDate: z.string().optional(),
});

export const sendAiChatSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty'),
  contextModule: z.enum(['meet-eling', 'learnspace', 'support']).optional().default('meet-eling'),
  unitTitle: z.string().optional(),
});
