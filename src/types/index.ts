export type UserRole = 'student' | 'admin' | 'superadmin';

export type NavItemKey =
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
  | 'help';

export interface UserProfile {
  name: string;
  role: string;
  avatar: string;
  institution: string;
}
