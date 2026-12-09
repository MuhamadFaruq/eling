import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useClassesScheduling } from '../controllers/useClassesScheduling';
import { ClassesHero } from './components/classes/ClassesHero';
import { ClassesStats } from './components/classes/ClassesStats';
import { ClassesTabs } from './components/classes/ClassesTabs';
import { ScheduleCalendarGrid } from './components/classes/ScheduleCalendarGrid';
import { ClassListTable } from './components/classes/ClassListTable';
import { ClassesRightSidebar } from './components/classes/ClassesRightSidebar';
import { AcademicOpsPanel } from './components/classes/AcademicOpsPanel';
import {
  RecurringClassesTabView,
  RoomPlatformTabView,
  TutorAssignmentTabView,
} from './components/classes/ClassesSubTabs';
import {
  AssignClassTutorModal,
  ClassDetailModal,
  ConfirmDeleteClassModal,
  CreateClassModal,
  CreateRecurringModal,
} from './components/classes/ClassesModals';

export const ClassesSchedulingView: React.FC<{
  canManageTeachers?: boolean;
}> = ({ canManageTeachers = false }) => {
  const {
    activeTab,
    setActiveTab,
    viewMode,
    setViewMode,
    stats,
    events,
    classList,
    allClassList,
    rooms,
    recurringRules,
    selectedDate,
    setSelectedDate,
    weekLabel,
    prevMonth,
    nextMonth,
    shiftDays,
    goToToday,
    programOptions,
    tutorOptions,
    startHourOptions,
    durationOptions,
    skillOptions,
    draftProgram,
    setDraftProgram,
    draftStatus,
    setDraftStatus,
    draftTutor,
    setDraftTutor,
    draftType,
    setDraftType,
    applyFilters,
    clearAllFilters,
    isCreateModalOpen,
    setIsCreateModalOpen,
    editingClass,
    setEditingClass,
    detailClass,
    setDetailClassId,
    deleteTargetClass,
    setDeleteTargetClass,
    isDeletingClass,
    prefillSlot,
    setPrefillSlot,
    learnersRoster,
    isAssignTutorModalOpen,
    setIsAssignTutorModalOpen,
    isRecurringModalOpen,
    setIsRecurringModalOpen,
    toast,
    showToast,
    addClass,
    updateClass,
    updateClassStatus,
    requestDeleteClass,
    confirmDeleteClass,
    assignTeacherToClass,
    toggleRecurringRule,
    addRecurringRule,
  } = useClassesScheduling();

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] relative">
      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-[95] flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg border ${
            toast.tone === 'error'
              ? 'bg-rose-950 text-rose-50 border-rose-800'
              : toast.tone === 'info'
                ? 'bg-slate-900 text-white border-slate-700'
                : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : toast.tone === 'info' ? (
            <Info className="w-4 h-4 text-blue-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Left/Center Column (9 cols) */}
        <div className="xl:col-span-9 space-y-4 min-w-0">
          {/* 1. Hero Banner with hero_laptop.jpg */}
          <ClassesHero />

          {/* 2. Top 4 Stat Cards */}
          <ClassesStats stats={stats} />

          {/* 3. Navigation Sub-Tabs */}
          <ClassesTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 4. Tab Content */}
          {activeTab === 'schedule-view' && (
            <div className="space-y-4">
              <ScheduleCalendarGrid
                events={events}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                weekLabel={weekLabel}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                onShiftDays={shiftDays}
                onGoToToday={goToToday}
                onOpenCreateClass={() => {
                  setEditingClass(null);
                  setPrefillSlot(null);
                  setIsCreateModalOpen(true);
                }}
                onSelectEvent={(ev) => {
                  if (ev.classId) setDetailClassId(ev.classId);
                }}
                onClickEmptySlot={(dateIso, startHour) => {
                  setEditingClass(null);
                  setPrefillSlot({ date: dateIso, startHour });
                  setIsCreateModalOpen(true);
                }}
              />

              <ClassListTable
                items={classList.slice(0, 5)}
                titleSuffix="(This Week)"
                showViewAll={true}
                onViewAll={() => setActiveTab('class-list')}
                onSelectClass={(cls) => setDetailClassId(cls.id)}
                onEditClass={(cls) => setEditingClass(cls)}
                onStatusChange={updateClassStatus}
                onDelete={requestDeleteClass}
              />
            </div>
          )}

          {activeTab === 'class-list' && (
            <ClassListTable
              items={classList}
              titleSuffix="(All Scheduled Sessions)"
              showViewAll={false}
              onSelectClass={(cls) => setDetailClassId(cls.id)}
              onEditClass={(cls) => setEditingClass(cls)}
              onStatusChange={updateClassStatus}
              onDelete={requestDeleteClass}
            />
          )}

          {activeTab === 'tutor-assignment' && (
            <TutorAssignmentTabView
              classes={allClassList}
              canManageTeachers={canManageTeachers}
              tutorOptions={tutorOptions}
              onAssignTeacher={assignTeacherToClass}
            />
          )}

          {activeTab === 'room-platform' && (
            <RoomPlatformTabView
              rooms={rooms}
              onScheduleInRoom={(roomName) => {
                setEditingClass(null);
                setPrefillSlot({ date: '', startHour: 10, room: roomName });
                setIsCreateModalOpen(true);
              }}
            />
          )}

          {activeTab === 'recurring-classes' && (
            <RecurringClassesTabView
              rules={recurringRules}
              onToggleRule={toggleRecurringRule}
              onAddRule={() => setIsRecurringModalOpen(true)}
            />
          )}

          {activeTab === 'calendar-sync' && <AcademicOpsPanel onNotify={showToast} />}
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <ClassesRightSidebar
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPrevMonth={prevMonth}
            onNextMonth={nextMonth}
            programOptions={programOptions}
            tutorOptions={tutorOptions}
            draftProgram={draftProgram}
            onDraftProgramChange={setDraftProgram}
            draftStatus={draftStatus}
            onDraftStatusChange={setDraftStatus}
            draftTutor={draftTutor}
            onDraftTutorChange={setDraftTutor}
            draftType={draftType}
            onDraftTypeChange={setDraftType}
            onApplyFilters={applyFilters}
            onClearAllFilters={clearAllFilters}
            onOpenScheduleClass={() => {
              setEditingClass(null);
              setPrefillSlot(null);
              setIsCreateModalOpen(true);
            }}
            onOpenAssignTutor={() => setIsAssignTutorModalOpen(true)}
            onOpenRecurringClass={() => setIsRecurringModalOpen(true)}
            canManageTeachers={canManageTeachers}
          />
        </div>
      </div>

      {/* Modals */}
      <CreateClassModal
        isOpen={isCreateModalOpen || Boolean(editingClass)}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingClass(null);
          setPrefillSlot(null);
        }}
        onCreate={addClass}
        onUpdate={updateClass}
        editingClass={editingClass}
        prefillSlot={prefillSlot}
        existingClasses={allClassList}
        learners={learnersRoster}
        rooms={rooms}
        programOptions={programOptions}
        tutorOptions={tutorOptions}
        startHourOptions={startHourOptions}
        durationOptions={durationOptions}
        skillOptions={skillOptions}
        canManageTeachers={canManageTeachers}
      />

      <ClassDetailModal
        classItem={detailClass}
        learners={learnersRoster}
        tutorOptions={tutorOptions}
        canManageTeachers={canManageTeachers}
        onClose={() => setDetailClassId(null)}
        onEdit={(cls) => setEditingClass(cls)}
        onStatusChange={updateClassStatus}
        onAssignTeacher={assignTeacherToClass}
      />

      <ConfirmDeleteClassModal
        classItem={deleteTargetClass}
        isDeleting={isDeletingClass}
        onClose={() => {
          if (!isDeletingClass) setDeleteTargetClass(null);
        }}
        onConfirm={confirmDeleteClass}
      />

      <AssignClassTutorModal
        isOpen={isAssignTutorModalOpen}
        onClose={() => setIsAssignTutorModalOpen(false)}
        classes={allClassList}
        tutorOptions={tutorOptions}
        onAssign={assignTeacherToClass}
      />

      <CreateRecurringModal
        isOpen={isRecurringModalOpen}
        onClose={() => setIsRecurringModalOpen(false)}
        programOptions={programOptions}
        tutorOptions={tutorOptions}
        canManageTeachers={canManageTeachers}
        onCreate={addRecurringRule}
      />
    </div>
  );
};

