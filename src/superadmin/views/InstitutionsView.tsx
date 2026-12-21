import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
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
  RefreshCw,
  Settings,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { downloadCsv } from '../../lib/downloadCsv';
import { navigateTo } from '../../lib/navigate';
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

interface TenantSummaryStats {
  institutionId: number;
  learnersCount: number;
  tutorsCount: number;
  managersCount: number;
  adminsCount: number;
  activeUsers: number;
  classesCount: number;
  activeProgramsCount: number;
  admins: Array<{ id: string; name: string; email: string; role: string }>;
}

interface InstitutionPolicies {
  ssoEnabled: boolean;
  autoApproveLearners: boolean;
  proctoringRequired: boolean;
  weeklyDigest: boolean;
  maxSeats?: number;
  contractExpiresAt?: string;
}

interface InstitutionProgramEntry {
  id: string;
  code: string;
  name: string;
  period: string;
  tag: string;
  status: string;
  learnersCount: number;
  classesCount: number;
  assigned: boolean;
  explicitlyAssigned: boolean;
}

interface InstitutionActivityEntry {
  id: string;
  date: string;
  time: string;
  user: string;
  role: string;
  action: string;
  resource: string;
  details: string;
}

interface InstitutionLiveDetails {
  institutionId: number;
  stats: {
    totalUsers: number;
    learnersCount: number;
    tutorsCount: number;
    managersCount: number;
    adminsCount: number;
    activeUsers: number;
    inactiveUsers: number;
    classesCount: number;
    activeProgramsCount: number;
    pendingPaymentsCount: number;
    publishedAnnouncementsCount: number;
  };
  admins: Array<{ id: string; name: string; email: string; role: string; isActive: boolean }>;
  policies: InstitutionPolicies;
  assignedProgramCodes: string[];
  activePrograms: InstitutionProgramEntry[];
  catalogPrograms: InstitutionProgramEntry[];
  activities: InstitutionActivityEntry[];
}

const DEFAULT_POLICIES: InstitutionPolicies = {
  ssoEnabled: true,
  autoApproveLearners: false,
  proctoringRequired: true,
  weeklyDigest: true,
  maxSeats: 0,
  contractExpiresAt: '',
};

const statusTone: Record<InstitutionStatus, Tone> = {
  Active: 'green',
  Pending: 'amber',
  Inactive: 'red',
};

function parseInstitutionNumericId(id: string): number {
  const digits = String(id || '').replace(/\D/g, '');
  const n = Number(digits);
  return Number.isInteger(n) && n > 0 && n <= 2_147_483_647 ? n : 1;
}

function normalizeWebsiteHref(url?: string): string {
  const clean = String(url || '').trim();
  if (!clean) return '';
  return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
}

