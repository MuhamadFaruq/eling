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
  directAnswer?: string;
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
  const [unitFilter, setUnitFilter] = useState<string>('All Units');
  const [statusFilter, setStatusFilter] = useState<string>('All Status');
  const [quiz, setQuiz] = useState<QuizQuestionData>(defaultQuizData);
  const [groupMembers] = useState<GroupMember[]>(defaultGroupMembers);

  // Assignment interactive states
  const [assignmentTab, setAssignmentTab] = useState<'instructions' | 'rubric' | 'submission' | 'feedback'>('instructions');
  const [submissionMethod, setSubmissionMethod] = useState<'direct' | 'upload' | 'both'>('direct');
  const [directAnswer, setDirectAnswer] = useState<string>('');
  const [submissionNotes, setSubmissionNotes] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [selectedRawFile, setSelectedRawFile] = useState<File | null>(null);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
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
          if (matched.directAnswer) {
            setDirectAnswer(matched.directAnswer);
            setSubmissionMethod(matched.fileAttachment && matched.fileAttachment !== 'direct-answer.txt' ? 'both' : 'direct');
          } else if (matched.fileAttachment) {
            setSubmissionMethod('upload');
          }
          if (matched.notes) {
            setSubmissionNotes(matched.notes);
          }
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

  const handleSubmitAssignment = async (customPayload?: {
    directAnswer?: string;
    file?: File | null;
    fileName?: string;
    notes?: string;
    classCode?: string;
    taskTitle?: string;
    taskType?: 'Individual Assignment' | 'Group Assignment' | 'Writing Essay';
  }) => {
    const text = customPayload?.directAnswer !== undefined ? customPayload.directAnswer : directAnswer;
    const raw = customPayload?.file !== undefined ? customPayload.file : selectedRawFile;
    const note = customPayload?.notes !== undefined ? customPayload.notes : submissionNotes;
    let fileName = customPayload?.fileName || raw?.name || selectedFile;
    let fileId: string | undefined;

    setSubmitError(null);
    try {
      if (raw) {
        const uploaded = await uploadBinaryFile(raw, 'submissions');
        fileId = uploaded.id;
        fileName = raw.name;
      } else if (!fileName && text.trim()) {
        fileName = 'direct-answer.txt';
      }

      const res = await studentApi.submitAssignment({
        taskTitle: customPayload?.taskTitle || 'Campus Observation Report',
        classCode: customPayload?.classCode || 'TOEFL-01',
        taskType: customPayload?.taskType || 'Individual Assignment',
        fileAttachment: fileName || 'Campus_Observation_Report_Unit3.pdf',
        directAnswer: text.trim() || undefined,
        notes: note.trim() || 'Submitted via Student Assessment Portal (Unit 3)',
        fileId,
      });

      if (res?.data) {
        setAssignmentSubmission(res.data);
      }
      setIsSubmitted(true);
    } catch (err: any) {
      const msg = err?.message || 'Gagal mengirim tugas. Pastikan ukuran berkas maksimal 10 MB dan format didukung.';
      setSubmitError(msg);
    }
  };

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    const q = chatInput.trim();
    setChatInput('');
    studentApi
      .sendAiChat({
        message: q,
        contextModule: 'assessment',
        unitTitle: unitFilter || 'Assessment Tasks',
      })
      .then((res) => {
        if (res?.success && res.data?.aiReply) {
          setChatReplies((prev) => [...prev, res.data.aiReply]);
          return;
        }
        setChatReplies((prev) => [...prev, 'Eling could not answer just now. Try again in a moment.']);
      })
      .catch(() => {
        setChatReplies((prev) => [...prev, 'Eling could not answer just now. Try again in a moment.']);
      });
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
    submissionMethod,
    setSubmissionMethod,
    directAnswer,
    setDirectAnswer,
    submissionNotes,
    setSubmissionNotes,
    selectedFile,
    setSelectedFile,
    selectedRawFile,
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
  };
}
