import { useEffect, useState } from 'react';
import {
  DataCompletenessItem,
  SmfAlertItem,
  SmfDimensionCardItem,
  SmfInsightItem,
  SmfInterventionItem,
  SmfMonitoringTab,
  SmfPhaseItem,
  SmfPillarItem,
  SmfStatItem,
  initialDataCompleteness,
  initialSmfAlerts,
  initialSmfDimensions,
  initialSmfInterventions,
  initialSmfPhases,
  initialSmfPillars,
  initialSmfStats,
  initialTopInsights,
} from '../models/smfMonitoringModel';
import { adminApi } from '../services/adminApi';

export function useSmfMonitoring() {
  const [activeTab, setActiveTab] =
    useState<SmfMonitoringTab>('monitoring-overview');

  // Filter Bar states
  const [selectedProgram, setSelectedProgram] = useState(
    'General English (USH)'
  );
  const [selectedClass, setSelectedClass] = useState('All Classes');
  const [selectedPeriod, setSelectedPeriod] = useState(
    'Mar 1, 2025 – Mar 31, 2025'
  );

  // Datasets
  const [stats] = useState<SmfStatItem[]>(initialSmfStats);
  const [pillars] = useState<SmfPillarItem[]>(initialSmfPillars);
  const [phases, setPhases] = useState<SmfPhaseItem[]>(initialSmfPhases);
  const [dimensions, setDimensions] =
    useState<SmfDimensionCardItem[]>(initialSmfDimensions);
  const [insights] = useState<SmfInsightItem[]>(initialTopInsights);
  const [dataCompleteness] = useState<DataCompletenessItem[]>(
    initialDataCompleteness
  );
  const [alerts] = useState<SmfAlertItem[]>(initialSmfAlerts);
  const [interventions, setInterventions] = useState<SmfInterventionItem[]>(
    initialSmfInterventions
  );
  const [liveSmf, setLiveSmf] = useState<{
    atRiskLearners: {
      id: string;
      learnerId: string;
      name: string;
      program: string;
      className: string;
      progress: number;
      status: string;
      aiRecommendation: string;
    }[];
    recentReflections: {
      id: string;
      studentName: string;
      programCode: string;
      instrument: string;
      note: string;
    }[];
    counts: { moelas: number; fuspoel: number; oselOse: number };
  }>({
    atRiskLearners: [],
    recentReflections: [],
    counts: { moelas: 0, fuspoel: 0, oselOse: 0 },
  });

  // Modals & notifications
  const [isModelModalOpen, setIsModelModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isInterventionModalOpen, setIsInterventionModalOpen] = useState(false);
  const [selectedDimension, setSelectedDimension] =
    useState<SmfDimensionCardItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .getSmf()
      .then((res) => {
        if (!active || !res.success || !res.data) return;

        if (Array.isArray(res.data.dimensions) && res.data.dimensions.length > 0) {
          setDimensions((prev) =>
            res.data.dimensions.map((d: any, idx: number) => {
              const existing = prev.find((p) => p.code === d.code) || prev[idx];
              const code: SmfDimensionCardItem['code'] =
                d.code === 'MOELAS' || d.code === 'FUSPOEL' || d.code === 'OSEL-OSE'
                  ? d.code
                  : existing?.code || 'MOELAS';
              return {
                id: String(d.id ?? existing?.id ?? idx + 1),
                code,
                fullTitle: d.name || existing?.fullTitle || code,
                score: Number(d.score ?? existing?.score ?? 0),
                delta: d.change || existing?.delta || '+0.0',
                color: existing?.color || 'blue',
                subIndicators: [
                  { label: 'Clarity', score: Number(d.clarity ?? 0) },
                  { label: 'Consistency', score: Number(d.consistency ?? 0) },
                  { label: 'Usefulness', score: Number(d.usefulness ?? 0) },
                  { label: 'Fairness', score: Number(d.fairness ?? 0) },
                ],
              };
            })
          );
        }

        if (Array.isArray(res.data.phases) && res.data.phases.length > 0) {
          setPhases((prev) =>
            prev.map((phase) => {
              const dbPhase = res.data.phases.find(
                (p: any) =>
                  String(p.phaseName || '').toLowerCase() ===
                  phase.name.toLowerCase()
              );
              if (!dbPhase) return phase;
              return {
                ...phase,
                completionRate: Number(
                  dbPhase.completionRate ?? phase.completionRate
                ),
                averageScore: Number(dbPhase.avgScore ?? phase.averageScore),
              };
            })
          );
        }

        if (Array.isArray(res.data.interventions) && res.data.interventions.length > 0) {
          setInterventions((prev) => {
            const existingIds = new Set(prev.map((i) => i.id));
            const dbItems = res.data.interventions.filter(
              (i: SmfInterventionItem) => !existingIds.has(String(i.id))
            );
            return [...dbItems, ...prev];
          });
        }
      })
      .catch(() => {
        // Keep initial seed data gracefully on error
      });

    adminApi
      .getSmfLive()
      .then((res) => {
        if (!active || !res?.success || !res.data) return;
        const { moelas, fuspoel, oselOse, atRiskLearners, recentReflections } = res.data;
        setLiveSmf({
          atRiskLearners: Array.isArray(atRiskLearners) ? atRiskLearners : [],
          recentReflections: Array.isArray(recentReflections) ? recentReflections : [],
          counts: {
            moelas: Number(moelas?.recordsCount || 0),
            fuspoel: Number(fuspoel?.responseCount || 0),
            oselOse: Number(oselOse?.responseCount || 0),
          },
        });
        setDimensions([
          {
            id: 'live-moelas',
            code: 'MOELAS',
            fullTitle: 'Monitoring for Online English Language Assessment Scale (Live DB)',
            score: Number(moelas?.score ?? 4.2),
            delta: `${moelas?.recordsCount ?? 0} records`,
            color: 'blue',
            subIndicators: [
              { label: 'Quiz Analytics', score: Number(((Number(moelas?.quizAnalytics ?? 84) / 100) * 5).toFixed(1)) },
              { label: 'Test Analytics', score: Number(((Number(moelas?.testAnalytics ?? 80) / 100) * 5).toFixed(1)) },
              { label: 'Assignment Analytics', score: Number(((Number(moelas?.assignmentAnalytics ?? 86) / 100) * 5).toFixed(1)) },
              { label: 'Overall Assessment', score: Number(moelas?.score ?? 4.2) },
            ],
          },
          {
            id: 'live-fuspoel',
            code: 'FUSPOEL',
            fullTitle: 'Feedback, Usefulness, Satisfaction, and Perception (Live Surveys)',
            score: Number(fuspoel?.score ?? 4.3),
            delta: `${fuspoel?.responseCount ?? 0} responses`,
            color: 'rose',
            subIndicators: [
              { label: 'Feedback Quality', score: Number(fuspoel?.feedbackQuality ?? 4.4) },
              { label: 'Usefulness', score: Number(fuspoel?.usefulness ?? 4.3) },
              { label: 'Satisfaction', score: Number(fuspoel?.satisfaction ?? 4.2) },
              { label: 'Perception', score: Number(fuspoel?.perception ?? 4.3) },
            ],
          },
          {
            id: 'live-osel',
            code: 'OSEL-OSE',
            fullTitle: 'Online Self-Regulated English Learning – Student Engagement (Live)',
            score: Number(oselOse?.score ?? 4.1),
            delta: `${oselOse?.responseCount ?? 0} responses`,
            color: 'amber',
            subIndicators: [
              { label: 'Goal Setting (OSEL)', score: Number(oselOse?.goalSetting ?? 4.1) },
              { label: 'Strategy & Reflection', score: Number(oselOse?.strategyReflection ?? 4.0) },
              { label: 'Behavioral Engagement', score: Number(oselOse?.behavioralEngagement ?? 4.1) },
              { label: 'Cognitive & Emotional', score: Number((((Number(oselOse?.cognitiveEngagement ?? 4.1) + Number(oselOse?.emotionalEngagement ?? 3.9)) / 2)).toFixed(1)) },
            ],
          },
        ]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const applyFilterBar = () => {
    showToast(
      `Applied SMF filter: ${selectedProgram} • ${selectedClass} (${selectedPeriod})`
    );
  };

  const addIntervention = (
    title: string,
    targetGroup: string,
    phase: string
  ) => {
    const cleanTitle = title.trim();
    const cleanGroup = targetGroup.trim();
    const optimisticId = `int-${Date.now()}`;
    const newItem: SmfInterventionItem = {
      id: optimisticId,
      title: cleanTitle,
      targetGroup: cleanGroup,
      phase,
      status: 'Active',
    };
    setInterventions((prev) => [newItem, ...prev]);
    setIsInterventionModalOpen(false);
    setActiveTab('intervention-followup');

    adminApi
      .createSmfIntervention({ title: cleanTitle, targetGroup: cleanGroup, phase })
      .then((res) => {
        if (res?.success && res.data?.id) {
          setInterventions((prev) =>
            prev.map((i) => (i.id === optimisticId ? { ...i, id: String(res.data.id) } : i))
          );
        }
        showToast(`Intervention "${cleanTitle}" activated and saved to MySQL.`);
      })
      .catch(() => {
        showToast(`Intervention "${cleanTitle}" activated.`);
      });
  };

  return {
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
  };
}
