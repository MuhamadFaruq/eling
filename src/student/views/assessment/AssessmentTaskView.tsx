import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react';
import { useAssessmentTask } from '../../controllers/useAssessmentTask';
import {
  StudentLearnSpaceUnit,
  learnspaceUnitApi,
} from '../../../lib/learnspaceUnitApi';
import { AssessmentHero } from './AssessmentHero';
import { AssessmentTabs } from './AssessmentTabs';
import { AssessmentAlert } from './AssessmentAlert';
import { IndividualAssignmentView } from './IndividualAssignmentView';
import { GroupAssignmentView } from './GroupAssignmentView';
import { AchievementTestView } from './AchievementTestView';
import { InteractiveExamRunner } from './InteractiveExamRunner';
import {
  ASSESSMENT_CATEGORIES,
  AssessmentCategoryCards,
  AssessmentUnitItem,
  AssessmentUnitsGrid,
} from './AssessmentCategoryHub';
import { AssessmentTab } from '../../models/assessmentTaskModel';

interface AssessmentTaskViewProps {
  currentSubTab?: AssessmentTab | null;
  onSubTabChange?: (tab: AssessmentTab | null) => void;
  onOpenLearnSpace?: () => void;
}

export const AssessmentTaskView: React.FC<AssessmentTaskViewProps> = ({
  currentSubTab = null,
  onSubTabChange,
  onOpenLearnSpace,
}) => {
  const {
    activeTab,
    setActiveTab,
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
  } = useAssessmentTask(currentSubTab || 'form-focused');

  const [viewMode, setViewMode] = useState<'categories' | 'units' | 'workspace'>('categories');
  const [selectedUnit, setSelectedUnit] = useState<AssessmentUnitItem | null>(null);
  const [lockedByLearnSpace, setLockedByLearnSpace] = useState<
    Record<number, { unitTitle: string; reason: string }>
  >({});

  useEffect(() => {
    let active = true;
    learnspaceUnitApi
      .getStudentUnits()
      .then((res) => {
        if (!active || !res?.success || !Array.isArray(res.data)) return;
        const nextLocks: Record<number, { unitTitle: string; reason: string }> = {};
        for (const u of res.data as StudentLearnSpaceUnit[]) {
          if (u.locks?.assessmentLocked) {
            nextLocks[Number(u.unitNumber)] = {
              unitTitle: u.unitTitle,
              reason:
                u.locks.assessmentLockReason ||
                'Selesaikan tahapan Watch & Explore, Gamified Comprehension, dan SmartBook di LearnSpace terlebih dahulu.',
            };
          }
        }
        setLockedByLearnSpace(nextLocks);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!currentSubTab) {
      setViewMode('categories');
      setSelectedUnit(null);
    } else {
      setActiveTab(currentSubTab);
      setViewMode('units');
      setSelectedUnit(null);
    }
  }, [currentSubTab, setActiveTab]);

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
      {Object.keys(lockedByLearnSpace).length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-extrabold text-amber-950">
                Alur Belajar Berurutan Aktif (LearnSpace → Assessment Tasks)
              </p>
              <p className="text-xs text-amber-800 leading-relaxed">
                {Object.entries(lockedByLearnSpace)
                  .map(
                    ([num, info]) =>
                      `Unit ${num} (${info.unitTitle}): ${info.reason}`
                  )
                  .join(' · ')}
              </p>
            </div>
          </div>
          {onOpenLearnSpace && (
            <button
              type="button"
              onClick={onOpenLearnSpace}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111C4E] hover:bg-slate-800 text-white text-xs font-extrabold shrink-0 cursor-pointer self-start sm:self-center"
            >
              <span>Buka LearnSpace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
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
            lockedByLearnSpace={lockedByLearnSpace}
            onOpenLearnSpace={onOpenLearnSpace}
            onBackToCategories={() => {
              setViewMode('categories');
              setSelectedUnit(null);
              onSubTabChange?.(null);
            }}
            onSelectUnit={(unit) => {
              const lockInfo =
                unit.status !== 'completed' ? lockedByLearnSpace[unit.unitNumber] : undefined;
              if (lockInfo) {
                setSubmitError(`Unit ${unit.unitNumber} masih terkunci: ${lockInfo.reason}`);
                return;
              }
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
                  onSubTabChange?.(null);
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

          {/* 1. Form-focused Task Workspace (Direct to questions: Fill in the Blank, Matching, Short Answer) */}
          {activeTab === 'form-focused' && <InteractiveExamRunner showEmptyState />}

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
            <AchievementTestView
              onStart={() => {
                setActiveTab('quiz');
                setViewMode('workspace');
              }}
            />
          )}
        </>
      )}
    </div>
  );
};
