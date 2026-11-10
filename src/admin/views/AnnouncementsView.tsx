import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAnnouncements } from '../controllers/useAnnouncements';
import { AnnouncementsHero } from './components/announcements/AnnouncementsHero';
import { AnnouncementsStats } from './components/announcements/AnnouncementsStats';
import { AnnouncementsTabs } from './components/announcements/AnnouncementsTabs';
import { AnnouncementsTable } from './components/announcements/AnnouncementsTable';
import { AnnouncementsRightSidebar } from './components/announcements/AnnouncementsRightSidebar';
import {
  AnnouncementTemplatesModal,
  CreateAnnouncementModal,
  ManageCategoriesModal,
} from './components/announcements/AnnouncementsModals';

export const AnnouncementsView: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    stats,
    announcements,
    templates,
    searchQuery,
    setSearchQuery,
    draftAudience,
    setDraftAudience,
    draftCategory,
    setDraftCategory,
    draftStatus,
    setDraftStatus,
    draftDateRange,
    setDraftDateRange,
    applyFilters,
    clearAllFilters,
    selectedDay,
    setSelectedDay,
    selectedIds,
    toggleSelectAll,
    toggleSelectRow,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    isCreateModalOpen,
    setIsCreateModalOpen,
    isTemplateModalOpen,
    setIsTemplateModalOpen,
    isScheduleModalOpen,
    setIsScheduleModalOpen,
    isCategoryModalOpen,
    setIsCategoryModalOpen,
    toastMessage,
    addAnnouncement,
    updateStatus,
    deleteAnnouncement,
  } = useAnnouncements();

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] relative">
      {/* Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Left/Center Column (9 cols) */}
        <div className="xl:col-span-9 space-y-4 min-w-0">
          {/* 1. Hero Banner with hero_laptop.jpg */}
          <AnnouncementsHero />

          {/* 2. Top 4 Stat Cards */}
          <AnnouncementsStats stats={stats} />

          {/* 3. Navigation Sub-Tabs */}
          <AnnouncementsTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 4. Announcements Table */}
          <AnnouncementsTable
            announcements={announcements}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onResetFilters={clearAllFilters}
            onOpenCreate={() => setIsCreateModalOpen(true)}
            selectedIds={selectedIds}
            onToggleSelectAll={toggleSelectAll}
            onToggleSelectRow={toggleSelectRow}
            onStatusChange={updateStatus}
            onDelete={deleteAnnouncement}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            perPage={perPage}
            onPerPageChange={setPerPage}
          />
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <AnnouncementsRightSidebar
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            draftAudience={draftAudience}
            onDraftAudienceChange={setDraftAudience}
            draftCategory={draftCategory}
            onDraftCategoryChange={setDraftCategory}
            draftStatus={draftStatus}
            onDraftStatusChange={setDraftStatus}
            draftDateRange={draftDateRange}
            onDraftDateRangeChange={setDraftDateRange}
            onApplyFilters={applyFilters}
            onClearAllFilters={clearAllFilters}
            onOpenCreate={() => setIsCreateModalOpen(true)}
            onOpenTemplates={() => setIsTemplateModalOpen(true)}
            onOpenSchedule={() => setIsScheduleModalOpen(true)}
            onOpenCategories={() => setIsCategoryModalOpen(true)}
          />
        </div>
      </div>

      {/* Modals */}
      <CreateAnnouncementModal
        isOpen={isCreateModalOpen}
        defaultStatus="Published"
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={addAnnouncement}
      />

      <CreateAnnouncementModal
        isOpen={isScheduleModalOpen}
        defaultStatus="Scheduled"
        onClose={() => setIsScheduleModalOpen(false)}
        onCreate={addAnnouncement}
      />

      <AnnouncementTemplatesModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        templates={templates}
        onUseTemplate={(tpl) =>
          addAnnouncement({
            title: tpl.title,
            preview: tpl.preview,
            audience: tpl.audience,
            category: tpl.category,
            publishDate: 'Mar 17, 2025',
            publishTime: '09:00',
            status: 'Published',
          })
        }
      />

      <ManageCategoriesModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
      />
    </div>
  );
};

