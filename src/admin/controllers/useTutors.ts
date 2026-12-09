import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../services/adminApi';
import {
  CANONICAL_PROGRAM_FALLBACK,
  buildProgramOptions,
  mapProgramNamesFromApi,
} from '../lib/programCatalogue';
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
  phone?: string;
  expertisePrimary: string;
  expertiseSecondary: string;
  program: string;
  availability?: string;
  status: TutorStatus;
  password?: string;
  institutionId?: number;
}

export interface EditTutorInput {
  name: string;
  email: string;
  phone: string;
  specialization: string;
  availability: string;
  status: TutorStatus;
}

export interface CampusOption {
  id: number;
  name: string;
}

export type TutorStatusTab = 'All' | TutorStatus;

export interface TutorToast {
  message: string;
  tone: 'success' | 'error';
}

function readPortalRole(): string {
  try {
    const raw = localStorage.getItem('elingway_user');
    if (!raw) return 'admin';
    const parsed = JSON.parse(raw);
    return String(parsed?.role || 'admin').toLowerCase();
  } catch {
    return 'admin';
  }
}

export function useTutors() {
  const isSuperadmin = useMemo(() => readPortalRole() === 'superadmin', []);

  const [activeTab, setActiveTab] = useState<TutorsTab>('tutor-list');
  const [loading, setLoading] = useState(true);
  const [tutors, setTutors] = useState<TutorItem[]>([]);
  const [campusList, setCampusList] = useState<CampusOption[]>([]);
  const [availableClasses, setAvailableClasses] = useState<
    {
      id: string;
      name: string;
      program: string;
      tutor: string;
      institutionId?: number;
      scheduleDay?: string;
      scheduleTime?: string;
      mode?: string;
      enrolled?: number;
      capacity?: number;
      status?: string;
    }[]
  >([]);
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    ...CANONICAL_PROGRAM_FALLBACK,
  ]);
  const [feedbacks, setFeedbacks] = useState<TutorFeedbackRecord[]>([]);
  const [developmentCourses, setDevelopmentCourses] = useState<TutorDevelopmentCourse[]>([]);

  // Table controls
  const [statusTab, setStatusTab] = useState<TutorStatusTab>('All');
  const [selectedInstitution, setSelectedInstitution] = useState<string>('All Campuses');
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
  const [editTarget, setEditTarget] = useState<TutorItem | null>(null);
  const [resetPasswordTarget, setResetPasswordTarget] = useState<TutorItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TutorItem | null>(null);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [isAssignClassModalOpen, setIsAssignClassModalOpen] = useState(false);
  const [assignPreselectedTutorId, setAssignPreselectedTutorId] = useState<string | null>(null);
  const [isAvailabilityModalOpen, setIsAvailabilityModalOpen] = useState(false);
  const [toast, setToast] = useState<TutorToast | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const mapApiTutors = useCallback((rows: any[]): TutorItem[] => {
    return rows.map((t: any) => {
      const cleanName = String(t.name || 'Tutor');
      const parts = cleanName.split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : cleanName.slice(0, 2).toUpperCase();
      const rawSpec = String(t.specialization || 'General English').trim();
      const specs = rawSpec
        .split('&')
        .map((s) => s.trim())
        .filter(Boolean);
      return {
        id: String(t.id),
        tutorId: t.tutorId ? String(t.tutorId) : undefined,
        name: cleanName,
        email: String(t.email || ''),
        phone: String(t.phone || '').trim(),
        specialization: rawSpec,
        avatar: t.avatar,
        institutionId: t.institutionId ? Number(t.institutionId) : undefined,
        institutionName: t.institutionName ? String(t.institutionName) : undefined,
        initials,
        initialsBg: 'bg-emerald-100 text-emerald-700',
        expertise: (specs.length > 0 ? specs : ['General English']).map((label, idx) => ({
          label,
          color: idx === 0 ? 'purple' : 'blue',
        })),
        programs: [specs[0] || 'General English'],
        classesThisMonth: Number(t.assignedClasses || 0),
        rating: Number(t.rating || 5.0),
        status: (t.status as TutorStatus) || 'Active',
        availability: String(t.availability || 'Mon–Fri, 09:00–17:00'),
        feedbackCount: Number(t.activeLearners || 0),
      };
    });
  }, []);

  const refreshTutors = useCallback(async () => {
    const res = await adminApi.getTutors();
    if (res?.success && Array.isArray(res.data)) {
      setTutors(mapApiTutors(res.data));
    }
  }, [mapApiTutors]);

  useEffect(() => {
    let active = true;
    setLoading(true);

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
          showToast('Failed to load tutors from server.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (isSuperadmin) {
      adminApi
        .getLearnerCampusesSummary()
        .then((res) => {
          if (active && res?.success && Array.isArray(res.data?.campuses)) {
            setCampusList(
              res.data.campuses.map((c: any) => ({
                id: Number(c.institutionId),
                name: String(c.name || `Institution #${c.institutionId}`),
              }))
            );
          }
        })
        .catch(() => {});
    }

    adminApi
      .getClasses(undefined, isSuperadmin)
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setAvailableClasses(
            res.data.map((c: any) => ({
              id: String(c.id),
              name: String(c.name || ''),
              program: String(c.program || ''),
              tutor: String(c.tutor || ''),
              institutionId: c.institutionId ? Number(c.institutionId) : undefined,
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
          setAvailablePrograms(mapProgramNamesFromApi(res.data));
        }
      })
      .catch(() => {});

    adminApi
      .getFeedbacks()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setFeedbacks(
            res.data.slice(0, 30).map((f: any, idx: number) => ({
              id: String(f.id || `tfb-${idx}`),
              tutorName: String(f.tutorName || f.author || 'Tutor'),
              program: String(f.program || 'General English'),
              rating: Number(f.rating || 5),
              comment: String(f.comment || f.summary || f.feedbackText || ''),
              date: String(f.date || f.createdAt || 'Recent'),
            }))
          );
        }
      })
      .catch(() => {});

    adminApi
      .getCourses()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setDevelopmentCourses(
            res.data.slice(0, 20).map((c: any, idx: number) => ({
              id: String(c.id || `tcrs-${idx}`),
              title: String(c.title || 'Course Module'),
              participantsCount: Number(c.enrolled || c.learnersCount || 0),
              completionRate: Number(c.completionRate || c.progress || 0),
              category: String(c.program || c.category || 'Curriculum'),
            }))
          );
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isSuperadmin, mapApiTutors, showToast]);

  const programOptions = useMemo(
    () => buildProgramOptions(availablePrograms),
    [availablePrograms]
  );

  const expertiseOptions = useMemo(() => {
    const allExp = tutors.flatMap((t) => t.expertise.map((e) => e.label));
    return ['All Expertise', ...Array.from(new Set(allExp))];
  }, [tutors]);

  const institutionOptions = useMemo(() => {
    const names = Array.from(
      new Set(
        tutors
          .map((t) => String(t.institutionName || '').trim())
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b));
    return ['All Campuses', ...names];
  }, [tutors]);

  const effectiveCampusOptions = useMemo<CampusOption[]>(() => {
    if (campusList.length > 0) return campusList;
    const map = new Map<number, string>();
    for (const t of tutors) {
      if (t.institutionId && t.institutionName) {
        map.set(t.institutionId, t.institutionName);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [campusList, tutors]);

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
      if (
        selectedInstitution !== 'All Campuses' &&
        tutor.institutionName !== selectedInstitution
      ) {
        return false;
      }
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
    selectedInstitution,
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
    setSelectedInstitution('All Campuses');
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
    setCurrentPage(1);
  };

  const addTutor = async (
    input: NewTutorInput
  ): Promise<{ success: boolean; tempPassword?: string; email?: string; message?: string }> => {
    const cleanName = input.name.trim();
    const specialization = [input.expertisePrimary, input.expertiseSecondary]
      .filter(Boolean)
      .join(' & ');

    try {
      const res = await adminApi.createTutor({
        name: cleanName,
        email: input.email.trim(),
        phone: input.phone?.trim() || '',
        specialization: specialization || input.program,
        availability: input.availability?.trim() || 'Mon–Fri, 09:00–17:00',
        status: input.status,
        ...(input.password?.trim() ? { password: input.password.trim() } : {}),
        ...(input.institutionId ? { institutionId: input.institutionId } : {}),
      });
      if (res?.success) {
        await refreshTutors();
        showToast(`${cleanName} added to tutor roster with login account.`);
        return {
          success: true,
          tempPassword: res.data?.tempPassword,
          email: res.data?.email || input.email.trim(),
        };
      }
      const msg = res?.message || 'Failed to add tutor.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network error adding tutor.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const editTutor = async (
    id: string,
    input: EditTutorInput
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await adminApi.updateTutor(id, {
        name: input.name.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        specialization: input.specialization.trim(),
        availability: input.availability.trim(),
        status: input.status,
      });
      if (res?.success) {
        await refreshTutors();
        showToast(
          res.data?.sessionRevoked
            ? `${input.name.trim()} updated and active sessions revoked.`
            : `${input.name.trim()} profile updated.`
        );
        return { success: true };
      }
      const msg = res?.message || 'Failed to update tutor.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update tutor.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const saveTutorAvailability = async (
    id: string,
    availability: string
  ): Promise<{ success: boolean; message?: string }> => {
    const clean = availability.trim() || 'Mon–Fri, 09:00–17:00';
    const prevTutors = tutors;
    setTutors((prev) => prev.map((t) => (t.id === id ? { ...t, availability: clean } : t)));
    try {
      const res = await adminApi.updateTutor(id, { availability: clean });
      if (!res?.success) {
        setTutors(prevTutors);
        const msg = res?.message || 'Failed to save availability.';
        showToast(msg, 'error');
        return { success: false, message: msg };
      }
      showToast('Tutor availability updated.');
      return { success: true };
    } catch (err: unknown) {
      setTutors(prevTutors);
      const msg = err instanceof Error ? err.message : 'Failed to save availability.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const resetTutorPassword = async (
    email: string,
    mode: 'default' | 'custom',
    newPassword?: string,
    institutionId?: number
  ): Promise<{ success: boolean; tempPassword?: string; message?: string }> => {
    try {
      const res = await adminApi.resetTutorPassword({
        email,
        mode,
        ...(mode === 'custom' && newPassword ? { newPassword } : {}),
        ...(institutionId ? { institutionId } : {}),
      });
      if (res?.success) {
        showToast(`Password reset complete for ${email}.`);
        return { success: true, tempPassword: res.data?.tempPassword };
      }
      const msg = res?.message || 'Failed to reset tutor password.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reset tutor password.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const updateTutorStatus = async (id: string, status: TutorStatus) => {
    const prevTutors = tutors;
    setTutors((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    try {
      const res = await adminApi.updateTutorStatus(id, status);
      if (!res?.success) {
        setTutors(prevTutors);
        showToast(res?.message || 'Failed to save tutor status.', 'error');
        return;
      }
      showToast(
        status === 'Inactive'
          ? 'Tutor deactivated and active sessions revoked.'
          : `Tutor status updated to ${status}.`
      );
    } catch {
      setTutors(prevTutors);
      showToast('Failed to save tutor status to server.', 'error');
    }
  };

  const deleteTutor = async (id: string): Promise<boolean> => {
    const prevTutors = tutors;
    setTutors((prev) => prev.filter((t) => t.id !== id));
    try {
      const res = await adminApi.deleteTutor(id);
      if (!res?.success) {
        setTutors(prevTutors);
        showToast(res?.message || 'Failed to delete tutor.', 'error');
        return false;
      }
      showToast('Tutor and login account permanently removed.');
      return true;
    } catch {
      setTutors(prevTutors);
      showToast('Failed to delete tutor from server.', 'error');
      return false;
    }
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
        setAssignPreselectedTutorId(null);
        showToast(`${assignedName} successfully assigned to ${className}.`);
      } else {
        showToast(res?.message || 'Failed to assign tutor to class.', 'error');
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to connect to server.', 'error');
    }
  };

  const openAssignClassForTutor = (tutorId?: string) => {
    setAssignPreselectedTutorId(tutorId ?? null);
    setIsAssignClassModalOpen(true);
  };

  return {
    isSuperadmin,
    loading,
    activeTab,
    setActiveTab,
    stats,
    tutors: filteredTutors,
    allTutors: tutors,
    campusOptions: effectiveCampusOptions,
    availableClasses,
    summarySegments,
    schedule,
    feedbacks,
    developmentCourses,
    statusTab,
    setStatusTab,
    selectedInstitution,
    setSelectedInstitution,
    institutionOptions,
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
    editTarget,
    setEditTarget,
    resetPasswordTarget,
    setResetPasswordTarget,
    deleteTarget,
    setDeleteTarget,
    isAnnouncementModalOpen,
    setIsAnnouncementModalOpen,
    isAssignClassModalOpen,
    setIsAssignClassModalOpen,
    assignPreselectedTutorId,
    openAssignClassForTutor,
    isAvailabilityModalOpen,
    setIsAvailabilityModalOpen,
    toast,
    showToast,
    addTutor,
    editTutor,
    saveTutorAvailability,
    resetTutorPassword,
    updateTutorStatus,
    deleteTutor,
    assignTutorToClass,
  };
}
