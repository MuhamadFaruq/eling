import { useState, useMemo, useEffect } from 'react';
import { StudentSubmissionItem, initialPendingSubmissions } from '../models/teacherModel';
import { teacherApi } from '../services/teacherApi';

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

  useEffect(() => {
    let active = true;
    teacherApi
      .getSubmissions()
      .then((res) => {
        if (active && res.success && Array.isArray(res.data)) {
          setSubmissions(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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

  const handleSubmitGrade = async () => {
    if (!selectedSubmission) return;
    const current = selectedSubmission;
    try {
      const res = await teacherApi.gradeSubmission(current.id, {
        score: gradeInput,
        notes: feedbackInput,
        status: 'Graded',
      });
      const updated = res.data;
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === current.id
            ? updated || {
                ...s,
                status: 'Graded',
                currentScore: gradeInput,
                notes: feedbackInput,
              }
            : s
        )
      );
      showToast(`Nilai ${gradeInput} berhasil disimpan ke MySQL untuk ${current.studentName}.`);
      setSelectedSubmission(null);
    } catch {
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === current.id
            ? {
                ...s,
                status: 'Graded',
                currentScore: gradeInput,
                notes: feedbackInput,
              }
            : s
        )
      );
      showToast(`Nilai ${gradeInput} diperbarui secara lokal untuk ${current.studentName}.`);
      setSelectedSubmission(null);
    }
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
