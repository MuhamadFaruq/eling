import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useReportsAnalytics } from '../controllers/useReportsAnalytics';
import { adminApi } from '../services/adminApi';
import { ReportsHero } from './components/reports/ReportsHero';
import { ReportsStats } from './components/reports/ReportsStats';
import { ReportsTabs } from './components/reports/ReportsTabs';
import {
  EngagementOverviewCard,
  LearnerProgressChartCard,
  VerticalBarChartCard,
} from './components/reports/ReportsOverviewCharts';
import { LiveGradeReport } from './components/reports/LiveGradeReport';
import { OfficialReportsCertPanel } from './components/reports/OfficialReportsCertPanel';
import { TopPerformingClassesTable } from './components/reports/TopPerformingClassesTable';
import { ReportsRightSidebar } from './components/reports/ReportsRightSidebar';
import {
  AssessmentResultsAnalyticsTab,
  EngagementAnalyticsTab,
  ExportReportsTabView,
  LearnerProgressAnalyticsTab,
  ProgramPerformanceAnalyticsTab,
} from './components/reports/ReportsSubTabs';
import {
  CustomAnalyticsModal,
  GenerateReportModal,
  ScheduleReportModal,
} from './components/reports/ReportsModals';

export const ReportsAnalyticsView: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    stats,
    progressSeries,
    monthLabels,
    completionBars,
    engagementSegments,
    engagementTotal,
    assessmentBars,
    topClasses,
    allTopClasses,
    recentReports,
    progressPeriod,
    setProgressPeriod,
    completionProgram,
    setCompletionProgram,
    engagementPeriod,
    setEngagementPeriod,
    assessmentProgram,
    setAssessmentProgram,
    programOptions,
    classOptions,
    draftDateRange,
    setDraftDateRange,
    draftProgram,
    setDraftProgram,
    draftClass,
    setDraftClass,
    draftGroup,
    setDraftGroup,
    draftReportType,
    setDraftReportType,
    applySidebarFilters,
    clearAllFilters,
    isGenerateModalOpen,
    setIsGenerateModalOpen,
    isScheduleModalOpen,
    setIsScheduleModalOpen,
    isCustomModalOpen,
    setIsCustomModalOpen,
    toastMessage,
    showToast,
    generateReport,
    downloadReport,
  } = useReportsAnalytics();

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
          <ReportsHero />

          {/* 2. Top 4 Stat Cards with Sparklines */}
          <ReportsStats stats={stats} />

          {/* 3. Navigation Sub-Tabs */}
          <ReportsTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 4. Sub-Tab Content */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {/* Row 1: Learner Progress & Program Completion */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                <LearnerProgressChartCard
                  series={progressSeries}
                  period={progressPeriod}
                  onPeriodChange={setProgressPeriod}
                  monthLabels={monthLabels}
                />
                <VerticalBarChartCard
                  title="Program Completion Rate"
                  subtitle="Completion rate by program."
                  bars={completionBars}
                  filterValue={completionProgram}
                  onFilterChange={setCompletionProgram}
                  programOptions={programOptions}
                  isPercentage={true}
                />
              </div>

              {/* Row 2: Engagement Overview & Assessment Performance */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                <EngagementOverviewCard
                  segments={engagementSegments}
                  period={engagementPeriod}
                  onPeriodChange={setEngagementPeriod}
                  centerValue={engagementTotal}
                />
                <VerticalBarChartCard
                  title="Assessment Performance"
                  subtitle="Average scores by assessment type."
                  bars={assessmentBars}
                  filterValue={assessmentProgram}
                  onFilterChange={setAssessmentProgram}
                  programOptions={programOptions}
                  isPercentage={false}
                />
              </div>

              {/* Row 3: Top Performing Classes Table */}
              <LiveGradeReport onNotify={showToast} />

              <TopPerformingClassesTable
                classes={topClasses}
                onExportClassReport={(cls) => downloadReport(`${cls} performance`, 'CSV')}
              />
            </div>
          )}

          {activeTab === 'learner-progress' && (
            <LearnerProgressAnalyticsTab
              series={progressSeries}
              monthLabels={monthLabels}
              period={progressPeriod}
              onPeriodChange={setProgressPeriod}
              classes={allTopClasses}
              onExportClass={(cls) => downloadReport(`${cls} progress`, 'CSV')}
            />
          )}

          {activeTab === 'engagement' && (
            <EngagementAnalyticsTab
              segments={engagementSegments}
              centerValue={engagementTotal}
              period={engagementPeriod}
              onPeriodChange={setEngagementPeriod}
            />
          )}

          {activeTab === 'assessment-results' && (
            <AssessmentResultsAnalyticsTab
              bars={assessmentBars}
              program={assessmentProgram}
              onProgramChange={setAssessmentProgram}
              programOptions={programOptions}
            />
          )}

          {activeTab === 'program-performance' && (
            <ProgramPerformanceAnalyticsTab
              bars={completionBars}
              program={completionProgram}
              onProgramChange={setCompletionProgram}
              programOptions={programOptions}
              classes={allTopClasses}
              onExportClass={(cls) => downloadReport(`${cls} program summary`, 'CSV')}
            />
          )}

          {activeTab === 'export-reports' && (
            <div className="space-y-4">
            <OfficialReportsCertPanel onNotify={(msg) => showToast(msg)} />
            <LiveGradeReport onNotify={showToast} />
            <ExportReportsTabView
              reports={recentReports}
              onDownload={(title) => {
                const format = recentReports.find((report) => report.title === title)?.format || 'PDF';
                downloadReport(title, format);
              }}
              onGenerateNew={() => setIsGenerateModalOpen(true)}
            />
            </div>
          )}

          {activeTab === 'overview' && (
            <OfficialReportsCertPanel onNotify={(msg) => showToast(msg)} />
          )}
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <ReportsRightSidebar
            programOptions={programOptions}
            classOptions={classOptions}
            draftDateRange={draftDateRange}
            onDraftDateRangeChange={setDraftDateRange}
            draftProgram={draftProgram}
            onDraftProgramChange={setDraftProgram}
            draftClass={draftClass}
            onDraftClassChange={setDraftClass}
            draftGroup={draftGroup}
            onDraftGroupChange={setDraftGroup}
            draftReportType={draftReportType}
            onDraftReportTypeChange={setDraftReportType}
            onApplyFilters={applySidebarFilters}
            onClearAllFilters={clearAllFilters}
            recentReports={recentReports}
            onOpenGenerateReport={() => setIsGenerateModalOpen(true)}
            onExportCsv={() => {
              adminApi
                .downloadGradeReportCsv()
                .then(() => showToast('Student grade report downloaded.'))
                .catch(() => showToast('Could not download the grade report.'));
            }}
            onOpenScheduleReport={() => setIsScheduleModalOpen(true)}
            onOpenCustomAnalytics={() => setIsCustomModalOpen(true)}
            onSwitchTab={setActiveTab}
            onDownloadFile={(title) => {
              const format = recentReports.find((report) => report.title === title)?.format || 'PDF';
              downloadReport(title, format);
            }}
          />
        </div>
      </div>

      {/* Modals */}
      <GenerateReportModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        onGenerate={generateReport}
      />

      <ScheduleReportModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        onSchedule={(freq) => {
          setIsScheduleModalOpen(false);
          showToast(`Automated report scheduling is not installed (${freq}).`);
        }}
      />

      <CustomAnalyticsModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        onConfirm={() => {
          setIsCustomModalOpen(false);
          showToast('Custom analytics widgets are not installed.');
        }}
      />
    </div>
  );
};

