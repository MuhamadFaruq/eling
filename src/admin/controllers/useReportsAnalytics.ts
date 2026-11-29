import { useEffect, useMemo, useState } from 'react';
import {
  EngagementSegmentItem,
  ProgramBarItem,
  ProgressSeriesItem,
  RecentReportFile,
  ReportStatItem,
  ReportsAnalyticsTab,
  TopClassItem,
  initialRecentReports,
} from '../models/reportsAnalyticsModel';
import { adminApi } from '../services/adminApi';
import {
  CANONICAL_PROGRAM_FALLBACK,
  buildProgramOptions,
  mapProgramNamesFromApi,
} from '../lib/programCatalogue';
import { downloadNamedReport } from '../services/reportFile';

const palette = [
  { colorHex: '#10B981', dotClass: 'bg-emerald-500', barColor: 'bg-emerald-500' },
  { colorHex: '#3B82F6', dotClass: 'bg-blue-500', barColor: 'bg-blue-500' },
  { colorHex: '#8B5CF6', dotClass: 'bg-purple-500', barColor: 'bg-purple-500' },
  { colorHex: '#F59E0B', dotClass: 'bg-amber-500', barColor: 'bg-amber-500' },
];

function scaleSpark(values: number[]) {
  const max = Math.max(...values, 1);
  return values.map((value) => Math.round((value / max) * 100));
}

const emptyStats: ReportStatItem[] = [
  { id: 'rs-1', label: 'Total Learners', value: '0', change: 'Saved grades', type: 'learners', sparkline: [0, 0, 0, 0, 0, 0] },
  { id: 'rs-2', label: 'Learners with Scores', value: '0%', change: 'Saved grades', type: 'completion', sparkline: [0, 0, 0, 0, 0, 0] },
  { id: 'rs-3', label: 'Graded Submissions', value: '0', change: 'Saved grades', type: 'time', sparkline: [0, 0, 0, 0, 0, 0] },
  { id: 'rs-4', label: 'Average Assessment Score', value: '0 / 100', change: 'Saved grades', type: 'score', sparkline: [0, 0, 0, 0, 0, 0] },
];

