import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useAssessmentTask } from '../../controllers/useAssessmentTask';
import { AssessmentHero } from './AssessmentHero';
import { AssessmentTabs } from './AssessmentTabs';
import { AssessmentAlert } from './AssessmentAlert';
import { FormFocusedTasksView } from './FormFocusedTasksView';
import { IndividualAssignmentView } from './IndividualAssignmentView';
import { GroupAssignmentView } from './GroupAssignmentView';
import { AchievementTestView } from './AchievementTestView';
import { AssessmentRightSidebar } from './AssessmentRightSidebar';
import { InteractiveExamRunner } from './InteractiveExamRunner';
import {
  ASSESSMENT_CATEGORIES,
  AssessmentCategoryCards,
  AssessmentUnitItem,
  AssessmentUnitsGrid,
} from './AssessmentCategoryHub';
import { AssessmentTab } from '../../models/assessmentTaskModel';

interface AssessmentTaskViewProps {
  currentSubTab?: AssessmentTab;
  onSubTabChange?: (tab: AssessmentTab) => void;
}

export const AssessmentTaskView: React.FC<AssessmentTaskViewProps> = ({
  currentSubTab = 'form-focused',
  onSubTabChange,
}) => {
  const {
    activeTab,
    setActiveTab,
    tasks,
    deadlines,
    unitFilter,
    setUnitFilter,
    statusFilter,
    setStatusFilter,
    groupMembers,
    assignmentTab,
    setAssignmentTab,
    submissionMethod,
    setSubmissionMethod,
    directAnswer,
    setDirectAnswer,
    submissionNotes,
    setSubmissionNotes,
    selectedFile,
    setSelectedFile,
    setSelectedRawFile,
    isSubmitted,
    setIsSubmitted,
    submitError,
    setSubmitError,
    assignmentSubmission,
    handleSubmitAssignment,
    chatInput,
    setChatInput,
    chatReplies,
    handleSendChat,
  } = useAssessmentTask(currentSubTab);

  const [viewMode, setViewMode] = useState<'categories' | 'units' | 'workspace'>('categories');
  const [selectedUnit, setSelectedUnit] = useState<AssessmentUnitItem | null>(null);

  useEffect(() => {
    if (currentSubTab && currentSubTab !== activeTab) {
      setActiveTab(currentSubTab);
      setViewMode('units');
      setSelectedUnit(null);
    }
  }, [currentSubTab, activeTab, setActiveTab]);

  const handleTabChange = (tab: AssessmentTab) => {
    setActiveTab(tab);
    setViewMode('units');
    setSelectedUnit(null);
    onSubTabChange?.(tab);
  };

  const activeCategoryMeta =
    ASSESSMENT_CATEGORIES.find((c) => c.key === activeTab) || ASSESSMENT_CATEGORIES[0]!;

  return (
    <div className="space-y-4 pb-12">
      {submitError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          <span>{submitError}</span>
          <button
            type="button"
            onClick={() => setSubmitError(null)}
            className="text-rose-500 hover:text-rose-700 font-bold"
          >
            Tutup
          </button>
        </div>
      )}
      {/* Level 1: 5 Assessment Category Cards (default landing — does NOT open tasks immediately) */}
      {viewMode === 'categories' && (
        <>
          <AssessmentHero />
          <AssessmentAlert />
          <AssessmentCategoryCards onSelectCategory={handleTabChange} />
        </>
      )}

      {/* Level 2: Units List for Selected Category */}
      {viewMode === 'units' && (
        <>
          <AssessmentTabs activeTab={activeTab} onSelect={handleTabChange} />
          <AssessmentUnitsGrid
            category={activeCategoryMeta}
            onBackToCategories={() => {
              setViewMode('categories');
              setSelectedUnit(null);
            }}
            onSelectUnit={(unit) => {
              setSelectedUnit(unit);
              setViewMode('workspace');
            }}
          />
        </>
      )}

      {/* Level 3: Active Unit Task / Quiz / Assignment Workspace */}
      {viewMode === 'workspace' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-100 px-4 py-3 shadow-xs">
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setViewMode('categories');
                  setSelectedUnit(null);
                }}
                className="font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Assessment Tasks
              </button>
              <span className="text-slate-300">/</span>
              <button
                type="button"
                onClick={() => {
                  setViewMode('units');
                  setSelectedUnit(null);
                }}
                className="font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                {activeCategoryMeta.title}
              </button>
              {selectedUnit && (
                <>
                  <span className="text-slate-300">/</span>
                  <span className={`font-extrabold ${activeCategoryMeta.accentText}`}>
                    {selectedUnit.unitTitle}
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setViewMode('units');
                setSelectedUnit(null);
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Unit List</span>
            </button>
          </div>

          {/* 1. Form-focused Task Workspace */}
          {activeTab === 'form-focused' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8">
                <FormFocusedTasksView
                  tasks={tasks}
                  unitFilter={unitFilter}
                  setUnitFilter={setUnitFilter}
                  statusFilter={statusFilter}
                  setStatusFilter={setStatusFilter}
                  onOpenTask={() => handleTabChange('quiz')}
                />
              </div>
              <div className="xl:col-span-4">
                <AssessmentRightSidebar
                  deadlines={deadlines}
                  tasks={tasks}
                  chatInput={chatInput}
                  setChatInput={setChatInput}
                  chatReplies={chatReplies}
                  handleSendChat={handleSendChat}
                />
              </div>
            </div>
          )}

          {/* 2. Quiz Workspace (Server-backed Interactive Exam Engine) */}
          {activeTab === 'quiz' && <InteractiveExamRunner showEmptyState />}

          {/* 3. Individual Assignment Workspace */}
          {activeTab === 'individual' && (
            <IndividualAssignmentView
              assignmentTab={assignmentTab}
              setAssignmentTab={setAssignmentTab}
              selectedFile={selectedFile}
              setSelectedFile={setSelectedFile}
              onSelectRawFile={setSelectedRawFile}
              isSubmitted={isSubmitted}
              setIsSubmitted={setIsSubmitted}
              assignmentSubmission={assignmentSubmission}
              onSubmitAssignment={handleSubmitAssignment}
              directAnswer={directAnswer}
              setDirectAnswer={setDirectAnswer}
              submissionMethod={submissionMethod}
              setSubmissionMethod={setSubmissionMethod}
              submissionNotes={submissionNotes}
              setSubmissionNotes={setSubmissionNotes}
            />
          )}

          {/* 4. Group Assignment Workspace */}
          {activeTab === 'group' && (
            <GroupAssignmentView
              members={groupMembers}
              onSubmitAssignment={handleSubmitAssignment}
            />
          )}

          {/* 5. Achievement Test Workspace */}
          {activeTab === 'achievement' && (
            <div className="space-y-5">
              <InteractiveExamRunner showEmptyState />
              <AchievementTestView
                onStart={() => {
                  setActiveTab('quiz');
                  setViewMode('workspace');
                }}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
};
