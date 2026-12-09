import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  KeyRound,
  Landmark,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { ManagedUserRecord } from '../models/superadminModel';
import { superadminApi } from '../services/superadminApi';
import {
  AddUserDialog,
  CampusSelectOption,
  ChangeRoleDialog,
  ConfirmBulkDeactivateDialog,
  ConfirmDeactivateDialog,
  ConfirmDeleteUserDialog,
  EditUserDialog,
  ResetPasswordDialog,
  roleToneMap,
  UserRoleLabel,
} from './components/UserManagementDialogs';
import {
  Avatar,
  Badge,
  DataTable,
  FilterBar,
  KpiGrid,
  PageHero,
  Pagination,
  Panel,
  QuickActionList,
  SelectField,
  SuperadminPage,
  TabBar,
  Tone,
  useToast,
} from './ui';

type RoleTab = 'all' | UserRoleLabel;
type UserDetailTab = 'overview' | 'permissions' | 'activity';

interface TenantAdminSummary {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface TenantUserSummaryItem {
  institutionId: number;
  id: string;
  name: string;
  shortName: string;
  type: string;
  status: string;
  logo: string;
  totalUsers: number;
  learnersCount: number;
  tutorsCount: number;
  managersCount: number;
  adminsCount: number;
  activeUsers: number;
  inactiveUsers: number;
  admins: TenantAdminSummary[];
}

interface CrossCampusUserHit {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  role: UserRoleLabel;
  roleTone: Tone;
  status: 'Active' | 'Inactive';
  institutionId: number;
  institutionName: string;
  institutionShortName: string;
}

interface UserActivityEntry {
  id: string;
  date: string;
  time: string;
  actor: string;
  action: string;
  resource: string;
  details: string;
  ipAddress: string;
}

const roleCapabilities: Record<UserRoleLabel, string[]> = {
  Learner: [
    'Access assigned language courses & live sessions',
    'Submit placement & milestone assessments',
    'View personal CEFR progress & certificates',
  ],
  Tutor: [
    'Conduct live speaking classes & grade submissions',
    'Provide rubric feedback on learner assessments',
    'View assigned cohort attendance & analytics',
  ],
  'Program Manager': [
    'Configure curriculum tracks & batch schedules',
    'Assign tutors to classes & monitor KPIs',
    'Export cohort progress reports',
  ],
  'Institution Admin': [
    'Manage institutional users, cohorts & licenses',
    'Configure institution SSO & branding policies',
    'View full institutional analytics & billing',
  ],
  'System Admin': [
    'Full multi-tenant platform administration',
    'Global RBAC, security audit logs & backups',
    'Manage all partner institutions & catalogues',
  ],
};

function institutionNumericId(id: string): number {
  const n = Number(String(id).replace(/\D/g, ''));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function csvCell(value: unknown): string {
  const text = String(value ?? '').replace(/\r?\n/g, ' ');
  return /[",]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadUsersCsv(rows: ManagedUserRecord[], filename: string) {
  const headers = [
    'Code',
    'Name',
    'Email',
    'Phone',
    'Role',
    'Status',
    'Institution',
    'Program',
    'Batch',
    'Last Active',
  ];
  const lines = [
    headers.map(csvCell).join(','),
    ...rows.map((u) =>
      [
        u.code,
        u.name,
        u.email,
        u.phone,
        u.role,
        u.status,
        u.institutionName,
        u.programEnrollment,
        u.batchInfo,
        `${u.lastActiveDate}${u.lastActiveTime ? ` ${u.lastActiveTime}` : ''}`,
      ]
        .map(csvCell)
        .join(',')
    ),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function actionBadgeTone(action: string): Tone {
  const upper = action.toUpperCase();
  if (upper === 'CREATE' || upper === 'REGISTER') return 'green';
  if (upper === 'DELETE' || upper === 'REVOKE') return 'red';
  if (upper === 'UPDATE' || upper === 'PATCH') return 'blue';
  if (upper === 'LOGIN' || upper === 'AUTH') return 'purple';
  return 'amber';
}

export const UserManagementView: React.FC = () => {
  const notify = useToast();
  const {
    institutions,
    users,
    syncUsersFromServer,
    selectedUserId: selectedId,
    setSelectedUserId: setSelectedId,
    focusedUserInstitutionId,
    setFocusedUserInstitutionId,
  } = useSuperadminStore();

  // Level 1: Campus Directory & Cross-Campus Global Lookup
  const [activeCampusId, setActiveCampusId] = useState<number | null>(null);
  const [campusSearch, setCampusSearch] = useState('');
  const [campusStatusFilter, setCampusStatusFilter] = useState('All');
  const [refreshKey, setRefreshKey] = useState(0);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [tenantSummary, setTenantSummary] = useState<{
    tenants: TenantUserSummaryItem[];
    platformAdminsCount: number;
    totals: {
      campuses: number;
      users: number;
      learners: number;
      tutors: number;
      managers: number;
      admins: number;
      activeUsers: number;
    };
  } | null>(null);

  const [globalQuery, setGlobalQuery] = useState('');
  const [globalSearching, setGlobalSearching] = useState(false);
  const [globalResults, setGlobalResults] = useState<CrossCampusUserHit[]>([]);
  const [globalSearchError, setGlobalSearchError] = useState<string | null>(null);

  // Level 2: Campus-Scoped Users Drill-Down
  const [campusUsersLoading, setCampusUsersLoading] = useState(false);
  const [campusRoleTab, setCampusRoleTab] = useState<RoleTab>('all');
  const [campusUserStatusFilter, setCampusUserStatusFilter] = useState('All');
  const [campusUserSearch, setCampusUserSearch] = useState('');
  const [debouncedCampusSearch, setDebouncedCampusSearch] = useState('');
  const [campusPage, setCampusPage] = useState(1);
  const [campusPageSize, setCampusPageSize] = useState(15);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkDeactivateIds, setBulkDeactivateIds] = useState<string[] | null>(null);

  const [campusDetail, setCampusDetail] = useState<{
    institution: {
      institutionId: number;
      id: string;
      name: string;
      shortName: string;
      type: string;
      status: string;
      logo: string;
    };
    admins: TenantAdminSummary[];
    counts: {
      totalUsers: number;
      learnersCount: number;
      tutorsCount: number;
      managersCount: number;
      adminsCount: number;
      activeUsers: number;
      inactiveUsers: number;
    };
    users: ManagedUserRecord[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  } | null>(null);

  // Detail Drawer & Live Activity Logs
  const [detailTab, setDetailTab] = useState<UserDetailTab>('overview');
  const detailScrollRef = useRef<HTMLDivElement>(null);
  const [fallbackSelectedUser, setFallbackSelectedUser] = useState<ManagedUserRecord | null>(null);
  const [activityLogs, setActivityLogs] = useState<UserActivityEntry[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [activityRefreshKey, setActivityRefreshKey] = useState(0);

  // Modals
  const [addOpen, setAddOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<ManagedUserRecord | null>(null);
  const [changeRoleTarget, setChangeRoleTarget] = useState<ManagedUserRecord | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<ManagedUserRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedUserRecord | null>(null);
  const [roleSaving, setRoleSaving] = useState(false);
  const [editUser, setEditUser] = useState<ManagedUserRecord | null>(null);

  // Live campus options derived from authoritative tenant summary first, falling back to store
  const campusOptions = useMemo<CampusSelectOption[]>(() => {
    if (tenantSummary?.tenants && tenantSummary.tenants.length > 0) {
      return tenantSummary.tenants.map((t) => ({
        id: t.institutionId,
        label: t.name,
        shortName: t.shortName,
      }));
    }
    return institutions
      .map((inst) => ({
        id: institutionNumericId(inst.id),
        label: inst.name,
        shortName: inst.shortName,
      }))
      .filter((inst) => inst.id > 0);
  }, [tenantSummary, institutions]);

  // Honor navigation jump from Institutions / Dashboard into a specific campus
  useEffect(() => {
    if (focusedUserInstitutionId && focusedUserInstitutionId > 0) {
      setActiveCampusId(focusedUserInstitutionId);
      setCampusRoleTab('all');
      setCampusUserStatusFilter('All');
      setCampusUserSearch('');
      setDebouncedCampusSearch('');
      setCampusPage(1);
      setSelectedIds(new Set());
      setFocusedUserInstitutionId(null);
    }
  }, [focusedUserInstitutionId, setFocusedUserInstitutionId]);

  // Debounce Level 2 search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCampusSearch(campusUserSearch.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [campusUserSearch]);

  // Debounced Level 1 Cross-Campus Quick User Lookup
  useEffect(() => {
    const q = globalQuery.trim();
    if (q.length < 2) {
      setGlobalResults([]);
      setGlobalSearching(false);
      setGlobalSearchError(null);
      return;
    }

    let active = true;
    setGlobalSearching(true);
    setGlobalSearchError(null);
    const timer = setTimeout(() => {
      superadminApi
        .searchUsers(q)
        .then((res) => {
          if (!active) return;
          if (res?.success && Array.isArray(res.data)) {
            setGlobalResults(res.data as CrossCampusUserHit[]);
          } else {
            setGlobalResults([]);
          }
        })
        .catch((err: unknown) => {
          if (!active) return;
          setGlobalSearchError(err instanceof Error ? err.message : 'Cross-campus search failed.');
          setGlobalResults([]);
        })
        .finally(() => {
          if (active) setGlobalSearching(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [globalQuery]);

  // Fetch Level 1 Campus Summary
  useEffect(() => {
    let active = true;
    setSummaryLoading(true);
    superadminApi
      .getTenantUsersSummary()
      .then((res) => {
        if (active && res?.success && res.data) {
          setTenantSummary(res.data);
        }
      })
      .catch(() => {
        if (active) notify('Failed to load campus directory summary.', 'error');
      })
      .finally(() => {
        if (active) setSummaryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey, notify]);

  // Fetch Level 2 Campus Users
  useEffect(() => {
    if (activeCampusId === null) return;
    let active = true;
    setCampusUsersLoading(true);
    superadminApi
      .getTenantUsers(activeCampusId, {
        role: campusRoleTab,
        status: campusUserStatusFilter,
        search: debouncedCampusSearch,
        page: campusPage,
        limit: campusPageSize,
      })
      .then((res) => {
        if (active && res?.success && res.data) {
          setCampusDetail(res.data);
        }
      })
      .catch(() => {
        if (active) notify('Failed to load users for this campus.', 'error');
      })
      .finally(() => {
        if (active) setCampusUsersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    activeCampusId,
    campusRoleTab,
    campusUserStatusFilter,
    debouncedCampusSearch,
    campusPage,
    campusPageSize,
    refreshKey,
    notify,
  ]);

  // Clear row selection when switching campus or filter scope
  useEffect(() => {
    setSelectedIds(new Set());
  }, [activeCampusId, campusRoleTab, campusUserStatusFilter, debouncedCampusSearch]);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    return (
      campusDetail?.users.find((u) => u.id === selectedId) ??
      users.find((u) => u.id === selectedId) ??
      (fallbackSelectedUser?.id === selectedId ? fallbackSelectedUser : null)
    );
  }, [campusDetail, users, selectedId, fallbackSelectedUser]);

  // Keep fallbackSelectedUser synced when authoritative campus row loads
  useEffect(() => {
    if (!selectedId) {
      setFallbackSelectedUser(null);
      return;
    }
    const found = campusDetail?.users.find((u) => u.id === selectedId);
    if (found) {
      setFallbackSelectedUser(found);
    }
  }, [campusDetail, selectedId]);

  useEffect(() => {
    detailScrollRef.current?.scrollTo({ top: 0 });
  }, [selected?.id, detailTab]);

  // Fetch real per-user audit logs when Activity tab is active
  useEffect(() => {
    if (detailTab !== 'activity' || !selected?.id || !/^\d+$/.test(selected.id)) {
      return;
    }
    let active = true;
    setActivityLoading(true);
    setActivityError(null);
    superadminApi
      .getUserActivity(selected.id)
      .then((res) => {
        if (!active) return;
        if (res?.success && Array.isArray(res.data)) {
          setActivityLogs(res.data as UserActivityEntry[]);
        } else {
          setActivityLogs([]);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setActivityError(err instanceof Error ? err.message : 'Failed to load activity log.');
        setActivityLogs([]);
      })
      .finally(() => {
        if (active) setActivityLoading(false);
      });
    return () => {
      active = false;
    };
  }, [detailTab, selected?.id, activityRefreshKey, refreshKey]);

  const filteredTenants = useMemo(() => {
    const list = tenantSummary?.tenants ?? [];
    const q = campusSearch.trim().toLowerCase();
    return list.filter((t) => {
      if (campusStatusFilter !== 'All' && t.status !== campusStatusFilter) return false;
      if (!q) return true;
      const adminMatch = t.admins.some(
        (a) => a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q)
      );
      return (
        t.name.toLowerCase().includes(q) ||
        t.shortName.toLowerCase().includes(q) ||
        t.type.toLowerCase().includes(q) ||
        adminMatch
      );
    });
  }, [tenantSummary, campusSearch, campusStatusFilter]);

  const patchUserInState = useCallback(
    (userId: string, patch: Partial<ManagedUserRecord>) => {
      syncUsersFromServer((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, ...patch } : u))
      );
      setCampusDetail((prev) =>
        prev
          ? { ...prev, users: prev.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)) }
          : null
      );
      setFallbackSelectedUser((prev) =>
        prev && prev.id === userId ? { ...prev, ...patch } : prev
      );
    },
    [syncUsersFromServer]
  );

  const removeUserFromState = useCallback(
    (userId: string) => {
      syncUsersFromServer((prev) => prev.filter((u) => u.id !== userId));
      setCampusDetail((prev) =>
        prev ? { ...prev, users: prev.users.filter((u) => u.id !== userId) } : null
      );
      setSelectedIds((prev) => {
        if (!prev.has(userId)) return prev;
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
      if (selectedId === userId) {
        setSelectedId(null);
        setFallbackSelectedUser(null);
      }
    },
    [syncUsersFromServer, selectedId, setSelectedId]
  );

  const applyUserStatus = async (
    user: ManagedUserRecord,
    nextStatus: 'Active' | 'Inactive'
  ): Promise<boolean> => {
    const prevStatus = user.status;
    patchUserInState(user.id, { status: nextStatus });
    if (/^\d+$/.test(user.id)) {
      try {
        const res = await superadminApi.updateUser(user.id, { status: nextStatus });
        if (!res?.success) {
          throw new Error(res?.message || 'Failed to update account status.');
        }
        setRefreshKey((k) => k + 1);
      } catch (err: unknown) {
        patchUserInState(user.id, { status: prevStatus });
        notify(
          err instanceof Error ? err.message : 'Failed to update account status.',
          'error'
        );
        return false;
      }
    }
    notify(
      nextStatus === 'Inactive'
        ? `${user.name} deactivated and active sessions revoked.`
        : `${user.name} is now Active.`,
      'success'
    );
    return true;
  };

  const toggleUserStatus = (user: ManagedUserRecord) => {
    if (user.role === 'System Admin') {
      notify('The platform Super Admin account cannot be deactivated.', 'error');
      return;
    }
    if (user.status === 'Active') {
      setDeactivateTarget(user);
      return;
    }
    void applyUserStatus(user, 'Active');
  };

  const updateUserRole = async (user: ManagedUserRecord, nextRole: UserRoleLabel) => {
    if (roleSaving || user.role === nextRole) return;
    if (user.role === 'System Admin') {
      notify('The platform Super Admin role cannot be changed.', 'error');
      return;
    }
    const prevRole = user.role;
    const prevTone = user.roleTone;
    setRoleSaving(true);
    patchUserInState(user.id, { role: nextRole, roleTone: roleToneMap[nextRole] });
    try {
      if (/^\d+$/.test(user.id)) {
        const res = await superadminApi.updateUser(user.id, { role: nextRole });
        if (!res?.success) {
          throw new Error(res?.message || 'Failed to update user role.');
        }
        setRefreshKey((k) => k + 1);
      }
      notify(
        `Updated ${user.name}'s role to ${nextRole}. Active sessions were signed out.`,
        'success'
      );
    } catch (err: unknown) {
      patchUserInState(user.id, { role: prevRole, roleTone: prevTone });
      notify(err instanceof Error ? err.message : 'Failed to update user role.', 'error');
    } finally {
      setRoleSaving(false);
    }
  };

  const handleBulkStatus = async (ids: string[], nextStatus: 'Active' | 'Inactive') => {
    if (ids.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      const res = await superadminApi.bulkUpdateUsersStatus(ids, nextStatus);
      if (!res?.success) {
        throw new Error(res?.message || 'Bulk status update failed.');
      }
      const updatedIds: string[] = Array.isArray(res.data?.ids) ? res.data.ids.map(String) : ids;
      const updatedSet = new Set(updatedIds);
      syncUsersFromServer((prev) =>
        prev.map((u) => (updatedSet.has(u.id) ? { ...u, status: nextStatus } : u))
      );
      setCampusDetail((prev) =>
        prev
          ? {
              ...prev,
              users: prev.users.map((u) =>
                updatedSet.has(u.id) ? { ...u, status: nextStatus } : u
              ),
            }
          : null
      );
      setSelectedIds(new Set());
      setRefreshKey((k) => k + 1);
      const skipped = Number(res.data?.skippedProtectedCount || 0);
      notify(
        `${updatedIds.length} user(s) updated to ${nextStatus}.${
          skipped > 0 ? ` (${skipped} protected account skipped)` : ''
        }`,
        'success'
      );
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Bulk status update failed.', 'error');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDeleteUser = async (user: ManagedUserRecord) => {
    try {
      const res = await superadminApi.deleteUser(user.id);
      if (!res?.success) {
        throw new Error(res?.message || 'Failed to delete user account.');
      }
      removeUserFromState(user.id);
      setDeleteTarget(null);
      setRefreshKey((k) => k + 1);
      notify(`${user.name} (${user.email}) was permanently deleted.`, 'success');
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to delete user account.', 'error');
    }
  };

  const jumpToGlobalUser = (hit: CrossCampusUserHit) => {
    const preview: ManagedUserRecord = {
      id: hit.id,
      code: hit.code,
      name: hit.name,
      avatar: hit.avatar,
      largeAvatar: hit.avatar,
      email: hit.email,
      phone: hit.phone,
      dob: 'Not set',
      gender: 'Not Specified',
      institutionId: hit.institutionId,
      institutionName: hit.institutionName,
      institutionSubName: hit.institutionShortName,
      institutionTypeLabel: 'Institution',
      institutionLogo: '',
      role: hit.role,
      roleTone: hit.roleTone,
      programEnrollment: 'Loading…',
      batchInfo: '',
      status: hit.status,
      lastActiveDate: 'Not yet',
      lastActiveTime: '',
      accountCreated: 'Loading…',
      twoFactorEnabled: false,
    };
    setFallbackSelectedUser(preview);
    setActiveCampusId(hit.institutionId);
    setCampusRoleTab('all');
    setCampusUserStatusFilter('All');
    setCampusUserSearch(hit.email);
    setDebouncedCampusSearch(hit.email);
    setCampusPage(1);
    setDetailTab('overview');
    setSelectedId(hit.id);
    setGlobalQuery('');
    setGlobalResults([]);
  };

  const userColumns = useMemo(
    () => [
      {
        key: 'name',
        header: 'Name',
        render: (r: ManagedUserRecord) => (
          <div className="flex items-center gap-2.5">
            <Avatar name={r.name} src={r.avatar} size="sm" />
            <div className="leading-tight min-w-0">
              <p className="font-bold text-slate-800 truncate">{r.name}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">ID: {r.code}</p>
            </div>
          </div>
        ),
      },
      {
        key: 'email',
        header: 'Email',
        render: (r: ManagedUserRecord) => <span className="text-slate-600">{r.email}</span>,
      },
      {
        key: 'program',
        header: 'Program / Batch',
        render: (r: ManagedUserRecord) => (
          <div className="leading-tight text-slate-700">
            <p className="font-medium">{r.programEnrollment || 'Not enrolled'}</p>
            <p className="text-[10.5px] text-slate-400">{r.batchInfo || 'Unassigned'}</p>
          </div>
        ),
      },
      {
        key: 'role',
        header: 'Role',
        render: (r: ManagedUserRecord) => <Badge tone={r.roleTone}>{r.role}</Badge>,
      },
      {
        key: 'status',
        header: 'Status',
        align: 'center' as const,
        render: (r: ManagedUserRecord) => (
          <Badge tone={r.status === 'Active' ? 'green' : 'red'}>{r.status}</Badge>
        ),
      },
      {
        key: 'lastActive',
        header: 'Last Active',
        render: (r: ManagedUserRecord) => (
          <div className="leading-tight text-slate-600">
            <p>{r.lastActiveDate}</p>
            <p className="text-[10.5px] text-slate-400">{r.lastActiveTime}</p>
          </div>
        ),
      },
    ],
    []
  );

  const buildUserRowActions = (r: ManagedUserRecord) => {
    const actions: Array<{ label: string; danger?: boolean; onClick: () => void }> = [
      { label: 'View Profile', onClick: () => setSelectedId(r.id) },
      { label: 'Edit / Transfer Campus', onClick: () => setEditUser(r) },
      { label: 'Reset Password', onClick: () => setResetTarget(r) },
    ];
    if (r.role !== 'System Admin') {
      actions.push(
        {
          label: 'Change Role',
          onClick: () => setChangeRoleTarget(r),
        },
        {
          label: r.status === 'Active' ? 'Deactivate User' : 'Activate User',
          danger: r.status === 'Active',
          onClick: () => toggleUserStatus(r),
        },
        {
          label: 'Delete Permanently',
          danger: true,
          onClick: () => setDeleteTarget(r),
        }
      );
    }
    return actions;
  };

  const visibleCampusRows = campusDetail?.users ?? [];
  const toggleRowSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisibleRows = () => {
    const pageIds = visibleCampusRows.map((u) => u.id);
    const allChecked = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allChecked) {
        pageIds.forEach((id) => next.delete(id));
      } else {
        pageIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const campusCounts = campusDetail?.counts;

  return (
    <SuperadminPage
      splitScroll={Boolean(selected)}
      aside={
        selected ? (
          <Panel
            key={selected.id}
            className="relative animate-detail-enter xl:h-full xl:flex xl:flex-col xl:overflow-hidden"
            bodyClassName="p-0 flex flex-col flex-1 min-h-0"
          >
            {/* Pinned Profile Header & Detail Tabs */}
            <div className="shrink-0 px-4 pt-4 bg-white rounded-t-2xl">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close user detail panel"
                title="Close user detail panel"
                className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 pr-7">
                <Avatar
                  name={selected.name}
                  src={selected.largeAvatar ?? selected.avatar}
                  size="lg"
                  className="ring-1 ring-slate-200 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-extrabold text-[#111C4E] truncate">
                      {selected.name}
                    </h2>
                    <Badge tone={selected.status === 'Active' ? 'green' : 'red'}>
                      {selected.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {selected.role} · ID: {selected.code}
                  </p>
                </div>
              </div>

              <TabBar
                ariaLabel="User detail sections"
                className="mt-3"
                tabs={[
                  { key: 'overview', label: 'Overview' },
                  { key: 'permissions', label: 'Permissions' },
                  { key: 'activity', label: 'Activity' },
                ]}
                active={detailTab}
                onChange={setDetailTab}
              />
            </div>

            {/* Independent Scrollable Detail Content */}
            <div
              ref={detailScrollRef}
              className="flex-1 min-h-0 overflow-y-auto px-4 py-3.5 thin-scrollbar"
            >
              {detailTab === 'overview' && (
                <>
                  {/* Personal Information */}
                  <div className="space-y-2.5 text-[11px]">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-extrabold text-[#111C4E]">
                        Personal Information
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditUser(selected)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                    </div>

                    <dl className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-slate-500 shrink-0">Full Name</dt>
                        <dd className="font-semibold text-slate-800 text-right truncate">
                          {selected.name}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-slate-500 shrink-0">Email</dt>
                        <dd className="font-medium text-slate-700 text-right truncate">
                          {selected.email}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-slate-500 shrink-0">Phone Number</dt>
                        <dd className="font-medium text-slate-700 text-right">
                          {selected.phone}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-slate-500 shrink-0">Date of Birth</dt>
                        <dd className="font-medium text-slate-700 text-right">
                          {selected.dob}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-slate-500 shrink-0">Gender</dt>
                        <dd className="font-medium text-slate-700 text-right">
                          {selected.gender}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Institution & Role */}
                  <div className="mt-4 pt-3.5 border-t border-slate-100 text-[11px] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-extrabold text-[#111C4E]">
                        Institution &amp; Role
                      </h3>
                      {selected.role !== 'System Admin' && (
                        <button
                          type="button"
                          onClick={() => setEditUser(selected)}
                          className="text-[10.5px] font-bold text-blue-600 hover:underline cursor-pointer"
                        >
                          Transfer Campus
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        name={selected.institutionName}
                        src={selected.institutionLogo}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 leading-tight">
                          {selected.institutionName} {selected.institutionSubName}
                        </p>
                        <p className="text-[10.5px] text-slate-500 mt-0.5">
                          {selected.institutionTypeLabel}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Role</span>
                      <Badge tone={selected.roleTone}>{selected.role}</Badge>
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-slate-500 shrink-0">Program Enrollment</span>
                      <div className="text-right min-w-0">
                        <p className="font-semibold text-slate-800 truncate">
                          {selected.programEnrollment}
                        </p>
                        <p className="text-[10.5px] text-slate-500 truncate">
                          {selected.batchInfo}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Account Details */}
                  <div className="mt-4 pt-3.5 border-t border-slate-100 text-[11px] space-y-2">
                    <h3 className="text-xs font-extrabold text-[#111C4E]">Account Details</h3>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 shrink-0">Username</span>
                      <span className="font-medium text-slate-700 truncate text-right">
                        {selected.email}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 shrink-0">Account Status</span>
                      <Badge tone={selected.status === 'Active' ? 'green' : 'red'}>
                        {selected.status}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 shrink-0">Last Login</span>
                      <span className="font-medium text-slate-700 text-right">
                        {selected.lastActiveDate} {selected.lastActiveTime}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 shrink-0">Account Created</span>
                      <span className="font-medium text-slate-700 text-right">
                        {selected.accountCreated}
                      </span>
                    </div>
                  </div>
                </>
              )}

              {detailTab === 'permissions' && (
                <div className="space-y-3 text-[11px]">
                  <h3 className="text-xs font-extrabold text-[#111C4E]">
                    Role Assignment &amp; RBAC
                  </h3>
                  {selected.role === 'System Admin' ? (
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600">
                      <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-slate-800">Protected Super Admin</p>
                        <p className="text-[10.5px] mt-0.5">
                          The platform Super Admin role is locked and cannot be reassigned or
                          downgraded.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className={roleSaving ? 'opacity-60 pointer-events-none' : ''}>
                        <SelectField
                          label={
                            roleSaving
                              ? 'Assigned Platform Role (Saving…)'
                              : 'Assigned Platform Role'
                          }
                          value={selected.role}
                          options={[
                            { value: 'Learner', label: 'Learner' },
                            { value: 'Tutor', label: 'Tutor' },
                            { value: 'Program Manager', label: 'Program Manager' },
                            { value: 'Institution Admin', label: 'Institution Admin' },
                          ]}
                          onChange={(v) => void updateUserRole(selected, v as UserRoleLabel)}
                        />
                      </div>
                      <p className="text-[10.5px] text-slate-500 leading-relaxed">
                        Changing a user&apos;s role immediately invalidates active sessions so new
                        RBAC permissions apply on their next login.
                      </p>
                    </>
                  )}

                  <div>
                    <p className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Granted Capabilities ({selected.role})
                    </p>
                    <ul className="space-y-1.5">
                      {roleCapabilities[selected.role].map((cap) => (
                        <li
                          key={cap}
                          className="p-2 rounded-lg bg-slate-50/80 border border-slate-100 flex items-start gap-2 text-slate-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {detailTab === 'activity' && (
                <div className="space-y-3 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-extrabold text-[#111C4E]">
                      Live Audit &amp; Activity Log
                    </h3>
                    <button
                      type="button"
                      disabled={activityLoading}
                      onClick={() => setActivityRefreshKey((k) => k + 1)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 text-[10.5px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${activityLoading ? 'animate-spin' : ''}`}
                      />
                      Refresh
                    </button>
                  </div>

                  {/* Lifecycle Summary Strip */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-50/90 border border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        Account Created
                      </p>
                      <p className="font-bold text-slate-700 mt-0.5 truncate">
                        {selected.accountCreated}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50/90 border border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        Last Login
                      </p>
                      <p className="font-bold text-slate-700 mt-0.5 truncate">
                        {selected.lastActiveDate && selected.lastActiveDate !== 'Not yet'
                          ? `${selected.lastActiveDate}${selected.lastActiveTime ? ` · ${selected.lastActiveTime}` : ''}`
                          : 'No login yet'}
                      </p>
                    </div>
                  </div>

                  {activityLoading ? (
                    <div className="space-y-2 py-2">
                      {[1, 2, 3].map((idx) => (
                        <div
                          key={idx}
                          className="h-14 rounded-xl bg-slate-100/80 animate-pulse border border-slate-100"
                        />
                      ))}
                    </div>
                  ) : activityError ? (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                      {activityError}
                    </div>
                  ) : activityLogs.length === 0 ? (
                    <div className="p-5 rounded-xl bg-slate-50/80 border border-dashed border-slate-200 text-center space-y-1.5">
                      <Activity className="w-5 h-5 text-slate-400 mx-auto" />
                      <p className="font-bold text-slate-700">No audit events recorded yet</p>
                      <p className="text-[10.5px] text-slate-500">
                        Login activity, role changes, password resets, and administrative updates
                        for this account will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {activityLogs.map((entry) => (
                        <li
                          key={entry.id}
                          className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Badge tone={actionBadgeTone(entry.action)}>{entry.action}</Badge>
                              <span className="text-[10px] font-bold text-slate-500 uppercase truncate">
                                {entry.resource}
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 shrink-0">
                              <Clock className="w-3 h-3" />
                              {entry.date} · {entry.time}
                            </span>
                          </div>
                          <p className="text-[11px] font-medium text-slate-700 leading-snug break-words">
                            {entry.details || `${entry.action} on ${entry.resource}`}
                          </p>
                          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                            <span className="truncate">By {entry.actor}</span>
                            <span className="font-mono shrink-0">{entry.ipAddress}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Pinned Quick Actions Footer */}
            <div className="shrink-0 px-4 py-3.5 border-t border-slate-100 bg-slate-50/50 rounded-b-2xl space-y-2.5">
              <h3 className="text-xs font-extrabold text-[#111C4E]">Quick Actions</h3>
              <QuickActionList
                columns={2}
                actions={[
                  {
                    label: 'Reset Password',
                    icon: <KeyRound />,
                    tone: 'blue',
                    onClick: () => setResetTarget(selected),
                  },
                  {
                    label: 'Edit User',
                    icon: <Pencil />,
                    tone: 'purple',
                    onClick: () => setEditUser(selected),
                  },
                  {
                    label: 'Change Role',
                    icon: <UserCog />,
                    tone: 'green',
                    onClick: () => setChangeRoleTarget(selected),
                  },
                  {
                    label: selected.status === 'Active' ? 'Deactivate User' : 'Activate User',
                    icon: <Power />,
                    tone: 'red',
                    onClick: () => toggleUserStatus(selected),
                  },
                ]}
              />
              {selected.role !== 'System Admin' && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(selected)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200/80 bg-white hover:bg-rose-50 text-rose-600 text-[11px] font-bold transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Account Permanently
                </button>
              )}
            </div>
          </Panel>
        ) : undefined
      }
    >
      {/* Hero Banner */}
      <PageHero
        icon={<Users />}
        iconTone="purple"
        title="User Management"
        description="Manage subscribed campuses, their Institution Admins, tutors, and learners — strictly isolated per campus."
        image="/image/superadmin/hero-users.png"
        imageAlt="Right Access Right People A Safer, Stronger Platform"
      />

      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200/80 rounded-2xl px-4 py-2.5 shadow-2xs">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <Building2 className="w-4 h-4 text-blue-600" />
          <span>
            Campus Directory ({tenantSummary?.totals.campuses ?? institutions.length} Campuses)
          </span>
          {tenantSummary?.platformAdminsCount ? (
            <Badge tone="purple">
              {tenantSummary.platformAdminsCount} Platform Admin
              {tenantSummary.platformAdminsCount > 1 ? 's' : ''}
            </Badge>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {activeCampusId ? 'Add User to Campus' : 'Add User'}
        </button>
      </div>

      {/* LEVEL 1: Per-Campus Directory */}
      {activeCampusId === null && (
        <>
          <KpiGrid
            items={[
              {
                label: 'Subscribed Campuses',
                value: String(tenantSummary?.totals.campuses ?? institutions.length),
                icon: <Building2 />,
                tone: 'blue',
              },
              {
                label: 'Total Learners',
                value: (tenantSummary?.totals.learners ?? 0).toLocaleString('en-US'),
                icon: <GraduationCap />,
                tone: 'green',
              },
              {
                label: 'Total Tutors',
                value: (tenantSummary?.totals.tutors ?? 0).toLocaleString('en-US'),
                icon: <UserCheck />,
                tone: 'purple',
              },
              {
                label: 'Campus Admins & Managers',
                value: String(
                  (tenantSummary?.totals.admins ?? 0) + (tenantSummary?.totals.managers ?? 0)
                ),
                icon: <Landmark />,
                tone: 'amber',
              },
            ]}
          />

          {/* Cross-Campus Quick User Lookup */}
          <Panel className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-xs font-extrabold text-[#111C4E]">
                    Cross-Campus Quick User Lookup
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Find any learner, tutor, or admin across all campuses by name, email, or phone
                    and jump straight into their profile.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Type at least 2 characters (e.g. email, name, or phone)…"
                aria-label="Search users across all campuses"
                className="w-full pl-9 pr-9 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-colors"
              />
              {globalSearching ? (
                <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
              ) : globalQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setGlobalQuery('');
                    setGlobalResults([]);
                    setGlobalSearchError(null);
                  }}
                  aria-label="Clear global user search"
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>

            {globalSearchError ? (
              <p className="text-xs text-rose-600 font-medium">{globalSearchError}</p>
            ) : globalQuery.trim().length >= 2 && !globalSearching ? (
              globalResults.length === 0 ? (
                <div className="py-4 px-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                  No users found matching &ldquo;{globalQuery.trim()}&rdquo; across any campus.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden bg-white max-h-72 overflow-y-auto thin-scrollbar">
                  {globalResults.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      onClick={() => jumpToGlobalUser(hit)}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-blue-50/50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={hit.name} src={hit.avatar} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-slate-800 truncate">
                              {hit.name}
                            </span>
                            <Badge tone={hit.roleTone}>{hit.role}</Badge>
                            <Badge tone={hit.status === 'Active' ? 'green' : 'red'}>
                              {hit.status}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {hit.email}
                            {hit.phone && hit.phone !== 'Not set' ? ` · ${hit.phone}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[10.5px] font-bold">
                          <Building2 className="w-3 h-3 text-slate-400" />
                          {hit.institutionShortName || hit.institutionName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600">
                          Open
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )
            ) : null}
          </Panel>

          {/* Campus Directory Cards */}
          <Panel className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={campusSearch}
                  onChange={(e) => setCampusSearch(e.target.value)}
                  placeholder="Filter campuses by name, code, type, or admin…"
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={campusStatusFilter}
                  onChange={(e) => setCampusStatusFilter(e.target.value)}
                  aria-label="Filter campus status"
                  className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700"
                >
                  <option value="All">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            {summaryLoading && !tenantSummary ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-56 rounded-2xl border border-slate-100 bg-slate-50/70 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredTenants.length === 0 ? (
              <div className="py-12 text-center rounded-2xl border border-dashed border-slate-200">
                <p className="text-xs font-bold text-slate-700">
                  No campuses match the current filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCampusSearch('');
                    setCampusStatusFilter('All');
                  }}
                  className="mt-2 text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredTenants.map((tenant) => {
                  const openCampus = () => {
                    setSelectedId(null);
                    setActiveCampusId(tenant.institutionId);
                    setCampusRoleTab('all');
                    setCampusUserStatusFilter('All');
                    setCampusUserSearch('');
                    setDebouncedCampusSearch('');
                    setCampusPage(1);
                    setSelectedIds(new Set());
                  };
                  return (
                    <div
                      key={tenant.institutionId}
                      className="rounded-2xl border border-slate-200/90 bg-white p-4 flex flex-col justify-between gap-3.5 hover:border-blue-300 hover:shadow-sm transition-all"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar name={tenant.name} src={tenant.logo} size="md" />
                            <div className="min-w-0">
                              <h3 className="text-xs font-extrabold text-[#111C4E] leading-snug truncate">
                                {tenant.name}
                              </h3>
                              <p className="text-[10.5px] text-slate-500 truncate">
                                {tenant.shortName ? `${tenant.shortName} · ` : ''}
                                {tenant.type}
                              </p>
                            </div>
                          </div>
                          <Badge tone={tenant.status === 'Active' ? 'green' : 'amber'}>
                            {tenant.status}
                          </Badge>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-50/90 border border-slate-100 space-y-1.5">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Campus Administrators
                          </p>
                          {tenant.admins.length === 0 ? (
                            <p className="text-[11px] font-semibold text-amber-700">
                              No active administrator assigned
                            </p>
                          ) : (
                            <div className="space-y-1">
                              {tenant.admins.slice(0, 2).map((adm) => (
                                <div
                                  key={adm.id}
                                  className="flex items-center justify-between gap-2 text-[11px]"
                                >
                                  <span className="font-bold text-slate-700 truncate">
                                    {adm.name}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 truncate max-w-[160px]">
                                    <Mail className="w-3 h-3 shrink-0" />
                                    {adm.email}
                                  </span>
                                </div>
                              ))}
                              {tenant.admins.length > 2 && (
                                <p className="text-[10px] text-blue-600 font-semibold">
                                  +{tenant.admins.length - 2} more admin / manager
                                  {tenant.admins.length - 2 > 1 ? 's' : ''}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div className="p-2 rounded-xl bg-blue-50/60 border border-blue-100 text-center">
                            <p className="text-sm font-extrabold text-[#111C4E]">
                              {tenant.learnersCount}
                            </p>
                            <p className="text-[10px] text-slate-500 font-semibold">Learners</p>
                          </div>
                          <div className="p-2 rounded-xl bg-purple-50/60 border border-purple-100 text-center">
                            <p className="text-sm font-extrabold text-[#111C4E]">
                              {tenant.tutorsCount}
                            </p>
                            <p className="text-[10px] text-slate-500 font-semibold">Tutors</p>
                          </div>
                          <div className="p-2 rounded-xl bg-amber-50/60 border border-amber-100 text-center">
                            <p className="text-sm font-extrabold text-[#111C4E]">
                              {tenant.adminsCount + tenant.managersCount}
                            </p>
                            <p className="text-[10px] text-slate-500 font-semibold">Admins</p>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500">
                          Active:{' '}
                          <strong className="text-emerald-700">{tenant.activeUsers}</strong> /{' '}
                          {tenant.totalUsers}
                        </span>
                        <button
                          type="button"
                          onClick={openCampus}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <span>Manage Users</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </>
      )}

      {/* LEVEL 2: Campus-Scoped Users Drill-Down */}
      {activeCampusId !== null && (
        <>
          <Panel className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCampusId(null);
                    setSelectedId(null);
                    setSelectedIds(new Set());
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  All Campuses
                </button>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar
                    name={campusDetail?.institution.name || `Institution #${activeCampusId}`}
                    src={campusDetail?.institution.logo}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-extrabold text-[#111C4E] truncate">
                        {campusDetail?.institution.name || `Institution #${activeCampusId}`}
                      </h2>
                      {campusDetail?.institution.shortName && (
                        <Badge tone="blue">{campusDetail.institution.shortName}</Badge>
                      )}
                      {campusDetail?.institution.status && (
                        <Badge
                          tone={campusDetail.institution.status === 'Active' ? 'green' : 'amber'}
                        >
                          {campusDetail.institution.status}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {campusDetail?.admins && campusDetail.admins.length > 0
                        ? `Campus Admins: ${campusDetail.admins
                            .map((a) => `${a.name} (${a.email})`)
                            .join(' · ')}`
                        : 'No active administrator assigned to this campus'}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={visibleCampusRows.length === 0}
                onClick={() => {
                  const slug = (
                    campusDetail?.institution.shortName || `campus-${activeCampusId}`
                  )
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-');
                  downloadUsersCsv(visibleCampusRows, `${slug}-users-page-${campusPage}.csv`);
                  notify(`Exported ${visibleCampusRows.length} user(s) to CSV.`, 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </Panel>

          <KpiGrid
            items={[
              {
                label: 'Total Users',
                value: String(campusCounts?.totalUsers ?? 0),
                icon: <Users />,
                tone: 'blue',
              },
              {
                label: 'Learners',
                value: String(campusCounts?.learnersCount ?? 0),
                icon: <GraduationCap />,
                tone: 'green',
              },
              {
                label: 'Tutors',
                value: String(campusCounts?.tutorsCount ?? 0),
                icon: <UserCheck />,
                tone: 'purple',
              },
              {
                label: 'Active Accounts',
                value: String(campusCounts?.activeUsers ?? 0),
                icon: <CheckCircle2 />,
                tone: 'amber',
              },
            ]}
          />

          <Panel className="space-y-4">
            <TabBar
              ariaLabel="Filter campus users by role"
              tabs={[
                {
                  key: 'all',
                  label: `All Users (${campusCounts?.totalUsers ?? 0})`,
                  icon: <Users />,
                },
                {
                  key: 'Learner',
                  label: `Learners (${campusCounts?.learnersCount ?? 0})`,
                  icon: <GraduationCap />,
                },
                {
                  key: 'Tutor',
                  label: `Tutors (${campusCounts?.tutorsCount ?? 0})`,
                  icon: <UserCheck />,
                },
                {
                  key: 'Program Manager',
                  label: `Program Managers (${campusCounts?.managersCount ?? 0})`,
                  icon: <UserCog />,
                },
                {
                  key: 'Institution Admin',
                  label: `Institution Admins (${campusCounts?.adminsCount ?? 0})`,
                  icon: <Landmark />,
                },
              ]}
              active={campusRoleTab}
              onChange={(k) => {
                setCampusRoleTab(k as RoleTab);
                setCampusPage(1);
              }}
            />

            <FilterBar
              search={{
                value: campusUserSearch,
                onChange: (v) => {
                  setCampusUserSearch(v);
                  setCampusPage(1);
                },
                placeholder: 'Search learners, tutors, or admins in this campus…',
              }}
              filters={[
                {
                  id: 'campus-user-status',
                  label: 'Status',
                  value: campusUserStatusFilter,
                  options: [
                    { value: 'All', label: 'All Status' },
                    { value: 'Active', label: 'Active' },
                    { value: 'Inactive', label: 'Inactive' },
                  ],
                  onChange: (v) => {
                    setCampusUserStatusFilter(v);
                    setCampusPage(1);
                  },
                },
              ]}
              activeFilterCount={campusUserStatusFilter !== 'All' ? 1 : 0}
              onClear={() => {
                setCampusUserSearch('');
                setCampusUserStatusFilter('All');
                setCampusRoleTab('all');
                setCampusPage(1);
              }}
            />

            {campusUsersLoading && !campusDetail ? (
              <div className="space-y-2 py-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-12 rounded-xl bg-slate-100/70 animate-pulse border border-slate-100"
                  />
                ))}
              </div>
            ) : (
              <DataTable
                caption="Campus users"
                rows={visibleCampusRows}
                getRowId={(r) => r.id}
                getRowLabel={(r) => r.name}
                activeRowId={selected?.id}
                onRowClick={(r) => setSelectedId(r.id)}
                selection={{
                  selectedIds,
                  onToggle: toggleRowSelection,
                  onToggleAll: toggleAllVisibleRows,
                  onClear: () => setSelectedIds(new Set()),
                }}
                bulkActions={[
                  {
                    label: bulkBusy ? 'Updating…' : 'Activate',
                    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                    onClick: (ids) => void handleBulkStatus(ids, 'Active'),
                  },
                  {
                    label: 'Deactivate',
                    icon: <Power className="w-3.5 h-3.5" />,
                    danger: true,
                    onClick: (ids) => setBulkDeactivateIds(ids),
                  },
                  {
                    label: 'Export Selected CSV',
                    icon: <Download className="w-3.5 h-3.5" />,
                    onClick: (ids) => {
                      const idSet = new Set(ids);
                      const picked = visibleCampusRows.filter((u) => idSet.has(u.id));
                      if (picked.length === 0) return;
                      const slug = (
                        campusDetail?.institution.shortName || `campus-${activeCampusId}`
                      )
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-');
                      downloadUsersCsv(picked, `${slug}-selected-users.csv`);
                      notify(`Exported ${picked.length} selected user(s) to CSV.`, 'success');
                    },
                  },
                ]}
                onResetFilters={() => {
                  setCampusUserSearch('');
                  setCampusUserStatusFilter('All');
                  setCampusRoleTab('all');
                  setCampusPage(1);
                }}
                columns={userColumns}
                rowActions={buildUserRowActions}
              />
            )}

            <Pagination
              from={
                (campusDetail?.meta.total ?? 0) === 0
                  ? 0
                  : ((campusDetail?.meta.page ?? 1) - 1) *
                      (campusDetail?.meta.limit ?? campusPageSize) +
                    1
              }
              to={Math.min(
                campusDetail?.meta.total ?? 0,
                (campusDetail?.meta.page ?? 1) * (campusDetail?.meta.limit ?? campusPageSize)
              )}
              total={campusDetail?.meta.total ?? 0}
              noun="users"
              page={campusDetail?.meta.page ?? campusPage}
              pageCount={campusDetail?.meta.totalPages ?? 1}
              onPageChange={(p) => setCampusPage(p)}
              pageSize={campusPageSize}
              pageSizeOptions={[10, 15, 25, 50]}
              onPageSizeChange={(sz) => {
                setCampusPageSize(sz);
                setCampusPage(1);
              }}
            />
          </Panel>
        </>
      )}

      {/* Dialogs */}
      {resetTarget ? (
        <ResetPasswordDialog
          user={resetTarget}
          onClose={() => setResetTarget(null)}
          onActivateFirst={async () => {
            const ok = await applyUserStatus(resetTarget, 'Active');
            if (ok) {
              setResetTarget((prev) => (prev ? { ...prev, status: 'Active' } : null));
            }
          }}
          onSuccess={(message) => {
            setActivityRefreshKey((k) => k + 1);
            notify(message, 'success');
          }}
        />
      ) : null}

      {changeRoleTarget ? (
        <ChangeRoleDialog
          user={changeRoleTarget}
          onClose={() => setChangeRoleTarget(null)}
          onConfirm={async (nextRole) => {
            await updateUserRole(changeRoleTarget, nextRole);
          }}
        />
      ) : null}

      {deactivateTarget ? (
        <ConfirmDeactivateDialog
          user={deactivateTarget}
          onClose={() => setDeactivateTarget(null)}
          onConfirm={async () => {
            const ok = await applyUserStatus(deactivateTarget, 'Inactive');
            if (ok) setDeactivateTarget(null);
          }}
        />
      ) : null}

      {bulkDeactivateIds ? (
        <ConfirmBulkDeactivateDialog
          count={bulkDeactivateIds.length}
          onClose={() => setBulkDeactivateIds(null)}
          onConfirm={async () => {
            const ids = bulkDeactivateIds;
            await handleBulkStatus(ids, 'Inactive');
            setBulkDeactivateIds(null);
          }}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDeleteUserDialog
          user={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => handleDeleteUser(deleteTarget)}
        />
      ) : null}

      {editUser ? (
        <EditUserDialog
          user={editUser}
          campusOptions={campusOptions}
          onClose={() => setEditUser(null)}
          onSave={(next, meta) => {
            if (meta.transferredCampus && activeCampusId !== null && next.institutionId !== activeCampusId) {
              // User moved to another campus — update store and remove from currently viewed campus table
              syncUsersFromServer((prev) =>
                prev.map((u) => (u.id === next.id ? { ...u, ...next } : u))
              );
              setCampusDetail((prev) =>
                prev ? { ...prev, users: prev.users.filter((u) => u.id !== next.id) } : null
              );
              if (selectedId === next.id) {
                setSelectedId(null);
                setFallbackSelectedUser(null);
              }
              setRefreshKey((k) => k + 1);
              setEditUser(null);
              notify(
                `${next.name} was transferred to ${next.institutionName}. Active sessions revoked.`,
                'success'
              );
              return;
            }
            patchUserInState(next.id, next);
            setRefreshKey((k) => k + 1);
            setEditUser(null);
            notify(
              meta.sessionRevoked
                ? `${next.name} updated and active sessions revoked.`
                : `${next.name} profile saved.`,
              'success'
            );
          }}
          onError={(message) => notify(message, 'error')}
        />
      ) : null}

      {addOpen ? (
        <AddUserDialog
          campusOptions={campusOptions}
          lockedInstitutionId={activeCampusId ?? undefined}
          lockedInstitutionLabel={campusDetail?.institution.name}
          onClose={() => setAddOpen(false)}
          onCreated={(user) => {
            syncUsersFromServer((prev) =>
              prev.some((row) => row.email.toLowerCase() === user.email.toLowerCase())
                ? prev
                : [user, ...prev]
            );
            setSelectedId(user.id);
            setCampusPage(1);
            setRefreshKey((k) => k + 1);
            setAddOpen(false);
            notify(`${user.name} created and ready to sign in.`, 'success');
          }}
        />
      ) : null}
    </SuperadminPage>
  );
};
