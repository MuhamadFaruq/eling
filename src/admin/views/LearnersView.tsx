import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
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
    updateLearnerStatus,
    assignLearnersToClass,
    deleteLearner,
    exportLearnersCsv,
  } = useLearners();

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
            <LearnersTable
              learners={learners}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onResetFilters={clearAllFilters}
              onOpenAddLearner={() => setIsAddModalOpen(true)}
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
        programOptions={programOptions}
        classOptions={classOptions}
        classRecords={classRecords}
      />

      <ImportCsvModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onConfirm={importLearnersCsv}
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
    </div>
  );
};

