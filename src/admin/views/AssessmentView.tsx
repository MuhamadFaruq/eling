import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAssessment } from '../controllers/useAssessment';
import { AssessmentHero } from './components/assessment/AssessmentHero';
import { AssessmentStats } from './components/assessment/AssessmentStats';
import { AssessmentTabs } from './components/assessment/AssessmentTabs';
import { AssessmentTable } from './components/assessment/AssessmentTable';
import { AssessmentRightSidebar } from './components/assessment/AssessmentRightSidebar';
import {
  AssessmentQuestionBankTabView,
  AssessmentSettingsTabView,
  GradingFeedbackTabView,
  ResultsAnalyticsTabView,
  RubricsTabView,
} from './components/assessment/AssessmentSubTabs';
import {
  BulkScheduleModal,
  CreateAssessmentModal,
  ImportQuestionBankModal,
} from './components/assessment/AssessmentModals';

export const AssessmentView: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    stats,
    assessments,
    allAssessments,
    assessmentCategories,
    overviewSegments,
    recentSubmissions,
    rubrics,
    scoreTrendData,
    typeFilter,
    setTypeFilter,
    typeCounts,
    programFilter,
    setProgramFilter,
    programOptions,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    overviewPeriod,
    setOverviewPeriod,
    trendPeriod,
    setTrendPeriod,
    resetFilters,
    selectedIds,
    toggleSelectAll,
    toggleSelectRow,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    isCreateModalOpen,
    setIsCreateModalOpen,
    isImportModalOpen,
    setIsImportModalOpen,
    isBulkScheduleModalOpen,
    setIsBulkScheduleModalOpen,
    toastMessage,
    showToast,
    addAssessment,
    updateAssessmentStatus,
    deleteAssessment,
    applyBulkSchedule,
  } = useAssessment();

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
          <AssessmentHero />

          {/* 2. Top 4 Stat Cards */}
          <AssessmentStats stats={stats} />

          {/* 3. Navigation Sub-Tabs */}
          <AssessmentTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 4. Sub-Tab Content */}
          {activeTab === 'assessment-list' && (
            <AssessmentTable
              assessments={assessments}
              categories={assessmentCategories}
              typeFilter={typeFilter}
              onTypeFilterChange={setTypeFilter}
              typeCounts={typeCounts}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              programOptions={programOptions}
              programFilter={programFilter}
              onProgramFilterChange={setProgramFilter}
              sortBy={sortBy}
              onSortChange={setSortBy}
              onResetFilters={resetFilters}
              onOpenCreateAssessment={() => setIsCreateModalOpen(true)}
              selectedIds={selectedIds}
              onToggleSelectAll={toggleSelectAll}
              onToggleSelectRow={toggleSelectRow}
              onStatusChange={updateAssessmentStatus}
              onDelete={deleteAssessment}
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              perPage={perPage}
              onPerPageChange={setPerPage}
            />
          )}

          {activeTab === 'question-bank' && <AssessmentQuestionBankTabView />}

          {activeTab === 'grading-feedback' && (
            <GradingFeedbackTabView
              submissions={recentSubmissions}
              onApproveScore={(name) =>
                showToast(`Verified grade submission for ${name}.`)
              }
            />
          )}

          {activeTab === 'rubrics' && <RubricsTabView rubrics={rubrics} />}

          {activeTab === 'results-analytics' && (
            <ResultsAnalyticsTabView assessments={allAssessments} />
          )}

          {activeTab === 'settings' && (
            <AssessmentSettingsTabView
              onSave={() => showToast('Assessment configuration saved.')}
            />
          )}
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <AssessmentRightSidebar
            overviewSegments={overviewSegments}
            overviewPeriod={overviewPeriod}
            onOverviewPeriodChange={setOverviewPeriod}
            scoreTrendData={scoreTrendData}
            trendPeriod={trendPeriod}
            onTrendPeriodChange={setTrendPeriod}
            recentSubmissions={recentSubmissions}
            onOpenCreateAssessment={() => setIsCreateModalOpen(true)}
            onOpenImportBank={() => setIsImportModalOpen(true)}
            onOpenBulkSchedule={() => setIsBulkScheduleModalOpen(true)}
            onSwitchTab={setActiveTab}
          />
        </div>
      </div>

      {/* Modals */}
      <CreateAssessmentModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={addAssessment}
        programOptions={programOptions}
        categoryOptions={assessmentCategories}
      />

      <ImportQuestionBankModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={() => {
          setIsImportModalOpen(false);
          showToast('Imported 35 questions from Question Bank.');
        }}
      />

      <BulkScheduleModal
        isOpen={isBulkScheduleModalOpen}
        onClose={() => setIsBulkScheduleModalOpen(false)}
        selectedCount={selectedIds.length}
        onConfirm={applyBulkSchedule}
      />
    </div>
  );
};

