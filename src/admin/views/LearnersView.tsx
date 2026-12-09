import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  KeyRound,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useLearners } from '../controllers/useLearners';
import { adminApi } from '../services/adminApi';
import { LearnerItem, LearnerStatItem, LearnerStatus } from '../models/learnersModel';
import { LearnersHero } from './components/learners/LearnersHero';
import { LearnersStats } from './components/learners/LearnersStats';
import { LearnersTabs } from './components/learners/LearnersTabs';
import { LearnersTable } from './components/learners/LearnersTable';
import { LearnersRightSidebar } from './components/learners/LearnersRightSidebar';
import { CampusDirectoryPanel } from './components/learners/CampusDirectoryPanel';
import {
  CompletionTabView,
  EngagementTabView,
  ProgressOverviewTabView,
} from './components/learners/LearnersSubTabs';

import type { ResetPasswordTarget } from './components/learners/LearnersModals';

const AddLearnerModal = lazy(() =>
  import('./components/learners/LearnersModals').then((m) => ({ default: m.AddLearnerModal })),
);
const AssignClassModal = lazy(() =>
  import('./components/learners/LearnersModals').then((m) => ({ default: m.AssignClassModal })),
);
const AssignSuccessModal = lazy(() =>
  import('./components/learners/LearnersModals').then((m) => ({ default: m.AssignSuccessModal })),
);
const ImportCsvModal = lazy(() =>
  import('./components/learners/LearnersModals').then((m) => ({ default: m.ImportCsvModal })),
);
const LearnerDetailModal = lazy(() =>
  import('./components/learners/LearnersModals').then((m) => ({ default: m.LearnerDetailModal })),
);
const SendMessageModal = lazy(() =>
  import('./components/learners/LearnersModals').then((m) => ({ default: m.SendMessageModal })),
);
const ResetLearnerPasswordModal = lazy(() =>
  import('./components/learners/LearnersModals').then((m) => ({
    default: m.ResetLearnerPasswordModal,
  })),
);
const EditLearnerModal = lazy(() =>
  import('./components/learners/LearnersModals').then((m) => ({
    default: m.EditLearnerModal,
  })),
);

interface LearnersViewProps {
  portalRole?: 'admin' | 'superadmin';
}

