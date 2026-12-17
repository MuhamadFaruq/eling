import { useMemo, useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import {
  CANONICAL_PROGRAM_FALLBACK,
  buildProgramOptions,
  mapProgramNamesFromApi,
} from '../lib/programCatalogue';
import {
  ClassListItem,
  ClassMode,
  ClassRosterLearner,
  ClassStatItem,
  ClassStatus,
  ClassesTab,
  RecurringClassRule,
  RoomPlatformItem,
  ScheduleCardColor,
  ScheduleEventItem,
  ScheduleViewMode,
} from '../models/classesModel';

export interface NewClassInput {
  className: string;
  classCode: string;
  program: string;
  tutor: string;
  dayKey: ScheduleEventItem['dayKey'];
  scheduleDate?: string;
  startHour: number;
  durationMinutes?: number;
  mode: ClassMode;
  capacity?: number;
  roomOrPlatform: string;
  meetingUrl?: string;
  skillFocus?: string;
  topic?: string;
  notes?: string;
  cohort?: string;
}

const CARD_COLORS: ScheduleCardColor[] = ['blue', 'emerald', 'purple', 'amber', 'pink', 'sky'];

function isUnscheduledSlot(scheduleDay: string, scheduleTime: string): boolean {
  const d = String(scheduleDay || '').trim();
  const t = String(scheduleTime || '').trim();
  if (!d || /^(tba|unscheduled|pending|-)$/i.test(d)) return true;
  if (!t || /^(tba|unscheduled|pending|-)$/i.test(t)) return true;
  return !/\d{1,2}:\d{2}/.test(t);
}

function parseTimeRangeMeta(scheduleTime: string): { startHour: number; durationMinutes: number } {
  const matches = [...String(scheduleTime || '').matchAll(/(\d{1,2}):(\d{2})/g)];
  if (matches.length === 0) return { startHour: 8, durationMinutes: 90 };
  const sH = parseInt(matches[0]![1]!, 10);
  const sM = parseInt(matches[0]![2]!, 10);
  const startHour = sH + sM / 60;
  if (matches.length >= 2) {
    const eH = parseInt(matches[1]![1]!, 10);
    const eM = parseInt(matches[1]![2]!, 10);
    const diff = (eH * 60 + eM) - (sH * 60 + sM);
    if (diff > 0 && diff <= 360) {
      return { startHour, durationMinutes: diff };
    }
  }
  return { startHour, durationMinutes: 90 };
}

export function useClassesScheduling() {
  const [activeTab, setActiveTab] = useState<ClassesTab>('schedule-view');
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('week');
  const [events, setEvents] = useState<ScheduleEventItem[]>([]);
  const [classList, setClassList] = useState<ClassListItem[]>([]);
  const [learnersRoster, setLearnersRoster] = useState<ClassRosterLearner[]>([]);
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    ...CANONICAL_PROGRAM_FALLBACK,
  ]);
  const [availableTutors, setAvailableTutors] = useState<string[]>([]);
  const [tutorRecords, setTutorRecords] = useState<{ id: string; name: string }[]>([]);
  const [roomNames, setRoomNames] = useState<string[]>([]);
  const [startHourOptions, setStartHourOptions] = useState<number[]>([7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  const [durationOptions, setDurationOptions] = useState<number[]>([45, 60, 90, 120]);
  const [skillOptions, setSkillOptions] = useState<string[]>(['Listening', 'Reading', 'Speaking', 'Writing', 'Vocabulary', 'Grammar']);
  const [recurringRules, setRecurringRules] = useState<RecurringClassRule[]>([]);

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

  // Instant filters (updating any dropdown immediately filters calendar & list)
  const [draftProgram, setDraftProgram] = useState('All Programs');
  const [draftStatus, setDraftStatus] = useState('All Status');
  const [draftTutor, setDraftTutor] = useState('All Tutors');
  const [draftType, setDraftType] = useState('All Class Types');

  // Modals & toast
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassListItem | null>(null);
  const [detailClassId, setDetailClassId] = useState<string | null>(null);
  const [deleteTargetClass, setDeleteTargetClass] = useState<ClassListItem | null>(null);
  const [isDeletingClass, setIsDeletingClass] = useState(false);
  const [prefillSlot, setPrefillSlot] = useState<{ date: string; startHour: number; room?: string } | null>(null);
  const [isAssignTutorModalOpen, setIsAssignTutorModalOpen] = useState(false);
  const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' | 'info' } | null>(null);

  const mapClassesData = (rows: any[]) => {
    const daySet = new Set(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    const list: ClassListItem[] = [];
    const evs: ScheduleEventItem[] = [];

    rows.forEach((c: any, idx: number) => {
      const tutorName = String(c.tutor || 'Pending Superadmin Assignment');
      const parts = tutorName.split(/\s+/);
      const tutorInitials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : tutorName.slice(0, 2).toUpperCase();
      const scheduleDay = String(c.scheduleDay || 'Mon');
      const scheduleTime = String(c.scheduleTime || '08:00 - 09:30');
      const firstDay = scheduleDay.split(/[,\s]+/)[0];
      const dayKey = (daySet.has(firstDay) ? firstDay : 'Mon') as ScheduleEventItem['dayKey'];
      const { startHour, durationMinutes } = parseTimeRangeMeta(scheduleTime);
      const classId = String(c.id || `cls-${idx}`);
      const classCode = String(c.classCode || `CLS-${c.id || idx + 1}`);
      const enrolledNum = Number(c.enrolled ?? 0);
      const capacityNum = Number(c.capacity ?? 20);

      list.push({
        id: classId,
        institutionId: Number(c.institutionId || 1),
        institutionName: String(c.institutionName || 'Universitas Sugeng Hartono (USH)'),
        dateLabel: scheduleDay,
        scheduleDate: c.scheduleDate || '',
        timeRange: scheduleTime,
        startHour,
        durationMinutes,
        className: c.name,
        classCode,
        program: c.program,
        tutorName,
        tutorAvatar: c.tutorAvatar,
        tutorInitials,
        tutorBg: 'bg-emerald-100 text-emerald-700',
        mode: (c.mode as ClassMode) || 'Online',
        enrolled: `${enrolledNum}/${capacityNum}`,
        enrolledCount: enrolledNum,
        capacity: capacityNum,
        status: (c.status as ClassStatus) || 'Scheduled',
        roomOrPlatform: c.room || 'Zoom Room',
        meetingUrl: c.meetingUrl || '',
        skillFocus: c.skillFocus || '',
        topic: c.topic || '',
        notes: c.notes || '',
        cohort: c.cohort || '',
      });

      if (!isUnscheduledSlot(scheduleDay, scheduleTime)) {
        evs.push({
          id: `ev-${classId}`,
          classId,
          institutionId: Number(c.institutionId || 1),
          institutionName: String(c.institutionName || 'Universitas Sugeng Hartono (USH)'),
          dayKey,
          scheduleDate: c.scheduleDate || '',
          startHour,
          durationHours: Math.max(0.75, durationMinutes / 60),
          timeLabel: scheduleTime.replace(' - ', '–'),
          title: c.name,
          code: classCode,
          tutor: tutorName,
          program: c.program,
          mode: (c.mode as ClassMode) || 'Online',
          status: (c.status as ClassStatus) || 'Scheduled',
          roomOrPlatform: c.room || 'Zoom Room',
          meetingUrl: c.meetingUrl || '',
          color: CARD_COLORS[idx % CARD_COLORS.length]!,
        });
      }
    });

    setClassList(list);
    setEvents(evs);
  };

  useEffect(() => {
    let active = true;
    adminApi
      .getClassSchedulingOptions()
      .then((res) => {
        if (active && res?.success && res.data) {
          const data = res.data;
          // Programs are owned by Superadmin catalogue; prefer dedicated getPrograms().
          if (Array.isArray(data.tutors)) {
            setAvailableTutors(data.tutors.filter(Boolean));
          }
          if (Array.isArray(data.startHours) && data.startHours.length > 0) {
            setStartHourOptions(data.startHours.map((h: any) => Number(h)).filter(Number.isFinite));
          }
          if (Array.isArray(data.durations) && data.durations.length > 0) {
            setDurationOptions(data.durations.map((d: any) => Number(d)).filter(Number.isFinite));
          }
          if (Array.isArray(data.skills) && data.skills.length > 0) {
            setSkillOptions(data.skills.map((s: any) => String(s)).filter(Boolean));
          }
          if (Array.isArray(data.rooms) && data.rooms.length > 0) {
            setRoomNames(data.rooms.map((r: any) => String(r).trim()).filter(Boolean));
          }
        }
      })
      .catch(() => {});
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
          setAvailablePrograms(mapProgramNamesFromApi(res.data));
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
    adminApi
      .getLearners({ limit: 200 })
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setLearnersRoster(
            res.data.map((l: any, idx: number) => ({
              id: String(l.id || `lr-${idx}`),
              name: String(l.name || 'Student'),
              email: String(l.email || ''),
              studentId: String(l.learnerId || `USH24-00${idx + 1}`),
              classCode: String(l.className || ''),
              program: String(l.program || ''),
              progress: Number(l.progress ?? 0),
              status: String(l.status || 'Active'),
            }))
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Live KPI stats computed from MySQL classList
  const stats = useMemo<ClassStatItem[]>(() => {
    const total = classList.length;
    const scheduledCount = classList.filter((c) => c.status === 'Scheduled').length;
    const activeCount = classList.filter((c) => c.status === 'Ongoing' || c.status === 'Scheduled').length;
    const avgSize =
      total > 0
        ? Math.round(
            classList.reduce((acc, c) => acc + (c.enrolledCount ?? 0), 0) / total
          )
        : 0;
    const totalCap = classList.reduce((acc, c) => acc + (c.capacity ?? 20), 0);
    const totalEnrolled = classList.reduce((acc, c) => acc + (c.enrolledCount ?? 0), 0);
    const occupancy = totalCap > 0 ? Math.round((totalEnrolled / totalCap) * 100) : 0;

    const campusCount = new Set(classList.map((c) => c.institutionId || 1)).size;

    return [
      {
        id: 'cs-1',
        label: 'Total Classes',
        value: String(total),
        change:
          campusCount > 1
            ? `Across ${campusCount} campuses`
            : 'Live for tutors & learners',
        type: 'total',
      },
      {
        id: 'cs-2',
        label: 'Scheduled Sessions',
        value: String(scheduledCount),
        change: `${total - scheduledCount} ongoing/done`,
        type: 'scheduled',
      },
      {
        id: 'cs-3',
        label: 'Active Classes',
        value: String(activeCount),
        change: `${occupancy}% seat occupancy`,
        type: 'active',
      },
      {
        id: 'cs-4',
        label: 'Average Class Size',
        value: String(avgSize),
        change: `${totalEnrolled} total enrolled`,
        type: 'size',
      },
    ];
  }, [classList]);

  const rooms = useMemo<RoomPlatformItem[]>(() => {
    const names = Array.from(
      new Set([
        ...roomNames,
        ...classList.map((c) => String(c.roomOrPlatform || '').trim()).filter(Boolean),
      ])
    ).sort((a, b) => a.localeCompare(b));

    return names.map((name, idx) => {
      const assigned = classList.filter(
        (c) => String(c.roomOrPlatform || '').trim().toLowerCase() === name.toLowerCase()
      );
      const ongoing = assigned.find((c) => c.status === 'Ongoing');
      const scheduled = assigned.find((c) => c.status === 'Scheduled');
      const maxCap = assigned.reduce((mx, c) => Math.max(mx, Number(c.capacity || 0)), 0);
      const nextItem = ongoing || scheduled || null;

      return {
        id: `room-${idx + 1}`,
        name,
        type: /zoom|meet|teams|virtual|online|live room/i.test(name)
          ? 'Virtual Platform'
          : 'Physical Room',
        capacity: maxCap || 20,
        status: ongoing ? 'In Use' : scheduled ? 'Booked' : 'Available',
        nextSession: nextItem
          ? `${nextItem.className} · ${nextItem.dateLabel} (${nextItem.timeRange})`
          : 'No upcoming session',
      };
    });
  }, [roomNames, classList]);

  const detailClass = useMemo(
    () => (detailClassId ? classList.find((c) => c.id === detailClassId) ?? null : null),
    [classList, detailClassId]
  );

  const showToast = (msg: string, tone: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message: msg, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.message === msg ? null : prev));
    }, 3200);
  };

  const programOptions = useMemo(
    () => buildProgramOptions(availablePrograms),
    [availablePrograms]
  );

  const tutorOptions = useMemo(() => {
    const tutors = Array.from(new Set([...availableTutors, ...classList.map((c) => c.tutorName)]));
    return ['All Tutors', ...tutors];
  }, [classList, availableTutors]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (draftProgram !== 'All Programs' && ev.program !== draftProgram) {
        return false;
      }
      if (draftStatus !== 'All Status' && ev.status !== draftStatus) {
        return false;
      }
      if (draftTutor !== 'All Tutors' && ev.tutor !== draftTutor) {
        return false;
      }
      if (draftType !== 'All Class Types' && ev.mode !== draftType) {
        return false;
      }
      return true;
    });
  }, [events, draftProgram, draftStatus, draftTutor, draftType]);

  const filteredClassList = useMemo(() => {
    return classList.filter((item) => {
      if (draftProgram !== 'All Programs' && item.program !== draftProgram) {
        return false;
      }
      if (draftStatus !== 'All Status' && item.status !== draftStatus) {
        return false;
      }
      if (draftTutor !== 'All Tutors' && item.tutorName !== draftTutor) {
        return false;
      }
      if (draftType !== 'All Class Types' && item.mode !== draftType) {
        return false;
      }
      return true;
    });
  }, [classList, draftProgram, draftStatus, draftTutor, draftType]);

  const applyFilters = () => {
    // Filters now apply instantaneously on dropdown change
  };

  const clearAllFilters = () => {
    setDraftProgram('All Programs');
    setDraftStatus('All Status');
    setDraftTutor('All Tutors');
    setDraftType('All Class Types');
  };

  const buildSchedulePayload = (input: NewClassInput) => {
    const durationMin = input.durationMinutes ?? 90;
    const startTotalMin = Math.round(input.startHour * 60);
    const endTotalMin = startTotalMin + durationMin;
    const fmtMin = (m: number) => {
      const h = Math.floor(m / 60);
      const rem = m % 60;
      return `${String(h).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    };
    const scheduleTime = `${fmtMin(startTotalMin)} - ${fmtMin(endTotalMin)}`;
    const scheduleDayLabel = input.scheduleDate
      ? new Date(`${input.scheduleDate}T00:00:00`).toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : input.dayKey;

    return {
      name: input.className,
      classCode: input.classCode,
      program: input.program,
      tutor: input.tutor,
      scheduleDay: scheduleDayLabel,
      scheduleTime,
      scheduleDate: input.scheduleDate || '',
      mode: input.mode,
      capacity: input.capacity ?? 20,
      room: input.roomOrPlatform,
      meetingUrl: input.meetingUrl || '',
      skillFocus: input.skillFocus || '',
      topic: input.topic || '',
      notes: input.notes || '',
      cohort: input.cohort || '',
    };
  };

  const addClass = async (input: NewClassInput) => {
    const payload = buildSchedulePayload(input);
    try {
      const res = await adminApi.createClass(payload);

      if (res?.success) {
        const listRes = await adminApi.getClasses();
        if (listRes?.success && Array.isArray(listRes.data)) {
          mapClassesData(listRes.data);
        }
        if (input.scheduleDate) {
          setSelectedDate(new Date(`${input.scheduleDate}T00:00:00`));
        }
        setIsCreateModalOpen(false);
        setPrefillSlot(null);
        showToast(`Scheduled "${input.className}" (${payload.scheduleDay} ${payload.scheduleTime}).`);
      } else {
        showToast(res?.message || 'Failed to schedule class.', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Network error scheduling class.', 'error');
    }
  };

  const updateClass = async (id: string, input: NewClassInput) => {
    const payload = buildSchedulePayload(input);
    try {
      const res = await adminApi.updateClass(id, payload);
      if (res?.success) {
        const listRes = await adminApi.getClasses();
        if (listRes?.success && Array.isArray(listRes.data)) {
          mapClassesData(listRes.data);
        }
        setEditingClass(null);
        showToast(`Updated "${input.className}" (${payload.scheduleDay} ${payload.scheduleTime}).`);
      } else {
        showToast(res?.message || 'Failed to update class.', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Network error updating class.', 'error');
    }
  };

  const updateClassStatus = (id: string, status: ClassStatus) => {
    const prevClass = classList.find((c) => c.id === id);
    const prevStatus = prevClass?.status;
    setClassList((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c))
    );
    setEvents((prev) =>
      prev.map((e) => (e.id === `ev-${id}` ? { ...e, status } : e))
    );
    adminApi
      .updateClassStatus(id, status)
      .then((res) => {
        if (!res?.success) {
          throw new Error(res?.message || 'Failed to save class status');
        }
        showToast(`Class status updated to ${status}.`, 'success');
      })
      .catch((err: any) => {
        if (prevStatus) {
          setClassList((prev) =>
            prev.map((c) => (c.id === id ? { ...c, status: prevStatus } : c))
          );
          setEvents((prev) =>
            prev.map((e) => (e.id === `ev-${id}` ? { ...e, status: prevStatus } : e))
          );
        }
        showToast(err?.message || 'Failed to save class status to server.', 'error');
      });
  };

  const requestDeleteClass = (id: string) => {
    const found = classList.find((c) => c.id === id) || null;
    if (found) setDeleteTargetClass(found);
  };

  const confirmDeleteClass = async () => {
    if (!deleteTargetClass) return;
    const id = deleteTargetClass.id;
    const title = deleteTargetClass.className;
    setIsDeletingClass(true);
    try {
      const res = await adminApi.deleteClass(id);
      if (res?.success) {
        setClassList((prev) => prev.filter((c) => c.id !== id));
        setEvents((prev) => prev.filter((e) => e.id !== `ev-${id}`));
        setDetailClassId((curr) => (curr === id ? null : curr));
        setDeleteTargetClass(null);
        showToast(`Deleted class "${title}".`, 'success');
      } else {
        showToast(res?.message || 'Failed to delete class.', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete class from server.', 'error');
    } finally {
      setIsDeletingClass(false);
    }
  };

  const toggleRecurringRule = (id: string) => {
    const prevRule = recurringRules.find((r) => r.id === id);
    const prevActive = prevRule?.active;
    setRecurringRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    );
    adminApi
      .toggleRecurringRule(id)
      .then((res) => {
        if (!res?.success) {
          throw new Error(res?.message || 'Failed to update recurring rule');
        }
        showToast(
          `Recurring rule ${!prevActive ? 'activated' : 'paused'}.`,
          'success'
        );
      })
      .catch((err: any) => {
        if (prevActive !== undefined) {
          setRecurringRules((prev) =>
            prev.map((r) => (r.id === id ? { ...r, active: prevActive } : r))
          );
        }
        showToast(err?.message || 'Failed to toggle recurring rule.', 'error');
      });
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
            prev.map((r) =>
              r.id === optimisticId
                ? {
                    ...r,
                    id: String(res.data.id),
                    tutor: res.data.tutor ?? r.tutor,
                  }
                : r
            )
          );
          showToast(`Recurring rule created and saved for "${className}".`, 'success');
        } else {
          throw new Error(res?.message || 'Failed to save recurring rule');
        }
      })
      .catch((err: any) => {
        setRecurringRules((prev) => prev.filter((r) => r.id !== optimisticId));
        showToast(err?.message || `Failed to create recurring rule for "${className}".`, 'error');
      });
  };

  const assignTeacherToClass = async (classId: string, tutorName: string) => {
    const matchedTutor = tutorRecords.find(
      (t) => t.name.trim().toLowerCase() === tutorName.trim().toLowerCase()
    );
    if (!matchedTutor) {
      showToast('Selected teacher was not found in the roster.', 'error');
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
        showToast(`${assignedName} assigned to class successfully.`, 'success');
      } else {
        showToast(res?.message || 'Failed to assign teacher to class.', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to save teacher assignment to server.', 'error');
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
    startHourOptions,
    durationOptions,
    skillOptions,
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
    editingClass,
    setEditingClass,
    detailClass,
    setDetailClassId,
    deleteTargetClass,
    setDeleteTargetClass,
    isDeletingClass,
    prefillSlot,
    setPrefillSlot,
    learnersRoster,
    isAssignTutorModalOpen,
    setIsAssignTutorModalOpen,
    isRecurringModalOpen,
    setIsRecurringModalOpen,
    toast,
    showToast,
    addClass,
    updateClass,
    updateClassStatus,
    requestDeleteClass,
    confirmDeleteClass,
    assignTeacherToClass,
    toggleRecurringRule,
    addRecurringRule,
  };
}

