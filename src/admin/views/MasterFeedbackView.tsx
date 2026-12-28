import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useMasterFeedback } from '../controllers/useMasterFeedback';
import { MasterFeedbackHero } from './components/masterfeedback/MasterFeedbackHero';
import { MasterFeedbackStats } from './components/masterfeedback/MasterFeedbackStats';
import { MasterFeedbackTabs } from './components/masterfeedback/MasterFeedbackTabs';
import { MasterFeedbackTable } from './components/masterfeedback/MasterFeedbackTable';
import { MasterFeedbackRightSidebar } from './components/masterfeedback/MasterFeedbackRightSidebar';
import {
  FeedbackAnalyticsTabView,
  FeedbackSettingsTabView,
  FeedbackTemplatesTabView,
  TutorFeedbackSummaryTabView,
} from './components/masterfeedback/MasterFeedbackSubTabs';
import {
  ViewFeedbackModal,
  WriteFeedbackModal,
} from './components/masterfeedback/MasterFeedbackModals';

export const MasterFeedbackView: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    stats,
    records,
    allRecords,
    monthlyOverview,
    activityBreakdown,
    recentBriefs,
    templates,
    templateDraftComment,
    setTemplateDraftComment,
    addTemplate,
    deleteTemplate,
    useTemplate,
    statusFilter,
    setStatusFilter,
    statusCounts,
    programFilter,
    setProgramFilter,
    programOptions,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    overviewPeriod,
    setOverviewPeriod,
    resetFilters,
    selectedIds,
    toggleSelectAll,
    toggleSelectRow,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    selectedRecord,
    setSelectedRecord,
    isWriteModalOpen,
    setIsWriteModalOpen,
    toastMessage,
    showToast,
    saveRecordFeedback,
    addNewFeedback,
    updateRecordStatus,
    deleteRecord,
  } = useMasterFeedback();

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
          <MasterFeedbackHero />

          {/* 2. Top 4 Stat Cards */}
          <MasterFeedbackStats stats={stats} />

          {/* 3. Navigation Sub-Tabs */}
          <MasterFeedbackTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 4. Sub-Tab Content */}
          {activeTab === 'feedback-list' && (
            <MasterFeedbackTable
              records={records}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              statusCounts={statusCounts}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              programOptions={programOptions}
              programFilter={programFilter}
              onProgramFilterChange={setProgramFilter}
              sortBy={sortBy}
              onSortChange={setSortBy}
              onResetFilters={resetFilters}
              selectedIds={selectedIds}
              onToggleSelectAll={toggleSelectAll}
              onToggleSelectRow={toggleSelectRow}
              onViewRecord={setSelectedRecord}
              onStatusChange={updateRecordStatus}
              onDelete={deleteRecord}
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              perPage={perPage}
              onPerPageChange={setPerPage}
            />
          )}

          {activeTab === 'feedback-templates' && (
            <FeedbackTemplatesTabView
              templates={templates}
              onUseTemplate={useTemplate}
              onAddTemplate={addTemplate}
              onDeleteTemplate={deleteTemplate}
            />
          )}

          {activeTab === 'feedback-analytics' && (
            <FeedbackAnalyticsTabView records={allRecords} />
          )}

          {activeTab === 'tutor-feedback' && (
            <TutorFeedbackSummaryTabView records={allRecords} />
          )}

          {activeTab === 'settings' && (
            <FeedbackSettingsTabView
              onSave={() => showToast('MasterFeedback preference storage is not installed.')}
            />
          )}
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <MasterFeedbackRightSidebar
            monthlyOverview={monthlyOverview}
            overviewPeriod={overviewPeriod}
            onOverviewPeriodChange={setOverviewPeriod}
            activityBreakdown={activityBreakdown}
            recentBriefs={recentBriefs}
            onOpenWriteFeedback={() => {
              setTemplateDraftComment('');
              setIsWriteModalOpen(true);
            }}
            onViewPendingFeedback={() => {
              setActiveTab('feedback-list');
              setStatusFilter('Pending');
            }}
            onSwitchTab={setActiveTab}
          />
        </div>
      </div>

      {/* Modals */}
      <ViewFeedbackModal
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onSave={saveRecordFeedback}
      />

      <WriteFeedbackModal
        isOpen={isWriteModalOpen}
        onClose={() => {
          setIsWriteModalOpen(false);
          setTemplateDraftComment('');
        }}
        onSubmit={addNewFeedback}
        programOptions={programOptions}
        initialComment={templateDraftComment}
      />
    </div>
  );
};

