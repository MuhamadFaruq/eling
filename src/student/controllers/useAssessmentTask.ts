import { useState } from 'react';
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
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  // Eling Chat
  const [chatInput, setChatInput] = useState<string>('');
  const [chatReplies, setChatReplies] = useState<string[]>([]);

  const handleSelectQuizOption = (key: string) => {
    setQuiz((prev) => ({
      ...prev,
      selectedOptionKey: key,
    }));
  };

  const handleNextQuiz = () => {
    if (quiz.currentQuestion < quiz.totalQuestions) {
      setQuiz((prev) => ({
        ...prev,
        currentQuestion: prev.currentQuestion + 1,
        progressPercent: Math.min(100, Math.round(((prev.currentQuestion + 1) / prev.totalQuestions) * 100)),
      }));
    }
  };

  const handlePrevQuiz = () => {
    if (quiz.currentQuestion > 1) {
      setQuiz((prev) => ({
        ...prev,
        currentQuestion: prev.currentQuestion - 1,
        progressPercent: Math.max(0, Math.round(((prev.currentQuestion - 1) / prev.totalQuestions) * 100)),
      }));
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
    isSubmitted,
    setIsSubmitted,
    chatInput,
    setChatInput,
    chatReplies,
    handleSendChat,
  };
}