export const LearnersView: React.FC<LearnersViewProps> = ({ portalRole = 'admin' }) => {
  const [detailLearnerId, setDetailLearnerId] = useState<string | null>(null);
  const [pendingJumpLearnerId, setPendingJumpLearnerId] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<LearnerItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LearnerItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [bulkDeactivateIds, setBulkDeactivateIds] = useState<string[] | null>(null);
  const [bulkDeactivating, setBulkDeactivating] = useState(false);
  const [resetPasswordTarget, setResetPasswordTarget] = useState<ResetPasswordTarget | null>(null);
  const {
    activeTab,
    setActiveTab,
    isLoading,
    hasLoadedOnce,
    isTruncated,
    totalInDatabase,
    atRiskCount,
    stats,
    learners,
    allLearners,
    campusOptions,
    campusDirectory,
    directoryLoading,
    refreshCampusDirectory,
    searchLearnersAcrossCampuses,
    isDirectoryView,
    activeCampusInfo,
    selectedInstitutionId,
    setSelectedInstitutionId,
    writeInstitutionId,
    activeFilterCount,
    hasActiveFilters,
    summarySegments,
    searchQuery,
    setSearchQuery,
    programOptions,
    classOptions,
    assignableClasses,
    refreshClasses,
    refreshLearners,
    classRecords,
    programPrices,
    classPayments,
    selectedProgram,
    setSelectedProgram,
    selectedClass,
    setSelectedClass,
    selectedStatus,
    setSelectedStatus,
    progressPreset,
    setProgressPreset,
    enrollmentDate,
    setEnrollmentDate,
    clearAllFilters,
    selectedIds,
    clearSelection,
    toggleSelectAll,
    toggleSelectRow,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    isAddModalOpen,
    setIsAddModalOpen,
    isImportModalOpen,
    setIsImportModalOpen,
    isMessageModalOpen,
    setIsMessageModalOpen,
    isAssignClassModalOpen,
    setIsAssignClassModalOpen,
    assignSuccess,
    setAssignSuccess,
    toastMessage,
    showToast,
    addLearner,
    editLearner,
    continueToPaymentStatus,
    importLearnersCsv,
    resetLearnerPassword,
    updateLearnerStatus,
    bulkUpdateStatus,
    assignLearnersToClass,
    deleteLearner,
    exportLearnersCsv,
  } = useLearners(portalRole);

  const [viewMode, setViewMode] = useState<'grouped' | 'flat'>('grouped');
  const [assignModalsLoaded, setAssignModalsLoaded] = useState(false);

  useEffect(() => {
    if (isAssignClassModalOpen || assignSuccess) {
      setAssignModalsLoaded(true);
    }
  }, [isAssignClassModalOpen, assignSuccess]);
  const [isClassCrudOpen, setIsClassCrudOpen] = useState(false);
  const [classCrudCampusId, setClassCrudCampusId] = useState<number>(writeInstitutionId ?? 1);
  const [instClasses, setInstClasses] = useState<Array<{ id: string; name: string; program: string; description: string }>>([]);
  const [newInstClassName, setNewInstClassName] = useState('');
  const [newInstClassProgram, setNewInstClassProgram] = useState('SHINE Program');
  const [newInstClassDesc, setNewInstClassDesc] = useState('');
  const [previewClassGroup, setPreviewClassGroup] = useState<{
    key: string;
    className: string;
    program: string;
    institutionId?: number;
    institutionName?: string;
    students: LearnerItem[];
  } | null>(null);

  useEffect(() => {
    if (writeInstitutionId) {
      setClassCrudCampusId(writeInstitutionId);
    }
  }, [writeInstitutionId]);

  const effectiveClassCrudCampusId =
    portalRole === 'superadmin' && campusOptions.length > 0
      ? classCrudCampusId
      : writeInstitutionId;

  const loadInstClasses = (instOverride?: number) => {
    const targetInst = instOverride ?? effectiveClassCrudCampusId;
    adminApi.getInstitutionClasses(targetInst)
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setInstClasses(res.data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (isClassCrudOpen) loadInstClasses(effectiveClassCrudCampusId);
  }, [isClassCrudOpen, effectiveClassCrudCampusId]);

  const campusNameById = useMemo(() => {
    const m = new Map<number, string>();
    for (const c of campusOptions) {
      m.set(c.id, c.name);
    }
    return m;
  }, [campusOptions]);

  useEffect(() => {
    if (!pendingJumpLearnerId || isLoading) return;
    const found = allLearners.find((l) => l.id === pendingJumpLearnerId);
    if (found) {
      setDetailLearnerId(found.id);
      setPendingJumpLearnerId(null);
    }
  }, [pendingJumpLearnerId, isLoading, allLearners]);

  const handleOpenCampus = (instId: number) => {
    setDetailLearnerId(null);
    setPreviewClassGroup(null);
    setActiveTab('learner-list');
    setSelectedInstitutionId(instId);
  };

  const handleJumpToLearner = (learner: LearnerItem) => {
    const targetInst = learner.institutionId ?? 1;
    setActiveTab('learner-list');
    setViewMode('flat');
    setPendingJumpLearnerId(learner.id);
    setSelectedInstitutionId(targetInst);
  };

  const handleBackToAllCampuses = () => {
    setDetailLearnerId(null);
    setPreviewClassGroup(null);
    setPendingJumpLearnerId(null);
    setSelectedInstitutionId(null);
    void refreshCampusDirectory();
  };

  const groupedClasses = useMemo(() => {
    const isFiltered = learners.length !== allLearners.length;
    const map = new Map<
      string,
      {
        key: string;
        className: string;
        program: string;
        institutionId: number;
        institutionName?: string;
        students: LearnerItem[];
      }
    >();
    const keyToCanonical = new Map<string, string>();

    // Seed groups from the single master `classes` table scoped by institutionId
    for (const cls of assignableClasses) {
      const name = cls.name.trim();
      if (!name) continue;
      const instId = cls.institutionId ?? 1;
      const compositeKey = `${instId}::${name.toLowerCase()}`;
      map.set(compositeKey, {
        key: compositeKey,
        className: name,
        program: cls.program || 'General Program',
        institutionId: instId,
        institutionName: campusNameById.get(instId),
        students: [],
      });
      keyToCanonical.set(`${instId}::${name.toLowerCase()}`, compositeKey);
      if (cls.classCode) {
        keyToCanonical.set(`${instId}::${cls.classCode.trim().toLowerCase()}`, compositeKey);
      }
    }

    for (const l of learners) {
      const instId = l.institutionId ?? 1;
      const rawCls = String(l.classCode || 'Unassigned').trim() || 'Unassigned';
      const lookupKey = `${instId}::${rawCls.toLowerCase()}`;
      const canonicalKey = keyToCanonical.get(lookupKey) || lookupKey;
      const existing = map.get(canonicalKey);
      if (existing) {
        if (!existing.institutionName && l.institutionName) {
          existing.institutionName = l.institutionName;
        }
        existing.students.push(l);
      } else {
        map.set(canonicalKey, {
          key: canonicalKey,
          className: rawCls,
          program: l.program || 'General Program',
          institutionId: instId,
          institutionName: l.institutionName || campusNameById.get(instId),
          students: [l],
        });
      }
    }

    const list = Array.from(map.values());
    return isFiltered ? list.filter((grp) => grp.students.length > 0) : list;
  }, [learners, allLearners.length, assignableClasses, campusNameById]);

  const thirtyDaysAgoIso = useMemo(
    () => new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    []
  );

  const activeKpiType = useMemo<LearnerStatItem['type'] | null>(() => {
    if (activeTab === 'at-risk') return 'at-risk';
    if (selectedStatus === 'Active' && !enrollmentDate) return 'active';
    if (enrollmentDate === thirtyDaysAgoIso && selectedStatus === 'All Status') return 'new';
    return null;
  }, [activeTab, selectedStatus, enrollmentDate, thirtyDaysAgoIso]);

  const handleSelectKpiStat = (type: LearnerStatItem['type']) => {
    if (type === 'total') {
      setActiveTab('learner-list');
      setViewMode('flat');
      setSelectedStatus('All Status');
      setEnrollmentDate('');
      return;
    }
    if (type === 'active') {
      setActiveTab('learner-list');
      setViewMode('flat');
      setEnrollmentDate('');
      setSelectedStatus(selectedStatus === 'Active' ? 'All Status' : 'Active');
      return;
    }
    if (type === 'new') {
      setActiveTab('learner-list');
      setViewMode('flat');
      setSelectedStatus('All Status');
      setEnrollmentDate(enrollmentDate === thirtyDaysAgoIso ? '' : thirtyDaysAgoIso);
      return;
    }
    if (type === 'at-risk') {
      setActiveTab(activeTab === 'at-risk' ? 'learner-list' : 'at-risk');
    }
  };

  const handleBulkStatusAction = (ids: string[], status: LearnerStatus) => {
    if (status === 'Inactive') {
      setBulkDeactivateIds(ids);
      return;
    }
    void bulkUpdateStatus(ids, status);
  };

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] relative">
      {/* Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {isDirectoryView ? (
        <div className="space-y-4">
          <LearnersHero />
          <CampusDirectoryPanel
            directory={campusDirectory}
            loading={directoryLoading}
            onOpenCampus={handleOpenCampus}
            onSearchLearnersAcrossCampuses={searchLearnersAcrossCampuses}
            onJumpToLearner={handleJumpToLearner}
          />
        </div>
      ) : (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Left/Center Column (9 cols) */}
        <div className="xl:col-span-9 space-y-4 min-w-0">
          {/* 1. Hero Banner with hero_laptop.jpg */}
          <LearnersHero />

          {/* Superadmin Level 2 Campus Context Header (Back to Directory + Quick Switcher) */}
          {portalRole === 'superadmin' && selectedInstitutionId !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-100 px-4 py-3 shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleBackToAllCampuses}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer shrink-0 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>All Campuses</span>
                </button>

                <div className="flex items-center gap-2.5 min-w-0">
                  {activeCampusInfo?.logo ? (
                    <img
                      src={activeCampusInfo.logo}
                      alt={activeCampusInfo.name}
                      className="w-8 h-8 rounded-xl object-cover border border-slate-100 shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                        {activeCampusInfo?.name ||
                          campusNameById.get(selectedInstitutionId) ||
                          `Campus #${selectedInstitutionId}`}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                        {activeCampusInfo?.status || 'Active'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">
                      Isolated campus roster · all classes, learners, and actions below apply to this institution
                    </p>
                  </div>
                </div>
              </div>

              {campusOptions.length > 1 && (
                <select
                  aria-label="Switch active campus"
                  value={String(selectedInstitutionId)}
                  onChange={(e) => handleOpenCampus(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer shrink-0"
                >
                  {campusOptions.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* 2. Top 4 Stat Cards (clickable to filter roster) */}
          <LearnersStats
            stats={stats}
            isLoading={isLoading && !hasLoadedOnce}
            activeStatType={activeKpiType}
            onSelectStat={handleSelectKpiStat}
          />

          {/* Truncated Dataset Notice (when DB exceeds 500 loaded rows) */}
          {isTruncated && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Showing the first <strong>{allLearners.length}</strong> of{' '}
                <strong>{totalInDatabase}</strong> total learners in this scope. KPI cards reflect full database totals; filter by campus to narrow the list.
              </span>
            </div>
          )}

          {/* 3. Navigation Sub-Tabs */}
          <LearnersTabs
            activeTab={activeTab}
            onChange={setActiveTab}
            atRiskCount={atRiskCount}
          />

          {/* 4. Sub-Tab Content */}
          {(activeTab === 'learner-list' || activeTab === 'at-risk') && (
            <div className="space-y-3">
              {/* Shared Toolbar — View Toggle (Learner List), Global Search (works in Grouped & Flat), Primary Write CTAs */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white rounded-2xl border border-slate-100 px-4 py-2.5 shadow-xs">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                  {activeTab === 'learner-list' && (
                    <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200/70 shrink-0">
                      <button
                        type="button"
                        onClick={() => setViewMode('grouped')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          viewMode === 'grouped'
                            ? 'bg-white text-emerald-700 shadow-xs'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Grouped by Class ({groupedClasses.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('flat')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          viewMode === 'flat'
                            ? 'bg-white text-emerald-700 shadow-xs'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>All Students ({learners.length})</span>
                      </button>
                    </div>
                  )}

                  {/* Global Search Bar — works across Grouped by Class, All Students, and At Risk */}
                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, email, ID, or class..."
                      className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-slate-700 placeholder:text-slate-400"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {hasActiveFilters && activeTab === 'learner-list' && viewMode === 'grouped' && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-800 cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>

                {activeTab === 'learner-list' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsImportModalOpen(true)}
                      className="px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-bold text-blue-700 cursor-pointer"
                    >
                      Import Excel
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Learner</span>
                    </button>
                  </div>
                )}
              </div>

              {activeTab === 'learner-list' && viewMode === 'grouped' ? (
                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
                  {isLoading ? (
                    <div className="space-y-3 py-2 animate-pulse">
                      {[0, 1, 2, 3, 4].map((idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-4 py-2.5 px-3 border-b border-slate-50 last:border-0"
                        >
                          <div className="space-y-1.5 flex-1">
                            <div className="h-3.5 w-40 bg-slate-200/80 rounded" />
                            <div className="h-2.5 w-24 bg-slate-100 rounded" />
                          </div>
                          <div className="h-3 w-24 bg-slate-100 rounded" />
                          <div className="h-5 w-20 bg-slate-100 rounded-full" />
                          <div className="h-3 w-10 bg-slate-100 rounded" />
                          <div className="h-6 w-20 bg-slate-100 rounded-lg" />
                        </div>
                      ))}
                    </div>
                  ) : groupedClasses.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">
                      {hasActiveFilters ? (
                        <>No classes or learners match your current search or filter criteria.</>
                      ) : (
                        <>
                          No learners enrolled yet. Click <strong>Add Learner</strong> or{' '}
                          <strong>Import Excel</strong> to get started.
                        </>
                      )}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase">
                            <th className="py-2.5 px-3">Class / Cohort Name</th>
                            <th className="py-2.5 px-3">Program</th>
                            <th className="py-2.5 px-3 text-center">Total Learners</th>
                            <th className="py-2.5 px-3 text-center">Avg Progress</th>
                            <th className="py-2.5 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {groupedClasses.map((grp) => {
                            const avgProg = Math.round(
                              grp.students.reduce((s, x) => s + Number(x.progress || 0), 0) /
                                Math.max(1, grp.students.length)
                            );
                            return (
                              <tr
                                key={grp.key}
                                onClick={() => setPreviewClassGroup(grp)}
                                className="hover:bg-emerald-50/40 cursor-pointer transition-colors"
                              >
                                <td className="py-3 px-3 font-extrabold text-slate-800">
                                  {grp.className}
                                </td>
                                <td className="py-3 px-3 text-slate-600">{grp.program}</td>
                                <td className="py-3 px-3 text-center">
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700">
                                    {grp.students.length}{' '}
                                    {grp.students.length === 1 ? 'learner' : 'learners'}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-center font-bold text-emerald-700">
                                  {avgProg}%
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPreviewClassGroup(grp);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-800 text-[11px] font-bold cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>View Roster</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                <LearnersTable
                  learners={learners}
                  isLoading={isLoading}
                  hideSearch
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  hasActiveFilters={hasActiveFilters}
                  onResetFilters={clearAllFilters}
                  onOpenAssignClass={() => {
                    void refreshClasses();
                    setIsAssignClassModalOpen(true);
                  }}
                  onBulkStatusChange={handleBulkStatusAction}
                  onClearSelection={clearSelection}
                  showCampusBadge={false}
                  selectedIds={selectedIds}
                  onToggleSelectAll={toggleSelectAll}
                  onToggleSelectRow={toggleSelectRow}
                  onStatusChange={updateLearnerStatus}
                  onEditLearner={(item) => setEditTarget(item)}
                  onRequestDelete={(item) => setDeleteTarget(item)}
                  onSelectLearner={(item: LearnerItem) => setDetailLearnerId(item.id)}
                  currentPage={currentPage}
                  onPageChange={setCurrentPage}
                  perPage={perPage}
                  onPerPageChange={setPerPage}
                />
              )}
            </div>
          )}

          {activeTab === 'progress-overview' && (
            <ProgressOverviewTabView learners={learners} isLoading={isLoading} />
          )}

          {activeTab === 'engagement' && (
            <EngagementTabView learners={learners} isLoading={isLoading} />
          )}

          {activeTab === 'completion' && (
            <CompletionTabView learners={learners} isLoading={isLoading} />
          )}
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <LearnersRightSidebar
            programOptions={programOptions}
            classOptions={classOptions}
            selectedProgram={selectedProgram}
            onSelectedProgramChange={setSelectedProgram}
            selectedClass={selectedClass}
            onSelectedClassChange={setSelectedClass}
            selectedStatus={selectedStatus}
            onSelectedStatusChange={setSelectedStatus}
            progressPreset={progressPreset}
            onProgressPresetChange={setProgressPreset}
            enrollmentDate={enrollmentDate}
            onEnrollmentDateChange={setEnrollmentDate}
            activeFilterCount={activeFilterCount}
            onClearAllFilters={clearAllFilters}
            summarySegments={summarySegments}
            onOpenManageClasses={() => setIsClassCrudOpen(true)}
            onExportCsv={exportLearnersCsv}
            onOpenSendMessage={() => setIsMessageModalOpen(true)}
            onOpenAssignClass={() => {
              void refreshClasses();
              setIsAssignClassModalOpen(true);
            }}
            onViewReport={() => setActiveTab('progress-overview')}
          />
        </div>
      </div>
      )}

      {/* Modals */}
      <Suspense fallback={null}>
        {isAddModalOpen && (
          <AddLearnerModal
            isOpen={isAddModalOpen}
            onClose={() => setIsAddModalOpen(false)}
            onAdd={addLearner}
            onContinueToPayment={
              portalRole === 'admin'
                ? ({ email, className }) =>
                    continueToPaymentStatus({
                      source: 'learner-add',
                      email,
                      className,
                    })
                : undefined
            }
            onOpenImport={() => setIsImportModalOpen(true)}
            portalRole={portalRole}
            campusOptions={[]}
            defaultInstitutionId={writeInstitutionId}
            programOptions={programOptions}
            classOptions={classOptions}
            classRecords={classRecords}
            programPrices={programPrices}
            classPayments={classPayments}
            learnerRoster={allLearners.map((l) => ({
              classCode: l.classCode,
              program: l.program,
              institutionId: l.institutionId,
            }))}
          />
        )}

        {isImportModalOpen && (
          <ImportCsvModal
            isOpen={isImportModalOpen}
            onClose={() => setIsImportModalOpen(false)}
            onConfirm={importLearnersCsv}
            onContinueToPayment={
              portalRole === 'admin'
                ? ({ className }) =>
                    continueToPaymentStatus({
                      source: 'learner-import',
                      className,
                    })
                : undefined
            }
            portalRole={portalRole}
            campusOptions={[]}
            defaultInstitutionId={writeInstitutionId}
            programOptions={programOptions}
            classOptions={classOptions}
          />
        )}

        {isMessageModalOpen && (
          <SendMessageModal
            isOpen={isMessageModalOpen}
            onClose={() => setIsMessageModalOpen(false)}
            selectedCount={selectedIds.length}
            portalRole={portalRole}
            campusOptions={[]}
            defaultInstitutionId={writeInstitutionId}
            onSend={(subject, body, targetInstitutionId) => {
              void adminApi
                .createAnnouncement(
                  {
                    title: subject,
                    content: body || subject,
                    audience: 'All Learners',
                    type: 'General',
                    status: 'Published',
                    publishDate: new Date().toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    }),
                  },
                  targetInstitutionId ?? writeInstitutionId
                )
                .then((res) => {
                  setIsMessageModalOpen(false);
                  showToast(
                    res?.success
                      ? `Announcement "${subject}" published to learners.`
                      : res?.message || 'Failed to publish announcement.'
                  );
                })
                .catch(() => {
                  showToast('Failed to publish announcement.');
                });
            }}
          />
        )}

        {assignModalsLoaded && (
          <>
            <AssignClassModal
              isOpen={isAssignClassModalOpen}
              onClose={() => setIsAssignClassModalOpen(false)}
              portalRole={portalRole}
              campusOptions={[]}
              defaultInstitutionId={writeInstitutionId}
              assignableClasses={assignableClasses}
              learners={allLearners}
              selectedIds={selectedIds}
              onAssign={assignLearnersToClass}
            />
            <AssignSuccessModal
              result={assignSuccess}
              onClose={() => setAssignSuccess(null)}
            />
          </>
        )}

        {detailLearnerId && (
          <LearnerDetailModal
            learner={
              allLearners.find((l) => l.id === detailLearnerId) ?? null
            }
            onClose={() => setDetailLearnerId(null)}
            onStatusChange={updateLearnerStatus}
            onSendMessage={() => setIsMessageModalOpen(true)}
            onEdit={(targetLearner) => setEditTarget(targetLearner)}
            onResetPassword={(targetLearner) =>
              setResetPasswordTarget({
                name: targetLearner.name,
                email: targetLearner.email,
                institutionId: targetLearner.institutionId,
                institutionName: targetLearner.institutionName,
              })
            }
          />
        )}

        {editTarget && (
          <EditLearnerModal
            learner={editTarget}
            onClose={() => setEditTarget(null)}
            programOptions={programOptions}
            classRecords={classRecords}
            onSave={editLearner}
          />
        )}

        {resetPasswordTarget && (
          <ResetLearnerPasswordModal
            target={resetPasswordTarget}
            onClose={() => setResetPasswordTarget(null)}
            onReset={resetLearnerPassword}
          />
        )}
      </Suspense>

      {/* Class Roster Preview Modal with Safe Reset Password */}
      {previewClassGroup && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewClassGroup(null);
          }}
          className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                    {previewClassGroup.program}
                  </span>
                  {previewClassGroup.institutionName && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                      {previewClassGroup.institutionName}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-extrabold text-slate-800 mt-1">
                  {previewClassGroup.className} — Learner Roster ({previewClassGroup.students.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewClassGroup(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase">
                    <th className="py-2 px-3">Student</th>
                    <th className="py-2 px-3">ID</th>
                    <th className="py-2 px-3 text-center">Progress</th>
                    <th className="py-2 px-3 text-center">Status</th>
                    <th className="py-2 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewClassGroup.students.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3">
                        <p className="font-bold text-slate-800">{st.name}</p>
                        <p className="text-[11px] text-slate-400">{st.email}</p>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                        {st.studentId}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-emerald-700">
                        {st.progress}%
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            st.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700'
                              : st.status === 'At Risk'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {st.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewClassGroup(null);
                            setEditTarget(st);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setResetPasswordTarget({
                              name: st.name,
                              email: st.email,
                              institutionId: st.institutionId ?? previewClassGroup.institutionId,
                              institutionName:
                                st.institutionName ?? previewClassGroup.institutionName,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold cursor-pointer"
                        >
                          <KeyRound className="w-3 h-3" />
                          <span>Reset Password</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Institution Class Names CRUD Modal */}
      {isClassCrudOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsClassCrudOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="animate-card-enter bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  Manage Campus Classes
                </h3>
                <p className="text-[11px] text-slate-400">
                  Master classes shared across Assign to Class, Add Learner, and Excel Import.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsClassCrudOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {portalRole === 'superadmin' && selectedInstitutionId !== null && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>
                    {activeCampusInfo?.name ||
                      campusNameById.get(selectedInstitutionId) ||
                      `Campus #${selectedInstitutionId}`}
                  </span>
                </div>
              )}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newInstClassName.trim()) return;
                  await adminApi.createInstitutionClass(
                    {
                      name: newInstClassName.trim(),
                      program: newInstClassProgram,
                      description: newInstClassDesc.trim(),
                    },
                    effectiveClassCrudCampusId
                  );
                  setNewInstClassName('');
                  setNewInstClassDesc('');
                  loadInstClasses(effectiveClassCrudCampusId);
                  void refreshClasses();
                  showToast('Class saved to master classes.');
                }}
                className="space-y-2.5 bg-slate-50/70 p-3.5 rounded-xl border border-slate-100"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={newInstClassName}
                    onChange={(e) => setNewInstClassName(e.target.value)}
                    placeholder="Class name (e.g. Cohort 2026 - A)"
                    className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  />
                  <select
                    value={newInstClassProgram}
                    onChange={(e) => setNewInstClassProgram(e.target.value)}
                    className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    {programOptions
                      .filter((p) => p !== 'All Programs')
                      .map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newInstClassDesc}
                    onChange={(e) => setNewInstClassDesc(e.target.value)}
                    placeholder="Short description (optional)"
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    + Add Class
                  </button>
                </div>
              </form>

              {instClasses.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  No classes yet. Add your first class using the form above.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
                  {instClasses.map((ic) => (
                    <li key={ic.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-800">{ic.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {ic.program || 'All Programs'}
                          {ic.description ? ` · ${ic.description}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminApi.deleteInstitutionClass(ic.id, effectiveClassCrudCampusId);
                          loadInstClasses(effectiveClassCrudCampusId);
                          void refreshClasses();
                          void refreshLearners();
                          showToast(`Class "${ic.name}" deleted.`);
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Deactivate Confirmation Modal */}
      {bulkDeactivateIds && bulkDeactivateIds.length > 0 && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !bulkDeactivating) setBulkDeactivateIds(null);
          }}
          className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            role="alertdialog"
            aria-modal="true"
            className="animate-card-enter bg-white rounded-2xl border border-amber-100 shadow-2xl w-full max-w-sm p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/70 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800">
                    Deactivate {bulkDeactivateIds.length} Learner(s)?
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Revokes Student Portal login access immediately
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={bulkDeactivating}
                onClick={() => setBulkDeactivateIds(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-3">
              Selected learners will be marked <strong>Inactive</strong>, signed out from active devices, and blocked from signing in until reactivated.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={bulkDeactivating}
                onClick={() => setBulkDeactivateIds(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkDeactivating}
                onClick={async () => {
                  setBulkDeactivating(true);
                  try {
                    const ok = await bulkUpdateStatus(bulkDeactivateIds, 'Inactive');
                    if (ok) setBulkDeactivateIds(null);
                  } finally {
                    setBulkDeactivating(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white cursor-pointer disabled:opacity-50"
              >
                {bulkDeactivating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{bulkDeactivating ? 'Deactivating...' : 'Confirm Deactivate'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Learner Confirmation Modal */}
      {deleteTarget && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeleteTarget(null);
          }}
          className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-learner-title"
            className="animate-card-enter bg-white rounded-2xl border border-rose-100 shadow-2xl w-full max-w-sm p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    id="confirm-delete-learner-title"
                    className="text-sm font-extrabold text-slate-800"
                  >
                    Remove Learner?
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Removes from roster and revokes login access
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <p className="font-bold text-slate-800">{deleteTarget.name}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {deleteTarget.email} · {deleteTarget.classCode}
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    const ok = await deleteLearner(deleteTarget.id);
                    if (ok) setDeleteTarget(null);
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{deleting ? 'Removing…' : 'Remove Learner'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

