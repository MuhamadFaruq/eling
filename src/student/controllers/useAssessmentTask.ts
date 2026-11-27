import { useState, useEffect } from 'react';
import {
  AssessmentTab,
  FormFocusedTaskItem,
  defaultFormFocusedTasks,
  defaultDeadlines,
  defaultQuizData,
  defaultGroupMembers,
  QuizQuestionData,
  DeadlineItem,
  GroupMember,
} from '../models/assessmentTaskModel';
import { studentApi } from '../services/studentApi';
import { uploadBinaryFile } from '../../lib/apiClient';

export interface SavedSubmissionRecord {
  id: string;
  taskTitle: string;
  taskType: string;
  classCode: string;
  status: 'Pending' | 'Graded' | 'Needs Revision';
  currentScore?: number;
  maxScore: number;
  notes?: string;
  fileAttachment?: string;
  fileId?: string;
  gradedBy?: string;
  submittedAt: string;
}

const QUIZ_KEY = 'unit3-vocab';

export function useAssessmentTask(initialTab: AssessmentTab = 'form-focused') {
  const [activeTab, setActiveTab] = useState<AssessmentTab>(initialTab);
  const [tasks] = useState<FormFocusedTaskItem[]>(defaultFormFocusedTasks);
  const [deadlines] = useState<DeadlineItem[]>(defaultDeadlines);
  const [unitFilter, setUnitFilter] = useState<string>('Unit 3: Campus Life');
  const [statusFilter, setStatusFilter] = useState<string>('All Status');
  const [quiz, setQuiz] = useState<QuizQuestionData>(defaultQuizData);
  const [groupMembers] = useState<GroupMember[]>(defaultGroupMembers);

  // Assignment interactive states
  const [assignmentTab, setAssignmentTab] = useState<'instructions' | 'rubric' | 'submission' | 'feedback'>('instructions');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [selectedRawFile, setSelectedRawFile] = useState<File | null>(null);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [assignmentSubmission, setAssignmentSubmission] = useState<SavedSubmissionRecord | null>(null);

  // Eling Chat
  const [chatInput, setChatInput] = useState<string>('');
  const [chatReplies, setChatReplies] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    studentApi
      .getSubmissions()
      .then((res) => {
        if (!active || !res.success || !Array.isArray(res.data)) return;
        const matched = res.data.find((s: SavedSubmissionRecord) =>
          s.taskTitle.toLowerCase().includes('campus observation report')
        );
        if (matched) {
          setIsSubmitted(true);
          setSelectedFile(matched.fileAttachment || 'Campus_Observation_Report_Unit3.pdf');
          setAssignmentSubmission(matched);
        }
      })
      .catch(() => {});

    studentApi
      .getQuizProgress(QUIZ_KEY)
      .then((res) => {
        if (!active || !res.success || !res.data) return;
        const saved = res.data;
        setQuiz((prev) => ({
          ...prev,
          currentQuestion: saved.currentQuestion || prev.currentQuestion,
          selectedOptionKey: saved.selectedOption ?? prev.selectedOptionKey,
          attemptsUsed: saved.attemptsUsed ?? prev.attemptsUsed,
          progressPercent: Math.min(
            100,
            Math.round(((saved.currentQuestion || prev.currentQuestion) / prev.totalQuestions) * 100)
          ),
        }));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handleSelectQuizOption = (key: string) => {
    const computedScore = key === 'B' ? 90 : 75;
    setQuiz((prev) => {
      studentApi
        .saveQuizProgress(QUIZ_KEY, {
          selectedOption: key,
          currentQuestion: prev.currentQuestion,
          score: computedScore,
          attemptsUsed: prev.attemptsUsed,
        })
        .catch(() => {});
      return {
        ...prev,
        selectedOptionKey: key,
      };
    });
  };

  const handleNextQuiz = () => {
    if (quiz.currentQuestion < quiz.totalQuestions) {
      const nextQ = quiz.currentQuestion + 1;
      setQuiz((prev) => ({
        ...prev,
        currentQuestion: nextQ,
        progressPercent: Math.min(100, Math.round((nextQ / prev.totalQuestions) * 100)),
      }));
      studentApi
        .saveQuizProgress(QUIZ_KEY, {
          selectedOption: quiz.selectedOptionKey || null,
          currentQuestion: nextQ,
          attemptsUsed: quiz.attemptsUsed,
        })
        .catch(() => {});
    }
  };

  const handlePrevQuiz = () => {
    if (quiz.currentQuestion > 1) {
      const prevQ = quiz.currentQuestion - 1;
      setQuiz((prev) => ({
        ...prev,
        currentQuestion: prevQ,
        progressPercent: Math.max(0, Math.round((prevQ / prev.totalQuestions) * 100)),
      }));
      studentApi
        .saveQuizProgress(QUIZ_KEY, {
          selectedOption: quiz.selectedOptionKey || null,
          currentQuestion: prevQ,
          attemptsUsed: quiz.attemptsUsed,
        })
        .catch(() => {});
    }
  };

  const handleSubmitAssignment = async () => {
    const fileName = selectedRawFile?.name || selectedFile || 'Alya_Campus_Observation_Report_Unit3.pdf';
    try {
      let fileId: string | undefined;
      if (selectedRawFile) {
        const uploaded = await uploadBinaryFile(selectedRawFile, 'submissions');
        fileId = uploaded.id;
      }
      const res = await studentApi.submitAssignment({
        taskTitle: 'Campus Observation Report',
        classCode: 'TOEFL-01',
        taskType: 'Individual Assignment',
        fileAttachment: fileName,
        notes: 'Submitted via Student Assessment Portal (Unit 3)',
        fileId,
      });
      if (res.data) {
        setAssignmentSubmission(res.data);
      }
      setIsSubmitted(true);
    } catch {
      setIsSubmitted(true);
    }
  };

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    const q = chatInput.trim();
    setChatInput('');
    setChatReplies((prev) => [
      ...prev,
      `Regarding "${q}": For Unit 3 assessments, focus on the distinction between past simple (specific completed campus events) and present perfect (ongoing campus experiences).`,
    ]);
  };

  return {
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
    selectedRawFile,
    setSelectedRawFile,
    isSubmitted,
    setIsSubmitted,
    assignmentSubmission,
    handleSubmitAssignment,
    chatInput,
    setChatInput,
    chatReplies,
    handleSendChat,
  };
}
