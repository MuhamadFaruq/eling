import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  GraduationCap,
  KeyRound,
  Landmark,
  PanelRightOpen,
  Pencil,
  Plus,
  Power,
  Settings,
  ShieldCheck,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { useTableControls } from '../controllers/useTableControls';
import { initialManagedUsers, ManagedUserRecord } from '../models/superadminModel';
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

const initialActiveUsersBaseline = initialManagedUsers.filter((u) => u.status === 'Active').length;
const initialInactiveUsersBaseline = initialManagedUsers.filter(
  (u) => u.status === 'Inactive',
).length;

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

  const table = useTableControls({
    rows: users,
    getRowId: (r) => r.id,
    virtualTotal: 1428,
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
    const activeNow = users.filter((u) => u.status === 'Active').length;
    const inactiveNow = users.filter((u) => u.status === 'Inactive').length;
    const total = 1428 + (users.length - initialManagedUsers.length);
    const active = Math.max(0, 1316 + (activeNow - initialActiveUsersBaseline));
    const inactive = Math.max(0, 112 + (inactiveNow - initialInactiveUsersBaseline));
    return {
      total: total.toLocaleString('en-US'),
      active: active.toLocaleString('en-US'),
      inactive: inactive.toLocaleString('en-US'),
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
                      onClick={() => notify(`Editing ${selected.name}...`)}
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
                      action: 'Authenticated session started',
                      detail: `${selected.lastActiveDate} at ${selected.lastActiveTime}`,
                      tone: 'green' as const,
                    },
                    {
                      action: 'Program enrollment verified',
                      detail: `${selected.programEnrollment} (${selected.batchInfo})`,
                      tone: 'blue' as const,
                    },
                    {
                      action: 'Account provisioned',
                      detail: `Created on ${selected.accountCreated}`,
                      tone: 'slate' as const,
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
                    onClick: () =>
                      notify(`Password reset link sent to ${selected.email}.`, 'success'),
                  },
                  {
                    label: 'Edit User',
                    icon: <Pencil />,
                    tone: 'purple',
                    onClick: () => notify(`Editing profile for ${selected.name}.`),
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
            trend: { direction: 'up', value: '92%', text: 'of total users', tone: 'green' },
          },
          {
            label: 'Inactive Users',
            value: kpiCounts.inactive,
            icon: <Clock />,
            tone: 'amber',
            trend: { direction: 'up', value: '+5%', text: 'from last month', tone: 'red' },
          },
          {
            label: (
              <>
                New Users{' '}
                <span className="text-[10px] font-normal text-slate-500">(This Month)</span>
              </>
            ),
            value: '86',
            icon: <UserPlus />,
            tone: 'purple',
            trend: { direction: 'up', value: '+18%', text: 'from last month', tone: 'green' },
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
              onClick={() => notify('Opening Add User dialog...')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add User
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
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
              onClick: (ids) => {
                notify(`Exported ${ids.length} user record(s) to CSV.`, 'success');
              },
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
              onClick: () => notify(`Password reset sent to ${r.email}.`, 'success'),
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
    </SuperadminPage>
  );
};
