import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Gamepad2,
  Info,
  LayoutGrid,
  ListFilter,
  Plus,
  Tag,
  Trophy,
  Users,
} from 'lucide-react';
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
  ConfirmDeleteAssessmentModal,
  CreateAssessmentModal,
} from './components/assessment/AssessmentModals';

interface CategoryVisual {
  subtitle: string;
  accentBg: string;
  accentText: string;
  borderHover: string;
  icon: React.ReactNode;
}

const getCategoryVisual = (label: string): CategoryVisual => {
  const lower = label.toLowerCase();
  if (lower.includes('form-focused') || lower.includes('grammar')) {
    return {
      subtitle: 'Focused exercises on grammar, vocabulary, and sentence structure per unit.',
      accentBg: 'bg-emerald-50',
      accentText: 'text-emerald-700',
      borderHover: 'hover:border-emerald-300',
      icon: <ListFilter className="w-5 h-5" />,
    };
  }
  if (lower.includes('quiz')) {
    return {
      subtitle: 'Timed interactive quizzes with automatic grading per unit.',
      accentBg: 'bg-indigo-50',
      accentText: 'text-indigo-700',
      borderHover: 'hover:border-indigo-300',
      icon: <Gamepad2 className="w-5 h-5" />,
    };
  }
  if (lower.includes('individual')) {
    return {
      subtitle: 'Individual assignments via direct answer or file upload.',
      accentBg: 'bg-purple-50',
      accentText: 'text-purple-700',
      borderHover: 'hover:border-purple-300',
      icon: <FileText className="w-5 h-5" />,
    };
  }
  if (lower.includes('group')) {
    return {
      subtitle: 'Collaborative group projects with class teammates assigned by the Teacher.',
      accentBg: 'bg-rose-50',
      accentText: 'text-rose-700',
      borderHover: 'hover:border-rose-300',
      icon: <Users className="w-5 h-5" />,
    };
  }
  if (lower.includes('achievement') || lower.includes('test')) {
    return {
      subtitle: 'Comprehensive competency evaluation tests (6 Skills & Test Sections) at period end.',
      accentBg: 'bg-amber-50',
      accentText: 'text-amber-700',
      borderHover: 'hover:border-amber-300',
      icon: <Trophy className="w-5 h-5" />,
    };
  }
  return {
    subtitle: 'Custom assessment category managed by Superadmin.',
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-700',
    borderHover: 'hover:border-slate-300',
    icon: <Tag className="w-5 h-5" />,
  };
};

