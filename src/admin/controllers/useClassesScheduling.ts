import { useMemo, useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import {
  ClassListItem,
  ClassMode,
  ClassStatItem,
  ClassStatus,
  ClassesTab,
  RecurringClassRule,
  RoomPlatformItem,
  ScheduleEventItem,
  ScheduleViewMode,
  initialClassStats,
  initialRecurringRules,
  initialRoomsPlatforms,
} from '../models/classesModel';

export interface NewClassInput {
  className: string;
  classCode: string;
  program: string;
  tutor: string;
  dayKey: ScheduleEventItem['dayKey'];
  scheduleDate?: string;
  startHour: number;
  mode: ClassMode;
  roomOrPlatform: string;
}

export function useClassesScheduling() {
  const [activeTab, setActiveTab] = useState<ClassesTab>('schedule-view');
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('week');
  const [stats] = useState<ClassStatItem[]>(initialClassStats);
  const [events, setEvents] = useState<ScheduleEventItem[]>([]);
  const [classList, setClassList] = useState<ClassListItem[]>([]);
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    'General English (USH)',
    'TOEFL ITP Prep',
    'Academic English Readiness',
    'Digital English Village (DEV)',
  ]);
  const [availableTutors, setAvailableTutors] = useState<string[]>([]);
  const [tutorRecords, setTutorRecords] = useState<{ id: string; name: string }[]>([]);
  const [rooms] = useState<RoomPlatformItem[]>(initialRoomsPlatforms);
  const [recurringRules, setRecurringRules] = useState<RecurringClassRule[]>(
    initialRecurringRules
  );

  // Calendar widget & header date state
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const selectedDay = selectedDate.getDate();

  const weekLabel = useMemo(() => {
    const d = new Date(selectedDate);
    const dayOfWeek = d.getDay(); // 0=Sun, 1=Mon...
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const mon = new Date(d);
    mon.setDate(d.getDate() + diffToMon);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    const fmt = (dt: Date) =>
      dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${fmt(mon)} – ${fmt(sun)}, ${sun.getFullYear()}`;
  }, [selectedDate]);

  const prevMonth = () => {
    setSelectedDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setSelectedDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const shiftDays = (delta: number) => {
    setSelectedDate((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + delta);
      return next;
    });
  };

  const goToToday = () => {
    setSelectedDate(new Date());
  };

  // Applied filters
  const [appliedProgram, setAppliedProgram] = useState('All Programs');
  const [appliedStatus, setAppliedStatus] = useState('All Status');
  const [appliedTutor, setAppliedTutor] = useState('All Tutors');
  const [appliedType, setAppliedType] = useState('All Class Types');

  // Draft filters
  const [draftProgram, setDraftProgram] = useState('All Programs');
  const [draftStatus, setDraftStatus] = useState('All Status');
  const [draftTutor, setDraftTutor] = useState('All Tutors');
  const [draftType, setDraftType] = useState('All Class Types');

  // Modals & toast
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [isAssignTutorModalOpen, setIsAssignTutorModalOpen] = useState(false);
  const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const mapClassesData = (rows: any[]) => {
    const daySet = new Set(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    const list: ClassListItem[] = [];
    const evs: ScheduleEventItem[] = [];

    rows.forEach((c: any, idx: number) => {
      const tutorName = String(c.tutor || 'Tutor');
      const parts = tutorName.split(/\s+/);
      const tutorInitials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : tutorName.slice(0, 2).toUpperCase();
      const scheduleDay = String(c.scheduleDay || 'Mon');
      const scheduleTime = String(c.scheduleTime || '08:00 - 09:30');
      const firstDay = scheduleDay.split(/[,\s]+/)[0];
      const dayKey = (daySet.has(firstDay) ? firstDay : 'Mon') as ScheduleEventItem['dayKey'];
      const hourMatch = scheduleTime.match(/(\d{1,2}):(\d{2})/);
      const startHour = hourMatch
        ? parseInt(hourMatch[1], 10) + (parseInt(hourMatch[2], 10) >= 30 ? 0.5 : 0)
        : 8;

      list.push({
        id: String(c.id || `cls-${idx}`),
        dateLabel: scheduleDay,
        timeRange: scheduleTime,
        className: c.name,
        classCode: `CLS-${c.id || idx + 1}`,
        program: c.program,
        tutorName,
        tutorAvatar: c.tutorAvatar,
        tutorInitials,
        tutorBg: 'bg-emerald-100 text-emerald-700',
        mode: (c.mode as ClassMode) || 'Online',
        enrolled: `${c.enrolled || 0}/${c.capacity || 20}`,
        status: (c.status as ClassStatus) || 'Scheduled',
        roomOrPlatform: c.room || 'Zoom Room',
      });

      evs.push({
        id: `ev-${c.id || idx}`,
        dayKey,
        startHour,
        durationHours: 1.5,
        timeLabel: scheduleTime.replace(' - ', '–'),
        title: c.name,
        code: `CLS-${c.id || idx + 1}`,
        tutor: tutorName,
        program: c.program,
        mode: (c.mode as ClassMode) || 'Online',
        status: (c.status as ClassStatus) || 'Scheduled',
        color: 'blue',
      });
    });

    setClassList(list);
    setEvents(evs);
  };

  useEffect(() => {
    let active = true;
    adminApi
      .getClasses()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          mapClassesData(res.data);
        }
      })
      .catch((err) => {
        console.error('Failed to load classes:', err);
      });
    adminApi
      .getPrograms()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setAvailablePrograms(res.data.map((p: any) => p.name).filter(Boolean));
        }
      })
      .catch(() => {});
    adminApi
      .getTutors()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setAvailableTutors(res.data.map((t: any) => t.name).filter(Boolean));
          setTutorRecords(
            res.data
              .filter((t: any) => t.id && t.name)
              .map((t: any) => ({ id: String(t.id), name: String(t.name) }))
          );
        }
      })
      .catch(() => {});
    adminApi
      .getRecurringRules()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setRecurringRules((prev) => {
            const seen = new Set(prev.map((r) => r.id));
            return [...res.data.filter((r: RecurringClassRule) => !seen.has(r.id)), ...prev];
          });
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
    const progs = Array.from(new Set([...availablePrograms, ...classList.map((c) => c.program)]));
    return ['All Programs', ...progs];
  }, [classList, availablePrograms]);

  const tutorOptions = useMemo(() => {
    const tutors = Array.from(new Set([...availableTutors, ...classList.map((c) => c.tutorName)]));
    return ['All Tutors', ...tutors];
  }, [classList, availableTutors]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (appliedProgram !== 'All Programs' && ev.program !== appliedProgram) {
        return false;
      }
      if (appliedStatus !== 'All Status' && ev.status !== appliedStatus) {
        return false;
      }
      if (appliedTutor !== 'All Tutors' && ev.tutor !== appliedTutor) {
        return false;
      }
      if (appliedType !== 'All Class Types' && ev.mode !== appliedType) {
        return false;
      }
      return true;
    });
  }, [events, appliedProgram, appliedStatus, appliedTutor, appliedType]);

  const filteredClassList = useMemo(() => {
    return classList.filter((item) => {
      if (appliedProgram !== 'All Programs' && item.program !== appliedProgram) {
        return false;
      }
      if (appliedStatus !== 'All Status' && item.status !== appliedStatus) {
        return false;
      }
      if (appliedTutor !== 'All Tutors' && item.tutorName !== appliedTutor) {
        return false;
      }
      if (appliedType !== 'All Class Types' && item.mode !== appliedType) {
        return false;
      }
      return true;
    });
  }, [classList, appliedProgram, appliedStatus, appliedTutor, appliedType]);

  const applyFilters = () => {
    setAppliedProgram(draftProgram);
    setAppliedStatus(draftStatus);
    setAppliedTutor(draftTutor);
    setAppliedType(draftType);
  };

  const clearAllFilters = () => {
    setDraftProgram('All Programs');
    setDraftStatus('All Status');
    setDraftTutor('All Tutors');
    setDraftType('All Class Types');
    setAppliedProgram('All Programs');
    setAppliedStatus('All Status');
    setAppliedTutor('All Tutors');
    setAppliedType('All Class Types');
  };

  const addClass = async (input: NewClassInput) => {
    const endHour = input.startHour + 1.5;
    const formatHr = (hr: number) => {
      const h = Math.floor(hr);
      const m = hr % 1 >= 0.5 ? '30' : '00';
      return `${String(h).padStart(2, '0')}:${m}`;
    };
    const scheduleTime = `${formatHr(input.startHour)} - ${formatHr(endHour)}`;

    const scheduleDayLabel = input.scheduleDate
      ? new Date(`${input.scheduleDate}T00:00:00`).toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : input.dayKey;

    try {
      const res = await adminApi.createClass({
        name: input.className,
        program: input.program,
        tutor: input.tutor,
        scheduleDay: scheduleDayLabel,
        scheduleTime,
        mode: input.mode,
        capacity: 20,
        room: input.roomOrPlatform,
      });

      if (res?.success) {
        const listRes = await adminApi.getClasses();
        if (listRes?.success && Array.isArray(listRes.data)) {
          mapClassesData(listRes.data);
        }
        if (input.scheduleDate) {
          setSelectedDate(new Date(`${input.scheduleDate}T00:00:00`));
        }
        setIsCreateModalOpen(false);
        showToast(`Scheduled "${input.className}" (${scheduleDayLabel} ${scheduleTime}).`);
      } else {
        showToast(res?.message || 'Failed to schedule class.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Network error scheduling class.');
    }
  };

  const updateClassStatus = (id: string, status: ClassStatus) => {
    setClassList((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c))
    );
    setEvents((prev) =>
      prev.map((e) => (e.id === `ev-${id}` ? { ...e, status } : e))
    );
    adminApi
      .updateClassStatus(id, status)
      .then(() => showToast(`Class status updated to ${status}.`))
      .catch(() => showToast('Failed to save class status to server.'));
  };

  const deleteClassItem = async (id: string) => {
    try {
      const res = await adminApi.deleteClass(id);
      if (res?.success) {
        setClassList((prev) => prev.filter((c) => c.id !== id));
        setEvents((prev) => prev.filter((e) => e.id !== `ev-${id}`));
        showToast('Class deleted.');
      }
    } catch (err) {
      console.error('Failed to delete class:', err);
    }
  };

  const toggleRecurringRule = (id: string) => {
    setRecurringRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    );
    adminApi.toggleRecurringRule(id).catch(() => {});
  };

  const addRecurringRule = (
    className: string,
    program: string,
    tutor: string,
    pattern: string,
    timeRange: string
  ) => {
    const optimisticId = `rec-${Date.now()}`;
    const newRule: RecurringClassRule = {
      id: optimisticId,
      className,
      program,
      tutor,
      pattern,
      timeRange,
      active: true,
    };
    setRecurringRules((prev) => [newRule, ...prev]);
    setIsRecurringModalOpen(false);

    adminApi
      .createRecurringRule({ className, program, tutor, pattern, timeRange })
      .then((res) => {
        if (res?.success && res.data?.id) {
          setRecurringRules((prev) =>
            prev.map((r) => (r.id === optimisticId ? { ...r, id: String(res.data.id) } : r))
          );
        }
        showToast(`Recurring rule created and saved for "${className}".`);
      })
      .catch(() => {
        showToast(`Recurring rule created for "${className}".`);
      });
  };

  const assignTeacherToClass = async (classId: string, tutorName: string) => {
    const matchedTutor = tutorRecords.find(
      (t) => t.name.trim().toLowerCase() === tutorName.trim().toLowerCase()
    );
    if (!matchedTutor) {
      showToast('Selected teacher was not found in the roster.');
      return;
    }
    try {
      const res = await adminApi.assignTutorToClass(matchedTutor.id, { classId });
      if (res?.success) {
        const assignedName = res.data?.tutorName || matchedTutor.name;
        const parts = assignedName.split(/\s+/);
        const tutorInitials =
          parts.length >= 2
            ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
            : assignedName.slice(0, 2).toUpperCase();
        setClassList((prev) =>
          prev.map((c) =>
            c.id === classId ? { ...c, tutorName: assignedName, tutorInitials } : c
          )
        );
        setEvents((prev) =>
          prev.map((e) => (e.id === `ev-${classId}` ? { ...e, tutor: assignedName } : e))
        );
        setIsAssignTutorModalOpen(false);
        showToast(`${assignedName} assigned to class successfully.`);
      } else {
        showToast(res?.message || 'Failed to assign teacher to class.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to save teacher assignment to server.');
    }
  };

  return {
    activeTab,
    setActiveTab,
    viewMode,
    setViewMode,
    stats,
    events: filteredEvents,
    classList: filteredClassList,
    allClassList: classList,
    rooms,
    recurringRules,
    selectedDate,
    setSelectedDate,
    selectedDay,
    weekLabel,
    prevMonth,
    nextMonth,
    shiftDays,
    goToToday,
    programOptions,
    tutorOptions,
    draftProgram,
    setDraftProgram,
    draftStatus,
    setDraftStatus,
    draftTutor,
    setDraftTutor,
    draftType,
    setDraftType,
    applyFilters,
    clearAllFilters,
    isCreateModalOpen,
    setIsCreateModalOpen,
    isRoomModalOpen,
    setIsRoomModalOpen,
    isAssignTutorModalOpen,
    setIsAssignTutorModalOpen,
    isRecurringModalOpen,
    setIsRecurringModalOpen,
    toastMessage,
    showToast,
    addClass,
    updateClassStatus,
    deleteClassItem,
    assignTeacherToClass,
    toggleRecurringRule,
    addRecurringRule,
  };
}

