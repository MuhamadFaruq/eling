import { useMemo, useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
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
  initialAdminCourses,
  initialContentCategories,
  initialContentTemplates,
  initialCourseStats,
  initialLearningUnits,
  initialMaterialsLibrary,
  initialQuestionBank,
  initialRecentUploads,
} from '../models/courseContentModel';

export interface NewCourseInput {
  title: string;
  program: string;
  category: string;
  description: string;
  unitsCount: number;
  status: 'Published' | 'Draft';
}

export interface NewUploadInput {
  fileName: string;
  size: string;
  fileType: 'video' | 'pdf' | 'excel';
}

export function useCourseContent() {
  const [activeTab, setActiveTab] = useState<CourseContentTab>('courses');
  const [stats] = useState<CourseStatItem[]>(initialCourseStats);
  const [courses, setCourses] = useState<AdminCourseItem[]>(initialAdminCourses);
  const [categories] = useState<ContentCategoryItem[]>(initialContentCategories);
  const [recentUploads, setRecentUploads] = useState<RecentUploadItem[]>(initialRecentUploads);
  const [learningUnits] = useState<LearningUnitItem[]>(initialLearningUnits);
  const [materials] = useState<MaterialLibraryItem[]>(initialMaterialsLibrary);
  const [questions] = useState<QuestionBankItem[]>(initialQuestionBank);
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
    adminApi.getCourses()
      .then((res) => {
        if (res?.success && res.data && res.data.length > 0) {
          const mapped: AdminCourseItem[] = res.data.map((c: any, idx: number) => ({
            id: c.id || `crs-${idx}`,
            title: c.title,
            program: c.program,
            category: c.category || 'General English',
            status: c.status || 'Published',
            unitsCount: c.unitsCount || 6,
            progressPercent: c.progressPercent || 75,
            thumbnail: c.thumbnail || '/image/toefl-campus.png',
            updatedAt: c.updatedAt || 'Recent',
            enrolledCount: c.enrolledCount || 24,
            description: c.description || '',
          }));
          setCourses(mapped);
        }
      })
      .catch(() => {
        // Offline fallback
      });
  }, []);

  const programOptions = useMemo(() => {
    const unique = Array.from(new Set(courses.map((c) => c.program)));
    return ['All Programs', ...unique];
  }, [courses]);

  const statusCounts = useMemo(() => {
    const published = courses.filter((c) => c.status === 'Published').length;
    const draft = courses.filter((c) => c.status === 'Draft').length;
    const archived = courses.filter((c) => c.status === 'Archived').length;
    return {
      All: courses.length,
      Published: published,
      Draft: draft,
      Archived: archived,
    };
  }, [courses]);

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

  const addCourse = (input: NewCourseInput) => {
    const newCourse: AdminCourseItem = {
      id: `c-${Date.now()}`,
      title: input.title,
      category: input.category,
      categoryKey: input.category,
      categoryColor: 'emerald',
      program: input.program,
      description: input.description,
      unitsCount: input.unitsCount,
      materialsCount: input.unitsCount * 4,
      progress: input.status === 'Published' ? 100 : 15,
      status: input.status,
      thumbnail: '/image/hero_oke.jpg',
      updatedOrder: 0,
    };
    setCourses((prev) => [newCourse, ...prev]);
    setIsCreateModalOpen(false);
    setActiveTab('courses');
  };

  const updateCourseStatus = (id: string, status: AdminCourseItem['status']) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c))
    );
  };

  const deleteCourse = (id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id));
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

