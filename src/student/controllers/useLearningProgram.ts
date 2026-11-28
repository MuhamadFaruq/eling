import { useState, useEffect } from 'react';
import {
  defaultEnrolledProgram,
  defaultLearningPathSteps,
  EnrolledProgram,
  LearningPathStep,
} from '../models/learningProgramModel';
import { studentApi } from '../services/studentApi';

export type ProgramTabKey =
  | 'overview'
  | 'learning-path'
  | 'modules'
  | 'assessments'
  | 'live-sessions'
  | 'attendance'
  | 'discussions'
  | 'resources';

export function useLearningProgram() {
  const [activeTab, setActiveTab] = useState<ProgramTabKey>('learning-path');
  const [enrolledProgram] = useState<EnrolledProgram>(defaultEnrolledProgram);
  const [steps, setSteps] = useState<LearningPathStep[]>(defaultLearningPathSteps);

  useEffect(() => {
    let active = true;
    studentApi
      .getLearningProgress()
      .then((res) => {
        if (!active || !res.success || !Array.isArray(res.data) || res.data.length === 0) return;
        const savedMap = new Map<number, { status: LearningPathStep['status']; progress: number }>();
        for (const row of res.data) {
          savedMap.set(Number(row.stepId), { status: row.status, progress: Number(row.progress) });
        }
        setSteps((prev) =>
          prev.map((s) => {
            const saved = savedMap.get(s.id);
            if (!saved) return s;
            return {
              ...s,
              status: saved.status,
              progress: saved.progress,
              actionText:
                saved.status === 'Completed'
                  ? 'View'
                  : saved.status === 'In Progress'
                  ? 'Continue →'
                  : 'Start',
              actionPrimary: saved.status === 'In Progress',
            };
          })
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleStepAction = async (stepId: number) => {
    let targetStatus: LearningPathStep['status'] | null = null;
    let targetProgress = 0;

    setSteps((prev) =>
      prev.map((s) => {
        if (s.id === stepId && s.status === 'Not Started') {
          targetStatus = 'In Progress';
          targetProgress = 25;
          return {
            ...s,
            status: 'In Progress',
            progress: 25,
            actionText: 'Continue →',
            actionPrimary: true,
          };
        }
        if (s.id === stepId && s.status === 'In Progress') {
          const nextProg = Math.min(100, s.progress + 25);
          targetStatus = nextProg >= 100 ? 'Completed' : 'In Progress';
          targetProgress = nextProg;
          return {
            ...s,
            status: targetStatus,
            progress: nextProg,
            actionText: targetStatus === 'Completed' ? 'View' : 'Continue →',
            actionPrimary: targetStatus === 'In Progress',
          };
        }
        return s;
      })
    );

    if (targetStatus) {
      studentApi
        .updateStepProgress(stepId, { status: targetStatus, progress: targetProgress })
        .catch(() => {});
    }
  };

  return {
    activeTab,
    setActiveTab,
    enrolledProgram,
    steps,
    handleStepAction,
  };
}