export const InstitutionsView: React.FC = () => {
  const notify = useToast();
  const {
    institutions,
    setInstitutions,
    syncInstitutionsFromServer,
    setUsers,
    selectedInstitutionId: selectedId,
    setSelectedInstitutionId: setSelectedId,
    setFocusedUserInstitutionId,
  } = useSuperadminStore();

  const [tenantStatsMap, setTenantStatsMap] = useState<
    Record<number, TenantSummaryStats>
  >({});
  const [isSummaryLoading, setIsSummaryLoading] = useState(true);

  const [detailTab, setDetailTab] = useState<DetailTab>('overview');
  const [selectedDetails, setSelectedDetails] = useState<InstitutionLiveDetails | null>(null);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [isSavingPolicy, setIsSavingPolicy] = useState(false);

  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('Newest First');

  const [institutionEditor, setInstitutionEditor] = useState<
    InstitutionRecord | 'new' | null
  >(null);
  const [inviteFor, setInviteFor] = useState<InstitutionRecord | null>(null);
  const [programAssignOpen, setProgramAssignOpen] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState<InstitutionRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<InstitutionRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadTenantSummary = useCallback(async () => {
    setIsSummaryLoading(true);
    try {
      const res = await superadminApi.getTenantUsersSummary();
      if (res?.success && Array.isArray(res.data?.tenants)) {
        const map: Record<number, TenantSummaryStats> = {};
        for (const t of res.data.tenants) {
          map[Number(t.institutionId)] = t;
        }
        setTenantStatsMap(map);
      }
    } catch {
      // Non-blocking fallback
    } finally {
      setIsSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTenantSummary();
  }, [loadTenantSummary]);

  const selected = useMemo(
    () =>
      selectedId ? institutions.find((i) => i.id === selectedId) ?? null : null,
    [institutions, selectedId]
  );

  const selectedNumericId = selected ? parseInstitutionNumericId(selected.id) : null;

  const loadSelectedDetails = useCallback(async (instId: number) => {
    setIsDetailsLoading(true);
    try {
      const res = await superadminApi.getInstitutionDetails(instId);
      if (res?.success && res.data) {
        setSelectedDetails(res.data as InstitutionLiveDetails);
      }
    } catch {
      setSelectedDetails(null);
    } finally {
      setIsDetailsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedNumericId) {
      setSelectedDetails(null);
      return;
    }
    void loadSelectedDetails(selectedNumericId);
  }, [selectedNumericId, loadSelectedDetails]);

  const getLiveLearners = useCallback(
    (inst: InstitutionRecord) => {
      const nId = parseInstitutionNumericId(inst.id);
      return tenantStatsMap[nId]?.learnersCount ?? 0;
    },
    [tenantStatsMap]
  );

  const getLiveClasses = useCallback(
    (inst: InstitutionRecord) => {
      const nId = parseInstitutionNumericId(inst.id);
      return tenantStatsMap[nId]?.classesCount ?? 0;
    },
    [tenantStatsMap]
  );

  const sortedRows = useMemo(() => {
    const list = [...institutions];
    if (sortBy === 'Name (A-Z)') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'Most Learners') {
      list.sort((a, b) => getLiveLearners(b) - getLiveLearners(a));
    }
    return list;
  }, [institutions, sortBy, getLiveLearners]);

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

  const kpiCounts = useMemo(() => {
    return {
      total: institutions.length,
      active: institutions.filter((i) => i.status === 'Active').length,
      pending: institutions.filter((i) => i.status === 'Pending').length,
      inactive: institutions.filter((i) => i.status === 'Inactive').length,
    };
  }, [institutions]);

  const applyStatusChange = (inst: InstitutionRecord, nextStatus: InstitutionStatus) => {
    setInstitutions((prev) =>
      prev.map((item) => (item.id === inst.id ? { ...item, status: nextStatus } : item))
    );
    notify(`${inst.name} marked as ${nextStatus}.`, 'success');
  };

  const handleToggleStatusClick = (inst: InstitutionRecord) => {
    if (inst.status === 'Active') {
      setConfirmDeactivate(inst);
    } else {
      applyStatusChange(inst, 'Active');
    }
  };

  const handleTogglePolicy = async (
    key: 'ssoEnabled' | 'autoApproveLearners' | 'proctoringRequired' | 'weeklyDigest',
    value: boolean,
    label: string
  ) => {
    if (!selected || !selectedNumericId || isSavingPolicy) return;
    const prevPolicies = selectedDetails?.policies ?? DEFAULT_POLICIES;
    const nextPolicies = { ...prevPolicies, [key]: value };

    // Optimistic update on active campus only
    setSelectedDetails((prev) =>
      prev ? { ...prev, policies: nextPolicies } : prev
    );
    setIsSavingPolicy(true);
    try {
      const res = await superadminApi.updateInstitutionPolicies(selectedNumericId, {
        [key]: value,
      });
      if (!res?.success) throw new Error(res?.message || 'Failed to save policy');
      notify(`Saved "${label}" for ${selected.name}.`, 'success');
    } catch (err: any) {
      setSelectedDetails((prev) =>
        prev ? { ...prev, policies: prevPolicies } : prev
      );
      notify(err?.message || 'Failed to save institution policy.', 'error');
    } finally {
      setIsSavingPolicy(false);
    }
  };

  const [maxSeatsDraft, setMaxSeatsDraft] = useState('0');
  const [contractExpiryDraft, setContractExpiryDraft] = useState('');

  useEffect(() => {
    const p = selectedDetails?.policies ?? DEFAULT_POLICIES;
    setMaxSeatsDraft(String(p.maxSeats ?? 0));
    setContractExpiryDraft(String(p.contractExpiresAt ?? ''));
  }, [selectedDetails?.institutionId, selectedDetails?.policies?.maxSeats, selectedDetails?.policies?.contractExpiresAt]);

  const handleSaveB2bQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !selectedNumericId || isSavingPolicy) return;
    const parsedSeats = Math.max(0, Math.min(100000, Math.floor(Number(maxSeatsDraft) || 0)));
    const cleanExpiry = contractExpiryDraft.trim();
    setIsSavingPolicy(true);
    try {
      const res = await superadminApi.updateInstitutionPolicies(selectedNumericId, {
        maxSeats: parsedSeats,
        contractExpiresAt: cleanExpiry,
      });
      if (!res?.success) throw new Error(res?.message || 'Failed to save B2B quota');
      setSelectedDetails((prev) =>
        prev
          ? {
              ...prev,
              policies: {
                ...prev.policies,
                maxSeats: parsedSeats,
                contractExpiresAt: cleanExpiry,
              },
            }
          : prev
      );
      notify(`Saved B2B license quota & contract for ${selected.name}.`, 'success');
    } catch (err: any) {
      notify(err?.message || 'Failed to save B2B quota & contract.', 'error');
    } finally {
      setIsSavingPolicy(false);
    }
  };

  const handleSaveAssignedPrograms = async (programCodes: string[]) => {
    if (!selected || !selectedNumericId) return;
    try {
      const res = await superadminApi.updateInstitutionPrograms(
        selectedNumericId,
        programCodes
      );
      if (!res?.success) throw new Error(res?.message || 'Failed to assign programs');
      setProgramAssignOpen(false);
      notify(`Updated assigned programs for ${selected.name}.`, 'success');
      await Promise.all([loadSelectedDetails(selectedNumericId), loadTenantSummary()]);
    } catch (err: any) {
      notify(err?.message || 'Failed to update assigned programs.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const targetId = parseInstitutionNumericId(confirmDelete.id);
    setIsDeleting(true);
    try {
      const res = await superadminApi.deleteInstitution(targetId);
      if (!res?.success) throw new Error(res?.message || 'Cannot delete institution');
      const deletedIdStr = confirmDelete.id;
      syncInstitutionsFromServer(
        (prev) => prev.filter((item) => item.id !== deletedIdStr),
        res.data?.version
      );
      if (selectedId === deletedIdStr) {
        setSelectedId(null);
      }
      setConfirmDelete(null);
      notify(`Deleted institution "${confirmDelete.name}".`, 'success');
      await loadTenantSummary();
    } catch (err: any) {
      notify(err?.message || 'Unable to delete institution.', 'error');
    } finally {
      setIsDeleting(false);
    }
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

  const selectedSummaryStats = selectedNumericId
    ? tenantStatsMap[selectedNumericId]
    : undefined;
  const liveOverviewStats = selectedDetails?.stats ?? {
    learnersCount: selectedSummaryStats?.learnersCount ?? 0,
    activeProgramsCount: selectedSummaryStats?.activeProgramsCount ?? 0,
    activeUsers: selectedSummaryStats?.activeUsers ?? 0,
    classesCount: selectedSummaryStats?.classesCount ?? 0,
    tutorsCount: selectedSummaryStats?.tutorsCount ?? 0,
    managersCount: selectedSummaryStats?.managersCount ?? 0,
    adminsCount: selectedSummaryStats?.adminsCount ?? 0,
    pendingPaymentsCount: 0,
    publishedAnnouncementsCount: 0,
    totalUsers: selectedSummaryStats?.activeUsers ?? 0,
    inactiveUsers: 0,
  };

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
                src={selected.largeLogo || selected.logo || undefined}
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
                <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                  Tenant ID #{selectedNumericId}
                </p>
                <ul className="mt-1.5 space-y-1 text-[11px] text-slate-600">
                  <li className="flex items-center gap-1.5">
                    <Landmark className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{selected.fullTypeLabel || selected.type}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{selected.fullLocation || selected.location}</span>
                  </li>
                  {selected.website && (
                    <li className="flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <a
                        href={normalizeWebsiteHref(selected.website)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline truncate"
                      >
                        {selected.website}
                      </a>
                    </li>
                  )}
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
                { key: 'settings', label: 'Policies' },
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
                    <p className="text-[10.5px] text-slate-500">Address</p>
                    <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-50/80 border border-slate-200/70 font-medium text-slate-800">
                      {selected.address || selected.location || 'Not set'}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10.5px] text-slate-500">Primary Contact</p>
                    <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-50/80 border border-slate-200/70 font-medium text-slate-800">
                      {selected.contactName || 'Not set'}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="min-w-0">
                      <p className="text-[10.5px] text-slate-500">Email</p>
                      <div
                        className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-50/80 border border-slate-200/70 font-medium text-slate-800 truncate"
                        title={selected.contactEmail}
                      >
                        {selected.contactEmail || 'Not set'}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10.5px] text-slate-500">Phone</p>
                      <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-slate-50/80 border border-slate-200/70 font-medium text-slate-800 truncate">
                        {selected.contactPhone || 'Not set'}
                      </div>
                    </div>
                  </div>

                  {selected.description && (
                    <div>
                      <p className="text-[10.5px] text-slate-500">Description</p>
                      <div className="mt-1 px-2.5 py-2 rounded-lg bg-slate-50/80 border border-slate-200/70 text-slate-700 leading-relaxed">
                        {selected.description}
                      </div>
                    </div>
                  )}
                </div>

                {/* Live MySQL Quick Stats */}
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-2.5">
                    <h3 className="text-xs font-extrabold text-[#111C4E]">
                      Live Campus Stats
                    </h3>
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
                        <p className="text-xs font-extrabold text-[#111C4E] tabular-nums">
                          {isDetailsLoading && !selectedSummaryStats
                            ? '…'
                            : liveOverviewStats.learnersCount}
                        </p>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          Live Learners
                        </p>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#111C4E] tabular-nums">
                          {isDetailsLoading && !selectedSummaryStats
                            ? '…'
                            : liveOverviewStats.activeProgramsCount}
                        </p>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          Active Programs
                        </p>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#111C4E] tabular-nums">
                          {isDetailsLoading && !selectedSummaryStats
                            ? '…'
                            : liveOverviewStats.activeUsers}
                        </p>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          Active Users
                        </p>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                        <ClipboardList className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#111C4E] tabular-nums">
                          {isDetailsLoading && !selectedSummaryStats
                            ? '…'
                            : liveOverviewStats.classesCount}
                        </p>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          Total Classes
                        </p>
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
                    Active &amp; Assigned Programs (
                    {selectedDetails?.activePrograms.length ?? 0})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setProgramAssignOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Assign
                  </button>
                </div>

                {isDetailsLoading ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-12 bg-slate-100 rounded-xl" />
                    <div className="h-12 bg-slate-100 rounded-xl" />
                  </div>
                ) : (selectedDetails?.activePrograms.length ?? 0) === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50/80 border border-dashed border-slate-200 text-center space-y-2">
                    <p className="text-xs font-bold text-slate-600">
                      No programs assigned yet
                    </p>
                    <p className="text-[10.5px] text-slate-400">
                      Assign programs from the platform catalog or enroll classes under this campus.
                    </p>
                    <button
                      type="button"
                      onClick={() => setProgramAssignOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold cursor-pointer hover:bg-blue-700"
                    >
                      <Plus className="w-3 h-3" />
                      Assign Programs
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {selectedDetails!.activePrograms.map((prog) => (
                      <li
                        key={prog.id}
                        className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 truncate">
                            {prog.name}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {prog.learnersCount} learners · {prog.classesCount} classes
                            {prog.period ? ` · ${prog.period}` : ''}
                          </p>
                        </div>
                        <Badge tone={prog.status === 'Active' ? 'green' : 'amber'}>
                          {prog.status}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {detailTab === 'users' && (
              <div className="mt-3.5 space-y-2.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-[#111C4E]">
                    Coordinators &amp; Staff ({liveOverviewStats.activeUsers} active)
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
                  {(selectedDetails?.admins ?? selectedSummaryStats?.admins ?? []).length >
                  0 ? (
                    (selectedDetails?.admins ?? selectedSummaryStats?.admins ?? [])
                      .slice(0, 5)
                      .map((adm) => (
                        <div
                          key={adm.id}
                          className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 truncate">
                              {adm.name}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate">
                              {adm.email}
                            </p>
                          </div>
                          <Badge tone="blue">{adm.role}</Badge>
                        </div>
                      ))
                  ) : (
                    <div className="p-3 rounded-xl bg-slate-50/80 border border-dashed border-slate-200 text-center">
                      <p className="font-bold text-slate-700">
                        No Institution Admin account yet
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Use Invite above to create a campus coordinator login.
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-100 text-center">
                      <p className="text-xs font-extrabold text-[#111C4E] tabular-nums">
                        {liveOverviewStats.tutorsCount}
                      </p>
                      <p className="text-[10px] text-slate-500">Tutors</p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-100 text-center">
                      <p className="text-xs font-extrabold text-[#111C4E] tabular-nums">
                        {liveOverviewStats.managersCount + liveOverviewStats.adminsCount}
                      </p>
                      <p className="text-[10px] text-slate-500">Admins/Mgrs</p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50/80 border border-slate-100 text-center">
                      <p className="text-xs font-extrabold text-[#111C4E] tabular-nums">
                        {liveOverviewStats.learnersCount}
                      </p>
                      <p className="text-[10px] text-slate-500">Learners</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedNumericId) {
                        setFocusedUserInstitutionId(selectedNumericId);
                      }
                      navigateTo('user-management');
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <span>Manage Campus Users &amp; Learners</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {detailTab === 'settings' && (
              <div className="mt-3.5 space-y-2.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-[#111C4E]">
                    Institution Policies
                  </h3>
                  <span className="text-[10px] font-semibold text-emerald-600">
                    Saved per campus
                  </span>
                </div>
                {isDetailsLoading ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-12 bg-slate-100 rounded-xl" />
                    <div className="h-12 bg-slate-100 rounded-xl" />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* B2B License Seats & Contract Expiry Control */}
                    {(() => {
                      const activePolicies = selectedDetails?.policies ?? DEFAULT_POLICIES;
                      const maxSeats = Number(activePolicies.maxSeats || 0);
                      const usedSeats = Number(selectedDetails?.stats?.learnersCount || 0);
                      const usagePct = maxSeats > 0 ? Math.min(100, Math.round((usedSeats / maxSeats) * 100)) : 0;
                      const exp = String(activePolicies.contractExpiresAt || '').trim();
                      let expStatus: { label: string; cls: string } = {
                        label: 'Belum diatur',
                        cls: 'bg-slate-100 text-slate-600',
                      };
                      if (/^\d{4}-\d{2}-\d{2}$/.test(exp)) {
                        const daysLeft = Math.ceil(
                          (new Date(`${exp}T23:59:59Z`).getTime() - Date.now()) / 86400_000
                        );
                        if (daysLeft < 0) {
                          expStatus = { label: 'Kontrak Habis', cls: 'bg-rose-100 text-rose-700' };
                        } else if (daysLeft <= 30) {
                          expStatus = { label: `H-${daysLeft} Segera Habis`, cls: 'bg-amber-100 text-amber-700' };
                        } else {
                          expStatus = { label: `Aktif (${daysLeft} hari)`, cls: 'bg-emerald-100 text-emerald-700' };
                        }
                      }

                      return (
                        <form
                          onSubmit={handleSaveB2bQuota}
                          className="p-3 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-extrabold text-[#111C4E]">
                              B2B License Quota &amp; Contract
                            </p>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${expStatus.cls}`}>
                              {expStatus.label}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-[10.5px] font-semibold text-slate-600">
                              <span>Seat Utilization</span>
                              <span className="font-extrabold text-slate-800">
                                {usedSeats} / {maxSeats > 0 ? maxSeats : 'Unlimited'} seats
                              </span>
                            </div>
                            {maxSeats > 0 && (
                              <div className="h-1.5 rounded-full bg-white overflow-hidden border border-indigo-100">
                                <div
                                  className={`h-full rounded-full ${
                                    usagePct >= 100
                                      ? 'bg-rose-500'
                                      : usagePct >= 85
                                        ? 'bg-amber-500'
                                        : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${usagePct}%` }}
                                />
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-1">
                                Max Seats (0 = Unlimited)
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={100000}
                                value={maxSeatsDraft}
                                onChange={(e) => setMaxSeatsDraft(e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-600 mb-1">
                                Contract Expiry
                              </label>
                              <input
                                type="date"
                                value={contractExpiryDraft}
                                onChange={(e) => setContractExpiryDraft(e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                              />
                            </div>
                          </div>

                          <button
                            type="submit"
                            disabled={isSavingPolicy}
                            className="w-full py-1.5 rounded-xl bg-[#111C4E] hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {isSavingPolicy ? 'Saving...' : 'Simpan Kuota & Kontrak B2B'}
                          </button>
                        </form>
                      );
                    })()}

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
                    ].map((item) => {
                      const activePolicies =
                        selectedDetails?.policies ?? DEFAULT_POLICIES;
                      return (
                        <div
                          key={item.key}
                          className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800">{item.label}</p>
                            <p className="text-[10px] text-slate-500 leading-snug">
                              {item.desc}
                            </p>
                          </div>
                          <Toggle
                            label={item.label}
                            checked={Boolean(activePolicies[item.key])}
                            onChange={(v) =>
                              void handleTogglePolicy(item.key, v, item.label)
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {detailTab === 'activity' && (
              <div className="mt-3.5 space-y-2.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-[#111C4E]">
                    Recent Campus Audit Logs
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      selectedNumericId && void loadSelectedDetails(selectedNumericId)
                    }
                    className="text-[10.5px] font-bold text-slate-500 hover:text-blue-600 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${isDetailsLoading ? 'animate-spin' : ''}`}
                    />
                    Refresh
                  </button>
                </div>

                {isDetailsLoading ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-12 bg-slate-100 rounded-xl" />
                    <div className="h-12 bg-slate-100 rounded-xl" />
                  </div>
                ) : (selectedDetails?.activities.length ?? 0) === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50/80 border border-dashed border-slate-200 text-center text-slate-400">
                    No audit events recorded for this institution yet.
                  </div>
                ) : (
                  <ul className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                    {selectedDetails!.activities.map((act) => (
                      <li
                        key={act.id}
                        className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone={act.action === 'DELETE' ? 'red' : 'blue'}>
                            {act.action} · {act.resource}
                          </Badge>
                          <span className="text-[10px] text-slate-400 whitespace-nowrap">
                            {act.date} {act.time}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-700 leading-snug">
                          {act.details}
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium">
                          By {act.user}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}

                <button
                  type="button"
                  onClick={() => navigateTo('logs-security')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 cursor-pointer"
                >
                  <span>Open Full Platform Audit Logs</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Actions */}
            <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
              <h3 className="text-xs font-extrabold text-[#111C4E]">Actions</h3>
              <QuickActionList
                columns={2}
                actions={[
                  {
                    label: 'Assign Programs',
                    icon: <BookOpen />,
                    tone: 'blue',
                    onClick: () => {
                      setDetailTab('programs');
                      setProgramAssignOpen(true);
                    },
                  },
                  {
                    label: 'Invite Admin',
                    icon: <Users />,
                    tone: 'purple',
                    onClick: () => setInviteFor(selected),
                  },
                  {
                    label: 'Campus Policies',
                    icon: <Settings />,
                    tone: 'slate',
                    onClick: () => setDetailTab('settings'),
                  },
                  {
                    label:
                      selected.status === 'Active'
                        ? 'Deactivate Campus'
                        : 'Activate Campus',
                    icon: <AlertTriangle />,
                    tone: 'red',
                    onClick: () => handleToggleStatusClick(selected),
                  },
                ]}
              />
              {selectedNumericId !== 1 && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(selected)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-50 text-rose-700 text-[11px] font-bold cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Institution</span>
                </button>
              )}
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
        description="Onboard partner campuses, sync institution profiles, assign programs, manage coordinators, and configure per-campus policies."
        image="/image/superadmin/hero-institutions.png"
        imageAlt="Empowering Institutions Through Language Learning"
      />

      {/* 4 Clickable KPI Filter Cards */}
      <KpiGrid
        items={[
          {
            label: 'Total Institutions',
            value: String(kpiCounts.total),
            subtitle: 'Click to show all',
            icon: <Landmark />,
            tone: 'blue',
            onClick: () => {
              setStatusFilter('All');
              table.resetPage();
            },
          },
          {
            label: 'Active Institutions',
            value: String(kpiCounts.active),
            subtitle: 'Live subscribed campuses',
            icon: <CheckCircle2 />,
            tone: 'green',
            onClick: () => {
              setStatusFilter('Active');
              table.resetPage();
            },
          },
          {
            label: 'Pending Approval',
            value: String(kpiCounts.pending),
            subtitle: 'Awaiting activation',
            icon: <Clock />,
            tone: 'amber',
            onClick: () => {
              setStatusFilter('Pending');
              table.resetPage();
            },
          },
          {
            label: 'Inactive Institutions',
            value: String(kpiCounts.inactive),
            subtitle: 'Suspended or archived',
            icon: <FileX />,
            tone: 'red',
            onClick: () => {
              setStatusFilter('Inactive');
              table.resetPage();
            },
          },
        ]}
      />

      {/* Main Table Panel */}
      <Panel className="space-y-4">
        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder:
              'Search institutions by name, location, or contact person...',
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
                { value: 'Most Learners', label: 'Most Learners' },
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
            <div className="flex items-center gap-2 shrink-0">
              {!selected && institutions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedId(institutions[0]!.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <PanelRightOpen className="w-3.5 h-3.5 text-blue-600" />
                  Inspector
                </button>
              )}
              <button
                type="button"
                onClick={() => setInstitutionEditor('new')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                Add Institution
              </button>
            </div>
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
                  prev.map((item) =>
                    idSet.has(item.id) ? { ...item, status: 'Active' } : item
                  )
                );
                table.selection.onClear?.();
                notify(
                  `Activated ${ids.length} selected institution(s).`,
                  'success'
                );
              },
            },
            {
              label: 'Deactivate',
              icon: <AlertTriangle className="w-3.5 h-3.5" />,
              danger: true,
              onClick: (ids) => {
                const idSet = new Set(ids);
                setInstitutions((prev) =>
                  prev.map((item) =>
                    idSet.has(item.id) ? { ...item, status: 'Inactive' } : item
                  )
                );
                table.selection.onClear?.();
                notify(
                  `Deactivated ${ids.length} selected institution(s).`,
                  'info'
                );
              },
            },
            {
              label: 'Export CSV',
              icon: <Download className="w-3.5 h-3.5" />,
              onClick: (ids) => {
                const chosen = institutions.filter((item) =>
                  ids.includes(item.id)
                );
                if (chosen.length === 0) {
                  notify('Select at least one institution to export.', 'info');
                  return;
                }
                downloadCsv(
                  'elingway-institutions.csv',
                  [
                    'Tenant ID',
                    'Name',
                    'Type',
                    'Location',
                    'Contact',
                    'Email',
                    'Live Learners',
                    'Live Classes',
                    'Status',
                  ],
                  chosen.map((item) => [
                    String(parseInstitutionNumericId(item.id)),
                    item.name,
                    item.type,
                    item.location,
                    item.contactName,
                    item.contactEmail,
                    String(getLiveLearners(item)),
                    String(getLiveClasses(item)),
                    item.status,
                  ])
                );
                notify(
                  `Downloaded ${chosen.length} institution rows.`,
                  'success'
                );
              },
            },
          ]}
          columns={[
            {
              key: 'name',
              header: 'Institution Name',
              render: (r) => (
                <div className="flex items-center gap-2.5">
                  <Avatar name={r.name} src={r.logo || undefined} size="sm" />
                  <div className="leading-tight">
                    <p className="font-bold text-slate-800">{r.name}</p>
                    <p className="text-[10.5px] text-slate-400 font-medium mt-0.5">
                      {r.shortName ? `${r.shortName} · ` : ''}ID #
                      {parseInstitutionNumericId(r.id)}
                    </p>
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
              render: (r) => (
                <span className="text-slate-600">{r.location}</span>
              ),
            },
            {
              key: 'contact',
              header: 'Primary Contact',
              render: (r) => (
                <div className="leading-tight">
                  <p className="font-semibold text-slate-700">
                    {r.contactName}
                  </p>
                  <p className="text-[10.5px] text-slate-400 mt-0.5">
                    {r.contactEmail}
                  </p>
                </div>
              ),
            },
            {
              key: 'learners',
              header: 'Live Learners',
              align: 'center',
              render: (r) => (
                <div className="tabular-nums">
                  <span className="font-bold text-slate-800">
                    {isSummaryLoading ? '…' : getLiveLearners(r)}
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    {isSummaryLoading ? '' : `${getLiveClasses(r)} classes`}
                  </span>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              align: 'center',
              render: (r) => (
                <Badge tone={statusTone[r.status]}>{r.status}</Badge>
              ),
            },
          ]}
          rowActions={(r) => {
            const nId = parseInstitutionNumericId(r.id);
            const actions: Array<{
              label: string;
              danger?: boolean;
              onClick: () => void;
            }> = [
              { label: 'View Details', onClick: () => setSelectedId(r.id) },
              {
                label: 'Edit Institution',
                onClick: () => setInstitutionEditor(r),
              },
              {
                label: 'Invite Coordinator',
                onClick: () => setInviteFor(r),
              },
              {
                label: r.status === 'Active' ? 'Deactivate' : 'Activate',
                danger: r.status === 'Active',
                onClick: () => handleToggleStatusClick(r),
              },
            ];
            if (nId !== 1) {
              actions.push({
                label: 'Delete Institution',
                danger: true,
                onClick: () => setConfirmDelete(r),
              });
            }
            return actions;
          }}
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

      {/* Create / Edit Institution Modal */}
      {institutionEditor && (
        <InstitutionEditorModal
          record={institutionEditor === 'new' ? null : institutionEditor}
          onClose={() => setInstitutionEditor(null)}
          onCreated={async (created, nextVersion) => {
            syncInstitutionsFromServer(
              (prev) =>
                prev.some((i) => i.id === created.id)
                  ? prev
                  : [created, ...prev],
              nextVersion
            );
            setSelectedId(created.id);
            setInstitutionEditor(null);
            notify(
              `${created.name} onboarded (Tenant ID #${parseInstitutionNumericId(created.id)}).`,
              'success'
            );
            await loadTenantSummary();
          }}
          onUpdated={async (updated) => {
            setInstitutions((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            );
            setSelectedId(updated.id);
            setInstitutionEditor(null);
            notify(`${updated.name} changes saved & synced to MySQL.`, 'success');
            await loadTenantSummary();
          }}
          onError={(msg) => notify(msg, 'error')}
        />
      )}

      {/* Invite Coordinator Modal */}
      {inviteFor && (
        <InviteCoordinatorDialog
          institutionName={inviteFor.name}
          institutionId={parseInstitutionNumericId(inviteFor.id)}
          onClose={() => setInviteFor(null)}
          onCreated={async (user) => {
            setUsers((prev) =>
              prev.some(
                (row) => row.email.toLowerCase() === user.email.toLowerCase()
              )
                ? prev
                : [user, ...prev]
            );
            const targetId = parseInstitutionNumericId(inviteFor.id);
            setInviteFor(null);
            notify(
              `${user.name} can sign in immediately with the password you set.`,
              'success'
            );
            await Promise.all([
              loadTenantSummary(),
              selectedNumericId === targetId
                ? loadSelectedDetails(targetId)
                : Promise.resolve(),
            ]);
          }}
          onError={(message) => notify(message, 'error')}
        />
      )}

      {/* Assign Programs Checklist Modal */}
      {programAssignOpen && selected && selectedDetails && (
        <AssignProgramsModal
          institutionName={selected.name}
          catalogPrograms={selectedDetails.catalogPrograms}
          initialSelectedCodes={selectedDetails.assignedProgramCodes}
          onClose={() => setProgramAssignOpen(false)}
          onSave={handleSaveAssignedPrograms}
        />
      )}

      {/* Deactivate Institution Confirmation Modal */}
      {confirmDeactivate && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmDeactivate(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Deactivate {confirmDeactivate.name}?
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  This campus currently has{' '}
                  <span className="font-bold text-slate-900">
                    {tenantStatsMap[parseInstitutionNumericId(confirmDeactivate.id)]
                      ?.activeUsers ?? 0}{' '}
                    active user(s)
                  </span>{' '}
                  and{' '}
                  <span className="font-bold text-slate-900">
                    {getLiveClasses(confirmDeactivate)} class(es)
                  </span>
                  . You can re-activate it at any time.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeactivate(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  applyStatusChange(confirmDeactivate, 'Inactive');
                  setConfirmDeactivate(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
              >
                Deactivate Campus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Institution Confirmation Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !isDeleting && setConfirmDelete(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-sm p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Delete {confirmDelete.name}?
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Only empty institutions with zero linked users, classes, or payment records can be permanently deleted. Otherwise, use Deactivate instead.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting…' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </SuperadminPage>
  );
};

function InstitutionEditorModal({
  record,
  onClose,
  onCreated,
  onUpdated,
  onError,
}: {
  record: InstitutionRecord | null;
  onClose: () => void;
  onCreated: (created: InstitutionRecord, nextVersion?: number) => void;
  onUpdated: (updated: InstitutionRecord) => void;
  onError: (message: string) => void;
}) {
  const isEdit = Boolean(record);
  const [name, setName] = useState(record?.name || '');
  const [shortName, setShortName] = useState(record?.shortName || '');
  const [type, setType] = useState<InstitutionType>(
    record?.type || 'Higher Education'
  );
  const [status, setStatus] = useState<InstitutionStatus>(
    record?.status || 'Active'
  );
  const [location, setLocation] = useState(record?.location || '');
  const [address, setAddress] = useState(record?.address || record?.fullLocation || '');
  const [website, setWebsite] = useState(record?.website || '');
  const [contactName, setContactName] = useState(record?.contactName || '');
  const [contactEmail, setContactEmail] = useState(record?.contactEmail || '');
  const [contactPhone, setContactPhone] = useState(record?.contactPhone || '');
  const [description, setDescription] = useState(record?.description || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [saving, onClose]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      onError('Institution name must be at least 2 characters.');
      return;
    }

    const cleanWebsite = normalizeWebsiteHref(website);
    const tone =
      type === 'Secondary School'
        ? 'green'
        : type === 'Language Center'
          ? 'purple'
          : 'blue';
    const fullTypeLabel =
      type === 'Higher Education'
        ? 'Higher Education Institution'
        : type === 'Secondary School'
          ? 'Secondary School'
          : 'Language Learning Center';

    if (isEdit && record) {
      onUpdated({
        ...record,
        name: name.trim(),
        shortName: shortName.trim(),
        type,
        typeTone: tone,
        fullTypeLabel,
        status,
        location: location.trim() || 'Indonesia',
        fullLocation: address.trim() || location.trim() || 'Indonesia',
        address: address.trim() || location.trim() || 'Indonesia',
        website: cleanWebsite,
        contactName: contactName.trim() || 'Campus Coordinator',
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim() || 'Not set',
        description: description.trim(),
      });
      return;
    }

    setSaving(true);
    try {
      const res = await superadminApi.createInstitution({
        name: name.trim(),
        shortName: shortName.trim(),
        type,
        status,
        location: location.trim(),
        address: address.trim(),
        website: cleanWebsite,
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        description: description.trim(),
      });
      if (!res?.success || !res.data?.institution) {
        throw new Error(res?.message || 'Failed to create institution.');
      }
      onCreated(res.data.institution as InstitutionRecord, res.data.version);
    } catch (err: any) {
      onError(err?.message || 'Failed to create institution.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !saving && onClose()}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-800">
                {isEdit ? 'Edit Institution Profile' : 'Onboard New Institution'}
              </h3>
              <p className="text-[10.5px] text-slate-500">
                {isEdit
                  ? 'Changes automatically sync to the campus settings profile.'
                  : 'Allocates a sequential Tenant ID and initializes the MySQL profile.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 overflow-y-auto flex-1">
          <label className="block text-[11px] font-bold text-slate-700">
            Institution Name <span className="text-rose-500">*</span>
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Universitas Nusantara Mandiri"
              className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block text-[11px] font-bold text-slate-700">
              Short Name / Code
              <input
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="e.g. (UNM)"
                className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </label>
            <label className="block text-[11px] font-bold text-slate-700">
              Type
              <select
                value={type}
                onChange={(e) => setType(e.target.value as InstitutionType)}
                className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white cursor-pointer"
              >
                <option value="Higher Education">Higher Education</option>
                <option value="Secondary School">Secondary School</option>
                <option value="Language Center">Language Center</option>
              </select>
            </label>
            <label className="block text-[11px] font-bold text-slate-700">
              Status
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as InstitutionStatus)}
                className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white cursor-pointer"
              >
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Inactive">Inactive</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-[11px] font-bold text-slate-700">
              City / Region
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Solo, Jawa Tengah"
                className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </label>
            <label className="block text-[11px] font-bold text-slate-700">
              Official Website
              <input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="e.g. https://campus.ac.id"
                className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </label>
          </div>

          <label className="block text-[11px] font-bold text-slate-700">
            Full Street Address
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Jl. Pendidikan No. 10, Surakarta"
              className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </label>

          <label className="block text-[11px] font-bold text-slate-700">
            Primary Contact (PIC)
            <input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="e.g. Dr. Hendra Wijaya"
              className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-[11px] font-bold text-slate-700">
              Contact Email <span className="text-rose-500">*</span>
              <input
                required
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="admin@campus.ac.id"
                className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </label>
            <label className="block text-[11px] font-bold text-slate-700">
              Contact Phone
              <input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+62 271 123 4567"
                className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </label>
          </div>

          <label className="block text-[11px] font-bold text-slate-700">
            Description
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of the institution and language program scope..."
              className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 resize-y"
            />
          </label>
        </div>

        <div className="flex justify-end gap-2 px-5 py-3 border-t border-slate-100 bg-slate-50/70">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
          >
            {saving
              ? 'Saving…'
              : isEdit
                ? 'Save Changes'
                : 'Onboard Institution'}
          </button>
        </div>
      </form>
    </div>
  );
}

function AssignProgramsModal({
  institutionName,
  catalogPrograms,
  initialSelectedCodes,
  onClose,
  onSave,
}: {
  institutionName: string;
  catalogPrograms: InstitutionProgramEntry[];
  initialSelectedCodes: string[];
  onClose: () => void;
  onSave: (codes: string[]) => Promise<void>;
}) {
  const [selectedCodes, setSelectedCodes] = useState<string[]>(initialSelectedCodes);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [saving, onClose]);

  const toggleCode = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !saving && onClose()}
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Assign Programs — {institutionName}
            </h3>
            <p className="text-[10.5px] text-slate-500 mt-0.5">
              Select curriculum tracks explicitly enabled for this campus.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2 overflow-y-auto flex-1">
          {catalogPrograms.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              No catalog programs available in MySQL yet.
            </p>
          ) : (
            catalogPrograms.map((prog) => {
              const code = prog.code || prog.name;
              const checked = selectedCodes.includes(code);
              return (
                <label
                  key={prog.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    checked
                      ? 'border-blue-200 bg-blue-50/50'
                      : 'border-slate-100 bg-slate-50/60 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCode(code)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {prog.name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {prog.code} · {prog.learnersCount} active learners
                      </p>
                    </div>
                  </div>
                  <Badge tone={prog.status === 'Active' ? 'green' : 'amber'}>
                    {prog.status}
                  </Badge>
                </label>
              );
            })
          )}
        </div>

        <div className="flex justify-end gap-2 px-5 py-3 border-t border-slate-100 bg-slate-50/70">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await onSave(selectedCodes);
              } finally {
                setSaving(false);
              }
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving…' : `Save (${selectedCodes.length})`}
          </button>
        </div>
      </div>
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
  const [role, setRole] = useState<'Program Manager' | 'Institution Admin'>(
    'Institution Admin'
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [saving, onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !saving && onClose()}
    >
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
              if (!res?.success || !res.data)
                throw new Error(res?.message || 'The account was not created.');
              onCreated(res.data as ManagedUserRecord);
            })
            .catch((err: unknown) =>
              onError(
                err instanceof Error
                  ? err.message
                  : 'The account was not created.'
              )
            )
            .finally(() => setSaving(false));
        }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md p-5 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">
              Add coordinator for {institutionName}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Account will be scoped to Tenant ID #{institutionId}.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          required
          placeholder="Full Name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
        />
        <input
          required
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
        />
        <input
          required
          type="password"
          minLength={8}
          placeholder="Initial Password (min. 8 characters)"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
        />
        <select
          value={role}
          onChange={(event) =>
            setRole(
              event.target.value as 'Program Manager' | 'Institution Admin'
            )
          }
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white cursor-pointer"
        >
          <option value="Institution Admin">Institution Admin</option>
          <option value="Program Manager">Program Manager</option>
        </select>
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Create Account'}
          </button>
        </div>
      </form>
    </div>
  );
}
