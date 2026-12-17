import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/adminApi';
import {
  CANONICAL_PROGRAM_FALLBACK,
  buildProgramOptions,
  mapProgramNamesFromApi,
} from '../lib/programCatalogue';
import { uploadBinaryFile } from '../../lib/apiClient';
import { DEFAULT_CATALOG_CATEGORIES } from '../../config/catalogDefaults';
import {
  AdminCourseItem,
  ContentCategoryItem,
  CourseContentTab,
  CourseStatItem,
  CourseStatusFilter,
  LearningUnitItem,
  MaterialLibraryItem,
  QuestionBankItem,
  RecentUploadItem,
  ContentTemplateItem,
  initialContentTemplates,
} from '../models/courseContentModel';

export interface NewCourseInput {
  title: string;
  program: string;
  category: string;
  description: string;
  unitsCount: number;
  status: 'Published' | 'Pending Approval' | 'Draft';
}

export interface EditCourseInput {
  title: string;
  program: string;
  category: string;
  description: string;
  unitsCount: number;
  status: AdminCourseItem['status'];
}

export interface NewUploadInput {
  fileName: string;
  size: string;
  fileType: 'video' | 'pdf' | 'excel';
  rawFile?: File | null;
}

export interface CourseToast {
  message: string;
  tone: 'success' | 'error';
}

function readPortalRole(): string {
  try {
    if (typeof window !== 'undefined') {
      const urlRole = new URLSearchParams(window.location.search).get('role');
      if (urlRole && urlRole.trim()) return urlRole.trim().toLowerCase();
    }
    const raw = localStorage.getItem('elingway_user');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.role) return String(parsed.role).toLowerCase();
    }
    const demoRole = localStorage.getItem('elingway_demo_role');
    if (demoRole) return demoRole.toLowerCase();
    return 'admin';
  } catch {
    return 'admin';
  }
}

const DOT_PALETTE = [
  'bg-emerald-500',
  'bg-blue-500',
  'bg-purple-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-cyan-500',
];

