import { z } from 'zod';

export const updateClassProgressSchema = z.object({
  syllabusProgress: z.number().int().min(0).max(100),
});

export const gradeSubmissionSchema = z.object({
  score: z.number().min(0).max(100),
  notes: z.string().optional().default(''),
  status: z.enum(['Graded', 'Needs Revision', 'Pending']).optional().default('Graded'),
  rubricId: z.coerce.number().int().min(1).nullable().optional(),
  rubricScores: z.record(z.string(), z.number().min(0).max(100)).nullable().optional(),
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
    .enum([
      'Writing Essay',
      'Speaking Audio',
      'Grammar Quiz',
      'Final Project',
      'Individual Assignment',
      'Group Assignment',
      'Assessment Test / Task',
    ])
    .optional()
    .default('Individual Assignment'),
  fileAttachment: z.string().optional().default('direct-answer.txt'),
  directAnswer: z.string().max(10000).optional(),
  groupId: z.coerce.number().int().min(1).optional(),
  groupName: z.string().max(120).optional(),
  notes: z.string().optional(),
  fileId: z.string().uuid().optional(),
});

export const createStudentGroupSchema = z.object({
  classCode: z.string().trim().min(2, 'Class code is required').max(50),
  groupName: z.string().trim().min(2, 'Group name is required').max(120),
  members: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        email: z.string().email(),
      })
    )
    .min(1, 'At least one group member is required'),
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

export const issuePasswordResetSchema = z.object({
  email: z.string().trim().email('A valid email is required'),
  mode: z.enum(['default', 'custom', 'code']).optional(),
  newPassword: z
    .string()
    .trim()
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password must be at most 128 characters')
    .optional(),
});

export const createPlatformTicketSchema = z.object({
  subject: z.string().trim().min(3, 'Subject is required').max(255),
  category: z.string().trim().min(2).max(100).default('Technical Issue'),
  description: z.string().trim().max(2000).optional().default(''),
  userName: z.string().trim().max(255).optional().default('Super Administrator'),
});

export const createPlatformUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(255),
  email: z.string().trim().email('A valid email is required').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  role: z.enum(['Learner', 'Tutor', 'Program Manager', 'Institution Admin', 'System Admin']),
  phone: z.string().trim().max(50).optional().default(''),
  institutionId: z.coerce.number().int().min(1, 'Institution is required'),
  gender: z
    .enum(['', 'Male', 'Female', 'Other', 'Prefer not to say'])
    .optional()
    .default(''),
  dateOfBirth: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date of birth must be YYYY-MM-DD'),
    ])
    .optional()
    .default(''),
  avatarUrl: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .max(500)
        .regex(/^\/api\/files\/[0-9a-fA-F-]{36}\/download$/, 'Invalid avatar URL'),
    ])
    .optional()
    .default(''),
});

export const updatePlatformUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(255).optional(),
  phone: z.string().trim().max(50).optional(),
  gender: z
    .enum(['', 'Male', 'Female', 'Other', 'Prefer not to say'])
    .optional(),
  dateOfBirth: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date of birth must be YYYY-MM-DD'),
    ])
    .optional(),
  role: z
    .enum(['Learner', 'Tutor', 'Program Manager', 'Institution Admin', 'System Admin'])
    .optional(),
  status: z.enum(['Active', 'Inactive']).optional(),
  institutionId: z.coerce.number().int().min(1).max(2_147_483_647).optional(),
  avatarUrl: z
    .union([
      z.literal(''),
      z.literal(null),
      z
        .string()
        .trim()
        .max(500)
        .regex(/^\/api\/files\/[0-9a-fA-F-]{36}\/download$/, 'Invalid avatar URL'),
    ])
    .optional(),
});

