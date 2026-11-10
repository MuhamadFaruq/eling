import { useState } from 'react';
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
  const [phases] = useState<SmfPhaseItem[]>(initialSmfPhases);
  const [dimensions] = useState<SmfDimensionCardItem[]>(initialSmfDimensions);
  const [insights] = useState<SmfInsightItem[]>(initialTopInsights);
  const [dataCompleteness] = useState<DataCompletenessItem[]>(
    initialDataCompleteness
  );
  const [alerts] = useState<SmfAlertItem[]>(initialSmfAlerts);
  const [interventions, setInterventions] = useState<SmfInterventionItem[]>(
    initialSmfInterventions
  );

  // Modals & notifications
  const [isModelModalOpen, setIsModelModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isInterventionModalOpen, setIsInterventionModalOpen] = useState(false);
  const [selectedDimension, setSelectedDimension] =
    useState<SmfDimensionCardItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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
    const newItem: SmfInterventionItem = {
      id: `int-${Date.now()}`,
      title: title.trim(),
      targetGroup: targetGroup.trim(),
      phase,
      status: 'Active',
    };
    setInterventions((prev) => [newItem, ...prev]);
    setIsInterventionModalOpen(false);
    setActiveTab('intervention-followup');
    showToast(`Intervention "${newItem.title}" activated.`);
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

