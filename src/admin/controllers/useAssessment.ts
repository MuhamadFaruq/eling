import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/adminApi';
import {
  CANONICAL_PROGRAM_FALLBACK,
  buildProgramOptions,
  mapProgramNamesFromApi,
} from '../lib/programCatalogue';
import {
  CatalogCategoryItem,
  DEFAULT_CATALOG_CATEGORIES,
  getCategoryIconBg,
} from '../../config/catalogDefaults';
import {
  AdminAssessmentItem,
  AdminAssessmentTab,
  AssessmentOverviewSegment,
  AssessmentStatItem,
  AssessmentStatus,
  AssessmentType,
  RecentSubmissionItem,
  RubricItem,
  ScoreTrendPoint,
} from '../models/assessmentModel';

export type AssessmentTypeFilter = 'All' | AssessmentType;

export interface AdminQuestionBankItem {
  id: string;
  prompt: string;
  type: string;
  program: string;
  difficulty: string;
}

export interface NewAssessmentInput {
  title: string;
  subtitle: string;
  type: AssessmentType;
  program: string;
  classCode: string;
  dueDate: string;
  status: AssessmentStatus;
}

export function useAssessment() {
  const [activeTab, setActiveTab] =
    useState<AdminAssessmentTab>('assessment-list');
  const [assessments, setAssessments] = useState<AdminAssessmentItem[]>([]);
  const [assessmentCategories, setAssessmentCategories] = useState<CatalogCategoryItem[]>(
    DEFAULT_CATALOG_CATEGORIES.assessmentCategories
  );
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    ...CANONICAL_PROGRAM_FALLBACK,
  ]);
  const [classOptions, setClassOptions] = useState<string[]>([]);
  const [questionBank, setQuestionBank] = useState<AdminQuestionBankItem[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<RecentSubmissionItem[]>([]);
  const [rubrics, setRubrics] = useState<RubricItem[]>([]);
  const [rawScoreTrend, setRawScoreTrend] = useState<ScoreTrendPoint[]>([]);

  // Filters & search
  const [typeFilter, setTypeFilter] = useState<AssessmentTypeFilter>('All');
  const [programFilter, setProgramFilter] = useState('All Programs');
  const [sortBy, setSortBy] = useState<'latest' | 'title' | 'score'>('latest');
  const [searchQuery, setSearchQuery] = useState('');

  // Sidebar chart period filters
  const [overviewPeriod, setOverviewPeriod] = useState('This Month');
  const [trendPeriod, setTrendPeriod] = useState('Last 6 Months');

  // Selection & pagination
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Modals & toast
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isBulkScheduleModalOpen, setIsBulkScheduleModalOpen] = useState(false);
  const [deleteTargetAssessment, setDeleteTargetAssessment] = useState<AdminAssessmentItem | null>(null);
  const [isDeletingAssessment, setIsDeletingAssessment] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' | 'info' } | null>(null);

  const normalizeAssessmentType = (raw: string): AssessmentType => {
    switch (raw) {
      case 'Assignment':
        return 'Individual Assignment';
      case 'Speaking':
        return 'Form-focused Task';
      case 'Test':
        return 'Achievement Test';
      case 'Other':
        return 'Form-focused Task';
      default:
        return raw || 'Quiz';
    }
  };

  const mapApiAssessments = (
    rows: any[],
    categories: CatalogCategoryItem[] = assessmentCategories
  ): AdminAssessmentItem[] =>
    rows.map((a: any, idx: number) => {
      const normalizedType = normalizeAssessmentType(String(a.type || 'Quiz'));
      return {
        id: String(a.id),
        title: a.title,
        iconBg: getCategoryIconBg(normalizedType, categories),
        type: normalizedType,
        program: a.program || 'General English (USH)',
        classCode: a.className || '-',
        dueDate: a.dueDate || '-',
        dueTime: '23:59',
        submissions: `${a.submissions || 0}/${a.totalSubmissions || 20}`,
        avgScore: a.avgScore != null ? `${a.avgScore}%` : '-',
        avgScoreNum: Number(a.avgScore || 0),
        status: (a.status as AssessmentStatus) || 'Scheduled',
        order: idx,
      };
    });

  useEffect(() => {
    let active = true;
    adminApi
      .getAssessments()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setAssessments(mapApiAssessments(res.data));
        }
      })
      .catch((err) => {
        console.error('Failed to load assessments:', err);
      });
    adminApi
      .getAssessmentWorkspace()
      .then((res) => {
        if (active && res?.success && res.data) {
          if (Array.isArray(res.data.questionBank)) setQuestionBank(res.data.questionBank);
          if (Array.isArray(res.data.recentSubmissions)) {
            setRecentSubmissions(res.data.recentSubmissions);
          }
          if (Array.isArray(res.data.rubrics)) setRubrics(res.data.rubrics);
          if (Array.isArray(res.data.scoreTrend)) setRawScoreTrend(res.data.scoreTrend);
        }
      })
      .catch((err) => {
        console.error('Failed to load assessment workspace:', err);
      });
    adminApi
      .getPrograms()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setAvailablePrograms(mapProgramNamesFromApi(res.data));
        }
      })
      .catch(() => {});
    adminApi
      .getClasses()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          const names: string[] = Array.from(
            new Set<string>(
              res.data
                .map((c: any) => String(c.classCode || c.name || '').trim())
                .filter(Boolean)
            )
          ).sort((a, b) => a.localeCompare(b));
          setClassOptions(names);
        }
      })
      .catch(() => {});
    if (typeof adminApi.getCatalogCategories === 'function') {
      adminApi
        .getCatalogCategories()
        .then((res) => {
          if (
            active &&
            res?.success &&
            Array.isArray(res.data?.assessmentCategories) &&
            res.data.assessmentCategories.length > 0
          ) {
            setAssessmentCategories(res.data.assessmentCategories);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg: string, tone: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message: msg, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.message === msg ? null : prev));
    }, 3200);
  };

  const programOptions = useMemo(
    () => buildProgramOptions(availablePrograms),
    [availablePrograms]
  );

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { All: assessments.length };
    for (const cat of assessmentCategories) {
      counts[cat.label] = assessments.filter((a) => a.type === cat.label).length;
    }
    for (const a of assessments) {
      if (counts[a.type] === undefined) {
        counts[a.type] = assessments.filter((x) => x.type === a.type).length;
      }
    }
    return counts;
  }, [assessments, assessmentCategories]);

  const stats = useMemo<AssessmentStatItem[]>(() => {
    const withScore = assessments.filter((a) => a.avgScoreNum > 0);
    const avgScore =
      withScore.length === 0
        ? 0
        : Math.round(
            withScore.reduce((sum, a) => sum + a.avgScoreNum, 0) / withScore.length,
          );
    const taken = assessments.reduce((sum, a) => {
      const n = Number(String(a.submissions).split('/')[0]);
      return sum + (Number.isFinite(n) ? n : 0);
    }, 0);
    const totalTarget = assessments.reduce((sum, a) => {
      const n = Number(String(a.submissions).split('/')[1]);
      return sum + (Number.isFinite(n) ? n : 0);
    }, 0);
    const completionPct =
      totalTarget > 0 ? Math.min(100, Math.round((taken / totalTarget) * 100)) : null;
    return [
      {
        id: 'as-1',
        label: 'Total Assessments',
        value: String(assessments.length),
        change: 'From live roster',
        type: 'total',
      },
      {
        id: 'as-2',
        label: 'Assessments Taken',
        value: taken.toLocaleString('en-US'),
        change: 'Submission counts',
        type: 'taken',
      },
      {
        id: 'as-3',
        label: 'Average Score',
        value: withScore.length ? `${avgScore}%` : '—',
        change: 'Across scored items',
        type: 'score',
      },
      {
        id: 'as-4',
        label: 'Completion Rate',
        value: completionPct !== null ? `${completionPct}%` : '—',
        change: 'Submitted vs target',
        type: 'completion',
      },
    ];
  }, [assessments]);

  const overviewSegments = useMemo<AssessmentOverviewSegment[]>(() => {
    const palette: Record<string, { colorHex: string; dotClass: string }> = {
      Quiz: { colorHex: '#8B5CF6', dotClass: 'bg-purple-500' },
      'Individual Assignment': { colorHex: '#3B82F6', dotClass: 'bg-blue-500' },
      'Form-focused Task': { colorHex: '#10B981', dotClass: 'bg-emerald-500' },
      'Achievement Test': { colorHex: '#F59E0B', dotClass: 'bg-amber-500' },
    };
    const total = Math.max(assessments.length, 1);
    const types = Array.from(new Set(assessments.map((a) => a.type)));
    return types.map((label) => {
      const count = assessments.filter((a) => a.type === label).length;
      const style = palette[label] || { colorHex: '#94A3B8', dotClass: 'bg-slate-400' };
      return {
        label,
        count,
        percentage: assessments.length ? Math.round((count / total) * 100) : 0,
        ...style,
      };
    });
  }, [assessments]);

  const filteredAssessments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = assessments.filter((item) => {
      if (typeFilter !== 'All' && item.type !== typeFilter) return false;
      if (programFilter !== 'All Programs' && item.program !== programFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.subtitle ?? ''} ${item.type} ${item.program} ${item.classCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'score') return b.avgScoreNum - a.avgScoreNum;
      return a.order - b.order;
    });
  }, [assessments, typeFilter, programFilter, searchQuery, sortBy]);

  const scoreTrendData = useMemo<ScoreTrendPoint[]>(() => {
    if (trendPeriod.includes('3') && rawScoreTrend.length > 3) {
      return rawScoreTrend.slice(-3);
    }
    return rawScoreTrend;
  }, [trendPeriod, rawScoreTrend]);

  const resetFilters = () => {
    setTypeFilter('All');
    setProgramFilter('All Programs');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredAssessments.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredAssessments.map((a) => a.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const addAssessment = async (input: NewAssessmentInput) => {
    try {
      const res = await adminApi.createAssessment({
        title: input.title.trim(),
        type: input.type,
        program: input.program,
        className: input.classCode || 'GE-A1',
        dueDate: input.dueDate || new Date().toISOString().slice(0, 10),
        totalSubmissions: 20,
        status: input.status,
      });
      if (res?.success) {
        const listRes = await adminApi.getAssessments();
        if (listRes?.success && Array.isArray(listRes.data)) {
          setAssessments(mapApiAssessments(listRes.data));
        }
        setIsCreateModalOpen(false);
        setActiveTab('assessment-list');
        showToast(`Assessment "${input.title}" created.`, 'success');
      } else {
        showToast(res?.message || 'Failed to create assessment.', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Network error creating assessment.', 'error');
    }
  };

  const updateAssessmentStatus = (id: string, status: AssessmentStatus) => {
    const prevItem = assessments.find((a) => a.id === id);
    const prevStatus = prevItem?.status;
    setAssessments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
    adminApi
      .updateAssessmentStatus(id, status)
      .then((res) => {
        if (!res?.success) {
          throw new Error(res?.message || 'Failed to save assessment status');
        }
        showToast(`Assessment status updated to ${status}.`, 'success');
      })
      .catch((err: any) => {
        if (prevStatus) {
          setAssessments((prev) =>
            prev.map((a) => (a.id === id ? { ...a, status: prevStatus } : a))
          );
        }
        showToast(err?.message || 'Failed to save assessment status to server.', 'error');
      });
  };

  const requestDeleteAssessment = (id: string) => {
    const found = assessments.find((a) => a.id === id) || null;
    if (found) setDeleteTargetAssessment(found);
  };

  const confirmDeleteAssessment = async () => {
    if (!deleteTargetAssessment) return;
    const id = deleteTargetAssessment.id;
    const title = deleteTargetAssessment.title;
    setIsDeletingAssessment(true);
    try {
      const res = await adminApi.deleteAssessment(id);
      if (res?.success) {
        setAssessments((prev) => prev.filter((a) => a.id !== id));
        setSelectedIds((prev) => prev.filter((item) => item !== id));
        setDeleteTargetAssessment(null);
        showToast(`Deleted "${title}".`, 'success');
      } else {
        showToast(res?.message || 'Failed to delete assessment.', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete assessment from server.', 'error');
    } finally {
      setIsDeletingAssessment(false);
    }
  };

  const applyBulkSchedule = (targetDate: string) => {
    const targetIds =
      selectedIds.length > 0
        ? selectedIds
        : assessments
            .filter((a) => a.status === 'Draft')
            .map((a) => a.id);

    if (targetIds.length === 0) {
      setIsBulkScheduleModalOpen(false);
      showToast('No selected or Draft assessments to schedule.', 'info');
      return;
    }

    const snapshot = assessments;
    setAssessments((prev) =>
      prev.map((a) =>
        targetIds.includes(a.id)
          ? { ...a, dueDate: targetDate, status: 'Scheduled' }
          : a
      )
    );
    setIsBulkScheduleModalOpen(false);
    setSelectedIds([]);
    Promise.all(
      targetIds.map((id) => adminApi.updateAssessmentStatus(id, 'Scheduled', targetDate))
    )
      .then((results) => {
        if (results.some((r) => !r?.success)) {
          throw new Error('Some assessments failed to update.');
        }
        showToast(`Scheduled ${targetIds.length} assessment(s) for ${targetDate}.`, 'success');
      })
      .catch((err: any) => {
        setAssessments(snapshot);
        showToast(err?.message || 'Failed to save bulk schedule to server.', 'error');
      });
  };

  const verifySubmission = async (
    id: string,
    payload: { status: 'Graded' | 'Needs Revision'; score?: number | null; notes?: string }
  ): Promise<boolean> => {
    try {
      const res = await adminApi.verifySubmission(id, payload);
      if (res?.success && res.data) {
        setRecentSubmissions((prev) =>
          prev.map((sub) =>
            sub.id === id
              ? {
                  ...sub,
                  status: res.data.status,
                  score: res.data.score,
                  maxScore: res.data.maxScore ?? sub.maxScore,
                  notes: res.data.notes ?? '',
                  gradedBy: res.data.gradedBy ?? sub.gradedBy,
                }
              : sub
          )
        );
        showToast(
          payload.status === 'Graded'
            ? `Submission verified & graded (${res.data.score}/${res.data.maxScore ?? 100}).`
            : 'Submission marked as Needs Revision.',
          'success'
        );
        return true;
      }
      showToast(res?.message || 'Failed to verify submission.', 'error');
      return false;
    } catch (err: any) {
      showToast(err?.message || 'Network error verifying submission.', 'error');
      return false;
    }
  };

  return {
    activeTab,
    setActiveTab,
    stats,
    assessments: filteredAssessments,
    allAssessments: assessments,
    assessmentCategories,
    overviewSegments,
    questionBank,
    recentSubmissions,
    rubrics,
    scoreTrendData,
    typeFilter,
    setTypeFilter,
    typeCounts,
    programFilter,
    setProgramFilter,
    programOptions,
    classOptions,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    overviewPeriod,
    setOverviewPeriod,
    trendPeriod,
    setTrendPeriod,
    resetFilters,
    selectedIds,
    toggleSelectAll,
    toggleSelectRow,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    isCreateModalOpen,
    setIsCreateModalOpen,
    isBulkScheduleModalOpen,
    setIsBulkScheduleModalOpen,
    deleteTargetAssessment,
    setDeleteTargetAssessment,
    isDeletingAssessment,
    toast,
    showToast,
    addAssessment,
    updateAssessmentStatus,
    requestDeleteAssessment,
    confirmDeleteAssessment,
    applyBulkSchedule,
    verifySubmission,
  };
}

