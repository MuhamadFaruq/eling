import React from 'react';
import { Building2, CheckCircle2, Megaphone, Send } from 'lucide-react';
import { useAnnouncements } from '../controllers/useAnnouncements';
import { AnnouncementsHero } from './components/announcements/AnnouncementsHero';
import { AnnouncementsStats } from './components/announcements/AnnouncementsStats';
import { AnnouncementsTabs } from './components/announcements/AnnouncementsTabs';
import { AnnouncementsTable } from './components/announcements/AnnouncementsTable';
import { AnnouncementsRightSidebar } from './components/announcements/AnnouncementsRightSidebar';
import {
  AnnouncementDetailModal,
  AnnouncementFormModal,
  AnnouncementTemplatesModal,
  DeleteAnnouncementConfirmModal,
} from './components/announcements/AnnouncementsModals';

interface AnnouncementsViewProps {
  portalRole?: 'admin' | 'superadmin' | 'teacher';
}

export const AnnouncementsView: React.FC<AnnouncementsViewProps> = ({
  portalRole = 'admin',
}) => {
  const {
    isTeacher,
    isReadOnly,
    canCreateBroadcast,
    canBulkManage,
    teacherSection,
    setTeacherSection,
    teacherUnreadCount,
    teacherCampusCount,
    teacherMyBroadcastsCount,
    teacherAssignedClasses,
    isLoading,
    isSubmitting,
    activeTab,
    setActiveTab,
    tabCounts,
    stats,
    announcements,
    campusOptions,
    programOptions,
    classOptions,
    selectedInstitutionId,
    setSelectedInstitutionId,
    writeInstitutionId,
    templates,
    searchQuery,
    setSearchQuery,
    audienceFilter,
    setAudienceFilter,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    dateRangeFilter,
    setDateRangeFilter,
    hasActiveFilters,
    clearAllFilters,
    calendarMonth,
    changeCalendarMonth,
    jumpCalendarToday,
    selectedDateIso,
    toggleSelectDate,
    announcementDateCounts,
    selectedIds,
    setSelectedIds,
    toggleSelectAll,
    toggleSelectRow,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    isFormModalOpen,
    setIsFormModalOpen,
    formDefaultStatus,
    editingItem,
    templateDraft,
    isTemplateModalOpen,
    setIsTemplateModalOpen,
    previewItem,
    setPreviewItem,
    pendingDelete,
    setPendingDelete,
    toastMessage,
    openCreateModal,
    openEditModal,
    openFromTemplate,
    openPreviewModal,
    copyForWhatsApp,
    saveAnnouncementForm,
    togglePin,
    updateStatus,
    requestDeleteSingle,
    requestDeleteBulk,
    confirmDelete,
    runBulkStatusAction,
  } = useAnnouncements(portalRole);

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] relative">
      {/* Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[90] flex items-center gap-2 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Left/Center Column (9 cols) */}
        <div className="xl:col-span-9 space-y-4 min-w-0">
          {/* 1. Hero Banner */}
          <AnnouncementsHero readOnly={isReadOnly} portalRole={portalRole} />

          {/* Superadmin Multi-Campus Scope Filter */}
          {portalRole === 'superadmin' && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white rounded-2xl border border-slate-100 px-4 py-2.5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Campus Scope</span>
                <span className="text-[11px] font-medium text-slate-400">
                  {selectedInstitutionId === 'all'
                    ? `Viewing announcements across all campuses (${campusOptions.length || 1})`
                    : 'Filtered to selected campus'}
                </span>
              </div>
              <select
                aria-label="Filter announcements by campus"
                value={
                  selectedInstitutionId === 'all'
                    ? 'all'
                    : String(selectedInstitutionId)
                }
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedInstitutionId(val === 'all' ? 'all' : Number(val));
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
              >
                <option value="all">All Campuses</option>
                {campusOptions.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 2. Top 4 Stat Cards */}
          <AnnouncementsStats stats={stats} isLoading={isLoading} />

          {/* 3. Navigation Sub-Tabs */}
          {isTeacher ? (
            <div className="border-b border-slate-200/80 flex items-center gap-5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setTeacherSection('campus')}
                className={`flex items-center gap-2 pb-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  teacherSection === 'campus'
                    ? 'border-[#1E7E44] text-[#1E7E44]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>Campus Notices</span>
                <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-extrabold leading-none">
                  {teacherCampusCount}
                </span>
                {teacherUnreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none">
                    {teacherUnreadCount} unread
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setTeacherSection('my-broadcasts')}
                className={`flex items-center gap-2 pb-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  teacherSection === 'my-broadcasts'
                    ? 'border-[#1E7E44] text-[#1E7E44]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>My Class Broadcasts</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                    teacherSection === 'my-broadcasts'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {teacherMyBroadcastsCount}
                </span>
              </button>
            </div>
          ) : (
            !isReadOnly && (
              <AnnouncementsTabs
                activeTab={activeTab}
                onChange={setActiveTab}
                counts={tabCounts}
              />
            )
          )}

          {/* 4. Announcements Table */}
          <AnnouncementsTable
            announcements={announcements}
            isLoading={isLoading}
            isSubmitting={isSubmitting}
            readOnly={isReadOnly}
            canCreate={canCreateBroadcast}
            createLabel={
              isTeacher ? 'Broadcast to My Class' : 'Create Announcement'
            }
            canBulkManage={canBulkManage}
            showCampusBadge={
              portalRole === 'superadmin' &&
              selectedInstitutionId === 'all' &&
              campusOptions.length > 1
            }
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={clearAllFilters}
            onOpenCreate={() => openCreateModal('Published')}
            onPreview={openPreviewModal}
            onCopyWhatsApp={copyForWhatsApp}
            onEdit={openEditModal}
            onTogglePin={togglePin}
            selectedIds={selectedIds}
            onToggleSelectAll={toggleSelectAll}
            onToggleSelectRow={toggleSelectRow}
            onClearSelection={() => setSelectedIds([])}
            onBulkStatus={runBulkStatusAction}
            onBulkDelete={requestDeleteBulk}
            onStatusChange={updateStatus}
            onDelete={requestDeleteSingle}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            perPage={perPage}
            onPerPageChange={setPerPage}
          />
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <AnnouncementsRightSidebar
            readOnly={!canCreateBroadcast}
            calendarMonth={calendarMonth}
            onChangeCalendarMonth={changeCalendarMonth}
            onJumpCalendarToday={jumpCalendarToday}
            selectedDateIso={selectedDateIso}
            onToggleSelectDate={toggleSelectDate}
            announcementDateCounts={announcementDateCounts}
            audienceFilter={audienceFilter}
            onAudienceFilterChange={setAudienceFilter}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            dateRangeFilter={dateRangeFilter}
            onDateRangeFilterChange={setDateRangeFilter}
            hasActiveFilters={hasActiveFilters}
            onClearAllFilters={clearAllFilters}
            onOpenTemplates={() => setIsTemplateModalOpen(true)}
            onOpenSchedule={() => openCreateModal('Scheduled')}
          />
        </div>
      </div>

      {/* Detail / Full Notice Preview Modal (All Roles + Copy for WhatsApp) */}
      <AnnouncementDetailModal
        item={previewItem}
        readOnly={isReadOnly}
        onClose={() => setPreviewItem(null)}
        onEdit={!isReadOnly ? openEditModal : undefined}
        onCopyWhatsApp={copyForWhatsApp}
      />

      {/* Create / Edit / Template / Delete Modals (Admin, Superadmin & Teacher with assigned classes) */}
      {canCreateBroadcast && (
        <>
          <AnnouncementFormModal
            isOpen={isFormModalOpen}
            isSubmitting={isSubmitting}
            defaultStatus={formDefaultStatus}
            editingItem={editingItem}
            templateDraft={templateDraft}
            portalRole={portalRole}
            campusOptions={campusOptions}
            programOptions={programOptions}
            classOptions={classOptions}
            teacherAssignedClasses={teacherAssignedClasses}
            defaultInstitutionId={writeInstitutionId}
            onClose={() => setIsFormModalOpen(false)}
            onSubmit={saveAnnouncementForm}
          />

          <AnnouncementTemplatesModal
            isOpen={isTemplateModalOpen}
            onClose={() => setIsTemplateModalOpen(false)}
            templates={templates}
            onUseTemplate={openFromTemplate}
          />

          <DeleteAnnouncementConfirmModal
            target={pendingDelete}
            isSubmitting={isSubmitting}
            onCancel={() => setPendingDelete(null)}
            onConfirm={confirmDelete}
          />
        </>
      )}
    </div>
  );
};
