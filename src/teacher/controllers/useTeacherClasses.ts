import { useState, useMemo, useEffect } from 'react';
import { TeacherClassItem, initialTeacherClasses } from '../models/teacherModel';
import { teacherApi } from '../services/teacherApi';

export function useTeacherClasses() {
  const [classes, setClasses] = useState<TeacherClassItem[]>(initialTeacherClasses);
  const [searchQuery, setSearchQuery] = useState('');
  const [programFilter, setProgramFilter] = useState('All');
  const [selectedClass, setSelectedClass] = useState<TeacherClassItem | null>(null);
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
      .getClasses()
      .then((res) => {
        if (active && res.success && Array.isArray(res.data) && res.data.length > 0) {
          setClasses(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const programs = useMemo(() => {
    const list = Array.from(new Set(classes.map((c) => c.program)));
    return ['All', ...list];
  }, [classes]);

  const filteredClasses = useMemo(() => {
    return classes.filter((c) => {
      const matchSearch =
        c.className.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.classCode.toLowerCase().includes(searchQuery.toLowerCase());
      const matchProgram = programFilter === 'All' || c.program === programFilter;
      return matchSearch && matchProgram;
    });
  }, [classes, searchQuery, programFilter]);

  const handleUpdateProgress = async (classId: string, newProgress: number) => {
    try {
      const res = await teacherApi.updateClassProgress(classId, newProgress);
      const updated = res.data;
      setClasses((prev) =>
        prev.map((c) => (c.id === classId ? updated || { ...c, syllabusProgress: newProgress } : c))
      );
      showToast('Progres kurikulum kelas berhasil disimpan ke database.');
    } catch {
      setClasses((prev) =>
        prev.map((c) => (c.id === classId ? { ...c, syllabusProgress: newProgress } : c))
      );
      showToast('Progres kurikulum kelas diperbarui secara lokal.');
    }
  };

  return {
    classes: filteredClasses,
    totalClassesCount: classes.length,
    programs,
    programFilter,
    setProgramFilter,
    searchQuery,
    setSearchQuery,
    selectedClass,
    setSelectedClass,
    toastMessage,
    showToast,
    handleUpdateProgress,
  };
}
