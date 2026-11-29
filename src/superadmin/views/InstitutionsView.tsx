import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FileX,
  Globe,
  Landmark,
  MapPin,
  PanelRightOpen,
  Pencil,
  Plus,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { downloadCsv } from '../../lib/downloadCsv';
import { useSuperadminStore } from '../controllers/SuperadminContext';
import { superadminApi } from '../services/superadminApi';
import { useTableControls } from '../controllers/useTableControls';
import {
  InstitutionRecord,
  ManagedUserRecord,
  InstitutionStatus,
  InstitutionType,
} from '../models/superadminModel';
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
  SuperadminPage,
  TabBar,
  Toggle,
  Tone,
  useToast,
} from './ui';

type DetailTab = 'overview' | 'programs' | 'users' | 'settings' | 'activity';

const statusTone: Record<InstitutionStatus, Tone> = {
  Active: 'green',
  Pending: 'amber',
  Inactive: 'red',
};

export const InstitutionsView: React.FC = () => {
  const notify = useToast();
  const {
    institutions,
    setInstitutions,
    setUsers,
    selectedInstitutionId: selectedId,
    setSelectedInstitutionId: setSelectedId,
  } = useSuperadminStore();
  const [detailTab, setDetailTab] = useState<DetailTab>('overview');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('Newest First');
  const [institutionEditor, setInstitutionEditor] = useState<InstitutionRecord | 'new' | null>(null);
  const [inviteFor, setInviteFor] = useState<InstitutionRecord | null>(null);
  const [instSettings, setInstSettings] = useState({
    ssoEnabled: true,
    autoApproveLearners: false,
    proctoringRequired: true,
    weeklyDigest: true,
  });

  const sortedRows = useMemo(() => {
    const list = [...institutions];
    if (sortBy === 'Name (A-Z)') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === 'Most Enrollments') list.sort((a, b) => b.enrollments - a.enrollments);
    return list;
  }, [institutions, sortBy]);

  const table = useTableControls({
    rows: sortedRows,
    getRowId: (r) => r.id,
    initialPageSize: 10,
    matches: (row, q) => {
      if (statusFilter !== 'All' && row.status !== statusFilter) return false;
      if (typeFilter !== 'All' && row.type !== typeFilter) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        (row.shortName?.toLowerCase().includes(q) ?? false) ||
        row.location.toLowerCase().includes(q) ||
        row.contactName.toLowerCase().includes(q) ||
        row.contactEmail.toLowerCase().includes(q)
      );
    },
  });

  const selected = useMemo(
    () => (selectedId ? institutions.find((i) => i.id === selectedId) ?? null : null),
    [institutions, selectedId],
  );

  const kpiCounts = useMemo(() => {
    return {
      total: institutions.length,
      active: institutions.filter((i) => i.status === 'Active').length,
      pending: institutions.filter((i) => i.status === 'Pending').length,
      inactive: institutions.filter((i) => i.status === 'Inactive').length,
    };
  }, [institutions]);

  const toggleStatus = (inst: InstitutionRecord) => {
    const nextStatus: InstitutionStatus = inst.status === 'Active' ? 'Inactive' : 'Active';
    setInstitutions((prev) =>
      prev.map((item) => (item.id === inst.id ? { ...item, status: nextStatus } : item)),
    );
    notify(`${inst.name} marked as ${nextStatus}.`, 'success');
  };

  const resetAllFilters = () => {
    table.setSearch('');
    setStatusFilter('All');
    setTypeFilter('All');
    setSortBy('Newest First');
    table.resetPage();
  };

  const activeFilterCount =
    (statusFilter !== 'All' ? 1 : 0) +
    (typeFilter !== 'All' ? 1 : 0) +
    (sortBy !== 'Newest First' ? 1 : 0);

  return (
    <SuperadminPage
      aside={
        selected ? (
          <Panel key={selected.id} className="relative animate-detail-enter">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Close detail panel"
              title="Close detail panel"
              className="absolute top-3 right-3 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Institution Header */}
            <div className="flex items-start gap-3 pr-5">
              <Avatar
                name={selected.name}
                src={selected.largeLogo ?? selected.logo}
                size="lg"
                className="ring-1 ring-slate-200"
              />
              <div className="min-w-0">
                <div className="flex items-center flex-wrap gap-1.5">
                  <h2 className="text-xs font-extrabold text-[#111C4E] leading-snug">
                    {selected.name} {selected.shortName}
                  </h2>
                  <Badge tone={statusTone[selected.status]}>{selected.status}</Badge>
                </div>
                <ul className="mt-1.5 space-y-1 text-[11px] text-slate-600">
                  <li className="flex items-center gap-1.5">
                    <Landmark className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{selected.fullTypeLabel}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{selected.fullLocation}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <a
                      href={selected.website}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline truncate"
                    >
                      {selected.website}
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            {/* Drawer Tabs */}
            <TabBar
              ariaLabel="Institution detail sections"
              className="mt-3"
              tabs={[
                { key: 'overview', label: 'Overview' },
                { key: 'programs', label: 'Programs' },
                { key: 'users', label: 'Users' },
                { key: 'settings', label: 'Settings' },
                { key: 'activity', label: 'Activity' },
              ]}
              active={detailTab}
              onChange={setDetailTab}
            />

            {detailTab === 'overview' && (
              <>
                {/* Institution Information */}
                <div className="mt-3.5 space-y-2.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-[#111C4E]">
                      Institution Information
                    </h3>
                    <button
                      type="button"
                      onClick={() => setInstitutionEditor(selected)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                  </div>

                  <div>
                    <p className="text-[10.5px] text-slate-500">Institution Name</p>
                    <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-50/80 border border-slate-200/70 font-medium text-slate-800">
                      {selected.name} {selected.shortName}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10.5px] text-slate-500">Institution Type</p>
                    <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-50/80 border border-slate-200/70 font-medium text-slate-800">
                      {selected.fullTypeLabel}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10.5px] text-slate-500">Address</p>
                    <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-50/80 border border-slate-200/70 font-medium text-slate-800">
                      {selected.address}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10.5px] text-slate-500">Primary Contact</p>
                    <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-50/80 border border-slate-200/70 font-medium text-slate-800">
                      {selected.contactName}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="min-w-0">
                      <p className="text-[10.5px] text-slate-500">Email</p>
                      <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-50/80 border border-slate-200/70 font-medium text-slate-800 truncate">
                        {selected.contactEmail}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10.5px] text-slate-500">Phone</p>
                      <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-50/80 border border-slate-200/70 font-medium text-slate-800 truncate">
                        {selected.contactPhone}
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-[10.5px] text-slate-500">Description</p>
                    <div className="mt-1 px-2.5 py-2 rounded-lg bg-slate-50/80 border border-slate-200/70 text-slate-700 leading-relaxed">
                      {selected.description}
                    </div>
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-2.5">
                    <h3 className="text-xs font-extrabold text-[#111C4E]">Quick Stats</h3>
                    <button
                      type="button"
                      onClick={() => setDetailTab('programs')}
                      className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      View Programs →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#111C4E]">
                          {selected.enrollments}
                        </p>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          Total Enrollments
                        </p>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#111C4E]">
                          {selected.activePrograms}
                        </p>
                        <p className="text-[10px] text-slate-500 leading-tight">Active Programs</p>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#111C4E]">
                          {selected.activeUsers}
                        </p>
                        <p className="text-[10px] text-slate-500 leading-tight">Active Users</p>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                        <ClipboardList className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#111C4E]">
                          {selected.totalClasses}
                        </p>
                        <p className="text-[10px] text-slate-500 leading-tight">Total Classes</p>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {detailTab === 'programs' && (
              <div className="mt-3.5 space-y-2.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-[#111C4E]">
                    Assigned Programs ({selected.activePrograms})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      notify(
                        'Program assignment for a partner institution is not installed. Add the program in Program Catalogue.',
                        'info',
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Assign
                  </button>
                </div>
                <ul className="space-y-2">
                  {[
                    {
                      title: 'Academic English Foundations',
                      level: 'CEFR B1-B2',
                      learners: Math.round(selected.enrollments * 0.42),
                      status: 'Active' as const,
                    },
                    {
                      title: 'IELTS Intensive Preparation',
                      level: 'CEFR B2-C1',
                      learners: Math.round(selected.enrollments * 0.31),
                      status: 'Active' as const,
                    },
                    {
                      title: 'Business Communication',
                      level: 'CEFR B2',
                      learners: Math.round(selected.enrollments * 0.27),
                      status: 'Active' as const,
                    },
                  ].map((prog) => (
                    <li
                      key={prog.title}
                      className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">{prog.title}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {prog.level} · {prog.learners} learners
                        </p>
                      </div>
                      <Badge tone="green">{prog.status}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {detailTab === 'users' && (
              <div className="mt-3.5 space-y-2.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-[#111C4E]">
                    Coordinators & Staff ({selected.activeUsers} active)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setInviteFor(selected)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Invite
                  </button>
                </div>
                <div className="space-y-2">
                  <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{selected.contactName}</p>
                      <p className="text-[10px] text-slate-500 truncate">{selected.contactEmail}</p>
                    </div>
                    <Badge tone="blue">Primary Admin</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-100 text-center">
                      <p className="text-xs font-extrabold text-[#111C4E]">
                        {Math.max(2, Math.round(selected.activeUsers * 0.08))}
                      </p>
                      <p className="text-[10px] text-slate-500">Tutors</p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-100 text-center">
                      <p className="text-xs font-extrabold text-[#111C4E]">
                        {Math.max(1, Math.round(selected.activeUsers * 0.03))}
                      </p>
                      <p className="text-[10px] text-slate-500">Managers</p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-100 text-center">
                      <p className="text-xs font-extrabold text-[#111C4E]">
                        {Math.max(10, Math.round(selected.activeUsers * 0.89))}
                      </p>
                      <p className="text-[10px] text-slate-500">Learners</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {detailTab === 'settings' && (
              <div className="mt-3.5 space-y-2.5 text-[11px]">
                <h3 className="text-xs font-extrabold text-[#111C4E]">Institution Policies</h3>
                <div className="space-y-2">
                  {[
                    {
                      key: 'ssoEnabled' as const,
                      label: 'Single Sign-On (SAML / Google)',
                      desc: 'Allow faculty & students to sign in with institutional email',
                    },
                    {
                      key: 'autoApproveLearners' as const,
                      label: 'Auto-Approve Learner Enrollment',
                      desc: 'Skip manual coordinator queue for verified domains',
                    },
                    {
                      key: 'proctoringRequired' as const,
                      label: 'Assessment Proctoring',
                      desc: 'Require browser focus lock on placement & final exams',
                    },
                    {
                      key: 'weeklyDigest' as const,
                      label: 'Weekly Progress Digest',
                      desc: 'Send automated cohort analytics to primary contact',
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800">{item.label}</p>
                        <p className="text-[10px] text-slate-500 leading-snug">{item.desc}</p>
                      </div>
                      <Toggle
                        label={item.label}
                        checked={instSettings[item.key]}
                        onChange={(v) => {
                          setInstSettings((prev) => ({ ...prev, [item.key]: v }));
                          notify(`Updated ${item.label} for ${selected.name}.`, 'success');
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detailTab === 'activity' && (
              <div className="mt-3.5 space-y-2.5 text-[11px]">
                <h3 className="text-xs font-extrabold text-[#111C4E]">Recent Institution Logs</h3>
                <ul className="space-y-2">
                  {[
                    {
                      action: 'Cohort enrollment synced',
                      detail: `${selected.totalClasses} active classes verified`,
                      time: '2 hours ago',
                    },
                    {
                      action: 'Primary contact updated',
                      detail: `Verified ${selected.contactName}`,
                      time: 'Yesterday',
                    },
                    {
                      action: 'Program license renewed',
                      detail: `${selected.activePrograms} language tracks active`,
                      time: '4 days ago',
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
                      <span className="text-[10px] text-slate-400 shrink-0">{item.time}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Actions */}
            <div className="mt-4 pt-3 border-t border-slate-100">
              <h3 className="text-xs font-extrabold text-[#111C4E] mb-2.5">Actions</h3>
              <QuickActionList
                columns={2}
                actions={[
                  {
                    label: 'Manage Programs',
                    icon: <BookOpen />,
                    tone: 'blue',
                    onClick: () => setDetailTab('programs'),
                  },
                  {
                    label: 'Manage Users',
                    icon: <Users />,
                    tone: 'purple',
                    onClick: () => setDetailTab('users'),
                  },
                  {
                    label: 'Institution Settings',
                    icon: <Settings />,
                    tone: 'slate',
                    onClick: () => setDetailTab('settings'),
                  },
                  {
                    label:
                      selected.status === 'Active'
                        ? 'Deactivate Institution'
                        : 'Activate Institution',
                    icon: <AlertTriangle />,
                    tone: 'red',
                    onClick: () => toggleStatus(selected),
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
        icon={<Landmark />}
        iconTone="blue"
        title="Institutions"
        description="Manage all partner institutions, their settings, programs, and access permissions in the Elingway platform."
        image="/image/superadmin/hero-institutions.png"
        imageAlt="Empowering Institutions Through Language Learning"
        action={
          <button
            type="button"
            onClick={() => setInstitutionEditor('new')}
            className="w-full h-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shadow-sm cursor-pointer md:opacity-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Institution
          </button>
        }
      />

      {/* 4 KPI Cards */}
      <KpiGrid
        items={[
          {
            label: 'Total Institutions',
            value: String(kpiCounts.total),
            icon: <Landmark />,
            tone: 'blue',
            trend: { direction: 'up', value: '+2', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Active Institutions',
            value: String(kpiCounts.active),
            icon: <Users />,
            tone: 'blue',
            trend: { direction: 'up', value: '+1', text: 'from last month', tone: 'green' },
          },
          {
            label: 'Pending Approval',
            value: String(kpiCounts.pending),
            icon: <Clock />,
            tone: 'amber',
            trend: { direction: 'flat', value: '0', text: 'from last month', tone: 'slate' },
          },
          {
            label: 'Inactive Institutions',
            value: String(kpiCounts.inactive),
            icon: <FileX />,
            tone: 'red',
            trend: { direction: 'up', value: '-1', text: 'from last month', tone: 'green' },
          },
        ]}
      />

      {/* Main Table Panel */}
      <Panel className="space-y-4">
        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search institutions by name, location, or contact person...',
          }}
          filters={[
            {
              id: 'status',
              label: 'Status',
              value: statusFilter,
              options: [
                { value: 'All', label: 'All Status' },
                { value: 'Active', label: 'Active' },
                { value: 'Pending', label: 'Pending' },
                { value: 'Inactive', label: 'Inactive' },
              ],
              onChange: (v) => {
                setStatusFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'type',
              label: 'Institution Type',
              value: typeFilter,
              options: [
                { value: 'All', label: 'All Types' },
                { value: 'Higher Education', label: 'Higher Education' },
                { value: 'Secondary School', label: 'Secondary School' },
                { value: 'Language Center', label: 'Language Center' },
              ],
              onChange: (v) => {
                setTypeFilter(v);
                table.resetPage();
              },
            },
            {
              id: 'sort',
              label: 'Sort By',
              value: sortBy,
              options: [
                { value: 'Newest First', label: 'Newest First' },
                { value: 'Name (A-Z)', label: 'Name (A-Z)' },
                { value: 'Most Enrollments', label: 'Most Enrollments' },
              ],
              onChange: setSortBy,
            },
          ]}
          activeFilterCount={activeFilterCount}
          onClear={() => {
            setStatusFilter('All');
            setTypeFilter('All');
            setSortBy('Newest First');
            table.resetPage();
          }}
          action={
            !selected && institutions.length > 0 ? (
              <button
                type="button"
                onClick={() => setSelectedId(institutions[0]!.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
              >
                <PanelRightOpen className="w-3.5 h-3.5 text-blue-600" />
                Open Inspector
              </button>
            ) : undefined
          }
        />

        <DataTable
          caption="Partner institutions"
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
                setInstitutions((prev) =>
                  prev.map((item) => (idSet.has(item.id) ? { ...item, status: 'Active' } : item)),
                );
                table.selection.onClear?.();
                notify(`Activated ${ids.length} selected institution(s).`, 'success');
              },
            },
            {
              label: 'Deactivate',
              icon: <AlertTriangle className="w-3.5 h-3.5" />,
              danger: true,
              onClick: (ids) => {
                const idSet = new Set(ids);
                setInstitutions((prev) =>
                  prev.map((item) => (idSet.has(item.id) ? { ...item, status: 'Inactive' } : item)),
                );
                table.selection.onClear?.();
                notify(`Deactivated ${ids.length} selected institution(s).`, 'info');
              },
            },
            {
              label: 'Export CSV',
              icon: <Download className="w-3.5 h-3.5" />,
              onClick: (ids) => {
                const chosen = institutions.filter((item) => ids.includes(item.id));
                if (chosen.length === 0) {
                  notify('Select at least one institution to export.', 'info');
                  return;
                }
                downloadCsv(
                  'elingway-institutions.csv',
                  ['Name', 'Type', 'Location', 'Contact', 'Email', 'Status'],
                  chosen.map((item) => [
                    item.name,
                    item.type,
                    item.location,
                    item.contactName,
                    item.contactEmail,
                    item.status,
                  ]),
                );
                notify(`Downloaded ${chosen.length} institution rows.`, 'success');
              },
            },
          ]}
          columns={[
            {
              key: 'name',
              header: 'Institution Name',
              render: (r) => (
                <div className="flex items-center gap-2.5">
                  <Avatar name={r.name} src={r.logo} size="sm" />
                  <div className="font-bold text-slate-800 leading-tight">
                    <p>{r.name}</p>
                    {r.shortName && <p>{r.shortName}</p>}
                  </div>
                </div>
              ),
            },
            {
              key: 'type',
              header: 'Type',
              render: (r) => <Badge tone={r.typeTone}>{r.type}</Badge>,
            },
            {
              key: 'location',
              header: 'Location',
              render: (r) => <span className="text-slate-600">{r.location}</span>,
            },
            {
              key: 'contact',
              header: 'Primary Contact',
              render: (r) => (
                <div className="leading-tight">
                  <p className="font-semibold text-slate-700">{r.contactName}</p>
                  <p className="text-[10.5px] text-slate-400 mt-0.5">{r.contactEmail}</p>
                </div>
              ),
            },
            {
              key: 'enrollments',
              header: 'Enrollments',
              align: 'center',
              render: (r) => <span className="font-semibold text-slate-700">{r.enrollments}</span>,
            },
            {
              key: 'status',
              header: 'Status',
              align: 'center',
              render: (r) => <Badge tone={statusTone[r.status]}>{r.status}</Badge>,
            },
          ]}
          rowActions={(r) => [
            { label: 'View Details', onClick: () => setSelectedId(r.id) },
            { label: 'Edit Institution', onClick: () => setInstitutionEditor(r) },
            {
              label: r.status === 'Active' ? 'Deactivate' : 'Activate',
              danger: r.status === 'Active',
              onClick: () => toggleStatus(r),
            },
          ]}
        />

        <Pagination
          from={table.from}
          to={table.to}
          total={table.total}
          noun="institutions"
          page={table.page}
          pageCount={table.pageCount}
          onPageChange={table.setPage}
          pageSize={table.pageSize}
          pageSizeOptions={[8, 10, 20]}
          onPageSizeChange={table.setPageSize}
        />
      </Panel>
      {institutionEditor ? (
        <InstitutionEditor
          record={institutionEditor === 'new' ? null : institutionEditor}
          onClose={() => setInstitutionEditor(null)}
          onSave={(next) => {
            setInstitutions((prev) => {
              const exists = prev.some((item) => item.id === next.id);
              return exists ? prev.map((item) => (item.id === next.id ? next : item)) : [next, ...prev];
            });
            setSelectedId(next.id);
            setInstitutionEditor(null);
            notify(`${next.name} was saved.`, 'success');
          }}
        />
      ) : null}
      {inviteFor ? (
        <InviteCoordinatorDialog
          institutionName={inviteFor.name}
          institutionId={Number(String(inviteFor.id).replace(/\D/g, '')) || 1}
          onClose={() => setInviteFor(null)}
          onCreated={(user) => {
            setUsers((prev) =>
              prev.some((row) => row.email.toLowerCase() === user.email.toLowerCase()) ? prev : [user, ...prev],
            );
            setInviteFor(null);
            notify(`${user.name} can sign in with the password you set.`, 'success');
          }}
          onError={(message) => notify(message, 'info')}
        />
      ) : null}
    </SuperadminPage>
  );
};

function InstitutionEditor({
  record,
  onClose,
  onSave,
}: {
  record: InstitutionRecord | null;
  onClose: () => void;
  onSave: (record: InstitutionRecord) => void;
}) {
  const [name, setName] = useState(record?.name || '');
  const [shortName, setShortName] = useState(record?.shortName || '');
  const [type, setType] = useState<InstitutionType>(record?.type || 'Higher Education');
  const [location, setLocation] = useState(record?.location || '');
  const [contactName, setContactName] = useState(record?.contactName || '');
  const [contactEmail, setContactEmail] = useState(record?.contactEmail || '');
  const [contactPhone, setContactPhone] = useState(record?.contactPhone || '');

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const tone = type === 'Secondary School' ? 'green' : type === 'Language Center' ? 'purple' : 'blue';
          onSave({
            id: record?.id || `inst-${Date.now()}`,
            name: name.trim(),
            shortName: shortName.trim(),
            logo: record?.logo || '/image/superadmin/inst-ush.png',
            type,
            typeTone: tone,
            fullTypeLabel: type,
            location: location.trim() || 'Not set',
            fullLocation: location.trim() || 'Not set',
            website: record?.website || '',
            address: location.trim() || 'Not set',
            contactName: contactName.trim() || 'Not set',
            contactEmail: contactEmail.trim(),
            contactPhone: contactPhone.trim() || 'Not set',
            enrollments: record?.enrollments || 0,
            activePrograms: record?.activePrograms || 0,
            activeUsers: record?.activeUsers || 0,
            totalClasses: record?.totalClasses || 0,
            status: record?.status || 'Active',
            description: record?.description || '',
          });
        }}
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg p-5 space-y-3"
      >
        <h3 className="text-sm font-extrabold text-slate-800">{record ? 'Edit institution' : 'Add institution'}</h3>
        <label className="block text-[11px] font-bold text-slate-700">Name
          <input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-[11px] font-bold text-slate-700">Short name
            <input value={shortName} onChange={(event) => setShortName(event.target.value)} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200" />
          </label>
          <label className="block text-[11px] font-bold text-slate-700">Type
            <select value={type} onChange={(event) => setType(event.target.value as InstitutionType)} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white">
              <option>Higher Education</option>
              <option>Secondary School</option>
              <option>Language Center</option>
            </select>
          </label>
        </div>
        <label className="block text-[11px] font-bold text-slate-700">Location
          <input value={location} onChange={(event) => setLocation(event.target.value)} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200" />
        </label>
        <label className="block text-[11px] font-bold text-slate-700">Contact name
          <input value={contactName} onChange={(event) => setContactName(event.target.value)} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-[11px] font-bold text-slate-700">Email
            <input required type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200" />
          </label>
          <label className="block text-[11px] font-bold text-slate-700">Phone
            <input value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200" />
          </label>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
          <button type="submit" className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white cursor-pointer">Save</button>
        </div>
      </form>
    </div>
  );
}

function InviteCoordinatorDialog({
  institutionName,
  institutionId,
  onClose,
  onCreated,
  onError,
}: {
  institutionName: string;
  institutionId: number;
  onClose: () => void;
  onCreated: (user: ManagedUserRecord) => void;
  onError: (message: string) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'Program Manager' | 'Institution Admin'>('Institution Admin');
  const [saving, setSaving] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSaving(true);
          void superadminApi
            .createUser({
              name: name.trim(),
              email: email.trim(),
              password,
              role,
              institutionId,
            })
            .then((res) => {
              if (!res?.success || !res.data) throw new Error(res?.message || 'The account was not created.');
              onCreated(res.data as ManagedUserRecord);
            })
            .catch((err: unknown) => onError(err instanceof Error ? err.message : 'The account was not created.'))
            .finally(() => setSaving(false));
        }}
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3"
      >
        <h3 className="text-sm font-extrabold text-slate-800">Add coordinator for {institutionName}</h3>
        <p className="text-[11px] text-slate-500">
          Institution is taken from the selected campus. Enrollment is not auto-assigned.
        </p>
        <input required placeholder="Name" value={name} onChange={(event) => setName(event.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200" />
        <input required type="email" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200" />
        <input required type="password" minLength={8} placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200" />
        <select value={role} onChange={(event) => setRole(event.target.value as 'Program Manager' | 'Institution Admin')} className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white">
          <option>Institution Admin</option>
          <option>Program Manager</option>
        </select>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white cursor-pointer disabled:opacity-50">{saving ? 'Saving…' : 'Save account'}</button>
        </div>
      </form>
    </div>
  );
}
