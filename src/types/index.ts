export type UserRole = 'student' | 'teacher' | 'admin' | 'superadmin';

export type TeacherNavKey =
  | 'teacher-dashboard'
  | 'teacher-classes'
  | 'teacher-attendance'
  | 'teacher-discussions'
  | 'teacher-schedule'
  | 'teacher-grading'
  | 'teacher-feedback'
  | 'teacher-students'
  | 'teacher-materials'
  | 'announcements'
  | 'help';

export type StudentNavKey =
  | 'home'
  | 'learning-program'
  | 'learnspace'
  | 'assessment'
  | 'masterfeedback'
  | 'meet-eling'
  | 'meet-tutors'
  | 'e-talks'
  | 'progress'
  | 'calendar'
  | 'announcements'
  | 'help'
  // Admin Navigation Keys
  | 'program-management'
  | 'course-content'
  | 'learners'
  | 'payment-status'
  | 'tutors'
  | 'classes-scheduling'
  | 'smf-monitoring'
  | 'reports-analytics'
  | 'settings';

export type SuperadminNavKey =
  | 'dashboard'
  | 'institutions'
  | 'user-management'
  | 'program-catalogue'
  | 'payments'
  | 'payment-types'
  | 'content-management'
  | 'assessment-library'
  | 'system-settings'
  | 'analytics'
  | 'support-helpdesk'
  | 'logs-security';

export type NavItemKey = StudentNavKey | SuperadminNavKey | TeacherNavKey;

/** Landing page for each role; applied whenever the role switcher changes role. */
export const DEFAULT_NAV_BY_ROLE: Record<UserRole, NavItemKey> = {
  student: 'learning-program',
  teacher: 'teacher-dashboard',
  admin: 'home',
  superadmin: 'dashboard',
};

export interface UserProfile {
  name: string;
  role: string;
  avatar: string;
  institution: string;
}
