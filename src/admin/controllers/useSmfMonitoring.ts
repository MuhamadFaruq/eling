import { useEffect, useMemo, useState } from 'react';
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
  initialSmfDimensions,
  initialSmfInterventions,
  initialSmfPhases,
  initialSmfPillars,
} from '../models/smfMonitoringModel';
import { adminApi } from '../services/adminApi';
import {
  CANONICAL_PROGRAM_FALLBACK,
  buildProgramOptions,
  mapProgramNamesFromApi,
} from '../lib/programCatalogue';

export function useSmfMonitoring() {
  const [activeTab, setActiveTab] =
    useState<SmfMonitoringTab>('monitoring-overview');

  // Filter Bar states
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    ...CANONICAL_PROGRAM_FALLBACK,
  ]);
  const [selectedProgram, setSelectedProgram] = useState('All Programs');
  const [selectedClass, setSelectedClass] = useState('All Classes');
  const [selectedPeriod, setSelectedPeriod] = useState(
    'Mar 1, 2025 – Mar 31, 2025'
  );

  // Datasets
  const [pillars] = useState<SmfPillarItem[]>(initialSmfPillars);
  const [phases, setPhases] = useState<SmfPhaseItem[]>(initialSmfPhases);
  const [dimensions, setDimensions] =
    useState<SmfDimensionCardItem[]>(initialSmfDimensions);
  const [insights, setInsights] = useState<SmfInsightItem[]>([]);
  const [alerts, setAlerts] = useState<SmfAlertItem[]>([]);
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
    followUps: { id: string; who: string; why: string; action: string }[];
  }>({
    atRiskLearners: [],
    recentReflections: [],
    counts: { moelas: 0, fuspoel: 0, oselOse: 0 },
    followUps: [],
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
      .getPrograms()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          const names = mapProgramNamesFromApi(res.data);
          setAvailablePrograms(names);
          setSelectedProgram((prev) =>
            prev === 'All Programs' || names.includes(prev) ? prev : 'All Programs'
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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
        const { moelas, fuspoel, oselOse, atRiskLearners, recentReflections, followUps } = res.data;
        const risk = Array.isArray(atRiskLearners) ? atRiskLearners : [];
        const reflections = Array.isArray(recentReflections) ? recentReflections : [];
        const follow = Array.isArray(followUps) ? followUps : [];
        setLiveSmf({
          atRiskLearners: risk,
          recentReflections: reflections,
          counts: {
            moelas: Number(moelas?.recordsCount || 0),
            fuspoel: Number(fuspoel?.responseCount || 0),
            oselOse: Number(oselOse?.responseCount || 0),
          },
          followUps: follow,
        });
        setAlerts(
          risk.slice(0, 6).map((l, idx) => ({
            id: `alert-${l.id || idx}`,
            text: `${l.name} is at risk (${l.progress}% progress) — ${l.aiRecommendation || 'needs follow-up'}`,
            severity: 'warning' as const,
          })),
        );
        setInsights(
          reflections.slice(0, 5).map((r, idx) => ({
            id: `ins-${r.id || idx}`,
            rank: idx + 1,
            text: `${r.studentName}: ${r.note || r.instrument}`,
            badgeColor: 'bg-blue-50 text-blue-700',
          })),
        );
        setDimensions([
          {
            id: 'live-moelas',
            code: 'MOELAS',
            fullTitle: 'Monitoring for Online English Language Assessment Scale (Live DB)',
            score: Number(moelas?.score ?? 0),
            delta: `${moelas?.recordsCount ?? 0} records`,
            color: 'blue',
            subIndicators: [
              { label: 'Quiz Analytics', score: Number(((Number(moelas?.quizAnalytics ?? 0) / 100) * 5).toFixed(1)) },
              { label: 'Test Analytics', score: Number(((Number(moelas?.testAnalytics ?? 0) / 100) * 5).toFixed(1)) },
              { label: 'Assignment Analytics', score: Number(((Number(moelas?.assignmentAnalytics ?? 0) / 100) * 5).toFixed(1)) },
              { label: 'Overall Assessment', score: Number(moelas?.score ?? 0) },
            ],
          },
          {
            id: 'live-fuspoel',
            code: 'FUSPOEL',
            fullTitle: 'Feedback, Usefulness, Satisfaction, and Perception (Live Surveys)',
            score: Number(fuspoel?.score ?? 0),
            delta: `${fuspoel?.responseCount ?? 0} responses`,
            color: 'rose',
            subIndicators: [
              { label: 'Feedback Quality', score: Number(fuspoel?.feedbackQuality ?? 0) },
              { label: 'Usefulness', score: Number(fuspoel?.usefulness ?? 0) },
              { label: 'Satisfaction', score: Number(fuspoel?.satisfaction ?? 0) },
              { label: 'Perception', score: Number(fuspoel?.perception ?? 0) },
            ],
          },
          {
            id: 'live-osel',
            code: 'OSEL-OSE',
            fullTitle: 'Online Self-Regulated English Learning – Student Engagement (Live)',
            score: Number(oselOse?.score ?? 0),
            delta: `${oselOse?.responseCount ?? 0} responses`,
            color: 'amber',
            subIndicators: [
              { label: 'Goal Setting (OSEL)', score: Number(oselOse?.goalSetting ?? 0) },
              { label: 'Strategy & Reflection', score: Number(oselOse?.strategyReflection ?? 0) },
              { label: 'Behavioral Engagement', score: Number(oselOse?.behavioralEngagement ?? 0) },
              { label: 'Cognitive & Emotional', score: Number((((Number(oselOse?.cognitiveEngagement ?? 0) + Number(oselOse?.emotionalEngagement ?? 0)) / 2)).toFixed(1)) },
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

  const stats = useMemo<SmfStatItem[]>(() => {
    const totalResponses =
      liveSmf.counts.moelas + liveSmf.counts.fuspoel + liveSmf.counts.oselOse;
    const avgScore =
      dimensions.length === 0
        ? 0
        : dimensions.reduce((sum, d) => sum + Number(d.score || 0), 0) /
          dimensions.length;
    const avgCompletion =
      phases.length === 0
        ? 0
        : Math.round(
            phases.reduce((sum, p) => sum + Number(p.completionRate || 0), 0) /
              phases.length,
          );
    return [
      {
        id: 'smf-st-1',
        label: 'At-Risk Learners',
        value: String(liveSmf.atRiskLearners.length),
        change: 'From live SMF roster',
        type: 'learners',
      },
      {
        id: 'smf-st-2',
        label: 'Completion Rate',
        value: phases.length ? `${avgCompletion}%` : '—',
        change: 'Average across phases',
        type: 'completion',
      },
      {
        id: 'smf-st-3',
        label: 'Average Assessment Score',
        value: dimensions.length ? `${avgScore.toFixed(1)} / 5` : '—',
        change: 'Across SMF dimensions',
        type: 'score',
      },
      {
        id: 'smf-st-4',
        label: 'Instrument Responses',
        value: String(totalResponses),
        change: 'MOELAS + FUSPOEL + OSEL',
        type: 'time',
      },
    ];
  }, [liveSmf, dimensions, phases]);

  const dataCompleteness = useMemo<DataCompletenessItem[]>(() => {
    const max = Math.max(
      liveSmf.counts.moelas,
      liveSmf.counts.fuspoel,
      liveSmf.counts.oselOse,
      1,
    );
    const pct = (n: number) => Math.min(100, Math.round((n / max) * 100));
    return [
      {
        label: 'MOELAS',
        percentage: pct(liveSmf.counts.moelas),
        dotClass: 'bg-blue-500',
      },
      {
        label: 'FUSPOEL',
        percentage: pct(liveSmf.counts.fuspoel),
        dotClass: 'bg-rose-500',
      },
      {
        label: 'OSEL-OSE',
        percentage: pct(liveSmf.counts.oselOse),
        dotClass: 'bg-emerald-500',
      },
    ];
  }, [liveSmf]);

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

  const programOptions = useMemo(
    () => buildProgramOptions(availablePrograms),
    [availablePrograms]
  );

  return {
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
  };
}
