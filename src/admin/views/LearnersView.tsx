import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Eye, KeyRound, Layers, Plus, Trash2, Users, X } from 'lucide-react';
import { useLearners } from '../controllers/useLearners';
import { adminApi } from '../services/adminApi';
import { LearnerItem } from '../models/learnersModel';
import { LearnersHero } from './components/learners/LearnersHero';
import { LearnersStats } from './components/learners/LearnersStats';
import { LearnersTabs } from './components/learners/LearnersTabs';
import { LearnersTable } from './components/learners/LearnersTable';
import { LearnersRightSidebar } from './components/learners/LearnersRightSidebar';
import {
  CompletionTabView,
  EngagementTabView,
  ProgressOverviewTabView,
} from './components/learners/LearnersSubTabs';
import {
  AddLearnerModal,
  AssignClassModal,
  ImportCsvModal,
  LearnerDetailModal,
  SendMessageModal,
} from './components/learners/LearnersModals';

export const LearnersView: React.FC = () => {
  const [detailLearnerId, setDetailLearnerId] = useState<string | null>(null);
  const {
    activeTab,
    setActiveTab,
    stats,
    learners,
    allLearners,
    summarySegments,
    searchQuery,
    setSearchQuery,
    programOptions,
    classOptions,
    classRecords,
    programPrices,
    classPayments,
    draftProgram,
    setDraftProgram,
    draftClass,
    setDraftClass,
    draftStatus,
    setDraftStatus,
    draftMaxProgress,
    setDraftMaxProgress,
    draftDate,
    setDraftDate,
    applyFilters,
    clearAllFilters,
    selectedIds,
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
    toastMessage,
    showToast,
    addLearner,
    importLearnersCsv,
    resetLearnerPassword,
    updateLearnerStatus,
    assignLearnersToClass,
    deleteLearner,
    exportLearnersCsv,
  } = useLearners();

  const [viewMode, setViewMode] = useState<'grouped' | 'flat'>('grouped');
  const [isClassCrudOpen, setIsClassCrudOpen] = useState(false);
  const [instClasses, setInstClasses] = useState<Array<{ id: string; name: string; program: string; description: string }>>([]);
  const [newInstClassName, setNewInstClassName] = useState('');
  const [newInstClassProgram, setNewInstClassProgram] = useState('SHINE Program');
  const [newInstClassDesc, setNewInstClassDesc] = useState('');
  const [previewClassGroup, setPreviewClassGroup] = useState<{
    className: string;
    program: string;
    students: LearnerItem[];
  } | null>(null);

  const loadInstClasses = () => {
    adminApi.getInstitutionClasses()
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setInstClasses(res.data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (isClassCrudOpen) loadInstClasses();
  }, [isClassCrudOpen]);

  const groupedClasses = useMemo(() => {
    const map = new Map<
      string,
      { className: string; program: string; students: LearnerItem[] }
    >();
    for (const l of learners) {
      const cls = String(l.classCode || 'Unassigned').trim() || 'Unassigned';
      const existing = map.get(cls);
      if (existing) {
        existing.students.push(l);
      } else {
        map.set(cls, {
          className: cls,
          program: l.program || 'General Program',
          students: [l],
        });
      }
    }
    return Array.from(map.values());
  }, [learners]);

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] relative">
      {/* Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Left/Center Column (9 cols) */}
        <div className="xl:col-span-9 space-y-4 min-w-0">
          {/* 1. Hero Banner with hero_laptop.jpg */}
          <LearnersHero />

          {/* 2. Top 4 Stat Cards */}
          <LearnersStats stats={stats} />

          {/* 3. Navigation Sub-Tabs */}
          <LearnersTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 4. Sub-Tab Content */}
          {(activeTab === 'learner-list' || activeTab === 'at-risk') && (
            <div className="space-y-3">
              {activeTab === 'learner-list' && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-100 px-4 py-2.5 shadow-xs">
                  <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200/70">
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
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsClassCrudOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                      <span>Manage Classes</span>
                    </button>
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
                </div>
              )}

              {activeTab === 'learner-list' && viewMode === 'grouped' ? (
                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs">
                  {groupedClasses.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">
                      Belum ada siswa terdaftar. Klik <strong>Add Learner</strong> atau{' '}
                      <strong>Import Excel</strong>.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase">
                            <th className="py-2.5 px-3">Class / Cohort Name</th>
                            <th className="py-2.5 px-3">Program</th>
                            <th className="py-2.5 px-3 text-center">Total Students</th>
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
                                key={grp.className}
                                onClick={() => setPreviewClassGroup(grp)}
                                className="hover:bg-emerald-50/40 cursor-pointer transition-colors"
                              >
                                <td className="py-3 px-3 font-extrabold text-slate-800">
                                  {grp.className}
                                </td>
                                <td className="py-3 px-3 text-slate-600">{grp.program}</td>
                                <td className="py-3 px-3 text-center">
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700">
                                    {grp.students.length} siswa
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
                                    <span>Preview Siswa</span>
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
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  onResetFilters={clearAllFilters}
                  onOpenAddLearner={() => setIsAddModalOpen(true)}
                  onOpenImport={() => setIsImportModalOpen(true)}
                  onExportCsv={exportLearnersCsv}
                  selectedIds={selectedIds}
                  onToggleSelectAll={toggleSelectAll}
                  onToggleSelectRow={toggleSelectRow}
                  onStatusChange={updateLearnerStatus}
                  onDelete={deleteLearner}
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
            <ProgressOverviewTabView learners={allLearners} />
          )}

          {activeTab === 'engagement' && (
            <EngagementTabView learners={allLearners} />
          )}

          {activeTab === 'completion' && (
            <CompletionTabView learners={allLearners} />
          )}
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <LearnersRightSidebar
            programOptions={programOptions}
            classOptions={classOptions}
            draftProgram={draftProgram}
            onDraftProgramChange={setDraftProgram}
            draftClass={draftClass}
            onDraftClassChange={setDraftClass}
            draftStatus={draftStatus}
            onDraftStatusChange={setDraftStatus}
            draftMaxProgress={draftMaxProgress}
            onDraftMaxProgressChange={setDraftMaxProgress}
            draftDate={draftDate}
            onDraftDateChange={setDraftDate}
            onApplyFilters={applyFilters}
            onClearAllFilters={clearAllFilters}
            summarySegments={summarySegments}
            onOpenAddLearner={() => setIsAddModalOpen(true)}
            onOpenImportCsv={() => setIsImportModalOpen(true)}
            onOpenSendMessage={() => setIsMessageModalOpen(true)}
            onOpenAssignClass={() => setIsAssignClassModalOpen(true)}
            onViewReport={() => setActiveTab('progress-overview')}
          />
        </div>
      </div>

      {/* Modals */}
      <AddLearnerModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={addLearner}
        onOpenImport={() => setIsImportModalOpen(true)}
        programOptions={programOptions}
        classOptions={classOptions}
        classRecords={classRecords}
        programPrices={programPrices}
        classPayments={classPayments}
        learnerRoster={allLearners.map((l) => ({
          classCode: l.classCode,
          program: l.program,
        }))}
      />

      <ImportCsvModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onConfirm={importLearnersCsv}
        programOptions={programOptions}
        classOptions={classOptions}
      />

      <SendMessageModal
        isOpen={isMessageModalOpen}
        onClose={() => setIsMessageModalOpen(false)}
        selectedCount={selectedIds.length}
        onSend={(subject, body) => {
          void adminApi
            .createAnnouncement({
              title: subject,
              content: body || subject,
              audience: 'Learners',
              type: 'General',
              status: 'Published',
              publishDate: new Date().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              }),
            })
            .then((res) => {
              setIsMessageModalOpen(false);
              showToast(
                res?.success
                  ? `Announcement "${subject}" was saved for learners. Direct inbox messaging is not installed.`
                  : res?.message || 'The message was not saved.'
              );
            })
            .catch(() => {
              showToast('The message was not saved.');
            });
        }}
      />

      <AssignClassModal
        isOpen={isAssignClassModalOpen}
        onClose={() => setIsAssignClassModalOpen(false)}
        classOptions={classOptions}
        selectedCount={selectedIds.length}
        onAssign={assignLearnersToClass}
      />

      <LearnerDetailModal
        learner={
          detailLearnerId
            ? allLearners.find((l) => l.id === detailLearnerId) ?? null
            : null
        }
        onClose={() => setDetailLearnerId(null)}
        onStatusChange={updateLearnerStatus}
        onSendMessage={() => setIsMessageModalOpen(true)}
      />

      {/* Class Roster Preview Modal with Reset Password */}
      {previewClassGroup && (
        <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                  {previewClassGroup.program}
                </span>
                <h3 className="text-base font-extrabold text-slate-800 mt-1">
                  {previewClassGroup.className} — Daftar Siswa ({previewClassGroup.students.length})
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
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                          {st.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1.5">
                        <button
                          type="button"
                          onClick={() => resetLearnerPassword(st.email, st.name)}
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
        <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  Kelola Nama Kelas Institusi
                </h3>
                <p className="text-[11px] text-slate-400">
                  Nama kelas ini muncul di form Add Learner dan dropdown Template Excel.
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
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newInstClassName.trim()) return;
                  await adminApi.createInstitutionClass({
                    name: newInstClassName.trim(),
                    program: newInstClassProgram,
                    description: newInstClassDesc.trim(),
                  });
                  setNewInstClassName('');
                  setNewInstClassDesc('');
                  loadInstClasses();
                  showToast('Nama kelas institusi berhasil disimpan.');
                }}
                className="space-y-2.5 bg-slate-50/70 p-3.5 rounded-xl border border-slate-100"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={newInstClassName}
                    onChange={(e) => setNewInstClassName(e.target.value)}
                    placeholder="Nama kelas (e.g. Angkatan 2026 - A)"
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
                    placeholder="Keterangan singkat (opsional)"
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    + Tambah Kelas
                  </button>
                </div>
              </form>

              {instClasses.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  Belum ada nama kelas institusi. Tambahkan di form atas.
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
                          await adminApi.deleteInstitutionClass(ic.id);
                          loadInstClasses();
                          showToast(`Kelas "${ic.name}" dihapus.`);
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
    </div>
  );
};