export const bulkUserStatusSchema = z.object({
  ids: z
    .array(z.union([z.number(), z.string()]))
    .min(1, 'At least one user ID is required')
    .max(200),
  status: z.enum(['Active', 'Inactive']),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(10, 'Refresh token is required'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'Current password must be at least 6 characters'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const createUnitSchema = z.object({
  courseId: z.coerce.number().int().min(1, 'Course ID is required'),
  unitNumber: z.coerce.number().int().min(1).default(1),
  title: z.string().trim().min(2, 'Unit title is required').max(255),
  learningObjectives: z.string().trim().optional().default(''),
  skillFocus: z
    .enum(['Listening', 'Reading', 'Speaking', 'Writing', 'Vocabulary', 'Grammar'])
    .optional()
    .default('Grammar'),
});

export const assignStudentProgramSchema = z.object({
  studentEmail: z.string().email('Valid student email is required'),
  studentName: z.string().trim().optional().default(''),
  programCode: z.string().trim().min(2, 'Program code is required').max(50),
  programName: z.string().trim().optional(),
});

export const createTeacherProposalSchema = z.object({
  title: z.string().trim().min(3, 'Proposal title is required').max(255),
  proposalType: z.enum(['Material', 'Course Change', 'Assessment']).default('Material'),
  programCode: z.string().trim().min(2).max(50).default('SHINE'),
  description: z.string().trim().min(5, 'Description is required'),
});

export const reviewTeacherProposalSchema = z.object({
  status: z.enum(['Approved', 'Rejected']),
  reviewNote: z.string().trim().optional().default(''),
  shuffleQuestions: z.boolean().optional(),
  navigationMode: z.enum(['sequential', 'flexible']).optional(),
});

export const createLearningContentSchema = z.object({
  programCode: z.string().trim().min(2).max(50).default('SHINE'),
  unitNumber: z.coerce.number().int().min(1).default(1),
  unitTitle: z.string().trim().min(2, 'Unit title is required').max(255),
  contentType: z.enum(['watch_explore', 'gamified', 'smartbook']),
  title: z.string().trim().min(2, 'Content title is required').max(255),
  description: z.string().trim().optional().default(''),
  learningObjectives: z.string().trim().optional().default(''),
  bodyText: z.string().trim().optional().default(''),
  videoUrl: z.string().trim().optional().default(''),
  audioUrl: z.string().trim().optional().default(''),
  pptUrl: z.string().trim().optional().default(''),
  embeddedQuiz: z
    .array(
      z.object({
        question: z.string().min(2),
        options: z.array(z.string().min(1)).min(2),
        answerIndex: z.number().int().min(0),
      })
    )
    .optional()
    .default([]),
  durationLabel: z.string().trim().optional().default('10 mins'),
  status: z.enum(['Published', 'Draft']).optional().default('Published'),
});

export const updateUnitContentProgressSchema = z.object({
  status: z.enum(['not-started', 'in-progress', 'completed']),
  quizScore: z.number().int().min(0).max(100).nullable().optional(),
});

export const createExamSectionSchema = z.object({
  assessmentId: z.coerce.number().int().min(0).optional().default(0),
  title: z.string().trim().min(2, 'Section title is required').max(255),
  sectionOrder: z.coerce.number().int().min(1).optional().default(1),
  navigationMode: z.enum(['sequential', 'flexible']).optional().default('flexible'),
  programCode: z.string().trim().min(2).max(50).optional().default('SHINE'),
  timeLimitMinutes: z.coerce.number().int().min(0).max(300).optional().default(15),
  maxAttempts: z.coerce.number().int().min(0).max(50).optional().default(3),
  passingScore: z.coerce.number().int().min(0).max(100).optional().default(70),
  shuffleQuestions: z.boolean().optional().default(false),
  shuffleOptions: z.boolean().optional().default(false),
  adaptiveMode: z.boolean().optional().default(false),
  adaptiveQuestionLimit: z.coerce.number().int().min(3).max(50).optional().default(10),
  reviewPolicy: z.enum(['full_review', 'score_only', 'after_deadline']).optional().default('full_review'),
  status: z.enum(['Published', 'Draft', 'Archived']).optional().default('Published'),
});

export const updateExamSectionSettingsSchema = z.object({
  timeLimitMinutes: z.coerce.number().int().min(0).max(300).optional(),
  maxAttempts: z.coerce.number().int().min(0).max(50).optional(),
  passingScore: z.coerce.number().int().min(0).max(100).optional(),
  shuffleQuestions: z.boolean().optional(),
  shuffleOptions: z.boolean().optional(),
  adaptiveMode: z.boolean().optional(),
  adaptiveQuestionLimit: z.coerce.number().int().min(3).max(50).optional(),
  reviewPolicy: z.enum(['full_review', 'score_only', 'after_deadline']).optional(),
  navigationMode: z.enum(['sequential', 'flexible']).optional(),
  status: z.enum(['Published', 'Draft', 'Archived']).optional(),
});

export const createExamQuestionSchema = z.object({
  sectionId: z.coerce.number().int().min(1, 'Section ID is required'),
  questionOrder: z.coerce.number().int().min(1).optional().default(1),
  questionType: z.enum([
    'Multiple Choice',
    'Fill in the Blank',
    'Individual Assignment',
    'Group Assignment',
    'Assessment Test / Task',
  ]),
  skillCategory: z.enum([
    'Listening',
    'Reading',
    'Speaking',
    'Writing',
    'Vocabulary',
    'Grammar',
  ]),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional().default('Intermediate'),
  weight: z.coerce.number().int().min(1).max(100).optional().default(10),
  prompt: z.string().trim().min(3, 'Question prompt is required'),
  options: z.array(z.string().min(1)).optional().default([]),
  correctAnswer: z.string().trim().optional().default(''),
});

export const saveExamAnswersSchema = z.object({
  answers: z.record(z.string(), z.string()),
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
  contextModule: z
    .enum([
      'meet-eling',
      'learnspace',
      'support',
      'assessment',
      'masterfeedback',
      'writing',
      'speaking',
      'scenarios',
    ])
    .optional()
    .default('meet-eling'),
  unitTitle: z.string().optional(),
});

export const accAssessmentsSchema = z.object({
  recordIds: z.array(z.string()).optional().default([]),
  titles: z.array(z.string().trim().min(1)).min(1, 'At least one assessment title is required'),
  programCode: z.string().trim().min(2).max(50).optional().default('SHINE'),
  shuffleQuestions: z.boolean().optional().default(true),
  shuffleOptions: z.boolean().optional().default(true),
  navigationMode: z.enum(['sequential', 'flexible']).optional().default('flexible'),
  reviewNote: z.string().trim().optional().default(''),
});

export const updateExamQuestionSchema = createExamQuestionSchema.omit({ sectionId: true }).partial();

export const rubricCriterionSchema = z.object({
  key: z.string().trim().min(1, 'Criterion key is required'),
  label: z.string().trim().min(2, 'Criterion label is required'),
  maxPoints: z.coerce.number().int().min(1).max(100),
  description: z.string().trim().optional().default(''),
});

export const createRubricSchema = z.object({
  title: z.string().trim().min(2, 'Rubric title is required').max(255),
  skillCategory: z.string().trim().min(2).max(60).default('Writing'),
  cefrLevel: z.string().trim().max(20).optional().default('B1-B2'),
  criteria: z.array(rubricCriterionSchema).min(1).max(10),
  isActive: z.boolean().optional().default(true),
  isDefault: z.boolean().optional().default(false),
});

export const updateRubricSchema = createRubricSchema.partial();

export const createTeacherAnnouncementSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(255),
  content: z.string().trim().min(1, 'Message content is required').max(10000),
  targetClass: z.string().trim().min(1, 'Target class is required').max(150),
  type: z.string().trim().default('Academic'),
  status: z.enum(['Published', 'Scheduled', 'Draft']).default('Published'),
  publishDate: z.string().trim().max(80).optional(),
  publishTime: z.string().trim().max(30).optional(),
  scheduledAt: z.string().trim().max(60).nullable().optional(),
  isPinned: z.boolean().optional(),
});

export const updateTeacherAnnouncementSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(255).optional(),
  content: z.string().trim().min(1, 'Message content cannot be empty').max(10000).optional(),
  targetClass: z.string().trim().min(1, 'Target class cannot be empty').max(150).optional(),
  type: z.string().trim().min(1).optional(),
  status: z.enum(['Published', 'Scheduled', 'Draft', 'Archived']).optional(),
  publishDate: z.string().trim().max(80).optional(),
  publishTime: z.string().trim().max(30).optional(),
  scheduledAt: z.string().trim().max(60).nullable().optional(),
  isPinned: z.boolean().optional(),
});

