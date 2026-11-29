import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Landmark,
  PanelRightOpen,
  Pencil,
  Plus,
  Power,
  Settings,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { downloadCsv } from '../../lib/downloadCsv';
import { uploadBinaryFile } from '../../lib/apiClient';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { superadminApi } from '../services/superadminApi';
import { useTableControls } from '../controllers/useTableControls';
import { ManagedUserRecord } from '../models/superadminModel';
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
  Toggle,
  Tone,
  useToast,
} from './ui';

type UserRoleLabel = ManagedUserRecord['role'];
type RoleTab = 'all' | UserRoleLabel;

type UserDetailTab = 'overview' | 'permissions' | 'activity';

const roleToneMap: Record<UserRoleLabel, Tone> = {
  Learner: 'blue',
  Tutor: 'purple',
  'Program Manager': 'green',
  'Institution Admin': 'amber',
  'System Admin': 'red',
};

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

export const UserManagementView: React.FC = () => {
  const notify = useToast();
  const {
    users,
    setUsers,
    selectedUserId: selectedId,
    setSelectedUserId: setSelectedId,
  } = useSuperadminStore();
  const [roleTab, setRoleTab] = useState<RoleTab>('all');
  const [detailTab, setDetailTab] = useState<UserDetailTab>('overview');
  const [institutionFilter, setInstitutionFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [editUser, setEditUser] = useState<ManagedUserRecord | null>(null);

  const table = useTableControls({
    rows: users,
    getRowId: (r) => r.id,
    initialPageSize: 8,
    matches: (row, q) => {
      if (roleTab !== 'all' && row.role !== roleTab) return false;
      if (
        institutionFilter !== 'All' &&
        !String(row.institutionName || '').includes(institutionFilter)
      )
        return false;
      if (roleFilter !== 'All' && row.role !== roleFilter) return false;
      if (statusFilter !== 'All' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(row.name || '').toLowerCase().includes(q) ||
        String(row.code || '').toLowerCase().includes(q) ||
        String(row.email || '').toLowerCase().includes(q) ||
        String(row.institutionName || '').toLowerCase().includes(q) ||
        String(row.role || '').toLowerCase().includes(q)
      );
    },
  });

  const selected = useMemo(
    () => (selectedId ? users.find((u) => u.id === selectedId) ?? null : null),
    [users, selectedId],
  );

  const kpiCounts = useMemo(() => {
    const active = users.filter((u) => u.status === 'Active').length;
    const inactive = users.filter((u) => u.status === 'Inactive').length;
    const invited = users.filter((u) => /invited|pending|new/i.test(String(u.status))).length;
    const activePct =
      users.length === 0 ? '0%' : `${Math.round((active / users.length) * 100)}%`;
    return {
      total: users.length.toLocaleString('en-US'),
      active: active.toLocaleString('en-US'),
      inactive: inactive.toLocaleString('en-US'),
      newUsers: invited.toLocaleString('en-US'),
      activePct,
    };
  }, [users]);

  const toggleUserStatus = (user: ManagedUserRecord) => {
    const nextStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u)));
    notify(`${user.name} is now ${nextStatus}.`, 'success');
  };

  const updateUserRole = (user: ManagedUserRecord, nextRole: UserRoleLabel) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === user.id ? { ...u, role: nextRole, roleTone: roleToneMap[nextRole] } : u,
      ),
    );
    notify(`Updated ${user.name}'s role to ${nextRole}.`, 'success');
  };

  const toggleUser2FA = (user: ManagedUserRecord, enabled: boolean) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, twoFactorEnabled: enabled } : u)),
    );
    notify(
      `Two-Factor Authentication ${enabled ? 'enabled' : 'disabled'} for ${user.name}.`,
      'success',
    );
  };

  const issueReset = async (email: string) => {
    try {
      const res = await superadminApi.issuePasswordReset(email);
      const token = res?.data?.resetToken;
      setResetNotice(
        token
          ? `Reset code for ${email}: ${token}. It expires in 15 minutes. No email was sent.`
          : 'A reset code was not returned.',
      );
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Could not create a reset code.', 'info');
    }
  };

  const exportUsers = (ids: string[]) => {
    const chosen = users.filter((user) => ids.includes(user.id));
    if (chosen.length === 0) {
      notify('Select at least one user to export.', 'info');
      return;
    }
    downloadCsv(
      'elingway-users.csv',
      ['Name', 'Email', 'Role', 'Status', 'Institution'],
      chosen.map((user) => [user.name, user.email, user.role, user.status, user.institutionName]),
    );
    notify(`Downloaded ${chosen.length} user rows.`, 'success');
  };

  const resetAllFilters = () => {
    table.setSearch('');
    setRoleTab('all');
    setInstitutionFilter('All');
    setRoleFilter('All');
    setStatusFilter('All');
    table.resetPage();
  };

  const activeFilterCount =
    (institutionFilter !== 'All' ? 1 : 0) +
    (roleFilter !== 'All' ? 1 : 0) +
    (statusFilter !== 'All' ? 1 : 0);

  return (
    <SuperadminPage
      aside={
        selected ? (
          <Panel key={selected.id} className="relative animate-detail-enter">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Close user detail panel"
              title="Close user detail panel"
              className="absolute top-3 right-3 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Profile Header */}
            <div className="flex items-center gap-3 pr-5">
              <Avatar
                name={selected.name}
                src={selected.largeAvatar ?? selected.avatar}
                size="lg"
                className="ring-1 ring-slate-200"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm font-extrabold text-[#111C4E]">{selected.name}</h2>
                  <Badge tone={selected.status === 'Active' ? 'green' : 'red'}>
                    {selected.status}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {selected.role} · ID: {selected.code}
                </p>
              </div>
            </div>

            {/* Detail Tabs */}
            <TabBar
              ariaLabel="User detail sections"
              className="mt-3"
              tabs={[
                { key: 'overview', label: 'Overview' },
                { key: 'permissions', label: 'Roles & Permissions' },
                { key: 'activity', label: 'Activity Log' },
              ]}
              active={detailTab}
              onChange={setDetailTab}
            />

            {detailTab === 'overview' && (
              <>
                {/* Personal Information */}
                <div className="mt-3.5 space-y-2.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-[#111C4E]">Personal Information</h3>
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
                      <dt className="text-slate-500">Full Name</dt>
                      <dd className="font-semibold text-slate-800">{selected.name}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Email</dt>
                      <dd className="font-medium text-slate-700 truncate">{selected.email}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Phone Number</dt>
                      <dd className="font-medium text-slate-700">{selected.phone}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Date of Birth</dt>
                      <dd className="font-medium text-slate-700">{selected.dob}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Gender</dt>
                      <dd className="font-medium text-slate-700">{selected.gender}</dd>
                    </div>
                  </dl>
                </div>

                {/* Institution & Role */}
                <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] space-y-2.5">
                  <h3 className="text-xs font-extrabold text-[#111C4E]">Institution &amp; Role</h3>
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
                    <span className="text-slate-500">Program Enrollment</span>
                    <div className="text-right">
                      <p className="font-semibold text-slate-800">{selected.programEnrollment}</p>
                      <p className="text-[10.5px] text-slate-500">{selected.batchInfo}</p>
                    </div>
                  </div>
                </div>

                {/* Account Details */}
                <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] space-y-2">
                  <h3 className="text-xs font-extrabold text-[#111C4E]">Account Details</h3>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Username</span>
                    <span className="font-medium text-slate-700 truncate">{selected.email}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Account Status</span>
                    <Badge tone={selected.status === 'Active' ? 'green' : 'red'}>
                      {selected.status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Last Login</span>
                    <span className="font-medium text-slate-700">
                      {selected.lastActiveDate} {selected.lastActiveTime}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Account Created</span>
                    <span className="font-medium text-slate-700">{selected.accountCreated}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Two-Factor Authentication</span>
                    <Badge tone={selected.twoFactorEnabled ? 'green' : 'red'}>
                      {selected.twoFactorEnabled ? 'Enabled' : 'Not Enabled'}
                    </Badge>
                  </div>
                </div>
              </>
            )}

            {detailTab === 'permissions' && (
              <div className="mt-3.5 space-y-3 text-[11px]">
                <h3 className="text-xs font-extrabold text-[#111C4E]">Role Assignment &amp; RBAC</h3>
                <SelectField
                  label="Assigned Platform Role"
                  value={selected.role}
                  options={[
                    { value: 'Learner', label: 'Learner' },
                    { value: 'Tutor', label: 'Tutor' },
                    { value: 'Program Manager', label: 'Program Manager' },
                    { value: 'Institution Admin', label: 'Institution Admin' },
                    { value: 'System Admin', label: 'System Admin' },
                  ]}
                  onChange={(v) => updateUserRole(selected, v as UserRoleLabel)}
                />

                <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-800">Require Two-Factor Auth (2FA)</p>
                    <p className="text-[10px] text-slate-500">
                      Enforce OTP verification at sign-in
                    </p>
                  </div>
                  <Toggle
                    label="Two-Factor Authentication"
                    checked={selected.twoFactorEnabled}
                    onChange={(v) => toggleUser2FA(selected, v)}
                  />
                </div>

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
              <div className="mt-3.5 space-y-2.5 text-[11px]">
                <h3 className="text-xs font-extrabold text-[#111C4E]">User Activity Log</h3>
                <ul className="space-y-2">
                  {[
                    {
                      action: 'Account created',
                      detail: selected.accountCreated,
                    },
                    {
                      action: 'Last login',
                      detail:
                        selected.lastActiveDate && selected.lastActiveDate !== 'Not yet'
                          ? `${selected.lastActiveDate}${selected.lastActiveTime ? ` · ${selected.lastActiveTime}` : ''}`
                          : 'No login recorded yet',
                    },
                    {
                      action: 'Program enrollment',
                      detail:
                        selected.programEnrollment && selected.programEnrollment !== 'Not enrolled'
                          ? `${selected.programEnrollment}${
                              selected.batchInfo && selected.batchInfo !== 'Not enrolled'
                                ? ` · ${selected.batchInfo}`
                                : ''
                            }`
                          : 'Not enrolled — assign from Programs / Learners when ready',
                    },
                  ].map((item) => (
                    <li
                      key={item.action}
                      className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-start gap-2.5"
                    >
                      <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-800">{item.action}</p>
                        <p className="text-[10px] text-slate-500">{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Quick Actions */}
            <div className="mt-4 pt-3 border-t border-slate-100">
              <h3 className="text-xs font-extrabold text-[#111C4E] mb-2.5">Quick Actions</h3>
              <QuickActionList
                columns={2}
                actions={[
                  {
                    label: 'Reset Password',
                    icon: <KeyRound />,
                    tone: 'blue',
                    onClick: () => void issueReset(selected.email),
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
                    onClick: () => setDetailTab('permissions'),
                  },
                  {
                    label: selected.status === 'Active' ? 'Deactivate User' : 'Activate User',
                    icon: <Power />,
                    tone: 'red',
                    onClick: () => toggleUserStatus(selected),
                  },
                ]}
              />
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
        description="Manage all users across institutions, including learners, tutors, program managers, and administrators."
        image="/image/superadmin/hero-users.png"
        imageAlt="Right Access Right People A Safer, Stronger Platform"
      />

      {/* 4 KPI Cards */}
      <KpiGrid
        items={[
          {
            label: 'Total Users',
            value: kpiCounts.total,
            icon: <Users />,
            tone: 'blue',
            trend: { direction: 'up', value: '+12%', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Active Users',
            value: kpiCounts.active,
            icon: <UserCheck />,
            tone: 'green',
            trend: { direction: 'up', value: kpiCounts.activePct, text: 'of total users', tone: 'green' },
          },
          {
            label: 'Inactive Users',
            value: kpiCounts.inactive,
            icon: <Clock />,
            tone: 'amber',
          },
          {
            label: (
              <>
                New Users{' '}
                <span className="text-[10px] font-normal text-slate-500">(Invited)</span>
              </>
            ),
            value: kpiCounts.newUsers,
            icon: <UserPlus />,
            tone: 'purple',
          },
        ]}
      />

      {/* Main Table Panel */}
      <Panel className="space-y-4">
        <TabBar
          ariaLabel="Filter users by role"
          tabs={[
            { key: 'all', label: 'All Users', icon: <Users /> },
            { key: 'Learner', label: 'Learners', icon: <GraduationCap /> },
            { key: 'Tutor', label: 'Tutors', icon: <UserCheck /> },
            { key: 'Program Manager', label: 'Program Managers', icon: <UserCog /> },
            { key: 'Institution Admin', label: 'Institution Admins', icon: <Landmark /> },
            { key: 'System Admin', label: 'System Admins', icon: <Settings /> },
          ]}
          active={roleTab}
          onChange={(k) => {
            setRoleTab(k);
            table.resetPage();
          }}
          trailing={
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add User
            </button>
          }
        />

        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search users by name, email, institution, or role...',
          }}
          filters={[
            {
              id: 'institution',
              label: 'Institution',
              value: institutionFilter,
              options: [
                { value: 'All', label: 'All Institutions' },
                { value: 'Universitas Sugeng', label: 'USH' },
                { value: 'SMAK Pelita', label: 'SMAK PNK' },
                { value: 'Global Language', label: 'Global Language Center' },
                { value: 'Institut Teknologi', label: 'ITM' },
              ],
              onChange: (v) => {
                setInstitutionFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'role',
              label: 'Role',
              value: roleFilter,
              options: [
                { value: 'All', label: 'All Roles' },
                { value: 'Learner', label: 'Learner' },
                { value: 'Tutor', label: 'Tutor' },
                { value: 'Program Manager', label: 'Program Manager' },
                { value: 'Institution Admin', label: 'Institution Admin' },
              ],
              onChange: (v) => {
                setRoleFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'status',
              label: 'Status',
              value: statusFilter,
              options: [
                { value: 'All', label: 'All Status' },
                { value: 'Active', label: 'Active' },
                { value: 'Inactive', label: 'Inactive' },
              ],
              onChange: (v) => {
                setStatusFilter(v);
                table.resetPage();
              },
            },
          ]}
          activeFilterCount={activeFilterCount}
          onClear={() => {
            setInstitutionFilter('All');
            setRoleFilter('All');
            setStatusFilter('All');
            table.resetPage();
          }}
          action={
            !selected && users.length > 0 ? (
              <button
                type="button"
                onClick={() => setSelectedId(users[0]!.id)}
                className="inline-flex items-center gap-1.5 px-3 py-[7px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-slate-700 cursor-pointer shrink-0"
              >
                <PanelRightOpen className="w-3.5 h-3.5 text-blue-600" />
                Open Inspector
              </button>
            ) : undefined
          }
        />

        <DataTable
          caption="Platform users"
          rows={table.visibleRows}
          getRowId={(r) => r.id}
          getRowLabel={(r) => r.name}
          selection={table.selection}
          activeRowId={selected?.id}
          onRowClick={(r) => setSelectedId(r.id)}
          onResetFilters={resetAllFilters}
          bulkActions={[
            {
              label: 'Activate',
              icon: <CheckCircle2 className="w-3.5 h-3.5" />,
              onClick: (ids) => {
                const idSet = new Set(ids);
                setUsers((prev) =>
                  prev.map((u) => (idSet.has(u.id) ? { ...u, status: 'Active' } : u)),
                );
                table.selection.onClear?.();
                notify(`Activated ${ids.length} selected user(s).`, 'success');
              },
            },
            {
              label: 'Deactivate',
              icon: <Power className="w-3.5 h-3.5" />,
              danger: true,
              onClick: (ids) => {
                const idSet = new Set(ids);
                setUsers((prev) =>
                  prev.map((u) => (idSet.has(u.id) ? { ...u, status: 'Inactive' } : u)),
                );
                table.selection.onClear?.();
                notify(`Deactivated ${ids.length} selected user(s).`, 'info');
              },
            },
            {
              label: 'Export CSV',
              icon: <Download className="w-3.5 h-3.5" />,
              onClick: (ids) => exportUsers(ids),
            },
          ]}
          columns={[
            {
              key: 'name',
              header: 'Name',
              render: (r) => (
                <div className="flex items-center gap-2.5">
                  <Avatar name={r.name} src={r.avatar} size="sm" />
                  <div className="leading-tight">
                    <p className="font-bold text-slate-800">{r.name}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">ID: {r.code}</p>
                  </div>
                </div>
              ),
            },
            {
              key: 'email',
              header: 'Email',
              render: (r) => <span className="text-slate-600">{r.email}</span>,
            },
            {
              key: 'institution',
              header: 'Institution',
              render: (r) => (
                <div className="flex items-center gap-2">
                  <Avatar name={r.institutionName} src={r.institutionLogo} size="xs" />
                  <div className="leading-tight text-slate-700">
                    <p>{r.institutionName}</p>
                    {r.institutionSubName && <p>{r.institutionSubName}</p>}
                  </div>
                </div>
              ),
            },
            {
              key: 'role',
              header: 'Role',
              render: (r) => <Badge tone={r.roleTone}>{r.role}</Badge>,
            },
            {
              key: 'status',
              header: 'Status',
              align: 'center',
              render: (r) => (
                <Badge tone={r.status === 'Active' ? 'green' : 'red'}>{r.status}</Badge>
              ),
            },
            {
              key: 'lastActive',
              header: 'Last Active',
              render: (r) => (
                <div className="leading-tight text-slate-600">
                  <p>{r.lastActiveDate}</p>
                  <p className="text-[10.5px] text-slate-400">{r.lastActiveTime}</p>
                </div>
              ),
            },
          ]}
          rowActions={(r) => [
            { label: 'View Profile', onClick: () => setSelectedId(r.id) },
            {
              label: 'Reset Password',
              onClick: () => void issueReset(r.email),
            },
            {
              label: r.status === 'Active' ? 'Deactivate User' : 'Activate User',
              danger: r.status === 'Active',
              onClick: () => toggleUserStatus(r),
            },
          ]}
        />

        <Pagination
          from={table.from}
          to={table.to}
          total={table.total}
          noun="users"
          page={table.page}
          pageCount={table.pageCount}
          onPageChange={table.setPage}
          pageSize={table.pageSize}
          pageSizeOptions={[8, 10, 20]}
          onPageSizeChange={table.setPageSize}
        />
      </Panel>
      {resetNotice ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <p>{resetNotice}</p>
          <button
            type="button"
            onClick={() => setResetNotice(null)}
            className="mt-2 text-[11px] font-bold text-amber-800 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      ) : null}
      {editUser ? (
        <EditUserDialog
          user={editUser}
          onClose={() => setEditUser(null)}
          onSave={(next) => {
            setUsers((prev) => prev.map((row) => (row.id === next.id ? { ...row, ...next } : row)));
            setEditUser(null);
            notify(`${next.name} was saved.`, 'success');
          }}
          onError={(message) => notify(message, 'info')}
        />
      ) : null}
      {addOpen ? (
        <AddUserDialog
          onClose={() => setAddOpen(false)}
          onCreated={(user) => {
            setUsers((prev) =>
              prev.some((row) => row.email.toLowerCase() === user.email.toLowerCase())
                ? prev
                : [user, ...prev],
            );
            setSelectedId(user.id);
            setRoleTab('all');
            table.resetPage();
            setAddOpen(false);
            notify(`${user.name} can sign in with the password you set.`, 'success');
          }}
        />
      ) : null}
    </SuperadminPage>
  );
};

function toDateInputValue(dob: string): string {
  if (!dob || dob === 'Not set') return '';
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return '';
  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const dd = String(parsed.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatDobDisplay(iso: string): string {
  if (!iso) return 'Not set';
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return 'Not set';
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function institutionNumericId(id: string): number {
  const n = Number(String(id).replace(/\D/g, ''));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function ProfilePhotoField({
  name,
  avatarUrl,
  previewUrl,
  uploading,
  onPick,
  onClear,
}: {
  name: string;
  avatarUrl: string;
  previewUrl: string;
  uploading: boolean;
  onPick: (file: File) => void;
  onClear: () => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const shown = previewUrl || avatarUrl;

  return (
    <div className="flex items-center gap-3">
      <Avatar name={name || 'User'} src={shown || undefined} size="lg" className="ring-1 ring-slate-200" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-[11px] font-bold text-slate-700">Foto Profil</p>
        <p className="text-[10px] text-slate-400">PNG/JPG/WebP, maks. 2 MB. Opsional.</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            {uploading ? 'Uploading…' : shown ? 'Ganti foto' : 'Upload foto'}
          </button>
          {shown ? (
            <button
              type="button"
              disabled={uploading}
              onClick={onClear}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-rose-100 text-[11px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus
            </button>
          ) : null}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) onPick(file);
          }}
        />
      </div>
    </div>
  );
}

function EditUserDialog({
  user,
  onClose,
  onSave,
  onError,
}: {
  user: ManagedUserRecord;
  onClose: () => void;
  onSave: (user: ManagedUserRecord) => void;
  onError: (message: string) => void;
}) {
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone === 'Not set' ? '' : user.phone);
  const [gender, setGender] = useState(
    user.gender === 'Not Specified' ? '' : user.gender
  );
  const [dateOfBirth, setDateOfBirth] = useState(toDateInputValue(user.dob));
  const [role, setRole] = useState<UserRoleLabel>(user.role);
  const [status, setStatus] = useState(user.status);
  const [avatarUrl, setAvatarUrl] = useState(user.avatar || user.largeAvatar || '');
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const pickAvatar = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      onError('File harus berupa gambar.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      onError('Ukuran foto maksimal 2 MB.');
      return;
    }
    setUploading(true);
    try {
      const localPreview = URL.createObjectURL(file);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return localPreview;
      });
      const uploaded = await uploadBinaryFile(file, 'avatars');
      setAvatarUrl(uploaded.downloadUrl);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Gagal upload foto.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSaving(true);
          void superadminApi
            .updateUser(user.id, {
              name: name.trim(),
              phone: phone.trim(),
              gender: gender || '',
              dateOfBirth: dateOfBirth || '',
              role,
              status,
              avatarUrl: avatarUrl || null,
            })
            .then((res) => {
              if (!res?.success) throw new Error(res?.message || 'Gagal menyimpan user.');
              onSave({
                ...user,
                name: name.trim(),
                phone: phone.trim() || 'Not set',
                gender: gender || 'Not Specified',
                dob: formatDobDisplay(dateOfBirth),
                role,
                roleTone: roleToneMap[role],
                status,
                avatar: avatarUrl || undefined,
                largeAvatar: avatarUrl || undefined,
              });
            })
            .catch((err: unknown) =>
              onError(err instanceof Error ? err.message : 'Gagal menyimpan user.')
            )
            .finally(() => setSaving(false));
        }}
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3 max-h-[92vh] overflow-y-auto"
      >
        <h3 className="text-sm font-extrabold text-slate-800">Edit {user.email}</h3>
        <ProfilePhotoField
          name={name}
          avatarUrl={avatarUrl}
          previewUrl={previewUrl}
          uploading={uploading}
          onPick={pickAvatar}
          onClear={() => {
            setAvatarUrl('');
            setPreviewUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return '';
            });
          }}
        />
        <label className="block text-[11px] font-bold text-slate-700">
          Name
          <input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200" />
        </label>
        <label className="block text-[11px] font-bold text-slate-700">
          Phone
          <input value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200" />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-[11px] font-bold text-slate-700">
            Gender
            <select
              value={gender}
              onChange={(event) => setGender(event.target.value)}
              className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="">Not Specified</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </label>
          <label className="block text-[11px] font-bold text-slate-700">
            Date of Birth
            <input
              type="date"
              value={dateOfBirth}
              onChange={(event) => setDateOfBirth(event.target.value)}
              className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </label>
        </div>
        <label className="block text-[11px] font-bold text-slate-700">
          Role
          <select value={role} onChange={(event) => setRole(event.target.value as UserRoleLabel)} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white">
            {ADD_USER_ROLES.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="block text-[11px] font-bold text-slate-700">
          Status
          <select value={status} onChange={(event) => setStatus(event.target.value as 'Active' | 'Inactive')} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white">
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </label>
        <p className="text-[10px] text-slate-400">
          Institution: {user.institutionName} {user.institutionSubName || ''}
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancel</button>
          <button type="submit" disabled={saving || uploading} className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white cursor-pointer disabled:opacity-50">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

const ADD_USER_ROLES: UserRoleLabel[] = [
  'Learner',
  'Tutor',
  'Program Manager',
  'Institution Admin',
  'System Admin',
];

const PASSWORD_RULES = [
  { id: 'length', label: 'Minimal 8 karakter', test: (value: string) => value.length >= 8 },
  { id: 'lower', label: 'Huruf kecil (a–z)', test: (value: string) => /[a-z]/.test(value) },
  { id: 'upper', label: 'Huruf besar (A–Z)', test: (value: string) => /[A-Z]/.test(value) },
  { id: 'digit', label: 'Angka (0–9)', test: (value: string) => /\d/.test(value) },
  {
    id: 'special',
    label: 'Karakter khusus (!@#$…)',
    test: (value: string) => /[^A-Za-z0-9]/.test(value),
  },
] as const;

function getPasswordChecks(password: string) {
  return PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    ok: rule.test(password),
  }));
}

function AddUserDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (user: ManagedUserRecord) => void;
}) {
  const { institutions } = useSuperadminStore();
  const institutionOptions = useMemo(
    () =>
      institutions
        .map((inst) => ({
          id: institutionNumericId(inst.id),
          label: `${inst.name}${inst.shortName ? ` ${inst.shortName}` : ''}`,
        }))
        .filter((inst) => inst.id > 0),
    [institutions],
  );

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [institutionId, setInstitutionId] = useState(
    () => String(institutionOptions[0]?.id || ''),
  );
  const [role, setRole] = useState<UserRoleLabel>('Learner');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  const passwordChecks = getPasswordChecks(password);
  const passwordValid = passwordChecks.every((check) => check.ok);

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const pickAvatar = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('File harus berupa gambar.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran foto maksimal 2 MB.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const localPreview = URL.createObjectURL(file);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return localPreview;
      });
      const uploaded = await uploadBinaryFile(file, 'avatars');
      setAvatarUrl(uploaded.downloadUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal upload foto.');
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setPasswordTouched(true);
    if (!passwordValid) {
      setError('Password belum memenuhi semua syarat keamanan.');
      return;
    }
    const selectedInstitutionId = Number(institutionId);
    if (!Number.isFinite(selectedInstitutionId) || selectedInstitutionId < 1) {
      setError('Pilih institution terlebih dahulu.');
      return;
    }
    setSaving(true);
    try {
      const res = await superadminApi.createUser({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        phone: phone.trim(),
        institutionId: selectedInstitutionId,
        gender: gender || '',
        dateOfBirth: dateOfBirth || '',
        avatarUrl: avatarUrl || '',
      });
      if (!res?.success || !res.data) {
        setError(res?.message || 'The user was not created.');
        return;
      }
      onCreated(res.data as ManagedUserRecord);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'The user was not created.';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-labelledby="add-user-title"
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 id="add-user-title" className="text-sm font-extrabold text-slate-800">
                Add User
              </h3>
              <p className="text-[11px] text-slate-500">
                Isi data yang dibutuhkan. Tidak ada field yang diisi otomatis di belakang layar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add user dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-3">
          <ProfilePhotoField
            name={name}
            avatarUrl={avatarUrl}
            previewUrl={previewUrl}
            uploading={uploading}
            onPick={pickAvatar}
            onClear={() => {
              setAvatarUrl('');
              setPreviewUrl((prev) => {
                if (prev) URL.revokeObjectURL(prev);
                return '';
              });
            }}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Name *</span>
              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Email *</span>
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </label>
          </div>
          <div>
            <label className="block" htmlFor="add-user-password">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Password *</span>
            </label>
            <div className="relative">
              <input
                id="add-user-password"
                required
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (!passwordTouched) setPasswordTouched(true);
                }}
                onBlur={() => setPasswordTouched(true)}
                aria-invalid={passwordTouched && !passwordValid}
                aria-describedby="add-user-password-rules"
                className={`w-full px-3 py-2 pr-10 text-xs rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${
                  passwordTouched && !passwordValid
                    ? 'border-rose-300 focus:border-rose-400'
                    : passwordValid
                      ? 'border-emerald-300 focus:border-emerald-400'
                      : 'border-slate-200'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <ul
              id="add-user-password-rules"
              className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1"
            >
              {passwordChecks.map((check) => (
                <li
                  key={check.id}
                  className={`flex items-center gap-1.5 text-[10.5px] font-semibold ${
                    check.ok ? 'text-emerald-600' : passwordTouched ? 'text-rose-500' : 'text-slate-400'
                  }`}
                >
                  <CheckCircle2 className={`w-3 h-3 shrink-0 ${check.ok ? 'opacity-100' : 'opacity-40'}`} />
                  {check.label}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Institution *</span>
              <select
                required
                value={institutionId}
                onChange={(event) => setInstitutionId(event.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="" disabled>
                  Select institution
                </option>
                {institutionOptions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Role *</span>
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as UserRoleLabel)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {ADD_USER_ROLES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Phone</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Opsional"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-700 mb-1">Gender</span>
              <select
                value={gender}
                onChange={(event) => setGender(event.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="">Not Specified</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="block text-[11px] font-bold text-slate-700 mb-1">Date of Birth</span>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(event) => setDateOfBirth(event.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </label>
          {error ? <p className="text-xs text-red-600">{error}</p> : null}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading || (passwordTouched && !passwordValid)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save user'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
