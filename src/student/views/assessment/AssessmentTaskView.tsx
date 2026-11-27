import React, { useEffect } from 'react';
import { useAssessmentTask } from '../../controllers/useAssessmentTask';
import { AssessmentHero } from './AssessmentHero';
import { AssessmentTabs } from './AssessmentTabs';
import { AssessmentAlert } from './AssessmentAlert';
import { FormFocusedTasksView } from './FormFocusedTasksView';
import { QuizTaskView } from './QuizTaskView';
import { IndividualAssignmentView } from './IndividualAssignmentView';
import { GroupAssignmentView } from './GroupAssignmentView';
import { AchievementTestView } from './AchievementTestView';
import { AssessmentRightSidebar } from './AssessmentRightSidebar';
import { InteractiveExamRunner } from './InteractiveExamRunner';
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
    quiz,
    handleSelectQuizOption,
    handleNextQuiz,
    handlePrevQuiz,
    groupMembers,
    assignmentTab,
    setAssignmentTab,
    selectedFile,
    setSelectedFile,
    setSelectedRawFile,
    isSubmitted,
    setIsSubmitted,
    assignmentSubmission,
    handleSubmitAssignment,
    chatInput,
    setChatInput,
    chatReplies,
    handleSendChat,
  } = useAssessmentTask(currentSubTab);

  useEffect(() => {
    if (currentSubTab && currentSubTab !== activeTab) {
      setActiveTab(currentSubTab);
    }
  }, [currentSubTab, activeTab, setActiveTab]);

  const handleTabChange = (tab: AssessmentTab) => {
    setActiveTab(tab);
    onSubTabChange?.(tab);
  };

  return (
    <div className="space-y-4 pb-12">
      {/* Top Banner - visible on Form-focused / main overview */}
      {activeTab === 'form-focused' && <AssessmentHero />}

      {/* Assessment Tabs Switcher Bar */}
      <AssessmentTabs activeTab={activeTab} onSelect={handleTabChange} />

      {/* Fase 3 PRD: Interactive Exam Runner (Test Sections, 5 Types, 6 Skills, Auto-Save Draft) */}
      <InteractiveExamRunner />

      {/* 1. Form-focused Task Tab */}
      {activeTab === 'form-focused' && (
        <div className="space-y-4">
          <AssessmentAlert />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left 8 cols: Form-focused Tasks List */}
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

            {/* Right 4 cols: Deadlines, Donut Progress, Summary, AI Assistant */}
            <div className="xl:col-span-4">
              <AssessmentRightSidebar
                deadlines={deadlines}
                chatInput={chatInput}
                setChatInput={setChatInput}
                chatReplies={chatReplies}
                handleSendChat={handleSendChat}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. Quiz Tab */}
      {activeTab === 'quiz' && (
        <QuizTaskView
          quiz={quiz}
          onSelectOption={handleSelectQuizOption}
          onNext={handleNextQuiz}
          onPrev={handlePrevQuiz}
        />
      )}

      {/* 3. Individual Assignment Tab */}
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
        />
      )}

      {/* 4. Group Assignment Tab */}
      {activeTab === 'group' && (
        <GroupAssignmentView members={groupMembers} />
      )}

      {/* 5. Achievement Test Tab */}
      {activeTab === 'achievement' && (
        <AchievementTestView />
      )}
    </div>
  );
};
