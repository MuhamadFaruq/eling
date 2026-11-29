import React from 'react';
import { downloadCsv } from '../../lib/downloadCsv';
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
    programOptions,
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
    liveSmf,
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
            programOptions={programOptions}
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

              <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
                <h3 className="text-xs font-extrabold text-slate-800">Follow-up for tutors</h3>
                <p className="text-[11px] text-slate-500">Who needs attention, why, and the next action.</p>
                {liveSmf.followUps.length === 0 ? (
                  <p className="text-xs text-slate-400">No follow-up is waiting.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {liveSmf.followUps.slice(0, 8).map((item) => (
                      <div key={item.id} className="py-2.5 space-y-0.5">
                        <p className="text-xs font-bold text-slate-800">{item.who}</p>
                        <p className="text-[11px] text-slate-500">{item.why}</p>
                        <p className="text-[11px] font-semibold text-emerald-700">{item.action}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Live AI At-Risk Detection & Recent Student SMF Reflections */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-rose-100 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-800">
                        AI At-Risk Learners Detection (Live DB)
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Learners with progress &lt; 55% or At Risk status with AI intervention recommendations.
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[10px] font-bold">
                      {liveSmf.atRiskLearners.length} Learners
                    </span>
                  </div>
                  {liveSmf.atRiskLearners.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">
                      No at-risk learners at the moment.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {liveSmf.atRiskLearners.slice(0, 4).map((lr) => (
                        <div key={lr.id} className="py-2.5 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-slate-800">
                              {lr.name} <span className="text-slate-400 font-normal">({lr.className})</span>
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 text-[10px] font-bold">
                              {lr.progress}%
                            </span>
                          </div>
                          <p className="text-[11px] text-indigo-700 font-medium">
                            AI Rec: {lr.aiRecommendation}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-800">
                        Recent Student Reflections (FUSPOEL &amp; OSEL–OSE)
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Direct feedback from student surveys stored in MySQL.
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                      {liveSmf.counts.fuspoel + liveSmf.counts.oselOse} Surveys
                    </span>
                  </div>
                  {liveSmf.recentReflections.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">
                      No recent reflections yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {liveSmf.recentReflections.slice(0, 4).map((ref) => (
                        <div key={ref.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-800">{ref.studentName}</span>
                            <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 text-[9.5px] font-bold">
                              {ref.instrument === 'OSEL_OSE' ? 'OSEL–OSE' : 'FUSPOEL'} • {ref.programCode}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-relaxed">&ldquo;{ref.note}&rdquo;</p>
                        </div>
                      ))}
                    </div>
                  )}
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
              onDownload={() => {
                const rows = liveSmf.followUps.map((item) => [item.who, item.why, item.action]);
                downloadCsv('elingway-smf-follow-ups.csv', ['Who', 'Why', 'Action'], rows);
                showToast(`Downloaded ${rows.length} follow-up rows.`);
              }}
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
            onDownloadReport={() => {
              const rows = liveSmf.followUps.map((item) => [item.who, item.why, item.action]);
              downloadCsv('elingway-smf-follow-ups.csv', ['Who', 'Why', 'Action'], rows);
              showToast(`Downloaded ${rows.length} follow-up rows.`);
            }}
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