export const createInstitutionSchema = z.object({
  name: z.string().trim().min(2, 'Institution name must be at least 2 characters').max(255),
  shortName: z.string().trim().max(60).optional().default(''),
  type: z.enum(['Higher Education', 'Secondary School', 'Language Center']).default('Higher Education'),
  location: z.string().trim().max(255).optional().default(''),
  address: z.string().trim().max(1000).optional().default(''),
  website: z.string().trim().max(255).optional().default(''),
  contactName: z.string().trim().max(255).optional().default(''),
  contactEmail: z.string().trim().email('A valid contact email is required').max(255),
  contactPhone: z.string().trim().max(50).optional().default(''),
  description: z.string().trim().max(2000).optional().default(''),
  status: z.enum(['Active', 'Pending', 'Inactive']).default('Active'),
  logo: z.string().trim().max(500).optional().default(''),
});

export const updateInstitutionPoliciesSchema = z.object({
  ssoEnabled: z.boolean().optional(),
  autoApproveLearners: z.boolean().optional(),
  proctoringRequired: z.boolean().optional(),
  weeklyDigest: z.boolean().optional(),
  maxSeats: z.coerce.number().int().min(0).max(100000).optional(),
  contractExpiresAt: z.string().trim().max(32).optional(),
});

export const updateInstitutionProgramsSchema = z.object({
  programCodes: z.array(z.string().trim().min(1).max(120)).max(100),
});

