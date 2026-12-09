import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useTutors } from '../controllers/useTutors';
import { adminApi } from '../services/adminApi';
import { TutorsHero } from './components/tutors/TutorsHero';
import { TutorsStats } from './components/tutors/TutorsStats';
import { TutorsTabs } from './components/tutors/TutorsTabs';
import { TutorsTable } from './components/tutors/TutorsTable';
import { TutorsRightSidebar } from './components/tutors/TutorsRightSidebar';
import {
  FeedbackEvaluationTabView,
  TeachingScheduleTabView,
  TutorDevelopmentTabView,
  TutorPerformanceTabView,
} from './components/tutors/TutorsSubTabs';
import {
  AddTutorModal,
  AssignTutorClassModal,
  ConfirmDeleteTutorModal,
  EditTutorModal,
  ManageAvailabilityModal,
  ResetTutorPasswordModal,
  SendAnnouncementModal,
} from './components/tutors/TutorsModals';

export const TutorsView: React.FC = () => {
  const {
    isSuperadmin,
    loading,
    activeTab,
    setActiveTab,
    stats,
    tutors,
    allTutors,
    campusOptions,
    availableClasses,
    summarySegments,
    schedule,
    feedbacks,
    developmentCourses,
    statusTab,
    setStatusTab,
    selectedInstitution,
    setSelectedInstitution,
    institutionOptions,
    statusCounts,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    appliedProgram,
    handleTableProgramChange,
    programOptions,
    expertiseOptions,
    draftProgram,
    setDraftProgram,
    draftExpertise,
    setDraftExpertise,
    draftStatus,
    setDraftStatus,
    draftRating,
    setDraftRating,
    applySidebarFilters,
    clearAllFilters,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    isAddModalOpen,
    setIsAddModalOpen,
    editTarget,
    setEditTarget,
    resetPasswordTarget,
    setResetPasswordTarget,
    deleteTarget,
    setDeleteTarget,
    isAnnouncementModalOpen,
    setIsAnnouncementModalOpen,
    isAssignClassModalOpen,
    setIsAssignClassModalOpen,
    assignPreselectedTutorId,
    openAssignClassForTutor,
    isAvailabilityModalOpen,
    setIsAvailabilityModalOpen,
    toast,
    showToast,
    addTutor,
    editTutor,
    saveTutorAvailability,
    resetTutorPassword,
    updateTutorStatus,
    deleteTutor,
    assignTutorToClass,
  } = useTutors();

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] relative">
      {/* Feedback Toast (z-[95] above modals) */}
      {toast && (
        <div
          role={toast.tone === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-5 right-5 z-[95] flex items-center gap-2 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xl ${
            toast.tone === 'error' ? 'bg-rose-600' : 'bg-slate-900'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-100 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Left/Center Column (9 cols) */}
        <div className="xl:col-span-9 space-y-4 min-w-0">
          {/* 1. Hero Banner */}
          <TutorsHero />

          {/* 2. Top 4 Stat Cards */}
          <TutorsStats stats={stats} />

          {/* 3. Navigation Sub-Tabs */}
          <TutorsTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 4. Sub-Tab Content */}
          {activeTab === 'tutor-list' && (
            <TutorsTable
              tutors={tutors}
              loading={loading}
              statusTab={statusTab}
              onStatusTabChange={setStatusTab}
              statusCounts={statusCounts}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              programOptions={programOptions}
              appliedProgram={appliedProgram}
              onProgramChange={handleTableProgramChange}
              institutionOptions={institutionOptions}
              selectedInstitution={selectedInstitution}
              onInstitutionChange={setSelectedInstitution}
              sortBy={sortBy}
              onSortChange={setSortBy}
              onResetFilters={clearAllFilters}
              onOpenAddTutor={() => setIsAddModalOpen(true)}
              onEdit={(t) => setEditTarget(t)}
              onResetPassword={(t) => setResetPasswordTarget(t)}
              onAssignClass={(t) => openAssignClassForTutor(t.id)}
              onStatusChange={(id, status) => void updateTutorStatus(id, status)}
              onRequestDelete={(t) => setDeleteTarget(t)}
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              perPage={perPage}
              onPerPageChange={setPerPage}
            />
          )}

          {activeTab === 'teaching-schedule' && (
            <TeachingScheduleTabView schedule={schedule} />
          )}

          {activeTab === 'performance' && (
            <TutorPerformanceTabView tutors={allTutors} />
          )}

          {activeTab === 'feedback-evaluation' && (
            <FeedbackEvaluationTabView feedbacks={feedbacks} />
          )}

          {activeTab === 'tutor-development' && (
            <TutorDevelopmentTabView courses={developmentCourses} />
          )}
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <TutorsRightSidebar
            programOptions={programOptions}
            expertiseOptions={expertiseOptions}
            draftProgram={draftProgram}
            onDraftProgramChange={setDraftProgram}
            draftExpertise={draftExpertise}
            onDraftExpertiseChange={setDraftExpertise}
            draftStatus={draftStatus}
            onDraftStatusChange={setDraftStatus}
            draftRating={draftRating}
            onDraftRatingChange={setDraftRating}
            onApplyFilters={applySidebarFilters}
            onClearAllFilters={clearAllFilters}
            summarySegments={summarySegments}
            onOpenAddTutor={() => setIsAddModalOpen(true)}
            onOpenSendAnnouncement={() => setIsAnnouncementModalOpen(true)}
            onOpenAssignClass={() => openAssignClassForTutor()}
            onOpenAvailability={() => setIsAvailabilityModalOpen(true)}
            onViewReport={() => setActiveTab('performance')}
          />
        </div>
      </div>

      {/* Modals */}
      <AddTutorModal
        isOpen={isAddModalOpen}
        isSuperadmin={isSuperadmin}
        campusOptions={campusOptions}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={addTutor}
        programOptions={programOptions}
      />

      <EditTutorModal
        tutor={editTarget}
        onClose={() => setEditTarget(null)}
        onSave={editTutor}
      />

      <ResetTutorPasswordModal
        target={resetPasswordTarget}
        onClose={() => setResetPasswordTarget(null)}
        onReset={resetTutorPassword}
      />

      <ConfirmDeleteTutorModal
        tutor={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteTutor}
      />

      <SendAnnouncementModal
        isOpen={isAnnouncementModalOpen}
        isSuperadmin={isSuperadmin}
        campusOptions={campusOptions}
        onClose={() => setIsAnnouncementModalOpen(false)}
        onSend={async (title, message, targetInstitutionId) => {
          try {
            const res = await adminApi.createAnnouncement(
              {
                title,
                content: message || title,
                audience: 'All Tutors',
                type: 'General',
                status: 'Published',
                publishDate: new Date().toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                }),
              },
              targetInstitutionId
            );
            setIsAnnouncementModalOpen(false);
            if (res?.success) {
              showToast(`Announcement "${title}" published for All Tutors.`);
            } else {
              showToast(res?.message || 'The announcement was not saved.', 'error');
            }
          } catch {
            showToast('The announcement was not saved.', 'error');
          }
        }}
      />

      <AssignTutorClassModal
        isOpen={isAssignClassModalOpen}
        preselectedTutorId={assignPreselectedTutorId}
        onClose={() => setIsAssignClassModalOpen(false)}
        tutors={allTutors}
        classes={availableClasses}
        onAssign={assignTutorToClass}
      />

      <ManageAvailabilityModal
        isOpen={isAvailabilityModalOpen}
        onClose={() => setIsAvailabilityModalOpen(false)}
        tutors={allTutors}
        onSaveAvailability={saveTutorAvailability}
      />
    </div>
  );
};
