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
  description: z.string().min(3, 'Description must be at least 3 characters'),
  unitsCount: z.number().int().min(0).default(0),
  materialsCount: z.number().int().min(0).default(0),
  status: z.enum(['Published', 'Pending Approval', 'Draft', 'Archived']).default('Pending Approval'),
  thumbnail: z.string().optional(),
});

// Class Validators
export const createClassSchema = z.object({
  name: z.string().min(2, 'Class name is required'),
  classCode: z.string().max(60).optional(),
  program: z.string().min(2, 'Program is required'),
  tutor: z.string().min(2, 'Tutor name is required'),
  tutorAvatar: z.string().optional(),
  scheduleDay: z.string().min(2, 'Schedule day is required'),
  scheduleTime: z.string().min(2, 'Schedule time is required'),
  scheduleDate: z.string().max(20).optional(),
  mode: z.enum(['Online', 'Hybrid', 'Offline']).default('Online'),
  capacity: z.number().int().min(1).max(500).default(20),
  room: z.string().optional(),
  meetingUrl: z.string().max(500).optional(),
  skillFocus: z
    .enum(['Listening', 'Reading', 'Speaking', 'Writing', 'Vocabulary', 'Grammar'])
    .or(z.literal(''))
    .nullable()
    .optional(),
  topic: z.string().max(255).optional(),
  notes: z.string().max(2000).optional(),
  cohort: z.string().max(100).optional(),
});

export const updateClassSchema = createClassSchema.partial();

// Assessment Validators
export const createAssessmentSchema = z.object({
  title: z.string().min(3, 'Title is required'),
  type: z.string().trim().min(2, 'Assessment category is required').max(60).default('Quiz'),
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

export const createProgramSchema = z.object({
  code: z.string().min(2).max(50).optional().default('NEW'),
  name: z.string().min(2, 'Program name is required'),
  period: z.string().optional().default('Semester 1 2026'),
  learners: z.number().int().min(0).optional().default(0),
  status: z.enum(['Active', 'Planning', 'Completed']).optional().default('Active'),
  progress: z.number().int().min(0).max(100).optional().default(0),
  tag: z.string().optional().default('Core'),
  badgeBg: z.string().optional().default('emerald'),
  description: z.string().optional().default(''),
});

export const bulkAssignLearnersSchema = z.object({
  learnerIds: z.array(z.union([z.string(), z.number()])).min(1, 'At least one learner ID is required'),
  targetClass: z.string().min(1, 'Target class is required'),
});

export const createTutorSchema = z.object({
  tutorId: z.string().optional(),
  name: z.string().min(2, 'Tutor name is required'),
  email: z.string().email('Valid email is required'),
  avatar: z.string().optional(),
  phone: z.string().optional().default(''),
  specialization: z.string().min(2, 'Specialization is required'),
  status: z.enum(['Active', 'On Leave', 'Inactive']).optional().default('Active'),
});

export const updateStatusSchema = z.object({
  status: z.string().min(2, 'Status is required'),
  dueDate: z.string().optional(),
});

export const inviteAdminUserSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email is required'),
  role: z.string().min(2).default('Program Manager'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const createRecurringRuleSchema = z.object({
  className: z.string().min(2, 'Class name is required'),
  program: z.string().min(2, 'Program is required'),
  tutor: z.string().min(2, 'Tutor is required'),
  pattern: z.string().min(2, 'Pattern is required'),
  timeRange: z.string().min(2, 'Time range is required'),
});

export const createSmfInterventionSchema = z.object({
  title: z.string().min(2, 'Intervention title is required'),
  targetGroup: z.string().min(2, 'Target group is required'),
  phase: z.string().min(2, 'Phase is required'),
});

export const createFeedbackSchema = z.object({
  learnerName: z.string().min(2, 'Learner name is required'),
  learnerId: z.string().optional(),
  avatar: z.string().optional(),
  activityTitle: z.string().min(2, 'Activity title is required'),
  activityType: z.string().optional().default('Writing'),
  programClass: z.string().optional().default('General English (USH)'),
  submittedAt: z.string().optional(),
  status: z.enum(['Feedback Given', 'Pending', 'Needs Follow Up']).optional().default('Feedback Given'),
  score: z.number().min(0).max(100).nullable().optional(),
  maxScore: z.number().int().min(1).optional().default(100),
  feedbackText: z.string().optional().default(''),
});

export const updateFeedbackSchema = z.object({
  status: z.enum(['Feedback Given', 'Pending', 'Needs Follow Up']),
  score: z.number().min(0).max(100).nullable().optional(),
  feedbackText: z.string().optional().default(''),
});

export const updateSettingsSchema = z.object({
  institutionName: z.string().min(2).optional(),
  name: z.string().min(2).optional(),
  institutionType: z.string().optional().default('University'),
  type: z.string().optional(),
  address: z.string().optional().default(''),
  website: z.string().optional().default(''),
  contactEmail: z.string().email('Valid contact email is required'),
  contactPhone: z.string().optional().default(''),
  phone: z.string().optional(),
  description: z.string().optional().default(''),
  platformName: z.string().min(2, 'Platform name is required'),
  primaryColor: z.string().optional().default('#10b981'),
  secondaryColor: z.string().optional().default('#6366f1'),
  accentColor: z.string().optional().default('#f59e0b'),
  contactPersonName: z.string().optional().default(''),
  contactPersonEmail: z.string().optional().default(''),
  contactPersonPosition: z.string().optional().default(''),
  contactPersonPhone: z.string().optional().default(''),
  language: z.string().optional().default('English'),
  timezone: z.string().optional().default('(GMT+7) Jakarta'),
  dateFormat: z.string().optional().default('Mar 15, 2025'),
  timeFormat: z.string().optional().default('24-hour (15:30)'),
  portalPreferences: z.object({
    autoEnroll: z.boolean().optional(),
    elingCompanion: z.boolean().optional(),
    emailAlerts: z.boolean().optional(),
    weeklyDigest: z.boolean().optional(),
    sessionTimeout: z.string().max(80).optional(),
    backupSchedule: z.string().max(80).optional(),
  }).optional(),
});

export const createAcademicEventSchema = z.object({
  title: z.string().trim().min(2, 'Event title is required').max(255),
  eventType: z.enum(['term_start', 'term_end', 'holiday', 'academic']).default('academic'),
  startDate: z.string().trim().min(8, 'Start date is required').max(20),
  endDate: z.string().trim().max(20).optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
});

export const createZoomScheduleSchema = z.object({
  title: z.string().trim().min(2, 'Meeting title is required').max(255),
  classCode: z.string().trim().max(80).optional().default(''),
  hostName: z.string().trim().min(2, 'Host name is required').max(255),
  meetingUrl: z.string().trim().min(8, 'Zoom URL is required').max(500),
  startAt: z.string().trim().min(8, 'Start time is required').max(40),
  durationMinutes: z.coerce.number().int().min(15).max(300).default(90),
  notes: z.string().trim().max(2000).optional().default(''),
});

export const createReportDownloadSchema = z.object({
  title: z.string().trim().min(2).max(255),
  format: z.enum(['PDF', 'CSV', 'XLSX']),
});

export const createAdminTicketSchema = z.object({
  subject: z.string().min(3, 'Subject must be at least 3 characters'),
  category: z.string().min(2).optional().default('General'),
  priority: z.enum(['High', 'Medium', 'Low']).optional().default('Medium'),
  description: z.string().optional(),
});
