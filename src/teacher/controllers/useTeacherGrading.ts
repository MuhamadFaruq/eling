import { useState, useMemo } from 'react';
import { StudentSubmissionItem, initialPendingSubmissions } from '../models/teacherModel';

export function useTeacherGrading() {
  const [submissions, setSubmissions] = useState<StudentSubmissionItem[]>(initialPendingSubmissions);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Graded'>('All');
  const [classFilter, setClassFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState<StudentSubmissionItem | null>(null);
  const [gradeInput, setGradeInput] = useState<number>(85);
  const [feedbackInput, setFeedbackInput] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const classes = useMemo(() => {
    const list = Array.from(new Set(submissions.map((s) => s.classCode)));
    return ['All', ...list];
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((s) => {
      const matchStatus = statusFilter === 'All' || s.status === statusFilter;
      const matchClass = classFilter === 'All' || s.classCode === classFilter;
      const matchSearch =
        s.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.taskTitle.toLowerCase().includes(searchQuery.toLowerCase());
      return matchStatus && matchClass && matchSearch;
    });
  }, [submissions, statusFilter, classFilter, searchQuery]);

  const handleOpenGradeModal = (sub: StudentSubmissionItem) => {
    setSelectedSubmission(sub);
    setGradeInput(sub.currentScore || 85);
    setFeedbackInput(sub.notes || '');
  };

  const handleSubmitGrade = () => {
    if (!selectedSubmission) return;
    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === selectedSubmission.id
          ? {
              ...s,
              status: 'Graded',
              currentScore: gradeInput,
              notes: feedbackInput,
            }
          : s
      )
    );
    showToast(`Nilai ${gradeInput} berhasil diberikan ke ${selectedSubmission.studentName}.`);
    setSelectedSubmission(null);
  };

  return {
    submissions: filteredSubmissions,
    pendingCount: submissions.filter((s) => s.status === 'Pending').length,
    gradedCount: submissions.filter((s) => s.status === 'Graded').length,
    statusFilter,
    setStatusFilter,
    classFilter,
    setClassFilter,
    classes,
    searchQuery,
    setSearchQuery,
    selectedSubmission,
    setSelectedSubmission,
    handleOpenGradeModal,
    handleSubmitGrade,
    gradeInput,
    setGradeInput,
    feedbackInput,
    setFeedbackInput,
    toastMessage,
  };
}