export const AssessmentView: React.FC = () => {
  // null = tampilkan Category Cards terlebih dahulu (selaras dengan portal Student)
  // '__ALL__' = tampilkan semua assessment dalam tabel gabungan
  // string lain = nama kategori yang sedang dibuka
  const [selectedCategoryCard, setSelectedCategoryCard] = useState<string | null>(null);

  const {
    activeTab,
    setActiveTab,
    stats,
    assessments,
    allAssessments,
    assessmentCategories,
    overviewSegments,
    questionBank,
    recentSubmissions,
    rubrics,
    scoreTrendData,
    typeFilter,
    setTypeFilter,
    typeCounts,
    programFilter,
    setProgramFilter,
    programOptions,
    classOptions,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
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
    isBulkScheduleModalOpen,
    setIsBulkScheduleModalOpen,
    deleteTargetAssessment,
    setDeleteTargetAssessment,
    isDeletingAssessment,
    toast,
    showToast,
    addAssessment,
    updateAssessmentStatus,
    requestDeleteAssessment,
    confirmDeleteAssessment,
    applyBulkSchedule,
    verifySubmission,
  } = useAssessment();

  const handleOpenCategory = (categoryLabel: string) => {
    setSelectedCategoryCard(categoryLabel);
    setTypeFilter(categoryLabel);
    setCurrentPage(1);
  };

  const handleViewAllAssessments = () => {
    setSelectedCategoryCard('__ALL__');
    setTypeFilter('All');
    setCurrentPage(1);
  };

  const handleBackToCategoryCards = () => {
    setSelectedCategoryCard(null);
    setTypeFilter('All');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const activeCategoryVisual =
    selectedCategoryCard && selectedCategoryCard !== '__ALL__'
      ? getCategoryVisual(selectedCategoryCard)
      : null;

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] relative">
      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-[95] flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg border ${
            toast.tone === 'error'
              ? 'bg-rose-950 text-rose-50 border-rose-800'
              : toast.tone === 'info'
                ? 'bg-slate-900 text-white border-slate-700'
                : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : toast.tone === 'info' ? (
            <Info className="w-4 h-4 text-blue-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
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
          <div id="assessment-tabs-anchor" className="scroll-mt-4">
            <AssessmentTabs activeTab={activeTab} onChange={setActiveTab} />
          </div>

          {/* 4. Sub-Tab Content */}
          {activeTab === 'assessment-list' && selectedCategoryCard === null && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-100 px-5 py-4 shadow-xs">
                <div>
                  <h2 className="text-base font-extrabold text-slate-800">
                    Select Assessment Category
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Category structure aligned with the Student portal. Click any card to manage its units and assessments.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleViewAllAssessments}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>View All ({allAssessments.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Assessment</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {assessmentCategories.map((cat) => {
                  const visual = getCategoryVisual(cat.label);
                  const categoryItems = allAssessments.filter((a) => a.type === cat.label);
                  const count = typeCounts[cat.label] ?? categoryItems.length;
                  const activeCount = categoryItems.filter(
                    (a) => a.status === 'Active' || a.status === 'Scheduled'
                  ).length;

                  return (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() => handleOpenCategory(cat.label)}
                      className={`group text-left bg-white rounded-2xl border border-slate-200/80 ${visual.borderHover} p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4 cursor-pointer`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`w-11 h-11 rounded-2xl ${visual.accentBg} ${visual.accentText} flex items-center justify-center`}
                          >
                            {visual.icon}
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${visual.accentBg} ${visual.accentText}`}
                          >
                            {count} {count === 1 ? 'Item' : 'Items'}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-sm font-extrabold text-slate-800 group-hover:text-slate-950">
                            {cat.label}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            {visual.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-500">
                          {activeCount} Active / Scheduled
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${visual.accentText} group-hover:translate-x-0.5 transition-transform`}
                        >
                          <span>Manage Category</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'assessment-list' && selectedCategoryCard !== null && (
            <div className="space-y-3">
              {/* Breadcrumb & Back to Category Cards */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-100 px-4 py-3 shadow-xs">
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={handleBackToCategoryCards}
                    className="inline-flex items-center gap-1.5 font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>All Categories</span>
                  </button>
                  <span className="text-slate-300">/</span>
                  <span
                    className={`font-extrabold ${
                      activeCategoryVisual ? activeCategoryVisual.accentText : 'text-slate-800'
                    }`}
                  >
                    {selectedCategoryCard === '__ALL__'
                      ? 'All Assessments'
                      : selectedCategoryCard}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {selectedCategoryCard === '__ALL__'
                      ? 'Create Assessment'
                      : `Add ${selectedCategoryCard}`}
                  </span>
                </button>
              </div>

              <AssessmentTable
                assessments={assessments}
                categories={assessmentCategories}
                typeFilter={typeFilter}
                onTypeFilterChange={(nextType) => {
                  setTypeFilter(nextType);
                  setSelectedCategoryCard(nextType === 'All' ? '__ALL__' : nextType);
                }}
                typeCounts={typeCounts}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                programOptions={programOptions}
                programFilter={programFilter}
                onProgramFilterChange={setProgramFilter}
                sortBy={sortBy}
                onSortChange={setSortBy}
                onResetFilters={() => {
                  resetFilters();
                  setSelectedCategoryCard('__ALL__');
                }}
                onOpenCreateAssessment={() => setIsCreateModalOpen(true)}
                selectedIds={selectedIds}
                onToggleSelectAll={toggleSelectAll}
                onToggleSelectRow={toggleSelectRow}
                onStatusChange={updateAssessmentStatus}
                onDelete={requestDeleteAssessment}
                currentPage={currentPage}
                onPageChange={setCurrentPage}
                perPage={perPage}
                onPerPageChange={setPerPage}
              />
            </div>
          )}

          {activeTab === 'question-bank' && (
            <AssessmentQuestionBankTabView questions={questionBank} />
          )}

          {activeTab === 'grading-feedback' && (
            <GradingFeedbackTabView
              submissions={recentSubmissions}
              onVerifySubmission={verifySubmission}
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
            scoreTrendData={scoreTrendData}
            trendPeriod={trendPeriod}
            onTrendPeriodChange={setTrendPeriod}
            recentSubmissions={recentSubmissions}
            onOpenCreateAssessment={() => setIsCreateModalOpen(true)}
            onOpenBulkSchedule={() => setIsBulkScheduleModalOpen(true)}
            onSwitchTab={(tab) => {
              setActiveTab(tab);
              requestAnimationFrame(() => {
                document
                  .getElementById('assessment-tabs-anchor')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              });
            }}
          />
        </div>
      </div>

      {/* Modals */}
      <CreateAssessmentModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={addAssessment}
        programOptions={programOptions}
        classOptions={classOptions}
        categoryOptions={assessmentCategories}
        defaultType={
          selectedCategoryCard && selectedCategoryCard !== '__ALL__'
            ? selectedCategoryCard
            : undefined
        }
      />

      <ConfirmDeleteAssessmentModal
        assessment={deleteTargetAssessment}
        isDeleting={isDeletingAssessment}
        onClose={() => {
          if (!isDeletingAssessment) setDeleteTargetAssessment(null);
        }}
        onConfirm={confirmDeleteAssessment}
      />

      <BulkScheduleModal
        isOpen={isBulkScheduleModalOpen}
        onClose={() => setIsBulkScheduleModalOpen(false)}
        selectedCount={selectedIds.length}
        draftCount={allAssessments.filter((a) => a.status === 'Draft').length}
        onConfirm={applyBulkSchedule}
      />
    </div>
  );
};

