import { useEffect, useMemo, useState } from 'react';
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
import { adminApi } from '../services/adminApi';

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
  const [topClasses, setTopClasses] = useState<TopClassItem[]>(
    initialTopPerformingClasses
  );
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

  useEffect(() => {
    let active = true;
    adminApi
      .getReports()
      .then((res) => {
        if (!active || !res.success || !Array.isArray(res.data?.topClasses)) return;
        if (res.data.topClasses.length === 0) return;
        const mapped: TopClassItem[] = res.data.topClasses.map((t: any, idx: number) => {
          const eng: 'High' | 'Medium' | 'Low' =
            t.engagement === 'High' || t.engagement === 'Medium' || t.engagement === 'Low'
              ? t.engagement
              : 'Medium';
          return {
            id: `tc-db-${idx + 1}`,
            rank: Number(t.rank ?? idx + 1),
            className: t.className,
            program: t.program,
            learners: Number(t.learners ?? 0),
            completionRate: Number(t.completionRate ?? 0),
            avgScore: String(t.avgScore ?? 0),
            engagementPercent: eng === 'High' ? 92 : eng === 'Medium' ? 75 : 55,
            engagementLevel: eng,
          };
        });
        setTopClasses(mapped);
      })
      .catch(() => {
        // Keep initial seed data gracefully on error
      });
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
    const cleanTitle = title.trim() || 'Custom Analytics Report';
    const newRep: RecentReportFile = {
      id: `rep-${Date.now()}`,
      title: cleanTitle,
      date: 'Just now',
      format,
      iconColor: format === 'PDF' ? 'rose' : format === 'CSV' ? 'emerald' : 'blue',
    };
    setRecentReports((prev) => [newRep, ...prev]);
    setIsGenerateModalOpen(false);

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const headers = ['Rank', 'Class Name', 'Program', 'Learners', 'Completion Rate (%)', 'Avg Score', 'Engagement'];
      const rows = topClasses.map((c) =>
        [c.rank, `"${c.className}"`, `"${c.program}"`, c.learners, c.completionRate, c.avgScore, c.engagementLevel].join(',')
      );
      const csvContent = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ext = format.toLowerCase();
      a.download = `${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${ext === 'xlsx' ? 'csv' : ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    }

    showToast(`Generated and downloaded "${newRep.title}" (${format}).`);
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