export function useReportsAnalytics() {
  const [activeTab, setActiveTab] = useState<ReportsAnalyticsTab>('overview');
  const [stats, setStats] = useState<ReportStatItem[]>(emptyStats);
  const [progressSeries, setProgressSeries] = useState<ProgressSeriesItem[]>([]);
  const [monthLabels, setMonthLabels] = useState<string[]>([]);
  const [completionBars, setCompletionBars] = useState<ProgramBarItem[]>([]);
  const [engagementSegments, setEngagementSegments] = useState<EngagementSegmentItem[]>([]);
  const [engagementTotal, setEngagementTotal] = useState(0);
  const [assessmentBars, setAssessmentBars] = useState<ProgramBarItem[]>([]);
  const [topClasses, setTopClasses] = useState<TopClassItem[]>([]);
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    ...CANONICAL_PROGRAM_FALLBACK,
  ]);
  const [recentReports, setRecentReports] = useState<RecentReportFile[]>(initialRecentReports);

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
      .getPrograms()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setAvailablePrograms(mapProgramNamesFromApi(res.data));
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
      .getAnalyticsSummary()
      .then((res) => {
        if (!active || !res.success || !res.data) return;
        const data = res.data;
        const months = Array.isArray(data.months) ? data.months : [];
        const monthScores = months.map((month: { avgScore?: number }) => Number(month.avgScore || 0));
        const monthSubs = months.map((month: { submissions?: number }) => Number(month.submissions || 0));
        setMonthLabels(months.map((month: { label?: string }) => month.label || ''));
        setStats([
          {
            id: 'rs-1',
            label: 'Total Learners',
            value: String(data.learners ?? 0),
            change: 'Saved grades',
            type: 'learners',
            sparkline: scaleSpark(monthSubs),
          },
          {
            id: 'rs-2',
            label: 'Learners with Scores',
            value: `${data.completionRate ?? 0}%`,
            change: 'Saved grades',
            type: 'completion',
            sparkline: monthScores,
          },
          {
            id: 'rs-3',
            label: 'Graded Submissions',
            value: String(data.gradedSubmissions ?? 0),
            change: 'Saved grades',
            type: 'time',
            sparkline: scaleSpark(monthSubs),
          },
          {
            id: 'rs-4',
            label: 'Average Assessment Score',
            value: `${data.averageScore ?? 0} / 100`,
            change: 'Saved grades',
            type: 'score',
            sparkline: monthScores,
          },
        ]);
        const programs = Array.isArray(data.programsDetail) ? data.programsDetail : [];
        setProgressSeries(
          programs.map((program: any, index: number) => {
            const look = palette[index % palette.length]!;
            const points = Array.isArray(program.points) && program.points.length ? program.points : monthScores;
            return {
              program: program.name,
              latestPercent: Number(program.avgScore || 0),
              colorHex: look.colorHex,
              dotClass: look.dotClass,
              points,
            };
          })
        );
        setCompletionBars(
          programs.map((program: any, index: number) => ({
            label: program.name,
            shortLabel: String(program.name || '').slice(0, 12),
            value: Number(program.completion || 0),
            barColor: palette[index % palette.length]!.barColor,
          }))
        );
        const engagementColors = ['#10B981', '#3B82F6', '#94A3B8'];
        const engagementDots = ['bg-emerald-500', 'bg-blue-500', 'bg-slate-400'];
        const engagement = data.engagement || [];
        setEngagementTotal(engagement.reduce((sum: number, item: any) => sum + Number(item.count || 0), 0));
        setEngagementSegments(
          engagement.map((item: any, index: number) => ({
            label: item.label,
            percentage: Number(item.percentage || 0),
            colorHex: engagementColors[index] || '#94A3B8',
            dotClass: engagementDots[index] || 'bg-slate-400',
          }))
        );
        setAssessmentBars([
          { label: 'Assignments', shortLabel: 'Work', value: Number(data.assignmentAvg || 0), barColor: 'bg-emerald-500' },
          { label: 'Exams', shortLabel: 'Exams', value: Number(data.examAvg || 0), barColor: 'bg-blue-500' },
        ]);
        setTopClasses(
          (data.topClasses || []).map((item: any, index: number) => {
            const score = Number(item.avgScore || 0);
            const level: 'High' | 'Medium' | 'Low' = score >= 80 ? 'High' : score >= 60 ? 'Medium' : 'Low';
            return {
              id: `tc-live-${index + 1}`,
              rank: index + 1,
              className: item.name,
              program: item.program || '',
              learners: Number(item.learners || 0),
              completionRate: Number(item.completion || 0),
              avgScore: String(score),
              engagementPercent: score,
              engagementLevel: level,
            };
          })
        );
      })
      .catch(() => {});

    adminApi
      .getReportDownloads()
      .then((res) => {
        if (!active || !res.success || !Array.isArray(res.data)) return;
        const archived = res.data as RecentReportFile[];
        setRecentReports((current) => {
          const templates = current.filter((item) => initialRecentReports.some((seed) => seed.title === item.title));
          const base = templates.length ? templates : initialRecentReports;
          const stamped = base.map((item) => {
            const hit = archived.find((row) => row.title === item.title);
            return hit ? { ...item, date: hit.date, format: hit.format } : item;
          });
          const extras = archived.filter((row) => !base.some((item) => item.title === row.title));
          return [...extras, ...stamped];
        });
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

  const programOptions = useMemo(
    () => buildProgramOptions(availablePrograms),
    [availablePrograms]
  );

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

    downloadNamedReport(cleanTitle, format)
      .then(() => {
        adminApi.logReportDownload({ title: cleanTitle, format }).catch(() => {});
        showToast(`Downloaded "${newRep.title}".`);
      })
      .catch(() => showToast('Could not build that report from live grades.'));
  };

  const downloadReport = (title: string, format: 'PDF' | 'CSV' | 'XLSX' = 'PDF') => {
    downloadNamedReport(title, format)
      .then(() => {
        const stamp = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        setRecentReports((prev) =>
          prev.map((item) => (item.title === title ? { ...item, date: stamp, format } : item))
        );
        adminApi.logReportDownload({ title, format }).catch(() => {});
        showToast(`Downloaded "${title}".`);
      })
      .catch(() => showToast('Could not download that report.'));
  };

  return {
    activeTab,
    setActiveTab,
    stats,
    progressSeries,
    monthLabels,
    completionBars,
    engagementSegments,
    engagementTotal,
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
    downloadReport,
  };
}
