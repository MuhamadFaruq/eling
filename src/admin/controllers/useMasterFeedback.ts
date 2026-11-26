import { useMemo, useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import {
  ActivityTypeBreakdownSegment,
  AdminMasterFeedbackTab,
  FeedbackRecordItem,
  FeedbackStatItem,
  FeedbackStatus,
  FeedbackTemplateItem,
  MonthlyFeedbackOverviewPoint,
  RecentFeedbackBrief,
  initialActivityBreakdown,
  initialFeedbackRecords,
  initialFeedbackStats,
  initialFeedbackTemplates,
  initialMonthlyFeedbackOverview,
  initialRecentFeedbackBriefs,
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
  const [stats] = useState<FeedbackStatItem[]>(initialFeedbackStats);
  const [records, setRecords] = useState<FeedbackRecordItem[]>(
    initialFeedbackRecords
  );
  const [monthlyOverview] = useState<MonthlyFeedbackOverviewPoint[]>(
    initialMonthlyFeedbackOverview
  );
  const [activityBreakdown] = useState<ActivityTypeBreakdownSegment[]>(
    initialActivityBreakdown
  );
  const [recentBriefs] = useState<RecentFeedbackBrief[]>(
    initialRecentFeedbackBriefs
  );
  const [templates] = useState<FeedbackTemplateItem[]>(initialFeedbackTemplates);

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

  useEffect(() => {
    adminApi.getFeedbacks()
      .then((res) => {
        if (res?.success && res.data && res.data.length > 0) {
          const mapped: FeedbackRecordItem[] = res.data.map((f: any, idx: number) => ({
            id: f.id || `fdb-${idx}`,
            learnerName: f.learnerName,
            learnerAvatar: f.learnerAvatar || '/image/avatar-student-1.png',
            program: f.program || 'General English',
            classCode: f.classCode || 'GE-01',
            activityTitle: f.activityTitle || 'Diagnostic Test',
            activityType: f.activityType || 'quiz',
            scoreNum: f.scoreNum || 85,
            status: (f.status as FeedbackStatus) || 'Feedback Given',
            submissionDate: f.submissionDate || 'Recent',
            commentSnippet: f.commentSnippet || f.comment || '',
          }));
          setRecords(mapped);
        }
      })
      .catch(() => {
        // Offline fallback
      });
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const programOptions = useMemo(() => {
    const progs = Array.from(new Set(records.map((r) => r.program)));
    return ['All Programs', ...progs];
  }, [records]);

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

  const saveRecordFeedback = (
    id: string,
    scoreNum: number,
    status: FeedbackStatus,
    comment: string
  ) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              scoreNum,
              score: scoreNum > 0 ? `${scoreNum} / 100` : '-',
              status,
              comment,
            }
          : r
      )
    );
    setSelectedRecord(null);
    showToast('Feedback updated and saved.');
  };

  const addNewFeedback = (input: NewFeedbackInput) => {
    const parts = input.learnerName.trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : input.learnerName.slice(0, 2).toUpperCase();

    const newItem: FeedbackRecordItem = {
      id: `fb-${Date.now()}`,
      learnerName: input.learnerName.trim(),
      studentId: `USH24-0${records.length + 1}`,
      initials,
      initialsBg: 'bg-emerald-100 text-emerald-700',
      activityTitle: input.activityTitle.trim(),
      activityType: 'Writing',
      activityColor: 'blue',
      program: input.program,
      classCode: input.classCode,
      submittedDate: 'Just now',
      submittedTime: 'Today',
      status: input.status,
      score: input.scoreNum > 0 ? `${input.scoreNum} / 100` : '-',
      scoreNum: input.scoreNum,
      comment: input.comment.trim(),
      order: 0,
    };

    setRecords((prev) => [newItem, ...prev]);
    setIsWriteModalOpen(false);
    setActiveTab('feedback-list');
    showToast(`Feedback submitted for ${newItem.learnerName}.`);
  };

  const updateRecordStatus = (id: string, status: FeedbackStatus) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
  };

  const deleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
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