export const createPaymentSchema = z.object({
  studentEmail: z.string().trim().email('Valid student email is required').max(255),
  studentName: z.string().trim().min(2, 'Student name is required').max(255),
  programCode: z.string().trim().min(2, 'Program code is required').max(60),
  programName: z.string().trim().max(255).optional(),
  amount: z.coerce.number().min(0, 'Amount cannot be negative').optional(),
  currency: z.string().trim().min(2).max(10).optional(),
  paymentMethod: z.string().trim().max(120).optional(),
  paymentProofNote: z.string().trim().max(1000).optional(),
});

export const reviewPaymentSchema = z.object({
  note: z.string().trim().max(1000).optional(),
  reviewNote: z.string().trim().max(1000).optional(),
  reason: z.string().trim().max(1000).optional(),
});

export const createPaymentMethodSchema = z.object({
  name: z.string().trim().min(2, 'Payment method name is required').max(120),
  accountNumber: z.string().trim().max(120).optional().default(''),
  accountHolder: z.string().trim().max(160).optional().default(''),
  instructions: z.string().trim().max(1000).optional().default(''),
});

export const createCurrencySchema = z.object({
  code: z.string().trim().min(2, 'Currency code is required').max(10),
  label: z.string().trim().max(80).optional(),
  symbol: z.string().trim().max(10).optional(),
  stepValue: z.coerce.number().positive('Step value must be positive').optional().default(1),
});

export const createStudentLogbookSchema = z.object({
  classCode: z.string().trim().max(80).optional().default(''),
  program: z.string().trim().max(120).optional().default(''),
  sessionDate: z.string().trim().min(4, 'Session date is required').max(20),
  topic: z.string().trim().min(3, 'Topic must be at least 3 characters').max(255),
  reflection: z.string().trim().min(5, 'Reflection must be at least 5 characters').max(3000),
  durationMinutes: z.coerce.number().int().min(5).max(480).optional().default(30),
});

export const createLiveClassProofSchema = z.object({
  classCode: z.string().trim().min(2, 'Class code is required').max(80),
  className: z.string().trim().max(255).optional().default(''),
  sessionDate: z.string().trim().min(4, 'Session date is required').max(20),
  proofType: z.enum(['auto_join', 'upload']).optional().default('upload'),
  fileId: z.coerce.number().int().positive().nullable().optional(),
  proofUrl: z.string().trim().max(500).nullable().optional(),
  note: z.string().trim().max(500).optional().default(''),
});

export const verifyLiveClassProofSchema = z.object({
  status: z.enum(['Verified', 'Rejected']),
  note: z.string().trim().max(500).optional(),
});

export const recordEtalksActivitySchema = z.object({
  sessionId: z.string().trim().min(1, 'Session ID is required').max(100),
  sessionTitle: z.string().trim().min(1, 'Session title is required').max(255),
  actionType: z.enum(['join', 'register', 'chat', 'vote', 'attend']),
  note: z.string().trim().max(500).optional().default(''),
});

export const issueCertificateSchema = z.object({
  studentEmail: z.string().trim().email('Valid student email is required'),
  documentType: z.enum(['certificate', 'raport']).default('certificate'),
  periodLabel: z.string().trim().max(120).optional().default(''),
  tutorNote: z.string().trim().max(1500).optional().default(''),
  overrideEligibility: z.boolean().optional().default(false),
});

export const revokeCertificateSchema = z.object({
  reason: z.string().trim().min(3, 'Revocation reason is required').max(500),
});

export const updateCertificateBrandingSchema = z.object({
  institutionId: z.coerce.number().int().positive().optional(),
  logoUrl: z.string().trim().max(500).optional(),
  directorName: z.string().trim().max(255).optional(),
  directorTitle: z.string().trim().max(255).optional(),
  elingwaySignatoryName: z.string().trim().max(255).optional(),
  elingwaySignatoryTitle: z.string().trim().max(255).optional(),
});

export const answerAdaptiveQuestionSchema = z.object({
  questionId: z.coerce.string().min(1, 'Question ID is required'),
  answer: z.string().trim().min(1, 'Answer is required').max(2000),
});
