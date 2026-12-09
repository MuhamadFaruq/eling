import { useState, useMemo, useEffect } from 'react';
import { StudentSubmissionItem, TeacherRubricItem } from '../models/teacherModel';
import { teacherApi } from '../services/teacherApi';

export function useTeacherGrading() {
  const [submissions, setSubmissions] = useState<StudentSubmissionItem[]>([]);
  const [rubrics, setRubrics] = useState<TeacherRubricItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Graded'>('All');
  const [classFilter, setClassFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState<StudentSubmissionItem | null>(null);
  const [gradeInput, setGradeInput] = useState<number>(85);
  const [feedbackInput, setFeedbackInput] = useState('');
  const [selectedRubricId, setSelectedRubricId] = useState<string>('');
  const [rubricScores, setRubricScores] = useState<Record<string, number>>({});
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
    teacherApi
      .getRubrics()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setRubrics(res.data);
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

  const activeRubric = useMemo(
    () => rubrics.find((r) => r.id === selectedRubricId) || null,
    [rubrics, selectedRubricId]
  );

  const handleSelectRubric = (rubricId: string) => {
    setSelectedRubricId(rubricId);
    const matched = rubrics.find((r) => r.id === rubricId);
    if (!matched) {
      setRubricScores({});
      return;
    }
    const initScores: Record<string, number> = {};
    let total = 0;
    for (const c of matched.criteria) {
      const pts = Math.round(Number(c.maxPoints || 25) * 0.8);
      initScores[c.key] = pts;
      total += pts;
    }
    setRubricScores(initScores);
    setGradeInput(Math.min(100, total));
  };

  const handleCriterionScoreChange = (key: string, val: number) => {
    setRubricScores((prev) => {
      const next = { ...prev, [key]: val };
      const sum = Object.values(next).reduce((a, b) => a + Number(b || 0), 0);
      setGradeInput(Math.min(100, Math.max(0, Math.round(sum))));
      return next;
    });
  };

  const applyAiRubricSuggestion = (rubricId?: string, suggested?: Record<string, number>, suggestedScore?: number) => {
    if (rubricId && suggested && Object.keys(suggested).length > 0 && rubrics.some((r) => r.id === rubricId)) {
      setSelectedRubricId(rubricId);
      setRubricScores(suggested);
      if (typeof suggestedScore === 'number') {
        setGradeInput(Math.min(100, Math.max(0, Math.round(suggestedScore))));
      }
    }
  };

  const handleOpenGradeModal = (sub: StudentSubmissionItem) => {
    setSelectedSubmission(sub);
    setGradeInput(sub.currentScore || 85);
    setFeedbackInput(sub.notes || '');
    if (sub.rubricId && sub.rubricScores && rubrics.some((r) => r.id === String(sub.rubricId))) {
      setSelectedRubricId(String(sub.rubricId));
      setRubricScores(sub.rubricScores);
    } else {
      setSelectedRubricId('');
      setRubricScores({});
    }
  };

  const handleSubmitGrade = async () => {
    if (!selectedSubmission) return;
    const current = selectedSubmission;
    const useRubric = Boolean(activeRubric && Object.keys(rubricScores).length > 0);
    try {
      const res = await teacherApi.gradeSubmission(current.id, {
        score: gradeInput,
        notes: feedbackInput,
        status: 'Graded',
        rubricId: useRubric ? Number(activeRubric!.id) : null,
        rubricScores: useRubric ? rubricScores : null,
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
      showToast(`Score ${gradeInput} saved to MySQL for ${current.studentName}.`);
      setSelectedSubmission(null);
    } catch (err: any) {
      showToast(
        err?.message || `Failed to save score for ${current.studentName}. Please check your connection and try again.`
      );
    }
  };

  return {
    submissions: filteredSubmissions,
    rubrics,
    activeRubric,
    selectedRubricId,
    handleSelectRubric,
    rubricScores,
    handleCriterionScoreChange,
    applyAiRubricSuggestion,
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
