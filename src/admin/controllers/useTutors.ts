import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/adminApi';
import {
  TeachingScheduleSlot,
  TutorDevelopmentCourse,
  TutorFeedbackRecord,
  TutorItem,
  TutorStatItem,
  TutorStatus,
  TutorSummarySegment,
  TutorsTab,
} from '../models/tutorsModel';

export interface NewTutorInput {
  name: string;
  email: string;
  expertisePrimary: string;
  expertiseSecondary: string;
  program: string;
  status: TutorStatus;
}

export type TutorStatusTab = 'All' | TutorStatus;

export function useTutors() {
  const [activeTab, setActiveTab] = useState<TutorsTab>('tutor-list');
  const [tutors, setTutors] = useState<TutorItem[]>([]);
  const [availableClasses, setAvailableClasses] = useState<
    {
      id: string;
      name: string;
      program: string;
      tutor: string;
      scheduleDay?: string;
      scheduleTime?: string;
      mode?: string;
      enrolled?: number;
      capacity?: number;
      status?: string;
    }[]
  >([]);
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    'General English (USH)',
    'TOEFL ITP Prep',
    'Academic English Readiness',
    'Digital English Village (DEV)',
  ]);
  const [feedbacks] = useState<TutorFeedbackRecord[]>([]);
  const [developmentCourses] = useState<TutorDevelopmentCourse[]>([]);

  // Table controls
  const [statusTab, setStatusTab] = useState<TutorStatusTab>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'rating' | 'classes'>('name');

  // Applied filters
  const [appliedProgram, setAppliedProgram] = useState('All Programs');
  const [appliedExpertise, setAppliedExpertise] = useState('All Expertise');
  const [appliedStatus, setAppliedStatus] = useState('All Status');
  const [appliedRating, setAppliedRating] = useState('All Ratings');

  // Draft filters (right sidebar)
  const [draftProgram, setDraftProgram] = useState('All Programs');
  const [draftExpertise, setDraftExpertise] = useState('All Expertise');
  const [draftStatus, setDraftStatus] = useState('All Status');
  const [draftRating, setDraftRating] = useState('All Ratings');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Modals & toast
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [isAssignClassModalOpen, setIsAssignClassModalOpen] = useState(false);
  const [isAvailabilityModalOpen, setIsAvailabilityModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const mapApiTutors = (rows: any[]): TutorItem[] =>
    rows.map((t: any) => {
      const cleanName = String(t.name || 'Tutor');
      const parts = cleanName.split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : cleanName.slice(0, 2).toUpperCase();
      const specs = String(t.specialization || 'General English')
        .split('&')
        .map((s) => s.trim())
        .filter(Boolean);
      return {
        id: String(t.id),
        name: cleanName,
        email: t.email || '',
        avatar: t.avatar,
        initials,
        initialsBg: 'bg-emerald-100 text-emerald-700',
        expertise: specs.map((label, idx) => ({
          label,
          color: idx === 0 ? 'purple' : 'blue',
        })),
        programs: [specs[0] || 'General English (USH)'],
        classesThisMonth: t.assignedClasses || 0,
        rating: Number(t.rating || 5.0),
        status: (t.status as TutorStatus) || 'Active',
        availability: 'Mon–Fri, 09:00–17:00',
        feedbackCount: t.activeLearners || 0,
      };
    });

  useEffect(() => {
    let active = true;
    adminApi
      .getTutors()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setTutors(mapApiTutors(res.data));
        }
      })
      .catch((err) => {
        console.error('Failed to load tutors:', err);
        if (active) {
          showToast('Failed to load tutors from server (ensure backend port 5001 is running).');
        }
      });

    adminApi
      .getClasses()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setAvailableClasses(
            res.data.map((c: any) => ({
              id: String(c.id),
              name: String(c.name || ''),
              program: String(c.program || ''),
              tutor: String(c.tutor || ''),
              scheduleDay: c.scheduleDay || c.schedule_day || '-',
              scheduleTime: c.scheduleTime || c.schedule_time || '-',
              mode: c.mode || 'Online',
              enrolled: Number(c.enrolled ?? 0),
              capacity: Number(c.capacity ?? 20),
              status: c.status || 'Scheduled',
            }))
          );
        }
      })
      .catch(() => {});
    adminApi
      .getPrograms()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setAvailablePrograms(res.data.map((p: any) => p.name).filter(Boolean));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const programOptions = useMemo(() => {
    const allProgs = tutors.flatMap((t) => t.programs);
    return ['All Programs', ...Array.from(new Set([...availablePrograms, ...allProgs]))];
  }, [tutors, availablePrograms]);

  const expertiseOptions = useMemo(() => {
    const allExp = tutors.flatMap((t) => t.expertise.map((e) => e.label));
    return ['All Expertise', ...Array.from(new Set(allExp))];
  }, [tutors]);

  const statusCounts = useMemo(() => {
    const active = tutors.filter((t) => t.status === 'Active').length;
    const onLeave = tutors.filter((t) => t.status === 'On Leave').length;
    const inactive = tutors.filter((t) => t.status === 'Inactive').length;
    return {
      All: tutors.length,
      Active: active,
      'On Leave': onLeave,
      Inactive: inactive,
    };
  }, [tutors]);

  const stats = useMemo<TutorStatItem[]>(() => {
    const active = tutors.filter((t) => t.status === 'Active').length;
    const classesThisMonth = tutors.reduce((sum, t) => sum + (t.classesThisMonth || 0), 0);
    const avgRating =
      tutors.length === 0
        ? 0
        : tutors.reduce((sum, t) => sum + (t.rating || 0), 0) / tutors.length;
    return [
      {
        id: 'ts-1',
        label: 'Total Tutors',
        value: String(tutors.length),
        change: 'From live roster',
        type: 'total',
      },
      {
        id: 'ts-2',
        label: 'Active Tutors',
        value: String(active),
        change: tutors.length
          ? `${Math.round((active / tutors.length) * 100)}% of total`
          : 'No data',
        type: 'active',
      },
      {
        id: 'ts-3',
        label: 'Classes This Month',
        value: String(classesThisMonth),
        change: 'Assigned classes total',
        type: 'classes',
      },
      {
        id: 'ts-4',
        label: 'Average Rating',
        value: tutors.length ? `${avgRating.toFixed(1)} / 5` : '—',
        change: 'Across all tutors',
        type: 'rating',
      },
    ];
  }, [tutors]);

  const summarySegments = useMemo<TutorSummarySegment[]>(() => {
    const total = Math.max(tutors.length, 1);
    const active = tutors.filter((t) => t.status === 'Active').length;
    const onLeave = tutors.filter((t) => t.status === 'On Leave').length;
    const inactive = tutors.filter((t) => t.status === 'Inactive').length;
    const pct = (n: number) => (tutors.length ? Math.round((n / total) * 100) : 0);
    return [
      {
        label: 'Active',
        count: active,
        percentage: pct(active),
        colorHex: '#10B981',
        dotClass: 'bg-emerald-500',
      },
      {
        label: 'On Leave',
        count: onLeave,
        percentage: pct(onLeave),
        colorHex: '#F59E0B',
        dotClass: 'bg-amber-500',
      },
      {
        label: 'Inactive',
        count: inactive,
        percentage: pct(inactive),
        colorHex: '#CBD5E1',
        dotClass: 'bg-slate-300',
      },
    ];
  }, [tutors]);

  const schedule = useMemo<TeachingScheduleSlot[]>(() => {
    return availableClasses
      .filter((c) => c.tutor)
      .slice(0, 20)
      .map((c, idx) => ({
        id: `sch-${c.id || idx}`,
        tutorName: c.tutor,
        classCode: c.name,
        program: c.program,
        day: String(c.scheduleDay || '—'),
        time: String(c.scheduleTime || '—'),
        room: String(c.mode || 'Online'),
      }));
  }, [availableClasses]);

  const filteredTutors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = tutors.filter((tutor) => {
      if (statusTab !== 'All' && tutor.status !== statusTab) return false;
      if (appliedStatus !== 'All Status' && tutor.status !== appliedStatus) {
        return false;
      }
      if (
        appliedProgram !== 'All Programs' &&
        !tutor.programs.includes(appliedProgram)
      ) {
        return false;
      }
      if (
        appliedExpertise !== 'All Expertise' &&
        !tutor.expertise.some((e) => e.label === appliedExpertise)
      ) {
        return false;
      }
      if (appliedRating === '4.8+' && tutor.rating < 4.8) return false;
      if (appliedRating === '4.5+' && tutor.rating < 4.5) return false;
      if (q) {
        const expStr = tutor.expertise.map((e) => e.label).join(' ');
        const progStr = tutor.programs.join(' ');
        const hay = `${tutor.name} ${tutor.email} ${expStr} ${progStr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'classes') return b.classesThisMonth - a.classesThisMonth;
      return a.name.localeCompare(b.name);
    });
  }, [
    tutors,
    statusTab,
    appliedStatus,
    appliedProgram,
    appliedExpertise,
    appliedRating,
    searchQuery,
    sortBy,
  ]);

  const applySidebarFilters = () => {
    setAppliedProgram(draftProgram);
    setAppliedExpertise(draftExpertise);
    setAppliedStatus(draftStatus);
    setAppliedRating(draftRating);
    setCurrentPage(1);
  };

  const clearAllFilters = () => {
    setStatusTab('All');
    setSearchQuery('');
    setDraftProgram('All Programs');
    setDraftExpertise('All Expertise');
    setDraftStatus('All Status');
    setDraftRating('All Ratings');
    setAppliedProgram('All Programs');
    setAppliedExpertise('All Expertise');
    setAppliedStatus('All Status');
    setAppliedRating('All Ratings');
    setCurrentPage(1);
  };

  const handleTableProgramChange = (program: string) => {
    setDraftProgram(program);
    setAppliedProgram(program);
  };

  const addTutor = async (input: NewTutorInput) => {
    const cleanName = input.name.trim();
    const specialization = [input.expertisePrimary, input.expertiseSecondary]
      .filter(Boolean)
      .join(' & ');

    try {
      const res = await adminApi.createTutor({
        name: cleanName,
        email: input.email.trim(),
        phone: '-',
        specialization: specialization || input.program,
        status: input.status,
      });
      if (res?.success) {
        const listRes = await adminApi.getTutors();
        if (listRes?.success && Array.isArray(listRes.data)) {
          setTutors(mapApiTutors(listRes.data));
        }
        setIsAddModalOpen(false);
        showToast(`${cleanName} added to tutor roster.`);
      } else {
        showToast(res?.message || 'Failed to add tutor.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Network error adding tutor.');
    }
  };

  const updateTutorStatus = (id: string, status: TutorStatus) => {
    setTutors((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status } : t))
    );
    adminApi
      .updateTutorStatus(id, status)
      .then(() => showToast(`Tutor status updated to ${status}.`))
      .catch(() => showToast('Failed to save tutor status to server.'));
  };

  const deleteTutor = (id: string) => {
    setTutors((prev) => prev.filter((t) => t.id !== id));
    adminApi
      .deleteTutor(id)
      .then(() => showToast('Tutor deleted from MySQL.'))
      .catch(() => showToast('Failed to delete tutor from server.'));
  };

  const assignTutorToClass = async (tutorId: string, classId: string, note?: string) => {
    try {
      const res = await adminApi.assignTutorToClass(tutorId, { classId, note });
      if (res?.success) {
        const assignedName = res.data?.tutorName || 'Tutor';
        const className = res.data?.className || 'Class';
        const newCount = res.data?.assignedClasses;
        setTutors((prev) =>
          prev.map((t) =>
            t.id === tutorId && typeof newCount === 'number'
              ? { ...t, classesThisMonth: newCount }
              : t
          )
        );
        setAvailableClasses((prev) =>
          prev.map((c) => (c.id === classId ? { ...c, tutor: assignedName } : c))
        );
        setIsAssignClassModalOpen(false);
        showToast(`${assignedName} successfully assigned to ${className}.`);
      } else {
        showToast(res?.message || 'Failed to assign tutor to class.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to connect to server.');
    }
  };

  return {
    activeTab,
    setActiveTab,
    stats,
    tutors: filteredTutors,
    allTutors: tutors,
    availableClasses,
    summarySegments,
    schedule,
    feedbacks,
    developmentCourses,
    statusTab,
    setStatusTab,
    statusCounts,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    appliedProgram,
    handleTableProgramChange,
    programOptions,
    expertiseOptions,
    draftProgram,
    setDraftProgram,
    draftExpertise,
    setDraftExpertise,
    draftStatus,
    setDraftStatus,
    draftRating,
    setDraftRating,
    applySidebarFilters,
    clearAllFilters,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    isAddModalOpen,
    setIsAddModalOpen,
    isAnnouncementModalOpen,
    setIsAnnouncementModalOpen,
    isAssignClassModalOpen,
    setIsAssignClassModalOpen,
    isAvailabilityModalOpen,
    setIsAvailabilityModalOpen,
    toastMessage,
    showToast,
    addTutor,
    updateTutorStatus,
    deleteTutor,
    assignTutorToClass,
  };
}

