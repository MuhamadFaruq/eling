import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, RotateCcw, Search, X } from 'lucide-react';
import { useCourseContent } from '../controllers/useCourseContent';
import { CourseStatusFilter } from '../models/courseContentModel';
import { CourseContentHero } from './components/course-content/CourseContentHero';
import { CourseContentStats } from './components/course-content/CourseContentStats';
import { CourseContentTabs } from './components/course-content/CourseContentTabs';
import { CourseCard } from './components/course-content/CourseCard';
import { CourseContentRightSidebar } from './components/course-content/CourseContentRightSidebar';
import {
  LearningUnitsTabView,
  MaterialsLibraryTabView,
  QuestionBankTabView,
  ContentTemplatesTabView,
} from './components/course-content/CourseContentSubTabs';
import {
  ConfirmDeleteCourseModal,
  CreateCourseModal,
  EditCourseModal,
  UploadMaterialModal,
} from './components/course-content/CourseContentModals';
import { LearnSpaceStudio } from '../../components/learnspace-editor/LearnSpaceStudio';

export const CourseContentView: React.FC = () => {
  const {
    isSuperadmin,
    loading,
    activeTab,
    setActiveTab,
    stats,
    courses,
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
  } = useCourseContent();

  const [selectedSyllabusCourse, setSelectedSyllabusCourse] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(null);
  const [showLearnSpaceStudio, setShowLearnSpaceStudio] = useState(false);
  const [studioInitialUnitId, setStudioInitialUnitId] = useState<string | undefined>(undefined);
  const activeToast = toast || (localNotice ? { message: localNotice, tone: 'info' as const } : null);

  const statusTabs: { key: CourseStatusFilter; label: string }[] = [
    { key: 'All', label: `All (${statusCounts.All})` },
    { key: 'Pending Approval', label: `Pending Approval (${statusCounts['Pending Approval']})` },
    { key: 'Published', label: `Published (${statusCounts.Published})` },
    { key: 'Draft', label: `Draft (${statusCounts.Draft})` },
    { key: 'Archived', label: `Archived (${statusCounts.Archived})` },
  ];

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] relative">
      {/* Feedback Toast */}
      {activeToast && (
        <div
          role={activeToast.tone === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-5 right-5 z-[95] flex items-center gap-2 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xl ${
            activeToast.tone === 'error' ? 'bg-rose-600' : 'bg-slate-900'
          }`}
        >
          {activeToast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-100 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{activeToast.message}</span>
        </div>
      )}

      {showLearnSpaceStudio ? (
        <LearnSpaceStudio
          canPublish={isSuperadmin}
          isSuperadmin={isSuperadmin}
          readOnly={!isSuperadmin}
          initialUnitId={studioInitialUnitId}
          onBack={() => {
            setShowLearnSpaceStudio(false);
            setStudioInitialUnitId(undefined);
          }}
        />
      ) : (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Left/Center Column (9 cols) */}
        <div className="xl:col-span-9 space-y-4 min-w-0">
          {/* 1. Hero Banner */}
          <CourseContentHero />

          <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200 p-3">
            <div className="text-xs">
              <p className="font-extrabold text-slate-800">
                {isSuperadmin ? 'Editor Unit LearnSpace (3 Mode Terpadu)' : 'Preview & Analitik LearnSpace'}
              </p>
              <p className="text-slate-500">
                {isSuperadmin
                  ? 'Susun Watch & Explore, Gamified Comprehension, dan SmartBook dengan Bank Kosakata bersama.'
                  : 'Pantau preview unit dan analitik penyelesaian mahasiswa. Pengeditan & publikasi unit dikelola oleh Superadmin.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLearnSpaceStudio(true)}
              className="px-3.5 py-2 rounded-xl bg-[#0da678] hover:bg-[#07805c] text-white text-xs font-extrabold cursor-pointer"
            >
              {isSuperadmin ? 'Buka Editor Unit LearnSpace →' : 'Lihat Preview & Analitik →'}
            </button>
          </div>

          {/* PRD RBAC Notice (shown to non-Superadmin campus admins) */}
          {!isSuperadmin && (
            <div className="px-4 py-2.5 rounded-xl bg-blue-50/80 border border-blue-200/70 text-[11.5px] text-blue-800 flex items-center justify-between gap-2">
              <span>
                <strong>Access Info:</strong> Core Program structures (SHINE, GLORY, TRIUMPH,
                EXCLUSIVE), Courses, Materials, and Assessments are managed by{' '}
                <strong>Superadmin</strong>. Admins can monitor the course catalog and assist with
                scheduling &amp; class operations.
              </span>
            </div>
          )}

          {/* 2. Top Stat Cards */}
          <CourseContentStats stats={stats} />

          {/* 3. Navigation Sub-Tabs */}
          <CourseContentTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 4. Tab Content */}
          {activeTab === 'courses' && (
            <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
              {/* Section Header + Search + Actions */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
                    All Courses
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Manage your courses, view content, and organize learning materials.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Search Input */}
                  <div className="relative flex-1 sm:flex-initial min-w-[210px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search courses, keywords, or tags…"
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-slate-700 placeholder:text-slate-400"
                    />
                  </div>

                  {/* Reset Filters Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('All');
                      setProgramFilter('All Programs');
                      setSearchQuery('');
                      if (selectedCategory) toggleCategoryFilter(selectedCategory);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
                    title="Reset all filters"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                    <span>Reset</span>
                  </button>

                  {/* Create Course CTA (Superadmin only per PRD RBAC) */}
                  {isSuperadmin && (
                    <button
                      type="button"
                      onClick={() => setIsCreateModalOpen(true)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Create Course</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Status Pills & Program / Sort Dropdowns */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {statusTabs.map((tab) => {
                    const isActive = statusFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setStatusFilter(tab.key)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                          isActive
                            ? 'bg-emerald-50 text-[#1E7E44] border border-emerald-300'
                            : 'bg-slate-50 text-slate-500 border border-slate-200/70 hover:text-slate-700'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}

                  {selectedCategory && (
                    <button
                      type="button"
                      onClick={() => toggleCategoryFilter(selectedCategory)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold cursor-pointer"
                    >
                      <span>Category: {selectedCategory}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Program Filter Select */}
                  <select
                    value={programFilter}
                    onChange={(e) => setProgramFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                  >
                    {programOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>

                  {/* Sort Select */}
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as 'latest' | 'title' | 'progress')
                    }
                    className="px-3 py-1.5 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                  >
                    <option value="latest">Sort: Latest Updated</option>
                    <option value="title">Sort: Title (A–Z)</option>
                    <option value="progress">Sort: Highest Progress</option>
                  </select>
                </div>
              </div>

              {/* 3x3 Courses Grid */}
              {loading && courses.length === 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="h-44 rounded-2xl bg-slate-100/70 animate-pulse border border-slate-100"
                    />
                  ))}
                </div>
              ) : courses.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                  {courses.map((course) => (
                    <CourseCard
                      key={course.id}
                      course={course}
                      canManage={isSuperadmin}
                      onEdit={(c) => setEditTarget(c)}
                      onOpenSyllabus={(c) => {
                        setSelectedSyllabusCourse(c.title);
                        setActiveTab('learning-units');
                      }}
                      onStatusChange={(id, status) => void updateCourseStatus(id, status)}
                      onRequestDelete={(c) => setDeleteTarget(c)}
                    />
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center border border-dashed border-slate-200 rounded-2xl">
                  <p className="text-xs font-bold text-slate-600">
                    No courses match your current filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('All');
                      setProgramFilter('All Programs');
                      setSearchQuery('');
                      if (selectedCategory) toggleCategoryFilter(selectedCategory);
                    }}
                    className="mt-2 text-xs font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                  >
                    Reset all filters
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'learning-units' && (
            <LearningUnitsTabView
              units={learningUnits}
              selectedCourseTitle={selectedSyllabusCourse}
              onClearCourseFilter={() => setSelectedSyllabusCourse(null)}
              onOpenUnitInStudio={
                isSuperadmin
                  ? (rawUnitId) => {
                      setStudioInitialUnitId(rawUnitId);
                      setShowLearnSpaceStudio(true);
                    }
                  : undefined
              }
            />
          )}

          {activeTab === 'materials-library' && (
            <MaterialsLibraryTabView
              materials={materials}
              onOpenUpload={() => setIsUploadModalOpen(true)}
            />
          )}

          {activeTab === 'question-bank' && (
            <QuestionBankTabView questions={questions} />
          )}

          {activeTab === 'content-templates' && (
            <ContentTemplatesTabView
              templates={templates}
              onUseTemplate={() => {
                if (isSuperadmin) setIsCreateModalOpen(true);
              }}
            />
          )}
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <CourseContentRightSidebar
            categories={categories}
            recentUploads={recentUploads}
            selectedCategory={selectedCategory}
            canManageCourses={isSuperadmin}
            onSelectCategory={toggleCategoryFilter}
            onOpenCreateCourse={() => {
              if (isSuperadmin) {
                setIsCreateModalOpen(true);
              } else {
                setLocalNotice(
                  'Pembuatan Course Master hanya tersedia untuk Superadmin. Admin Institusi dapat mengunggah materi atau menggunakan course yang sudah dipublikasikan.'
                );
                window.setTimeout(() => setLocalNotice(null), 4500);
              }
            }}
            onOpenUploadMaterial={() => setIsUploadModalOpen(true)}
            onSwitchTab={setActiveTab}
          />
        </div>
      </div>
      )}

      {/* Modals */}
      <CreateCourseModal
        isOpen={isCreateModalOpen}
        isSuperadmin={isSuperadmin}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={addCourse}
        programOptions={programOptions}
        categoryOptions={courseCategoryOptions}
      />

      <EditCourseModal
        course={editTarget}
        programOptions={programOptions}
        categoryOptions={courseCategoryOptions}
        onClose={() => setEditTarget(null)}
        onSave={editCourse}
      />

      <ConfirmDeleteCourseModal
        course={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteCourse}
      />

      <UploadMaterialModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUpload={addUpload}
      />
    </div>
  );
};
