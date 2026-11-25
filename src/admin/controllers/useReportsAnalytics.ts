import { useMemo, useState } from 'react';
import {
  EngagementSegmentItem,
  ProgramBarItem,
  ProgressSeriesItem,
  RecentReportFile,
  ReportStatItem,
  ReportsAnalyticsTab,
  TopClassItem,
  initialAssessmentPerformanceBars,
  initialEngagementSegments,
  initialProgramCompletionBars,
  initialProgressSeries,
  initialRecentReports,
  initialReportStats,
  initialTopPerformingClasses,
} from '../models/reportsAnalyticsModel';

export function useReportsAnalytics() {
  const [activeTab, setActiveTab] = useState<ReportsAnalyticsTab>('overview');
  const [stats] = useState<ReportStatItem[]>(initialReportStats);
  const [progressSeries] = useState<ProgressSeriesItem[]>(initialProgressSeries);
  const [completionBars] = useState<ProgramBarItem[]>(
    initialProgramCompletionBars
  );
  const [engagementSegments] = useState<EngagementSegmentItem[]>(
    initialEngagementSegments
  );
  const [assessmentBars] = useState<ProgramBarItem[]>(
    initialAssessmentPerformanceBars
  );
  const [topClasses] = useState<TopClassItem[]>(initialTopPerformingClasses);
  const [recentReports, setRecentReports] =
    useState<RecentReportFile[]>(initialRecentReports);

  // Card dropdown controls
  const [progressPeriod, setProgressPeriod] = useState('Last 6 Months');
  const [completionProgram, setCompletionProgram] = useState('All Programs');
  const [engagementPeriod, setEngagementPeriod] = useState('Last 6 Months');
  const [assessmentProgram, setAssessmentProgram] = useState('All Programs');

  // Applied sidebar filters
  const [appliedProgram, setAppliedProgram] = useState('All Programs');

  // Draft sidebar filters
  const [draftDateRange, setDraftDateRange] = useState('Last 6 Months');
  const [draftProgram, setDraftProgram] = useState('All Programs');
  const [draftClass, setDraftClass] = useState('All Classes');
  const [draftGroup, setDraftGroup] = useState('All Learners');
  const [draftReportType, setDraftReportType] = useState('All Report Types');

  // Modals & toast
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const programOptions = useMemo(() => {
    const progs = Array.from(new Set(topClasses.map((c) => c.program)));
    return ['All Programs', ...progs];
  }, [topClasses]);

  const classOptions = useMemo(() => {
    const classes = Array.from(new Set(topClasses.map((c) => c.className)));
    return ['All Classes', ...classes];
  }, [topClasses]);

  const filteredTopClasses = useMemo(() => {
    if (appliedProgram === 'All Programs') return topClasses;
    return topClasses.filter((c) => c.program === appliedProgram);
  }, [topClasses, appliedProgram]);

  const applySidebarFilters = () => {
    setAppliedProgram(draftProgram);
    showToast(`Analytics filtered (${draftDateRange} • ${draftProgram}).`);
  };

  const clearAllFilters = () => {
    setDraftDateRange('Last 6 Months');
    setDraftProgram('All Programs');
    setDraftClass('All Classes');
    setDraftGroup('All Learners');
    setDraftReportType('All Report Types');
    setAppliedProgram('All Programs');
  };

  const generateReport = (title: string, format: 'PDF' | 'CSV' | 'XLSX') => {
    const newRep: RecentReportFile = {
      id: `rep-${Date.now()}`,
      title: title.trim() || 'Custom Analytics Report',
      date: 'Just now',
      format,
      iconColor: format === 'PDF' ? 'rose' : format === 'CSV' ? 'emerald' : 'blue',
    };
    setRecentReports((prev) => [newRep, ...prev]);
    setIsGenerateModalOpen(false);
    showToast(`Generated "${newRep.title}" (${format}).`);
  };

  return {
    activeTab,
    setActiveTab,
    stats,
    progressSeries,
    completionBars,
    engagementSegments,
    assessmentBars,
    topClasses: filteredTopClasses,
    allTopClasses: topClasses,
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
  };
}

