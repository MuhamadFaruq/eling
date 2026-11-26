import { useState } from 'react';
import {
  TeacherKpi,
  TeachingScheduleItem,
  StudentSubmissionItem,
  initialTeacherKpis,
  initialTeachingSchedule,
  initialPendingSubmissions,
} from '../models/teacherModel';

export function useTeacherDashboard() {
  const [kpis] = useState<TeacherKpi[]>(initialTeacherKpis);
  const [schedules] = useState<TeachingScheduleItem[]>(initialTeachingSchedule);
  const [submissions, setSubmissions] = useState<StudentSubmissionItem[]>(initialPendingSubmissions);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleStartSession = (schedule: TeachingScheduleItem) => {
    showToast(`Membuka ruang live mengajar: ${schedule.className}`);
    if (schedule.meetingLink) {
      window.open(schedule.meetingLink, '_blank');
    }
  };

  const handleQuickGrade = (subId: string, score: number, notes?: string) => {
    setSubmissions((prev) =>
      prev.map((s) => (s.id === subId ? { ...s, status: 'Graded', currentScore: score, notes } : s))
    );
    showToast('Nilai berhasil disimpan dan dikirim ke mahasiswa.');
  };

  return {
    kpis,
    schedules,
    submissions,
    toastMessage,
    showToast,
    handleStartSession,
    handleQuickGrade,
  };
}