export function useCourseContent() {
  const isSuperadmin = useMemo(() => readPortalRole() === 'superadmin', []);

  const [activeTab, setActiveTab] = useState<CourseContentTab>('courses');
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<AdminCourseItem[]>([]);
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    ...CANONICAL_PROGRAM_FALLBACK,
  ]);
  const [courseCategoryOptions, setCourseCategoryOptions] = useState<string[]>(
    DEFAULT_CATALOG_CATEGORIES.courseCategories.map((c) => c.label)
  );
  const [recentUploads, setRecentUploads] = useState<RecentUploadItem[]>([]);
  const [learningUnits, setLearningUnits] = useState<LearningUnitItem[]>([]);
  const [materials, setMaterials] = useState<MaterialLibraryItem[]>([]);
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [templates] = useState<ContentTemplateItem[]>(initialContentTemplates);

  // Filters & search
  const [statusFilter, setStatusFilter] = useState<CourseStatusFilter>('All');
  const [programFilter, setProgramFilter] = useState<string>('All Programs');
  const [sortBy, setSortBy] = useState<'latest' | 'title' | 'progress'>('latest');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Modals & toast
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminCourseItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCourseItem | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [toast, setToast] = useState<CourseToast | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);

    adminApi
      .getCourses()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setCourses(res.data);
        }
      })
      .catch((err) => {
        console.error('Failed to load courses:', err);
        if (active) showToast('Failed to load courses from server.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    adminApi
      .getCourseResources()
      .then((res) => {
        if (!active || !res?.success || !res.data) return;
        if (Array.isArray(res.data.learningUnits)) setLearningUnits(res.data.learningUnits);
        if (Array.isArray(res.data.materials)) setMaterials(res.data.materials);
        if (Array.isArray(res.data.questions)) setQuestions(res.data.questions);
      })
      .catch(() => {});

    adminApi
      .getPrograms()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setAvailablePrograms(mapProgramNamesFromApi(res.data));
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
            Array.isArray(res.data?.courseCategories) &&
            res.data.courseCategories.length > 0
          ) {
            setCourseCategoryOptions(
              res.data.courseCategories.map((c: any) => c.label).filter(Boolean)
            );
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [showToast]);

  const programOptions = useMemo(
    () => buildProgramOptions(availablePrograms),
    [availablePrograms]
  );

  // Live category counts computed directly from MySQL courses
  const categories = useMemo<ContentCategoryItem[]>(() => {
    const counts = new Map<string, number>();
    for (const c of courses) {
      const label = String(c.category || 'General English').trim();
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    if (counts.size === 0) {
      return courseCategoryOptions.slice(0, 5).map((label, idx) => ({
        id: `cat-${idx}`,
        name: label,
        count: 0,
        dotColor: DOT_PALETTE[idx % DOT_PALETTE.length]!,
      }));
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, count], idx) => ({
        id: `cat-${name.toLowerCase().replace(/\s+/g, '-')}`,
        name,
        count,
        dotColor: DOT_PALETTE[idx % DOT_PALETTE.length]!,
      }));
  }, [courses, courseCategoryOptions]);

  const statusCounts = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published').length;
    const pendingApproval = courses.filter((c) => c.status === 'Pending Approval').length;
    const draft = courses.filter((c) => c.status === 'Draft').length;
    const archived = courses.filter((c) => c.status === 'Archived').length;
    return {
      All: courses.length,
      Published: published,
      'Pending Approval': pendingApproval,
      Draft: draft,
      Archived: archived,
    };
  }, [courses]);

  const stats = useMemo<CourseStatItem[]>(() => {
    const units = courses.reduce((sum, c) => sum + Number(c.unitsCount || 0), 0);
    const programs = new Set(courses.map((c) => c.program).filter(Boolean)).size;
    return [
      {
        id: 'st-courses',
        label: 'Total Courses',
        value: String(courses.length),
        subtext: `${statusCounts.Published} published`,
        isPositive: true,
        type: 'courses',
      },
      {
        id: 'st-units',
        label: 'Total Learning Units',
        value: String(learningUnits.length || units),
        subtext: 'Across courses',
        isPositive: true,
        type: 'units',
      },
      {
        id: 'st-multimedia',
        label: 'Multimedia Resources',
        value: String(materials.length + recentUploads.length),
        subtext: 'Live library items',
        isPositive: true,
        type: 'multimedia',
      },
      {
        id: 'st-programs',
        label: 'Programs',
        value: String(programs || availablePrograms.length),
        subtext: 'Linked programs',
        isPositive: false,
        type: 'programs',
      },
    ];
  }, [
    courses,
    statusCounts.Published,
    learningUnits.length,
    materials.length,
    recentUploads.length,
    availablePrograms.length,
  ]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = courses.filter((course) => {
      if (statusFilter !== 'All' && course.status !== statusFilter) return false;
      if (programFilter !== 'All Programs' && course.program !== programFilter) return false;
      if (
        selectedCategory &&
        course.categoryKey !== selectedCategory &&
        course.category !== selectedCategory
      ) {
        return false;
      }
      if (q) {
        const hay =
          `${course.title} ${course.category} ${course.program} ${course.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'progress') return b.progress - a.progress;
      return a.updatedOrder - b.updatedOrder;
    });
  }, [courses, statusFilter, programFilter, selectedCategory, searchQuery, sortBy]);

  const toggleCategoryFilter = (categoryName: string) => {
    setSelectedCategory((prev) => (prev === categoryName ? null : categoryName));
    setActiveTab('courses');
  };

  const addCourse = async (input: NewCourseInput): Promise<{ ok: boolean; error?: string }> => {
    const payload = {
      title: input.title,
      category: input.category,
      categoryKey: input.category.toLowerCase().replace(/\s+/g, '-'),
      categoryColor: 'emerald',
      program: input.program,
      description: input.description,
      unitsCount: input.unitsCount,
      materialsCount: input.unitsCount * 4,
      status: input.status,
      thumbnail: '/image/hero_oke.webp',
    };

    try {
      const res = await adminApi.createCourse(payload);
      if (res?.success) {
        const listRes = await adminApi.getCourses();
        if (listRes?.success && Array.isArray(listRes.data)) {
          setCourses(listRes.data);
        }
        setIsCreateModalOpen(false);
        setActiveTab('courses');
        showToast(`Course "${input.title}" created successfully.`);
        return { ok: true };
      }
      const detailMsg =
        Array.isArray(res?.errors) && res.errors.length > 0
          ? res.errors.map((e: any) => e.message).join(', ')
          : res?.message || 'Failed to create course';
      showToast(detailMsg, 'error');
      return { ok: false, error: detailMsg };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network error creating course';
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  const editCourse = async (
    id: string,
    input: EditCourseInput
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await adminApi.updateCourse(id, {
        title: input.title,
        category: input.category,
        categoryKey: input.category.toLowerCase().replace(/\s+/g, '-'),
        program: input.program,
        description: input.description,
        unitsCount: input.unitsCount,
        status: input.status,
      });
      if (res?.success) {
        setCourses((prev) =>
          prev.map((c) => (c.id === id ? { ...c, ...(res.data || input) } : c))
        );
        setEditTarget(null);
        showToast(`Course "${input.title}" updated successfully.`);
        return { ok: true };
      }
      const msg = res?.message || 'Failed to update course';
      showToast(msg, 'error');
      return { ok: false, error: msg };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update course';
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  const updateCourseStatus = async (id: string, status: AdminCourseItem['status']) => {
    const prevCourses = courses;
    setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
    try {
      const res = await adminApi.updateCourseStatus(id, status);
      if (!res?.success) {
        setCourses(prevCourses);
        showToast(res?.message || 'Failed to update course status.', 'error');
        return;
      }
      showToast(`Course status updated to ${status}.`);
    } catch {
      setCourses(prevCourses);
      showToast('Failed to update course status.', 'error');
    }
  };

  const deleteCourse = async (id: string): Promise<boolean> => {
    const prevCourses = courses;
    setCourses((prev) => prev.filter((c) => c.id !== id));
    try {
      const res = await adminApi.deleteCourse(id);
      if (!res?.success) {
        setCourses(prevCourses);
        showToast(res?.message || 'Failed to delete course.', 'error');
        return false;
      }
      showToast('Course permanently deleted.');
      return true;
    } catch {
      setCourses(prevCourses);
      showToast('Failed to delete course.', 'error');
      return false;
    }
  };

  const addUpload = async (input: NewUploadInput) => {
    try {
      if (input.rawFile) {
        await uploadBinaryFile(input.rawFile, 'materials');
      }
      const newUpload: RecentUploadItem = {
        id: `up-${Date.now()}`,
        fileName: input.fileName,
        size: input.size || '2.0 MB',
        timeAgo: 'Just now',
        fileType: input.fileType,
      };
      setRecentUploads((prev) => [newUpload, ...prev]);
      setIsUploadModalOpen(false);
      showToast(`Uploaded "${input.fileName}" successfully.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to upload material.', 'error');
    }
  };

  return {
    isSuperadmin,
    loading,
    activeTab,
    setActiveTab,
    stats,
    courses: filteredCourses,
    statusCounts,
    categories,
    recentUploads,
    learningUnits,
    materials,
    questions,
    templates,
    statusFilter,
    setStatusFilter,
    programFilter,
    setProgramFilter,
    programOptions,
    courseCategoryOptions,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    toggleCategoryFilter,
    isCreateModalOpen,
    setIsCreateModalOpen,
    editTarget,
    setEditTarget,
    deleteTarget,
    setDeleteTarget,
    isUploadModalOpen,
    setIsUploadModalOpen,
    toast,
    addCourse,
    editCourse,
    updateCourseStatus,
    deleteCourse,
    addUpload,
  };
}
