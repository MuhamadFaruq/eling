import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/adminApi';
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
  initialContentCategories,
  initialContentTemplates,
} from '../models/courseContentModel';

export interface NewCourseInput {
  title: string;
  program: string;
  category: string;
  description: string;
  unitsCount: number;
  status: 'Pending Approval' | 'Draft';
}

export interface NewUploadInput {
  fileName: string;
  size: string;
  fileType: 'video' | 'pdf' | 'excel';
  rawFile?: File | null;
}

export function useCourseContent() {
  const [activeTab, setActiveTab] = useState<CourseContentTab>('courses');
  const [courses, setCourses] = useState<AdminCourseItem[]>([]);
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    'SHINE Program',
    'GLORY Program',
    'TRIUMPH Program',
    'EXCLUSIVE Program',
  ]);
  const [courseCategoryOptions, setCourseCategoryOptions] = useState<string[]>(
    DEFAULT_CATALOG_CATEGORIES.courseCategories.map((c) => c.label)
  );
  const [categories] = useState<ContentCategoryItem[]>(initialContentCategories);
  const [recentUploads, setRecentUploads] = useState<RecentUploadItem[]>([]);
  const [learningUnits] = useState<LearningUnitItem[]>([]);
  const [materials] = useState<MaterialLibraryItem[]>([]);
  const [questions] = useState<QuestionBankItem[]>([]);
  const [templates] = useState<ContentTemplateItem[]>(initialContentTemplates);

  // Filters & search
  const [statusFilter, setStatusFilter] = useState<CourseStatusFilter>('All');
  const [programFilter, setProgramFilter] = useState<string>('All Programs');
  const [sortBy, setSortBy] = useState<'latest' | 'title' | 'progress'>('latest');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    adminApi
      .getCourses()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setCourses(res.data);
        }
      })
      .catch((err) => {
        console.error('Failed to load courses:', err);
      });
    adminApi
      .getPrograms()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setAvailablePrograms(res.data.map((p: any) => p.name).filter(Boolean));
        }
      })
      .catch(() => { });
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
            setCourseCategoryOptions(res.data.courseCategories.map((c: any) => c.label).filter(Boolean));
          }
        })
        .catch(() => { });
    }
    return () => {
      active = false;
    };
  }, []);

  const programOptions = useMemo(() => {
    const unique = Array.from(new Set([...availablePrograms, ...courses.map((c) => c.program)]));
    return ['All Programs', ...unique];
  }, [availablePrograms, courses]);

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
        subtext: 'From live roster',
        isPositive: true,
        type: 'courses',
      },
      {
        id: 'st-units',
        label: 'Total Learning Units',
        value: String(units || learningUnits.length),
        subtext: 'Across courses',
        isPositive: true,
        type: 'units',
      },
      {
        id: 'st-multimedia',
        label: 'Multimedia Resources',
        value: String(materials.length + recentUploads.length),
        subtext: 'Uploaded materials',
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
  }, [courses, learningUnits.length, materials.length, recentUploads.length, availablePrograms.length]);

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
        const hay = `${course.title} ${course.category} ${course.program} ${course.description}`.toLowerCase();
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
        return { ok: true };
      }
      const detailMsg = Array.isArray(res?.errors) && res.errors.length > 0
        ? res.errors.map((e: any) => e.message).join(', ')
        : res?.message || 'Failed to create course';
      return { ok: false, error: detailMsg };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Network error creating course' };
    }
  };

  const updateCourseStatus = (id: string, status: AdminCourseItem['status']) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c))
    );
    adminApi
      .updateCourseStatus(id, status)
      .catch(() => { });
  };

  const deleteCourse = (id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id));
    adminApi
      .deleteCourse(id)
      .catch(() => { });
  };

  const addUpload = (input: NewUploadInput) => {
    const newUpload: RecentUploadItem = {
      id: `up-${Date.now()}`,
      fileName: input.fileName,
      size: input.size || '2.0 MB',
      timeAgo: 'Just now',
      fileType: input.fileType,
    };
    setRecentUploads((prev) => [newUpload, ...prev]);
    setIsUploadModalOpen(false);
    if (input.rawFile) {
      uploadBinaryFile(input.rawFile, 'materials').catch(() => { });
    }
  };

  return {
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
    isUploadModalOpen,
    setIsUploadModalOpen,
    addCourse,
    updateCourseStatus,
    deleteCourse,
    addUpload,
  };
}

