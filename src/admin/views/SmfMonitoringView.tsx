import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useSmfMonitoring } from '../controllers/useSmfMonitoring';
import { SmfHero } from './components/smf/SmfHero';
import { SmfFilterBar } from './components/smf/SmfFilterBar';
import { SmfStats } from './components/smf/SmfStats';
import { SmfTabs } from './components/smf/SmfTabs';
import { SmfFrameworkCard } from './components/smf/SmfFrameworkCard';
import { SmfDimensionsOverview } from './components/smf/SmfDimensionsOverview';
import { MonitoringByPhaseCard } from './components/smf/MonitoringByPhaseCard';
import { SmfRightSidebar } from './components/smf/SmfRightSidebar';
import {
  SmfDimensionsTabView,
  SmfInterventionTabView,
  SmfLearnerProgressTabView,
  SmfReportsTabView,
} from './components/smf/SmfSubTabs';
import {
  DimensionDetailModal,
  SetInterventionModal,
  SmfGuideModal,
  SmfModelModal,
} from './components/smf/SmfModals';

export const SmfMonitoringView: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    selectedProgram,
    setSelectedProgram,
    selectedClass,
    setSelectedClass,
    selectedPeriod,
    setSelectedPeriod,
    applyFilterBar,
    stats,
    pillars,
    phases,
    dimensions,
    insights,
    dataCompleteness,
    alerts,
    interventions,
    isModelModalOpen,
    setIsModelModalOpen,
    isGuideModalOpen,
    setIsGuideModalOpen,
    isInterventionModalOpen,
    setIsInterventionModalOpen,
    selectedDimension,
    setSelectedDimension,
    toastMessage,
    showToast,
    addIntervention,
  } = useSmfMonitoring();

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
          <SmfHero />

          {/* 2. Filter Bar Row */}
          <SmfFilterBar
            selectedProgram={selectedProgram}
            onProgramChange={setSelectedProgram}
            selectedClass={selectedClass}
            onClassChange={setSelectedClass}
            selectedPeriod={selectedPeriod}
            onPeriodChange={setSelectedPeriod}
            onApply={applyFilterBar}
          />

          {/* 3. Top 4 Stat Cards */}
          <SmfStats stats={stats} />

          {/* 4. Navigation Sub-Tabs */}
          <SmfTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 5. Sub-Tab Content */}
          {activeTab === 'monitoring-overview' && (
            <div className="space-y-4">
              {/* The SMF Framework (5 Pillars + 4 Phases) */}
              <SmfFrameworkCard
                pillars={pillars}
                phases={phases}
                onViewModel={() => setIsModelModalOpen(true)}
              />

              {/* Bottom 2-Column Section */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Left: SMF Dimensions Overview (MOELAS, FUSPOEL, OSEL-OSE) */}
                <div className="lg:col-span-7">
                  <SmfDimensionsOverview
                    dimensions={dimensions}
                    onViewDetails={setSelectedDimension}
                  />
                </div>

                {/* Right: Monitoring by Phase Chart + Top Insights */}
                <div className="lg:col-span-5">
                  <MonitoringByPhaseCard
                    phases={phases}
                    insights={insights}
                    onViewAllInsights={() => setActiveTab('reports')}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'smf-dimensions' && (
            <SmfDimensionsTabView dimensions={dimensions} />
          )}

          {activeTab === 'learner-progress' && (
            <SmfLearnerProgressTabView phases={phases} />
          )}

          {activeTab === 'intervention-followup' && (
            <SmfInterventionTabView
              interventions={interventions}
              onOpenNew={() => setIsInterventionModalOpen(true)}
            />
          )}

          {activeTab === 'reports' && (
            <SmfReportsTabView
              onDownload={() =>
                showToast('SMF Monitoring Report export prepared.')
              }
            />
          )}
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <SmfRightSidebar
            dataCompleteness={dataCompleteness}
            alerts={alerts}
            insights={insights}
            onOpenGuide={() => setIsGuideModalOpen(true)}
            onDownloadReport={() =>
              showToast('Downloading SMF Monitoring Report (PDF)...')
            }
            onOpenIntervention={() => setIsInterventionModalOpen(true)}
            onSwitchTab={setActiveTab}
          />
        </div>
      </div>

      {/* Modals */}
      <SmfModelModal
        isOpen={isModelModalOpen}
        onClose={() => setIsModelModalOpen(false)}
      />

      <SmfGuideModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
      />

      <SetInterventionModal
        isOpen={isInterventionModalOpen}
        onClose={() => setIsInterventionModalOpen(false)}
        onCreate={addIntervention}
      />

      <DimensionDetailModal
        dimension={selectedDimension}
        onClose={() => setSelectedDimension(null)}
      />
    </div>
  );
};

