import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/adminApi';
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
  initialAssessmentStats,
  initialOverviewSegments,
  initialRecentSubmissions,
  initialRubricsList,
  initialScoreTrend12Months,
  initialScoreTrend6Months,
} from '../models/assessmentModel';

export type AssessmentTypeFilter = 'All' | AssessmentType;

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
  const [stats] = useState<AssessmentStatItem[]>(initialAssessmentStats);
  const [assessments, setAssessments] = useState<AdminAssessmentItem[]>([]);
  const [assessmentCategories, setAssessmentCategories] = useState<CatalogCategoryItem[]>(
    DEFAULT_CATALOG_CATEGORIES.assessmentCategories
  );
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    'General English (USH)',
    'TOEFL ITP Preparation',
    'Academic English Readiness',
    'Digital English Village (DEV)',
  ]);
  const [overviewSegments] = useState<AssessmentOverviewSegment[]>(
    initialOverviewSegments
  );
  const [recentSubmissions] = useState<RecentSubmissionItem[]>(
    initialRecentSubmissions
  );
  const [rubrics] = useState<RubricItem[]>(initialRubricsList);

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
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isBulkScheduleModalOpen, setIsBulkScheduleModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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
      .getPrograms()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setAvailablePrograms(res.data.map((p: any) => p.name).filter(Boolean));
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

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const programOptions = useMemo(() => {
    const progs = Array.from(new Set([...availablePrograms, ...assessments.map((a) => a.program)]));
    return ['All Programs', ...progs];
  }, [assessments, availablePrograms]);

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

  const scoreTrendData = useMemo(() => {
    return trendPeriod === 'Last 12 Months'
      ? initialScoreTrend12Months
      : initialScoreTrend6Months;
  }, [trendPeriod]);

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
        showToast(`Assessment "${input.title}" created.`);
      } else {
        showToast(res?.message || 'Failed to create assessment.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Network error creating assessment.');
    }
  };

  const updateAssessmentStatus = (id: string, status: AssessmentStatus) => {
    setAssessments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
    adminApi
      .updateAssessmentStatus(id, status)
      .then(() => showToast(`Assessment status updated to ${status}.`))
      .catch(() => showToast('Gagal menyimpan status assessment ke server.'));
  };

  const deleteAssessment = (id: string) => {
    setAssessments((prev) => prev.filter((a) => a.id !== id));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    adminApi
      .deleteAssessment(id)
      .then(() => showToast('Assessment deleted from MySQL.'))
      .catch(() => showToast('Gagal menghapus assessment dari server.'));
  };

  const applyBulkSchedule = (targetDate: string) => {
    const targetIds =
      selectedIds.length > 0
        ? selectedIds
        : assessments
            .filter((a) => a.status === 'Draft')
            .map((a) => a.id);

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
      .then(() => showToast(`Scheduled ${targetIds.length} assessment(s) for ${targetDate}.`))
      .catch(() => showToast('Sebagian jadwal assessment gagal disimpan ke server.'));
  };

  return {
    activeTab,
    setActiveTab,
    stats,
    assessments: filteredAssessments,
    allAssessments: assessments,
    assessmentCategories,
    overviewSegments,
    recentSubmissions,
    rubrics,
    scoreTrendData,
    typeFilter,
    setTypeFilter,
    typeCounts,
    programFilter,
    setProgramFilter,
    programOptions,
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
    isImportModalOpen,
    setIsImportModalOpen,
    isBulkScheduleModalOpen,
    setIsBulkScheduleModalOpen,
    toastMessage,
    showToast,
    addAssessment,
    updateAssessmentStatus,
    deleteAssessment,
    applyBulkSchedule,
  };
}

