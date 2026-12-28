import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/adminApi';
import {
  CANONICAL_PROGRAM_FALLBACK,
  buildProgramOptions,
  mapProgramNamesFromApi,
} from '../lib/programCatalogue';
import {
  ActivityTypeBreakdownSegment,
  AdminMasterFeedbackTab,
  FeedbackRecordItem,
  FeedbackStatItem,
  FeedbackStatus,
  FeedbackTemplateItem,
  MonthlyFeedbackOverviewPoint,
  RecentFeedbackBrief,
  initialFeedbackTemplates,
} from '../models/masterFeedbackModel';

export type FeedbackStatusFilter =
  | 'All'
  | 'Pending'
  | 'Feedback Given'
  | 'Needs Follow Up';

export interface NewFeedbackInput {
  learnerName: string;
  program: string;
  classCode: string;
  activityTitle: string;
  scoreNum: number;
  status: FeedbackStatus;
  comment: string;
}

export function useMasterFeedback() {
  const [activeTab, setActiveTab] =
    useState<AdminMasterFeedbackTab>('feedback-list');
  const [records, setRecords] = useState<FeedbackRecordItem[]>([]);
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    ...CANONICAL_PROGRAM_FALLBACK,
  ]);
  const [templates, setTemplates] = useState<FeedbackTemplateItem[]>(
    initialFeedbackTemplates
  );
  const [templateDraftComment, setTemplateDraftComment] = useState('');

  // Filters & search
  const [statusFilter, setStatusFilter] = useState<FeedbackStatusFilter>('All');
  const [programFilter, setProgramFilter] = useState('All Programs');
  const [sortBy, setSortBy] = useState<'latest' | 'score' | 'learner'>(
    'latest'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [overviewPeriod, setOverviewPeriod] = useState('Last 6 Months');

  // Selection & pagination
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Modals & toast
  const [selectedRecord, setSelectedRecord] =
    useState<FeedbackRecordItem | null>(null);
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const mapApiFeedbacks = (rows: any[]): FeedbackRecordItem[] =>
    rows.map((f: any, idx: number) => {
      const cleanName = String(f.learnerName || 'Learner');
      const parts = cleanName.trim().split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : cleanName.slice(0, 2).toUpperCase();
      const [prog, cls] = String(f.programClass || 'General English (USH)').split(' - ');
      const scoreNum = Number(f.score || 0);
      const maxScore = Number(f.maxScore || 100);
      return {
        id: String(f.id),
        learnerName: cleanName,
        studentId: f.learnerId || `USH24-0${idx + 1}`,
        avatar: f.avatar,
        initials,
        initialsBg: 'bg-emerald-100 text-emerald-700',
        activityTitle: f.activityTitle || 'Activity',
        activityType: f.activityType || 'Writing',
        activityColor: 'blue',
        program: prog || 'General English (USH)',
        classCode: cls || 'GE-A1',
        submittedDate: f.submittedAt || 'Today',
        submittedTime: '',
        status: (f.status as FeedbackStatus) || 'Pending',
        score: scoreNum > 0 ? `${scoreNum} / ${maxScore}` : '-',
        scoreNum,
        comment: f.feedbackText || '',
        order: idx,
      };
    });

  useEffect(() => {
    let active = true;
    adminApi
      .getFeedbacks()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setRecords(mapApiFeedbacks(res.data));
        }
      })
      .catch((err) => {
        console.error('Failed to load feedbacks:', err);
      });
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

  const statusCounts = useMemo(() => {
    return {
      All: records.length,
      Pending: records.filter((r) => r.status === 'Pending').length,
      'Feedback Given': records.filter((r) => r.status === 'Feedback Given')
        .length,
      'Needs Follow Up': records.filter((r) => r.status === 'Needs Follow Up')
        .length,
    };
  }, [records]);

  const stats = useMemo<FeedbackStatItem[]>(() => {
    const learners = new Set(records.map((r) => r.learnerName)).size;
    const withScore = records.filter((r) => r.scoreNum > 0);
    const avg =
      withScore.length === 0
        ? 0
        : withScore.reduce((sum, r) => sum + r.scoreNum, 0) / withScore.length;
    const given = records.filter((r) => r.status === 'Feedback Given').length;
    return [
      {
        id: 'fs-1',
        label: 'Total Feedback Given',
        value: String(records.length),
        change: 'From live roster',
        isPositiveTrend: true,
        type: 'total',
      },
      {
        id: 'fs-2',
        label: 'Learners with Feedback',
        value: String(learners),
        change: 'Unique learners',
        isPositiveTrend: true,
        type: 'learners',
      },
      {
        id: 'fs-3',
        label: 'Average Rating of Feedback',
        value: withScore.length ? `${(avg / 20).toFixed(1)} / 5` : '—',
        change: 'Derived from scores',
        isPositiveTrend: true,
        type: 'rating',
      },
      {
        id: 'fs-4',
        label: 'Feedback Completed',
        value: String(given),
        change: records.length
          ? `${Math.round((given / records.length) * 100)}% of total`
          : 'No data',
        isPositiveTrend: true,
        type: 'response',
      },
    ];
  }, [records]);

  const activityBreakdown = useMemo<ActivityTypeBreakdownSegment[]>(() => {
    const palette: Record<string, { colorHex: string; dotClass: string }> = {
      Writing: { colorHex: '#3B82F6', dotClass: 'bg-blue-500' },
      Speaking: { colorHex: '#EC4899', dotClass: 'bg-pink-500' },
      Quiz: { colorHex: '#8B5CF6', dotClass: 'bg-purple-500' },
      Test: { colorHex: '#F59E0B', dotClass: 'bg-amber-500' },
      Discussion: { colorHex: '#10B981', dotClass: 'bg-emerald-500' },
    };
    const total = Math.max(records.length, 1);
    const types = Array.from(new Set(records.map((r) => String(r.activityType || 'Other'))));
    return types.map((label) => {
      const count = records.filter((r) => String(r.activityType || 'Other') === label).length;
      const style = palette[label] || { colorHex: '#CBD5E1', dotClass: 'bg-slate-300' };
      return {
        label,
        count,
        percentage: records.length ? Math.round((count / total) * 100) : 0,
        ...style,
      };
    });
  }, [records]);

  const monthlyOverview = useMemo<MonthlyFeedbackOverviewPoint[]>(() => [], []);

  const recentBriefs = useMemo<RecentFeedbackBrief[]>(() => {
    return records.slice(0, 5).map((r) => ({
      id: r.id,
      learnerName: r.learnerName,
      avatar: r.avatar,
      initials: r.initials,
      initialsBg: r.initialsBg,
      activity: r.activityTitle,
      timeAgo: r.submittedDate,
      scorePercent: r.scoreNum,
    }));
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = records.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (programFilter !== 'All Programs' && item.program !== programFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.learnerName} ${item.studentId} ${item.activityTitle} ${
          item.activitySubtitle ?? ''
        } ${item.program} ${item.classCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'score') return b.scoreNum - a.scoreNum;
      if (sortBy === 'learner')
        return a.learnerName.localeCompare(b.learnerName);
      return a.order - b.order;
    });
  }, [records, statusFilter, programFilter, searchQuery, sortBy]);

  const resetFilters = () => {
    setStatusFilter('All');
    setProgramFilter('All Programs');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredRecords.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredRecords.map((r) => r.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const saveRecordFeedback = async (
    id: string,
    scoreNum: number,
    status: FeedbackStatus,
    comment: string
  ) => {
    try {
      const res = await adminApi.updateFeedback(id, {
        status,
        score: scoreNum,
        feedbackText: comment,
      });
      if (res?.success) {
        const listRes = await adminApi.getFeedbacks();
        if (listRes?.success && Array.isArray(listRes.data)) {
          setRecords(mapApiFeedbacks(listRes.data));
        }
        setSelectedRecord(null);
        showToast('Feedback updated and saved.');
      } else {
        showToast(res?.message || 'Failed to update feedback.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Network error updating feedback.');
    }
  };

  const addNewFeedback = async (input: NewFeedbackInput) => {
    try {
      const res = await adminApi.createFeedback({
        learnerName: input.learnerName.trim(),
        activityTitle: input.activityTitle.trim(),
        activityType: 'Writing',
        programClass: `${input.program} - ${input.classCode}`,
        status: input.status,
        score: input.scoreNum > 0 ? input.scoreNum : null,
        maxScore: 100,
        feedbackText: input.comment.trim(),
      });
      if (res?.success) {
        const listRes = await adminApi.getFeedbacks();
        if (listRes?.success && Array.isArray(listRes.data)) {
          setRecords(mapApiFeedbacks(listRes.data));
        }
        setIsWriteModalOpen(false);
        setActiveTab('feedback-list');
        showToast(`Feedback submitted for ${input.learnerName.trim()}.`);
      } else {
        showToast(res?.message || 'Failed to submit feedback.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Network error submitting feedback.');
    }
  };

  const updateRecordStatus = (id: string, status: FeedbackStatus) => {
    const existing = records.find((r) => r.id === id);
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
    adminApi
      .updateFeedback(id, {
        status,
        score: existing?.scoreNum ?? null,
        feedbackText: existing?.comment ?? '',
      })
      .then(() => showToast(`Feedback status updated to ${status}.`))
      .catch(() => showToast('Failed to save feedback status to server.'));
  };

  const deleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    adminApi
      .deleteFeedback(id)
      .then(() => showToast('Feedback record deleted from MySQL.'))
      .catch(() => showToast('Failed to delete feedback from server.'));
  };

  const addTemplate = (input: { title: string; category: string; snippet: string }) => {
    const newTpl: FeedbackTemplateItem = {
      id: `ft-${Date.now()}`,
      title: input.title.trim(),
      category: input.category.trim() || 'General',
      snippet: input.snippet.trim(),
      usageCount: 0,
    };
    setTemplates((prev) => [newTpl, ...prev]);
    showToast(`Template "${newTpl.title}" added.`);
  };

  const deleteTemplate = (id: string) => {
    setTemplates((prev) => prev.filter((t) => t.id !== id));
    showToast('Feedback template removed.');
  };

  const useTemplate = (tpl: FeedbackTemplateItem) => {
    setTemplates((prev) =>
      prev.map((t) => (t.id === tpl.id ? { ...t, usageCount: t.usageCount + 1 } : t))
    );
    setTemplateDraftComment(tpl.snippet);
    setIsWriteModalOpen(true);
  };

  return {
    activeTab,
    setActiveTab,
    stats,
    records: filteredRecords,
    allRecords: records,
    monthlyOverview,
    activityBreakdown,
    recentBriefs,
    templates,
    templateDraftComment,
    setTemplateDraftComment,
    addTemplate,
    deleteTemplate,
    useTemplate,
    statusFilter,
    setStatusFilter,
    statusCounts,
    programFilter,
    setProgramFilter,
    programOptions,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    overviewPeriod,
    setOverviewPeriod,
    resetFilters,
    selectedIds,
    toggleSelectAll,
    toggleSelectRow,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    selectedRecord,
    setSelectedRecord,
    isWriteModalOpen,
    setIsWriteModalOpen,
    toastMessage,
    showToast,
    saveRecordFeedback,
    addNewFeedback,
    updateRecordStatus,
    deleteRecord,
  };
}

