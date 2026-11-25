export type AdminSettingsTab =
  | 'institution-profile'
  | 'program-settings'
  | 'user-management'
  | 'roles-permissions'
  | 'notification-settings'
  | 'integration'
  | 'system-preferences'
  | 'audit-log';

export interface InstitutionProfileData {
  name: string;
  type: string;
  address: string;
  website: string;
  contactEmail: string;
  phone: string;
  description: string;
  platformName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  contactPersonName: string;
  contactPersonEmail: string;
  contactPersonPosition: string;
  contactPersonPhone: string;
  language: string;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
}

export interface StorageBreakdownItem {
  label: string;
  size: string;
  dotClass: string;
}

export interface AdminUserAccount {
  id: string;
  name: string;
  email: string;
  role: 'Program Manager' | 'Coordinator' | 'Faculty Admin' | 'Support Staff';
  status: 'Active' | 'Invited';
  lastLogin: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  module: string;
  timestamp: string;
}

export const initialInstitutionProfile: InstitutionProfileData = {
  name: 'Universitas Sugeng Hartono (USH)',
  type: 'Higher Education Institution',
  address: 'Jl. Pendidikan No. 1, Solo, Jawa Tengah, Indonesia',
  website: 'https://ush.ac.id',
  contactEmail: 'info@ush.ac.id',
  phone: '+62 271 123 4567',
  description:
    'Universitas Sugeng Hartono (USH) is a higher education institution committed to excellence in education, research, and community development.',
  platformName: 'Elingway USH',
  primaryColor: '#1E40AF',
  secondaryColor: '#10B981',
  accentColor: '#F59E0B',
  contactPersonName: 'Karin Sari Saputra',
  contactPersonEmail: 'karin@ush.ac.id',
  contactPersonPosition: 'Program Manager',
  contactPersonPhone: '+62 812 3456 7890',
  language: 'English',
  timezone: '(GMT+7) Jakarta',
  dateFormat: 'Mar 15, 2025',
  timeFormat: '24-hour (15:30)',
};

export const initialStorageBreakdown: StorageBreakdownItem[] = [
  { label: 'Learning Materials', size: '2.4 GB', dotClass: 'bg-blue-500' },
  { label: 'Assessment Files', size: '1.2 GB', dotClass: 'bg-amber-500' },
  { label: 'Feedback & Reports', size: '0.8 GB', dotClass: 'bg-purple-500' },
  { label: 'Other Files', size: '1.4 GB', dotClass: 'bg-slate-400' },
];

export const initialAdminUsers: AdminUserAccount[] = [
  {
    id: 'usr-1',
    name: 'Karin Sari Saputra',
    email: 'karin@ush.ac.id',
    role: 'Program Manager',
    status: 'Active',
    lastLogin: 'Today, 09:15 AM',
  },
  {
    id: 'usr-2',
    name: 'Dr. Budi Santoso',
    email: 'budi.s@ush.ac.id',
    role: 'Coordinator',
    status: 'Active',
    lastLogin: 'Yesterday, 04:20 PM',
  },
  {
    id: 'usr-3',
    name: 'Rina Febriani',
    email: 'rina.f@ush.ac.id',
    role: 'Faculty Admin',
    status: 'Active',
    lastLogin: '10 Mar 2025',
  },
  {
    id: 'usr-4',
    name: 'Dimas Pratama',
    email: 'dimas.p@ush.ac.id',
    role: 'Support Staff',
    status: 'Invited',
    lastLogin: 'Pending invite',
  },
];

export const initialAuditLogs: AuditLogEntry[] = [
  {
    id: 'log-1',
    actor: 'Karin Sari Saputra',
    action: 'Updated branding primary & accent colors',
    module: 'Institution Profile',
    timestamp: 'Today, 10:12 AM',
  },
  {
    id: 'log-2',
    actor: 'Dr. Budi Santoso',
    action: 'Enabled SMF 24-hour feedback SLA alert',
    module: 'Notification Settings',
    timestamp: 'Yesterday, 03:45 PM',
  },
  {
    id: 'log-3',
    actor: 'Karin Sari Saputra',
    action: 'Added cohort TOEFL ITP Batch 3',
    module: 'Program Settings',
    timestamp: '09 Mar 2025',
  },
  {
    id: 'log-4',
    actor: 'System',
    action: 'Completed automated database backup',
    module: 'System Preferences',
    timestamp: '08 Mar 2025',
  },
];

