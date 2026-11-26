import { useState, useMemo } from 'react';
import { TeacherClassItem, initialTeacherClasses } from '../models/teacherModel';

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

  const handleUpdateProgress = (classId: string, newProgress: number) => {
    setClasses((prev) =>
      prev.map((c) => (c.id === classId ? { ...c, syllabusProgress: newProgress } : c))
    );
    showToast('Progres kurikulum kelas berhasil diperbarui.');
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
