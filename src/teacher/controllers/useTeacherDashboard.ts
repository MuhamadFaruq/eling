import { useState, useEffect } from 'react';
import {
  TeacherKpi,
  TeachingScheduleItem,
  StudentSubmissionItem,
  initialTeacherKpis,
  initialTeachingSchedule,
  initialPendingSubmissions,
} from '../models/teacherModel';
import { teacherApi } from '../services/teacherApi';

export function useTeacherDashboard() {
  const [kpis, setKpis] = useState<TeacherKpi[]>(initialTeacherKpis);
  const [schedules, setSchedules] = useState<TeachingScheduleItem[]>(initialTeachingSchedule);
  const [submissions, setSubmissions] = useState<StudentSubmissionItem[]>(initialPendingSubmissions);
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
      .getDashboard()
      .then((res) => {
        if (!active || !res.success || !res.data) return;
        if (Array.isArray(res.data.kpis) && res.data.kpis.length > 0) setKpis(res.data.kpis);
        if (Array.isArray(res.data.schedules) && res.data.schedules.length > 0) setSchedules(res.data.schedules);
        if (Array.isArray(res.data.submissions)) setSubmissions(res.data.submissions);
      })
      .catch(() => {
        // Fallback silently to seeded local defaults when backend is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const handleStartSession = (schedule: TeachingScheduleItem) => {
    showToast(`Membuka ruang live mengajar: ${schedule.className}`);
    if (schedule.meetingLink) {
      window.open(schedule.meetingLink, '_blank', 'noopener,noreferrer');
    }
  };

  const handleQuickGrade = async (subId: string, score: number, notes?: string) => {
    try {
      const res = await teacherApi.gradeSubmission(subId, { score, notes, status: 'Graded' });
      const updated = res.data;
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === subId ? (updated || { ...s, status: 'Graded', currentScore: score, notes }) : s
        )
      );
      showToast('Nilai berhasil disimpan ke database dan dikirim ke mahasiswa.');
    } catch {
      setSubmissions((prev) =>
        prev.map((s) => (s.id === subId ? { ...s, status: 'Graded', currentScore: score, notes } : s))
      );
      showToast('Nilai diperbarui secara lokal.');
    }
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
