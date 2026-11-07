import { useState } from 'react';
import {
  defaultEnrolledProgram,
  defaultLearningPathSteps,
  EnrolledProgram,
  LearningPathStep,
} from '../models/learningProgramModel';

export type ProgramTabKey =
  | 'overview'
  | 'learning-path'
  | 'modules'
  | 'assessments'
  | 'live-sessions'
  | 'resources';

export function useLearningProgram() {
  const [activeTab, setActiveTab] = useState<ProgramTabKey>('learning-path');
  const [enrolledProgram] = useState<EnrolledProgram>(defaultEnrolledProgram);
  const [steps, setSteps] = useState<LearningPathStep[]>(defaultLearningPathSteps);

  const handleStepAction = (stepId: number) => {
    setSteps((prev) =>
      prev.map((s) => {
        if (s.id === stepId && s.status === 'Not Started') {
          return {
            ...s,
            status: 'In Progress',
            progress: 10,
            actionText: 'Continue →',
            actionPrimary: true,
          };
        }
        return s;
      })
    );
  };

  return {
    activeTab,
    setActiveTab,
    enrolledProgram,
    steps,
    handleStepAction,
  };
}
