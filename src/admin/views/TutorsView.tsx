import React from 'react';
import { CheckCircle2 } from 'lucide-react';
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
  ManageAvailabilityModal,
  SendAnnouncementModal,
} from './components/tutors/TutorsModals';

export const TutorsView: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    stats,
    tutors,
    allTutors,
    availableClasses,
    summarySegments,
    schedule,
    feedbacks,
    developmentCourses,
    statusTab,
    setStatusTab,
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
    isAnnouncementModalOpen,
    setIsAnnouncementModalOpen,
    isAssignClassModalOpen,
    setIsAssignClassModalOpen,
    isAvailabilityModalOpen,
    setIsAvailabilityModalOpen,
    toastMessage,
    showToast,
    addTutor,
    updateTutorStatus,
    deleteTutor,
    assignTutorToClass,
  } = useTutors();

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
          <TutorsHero />

          {/* 2. Top 4 Stat Cards */}
          <TutorsStats stats={stats} />

          {/* 3. Navigation Sub-Tabs */}
          <TutorsTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 4. Sub-Tab Content */}
          {activeTab === 'tutor-list' && (
            <TutorsTable
              tutors={tutors}
              statusTab={statusTab}
              onStatusTabChange={setStatusTab}
              statusCounts={statusCounts}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              programOptions={programOptions}
              appliedProgram={appliedProgram}
              onProgramChange={handleTableProgramChange}
              sortBy={sortBy}
              onSortChange={setSortBy}
              onResetFilters={clearAllFilters}
              onOpenAddTutor={() => setIsAddModalOpen(true)}
              onStatusChange={updateTutorStatus}
              onDelete={deleteTutor}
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
            onOpenAssignClass={() => setIsAssignClassModalOpen(true)}
            onOpenAvailability={() => setIsAvailabilityModalOpen(true)}
            onViewReport={() => setActiveTab('performance')}
          />
        </div>
      </div>

      {/* Modals */}
      <AddTutorModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={addTutor}
        programOptions={programOptions}
      />

      <SendAnnouncementModal
        isOpen={isAnnouncementModalOpen}
        onClose={() => setIsAnnouncementModalOpen(false)}
        onSend={(title, message) => {
          void adminApi
            .createAnnouncement({
              title,
              content: message || title,
              audience: 'Tutors',
              type: 'General',
              status: 'Published',
              publishDate: new Date().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              }),
            })
            .then((res) => {
              setIsAnnouncementModalOpen(false);
              showToast(
                res?.success
                  ? `Announcement "${title}" was saved for tutors.`
                  : res?.message || 'The announcement was not saved.'
              );
            })
            .catch(() => {
              showToast('The announcement was not saved.');
            });
        }}
      />

      <AssignTutorClassModal
        isOpen={isAssignClassModalOpen}
        onClose={() => setIsAssignClassModalOpen(false)}
        tutors={allTutors}
        classes={availableClasses}
        onAssign={assignTutorToClass}
      />

      <ManageAvailabilityModal
        isOpen={isAvailabilityModalOpen}
        onClose={() => setIsAvailabilityModalOpen(false)}
        tutors={allTutors}
      />
    </div>
  );
};

