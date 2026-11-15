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
  initialClassList,
  initialClassStats,
  initialRecurringRules,
  initialRoomsPlatforms,
  initialScheduleEvents,
} from '../models/classesModel';

export interface NewClassInput {
  className: string;
  classCode: string;
  program: string;
  tutor: string;
  dayKey: ScheduleEventItem['dayKey'];
  startHour: number;
  mode: ClassMode;
  roomOrPlatform: string;
}

export function useClassesScheduling() {
  const [activeTab, setActiveTab] = useState<ClassesTab>('schedule-view');
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('week');
  const [stats] = useState<ClassStatItem[]>(initialClassStats);
  const [events, setEvents] = useState<ScheduleEventItem[]>(
    initialScheduleEvents
  );
  const [classList, setClassList] = useState<ClassListItem[]>(initialClassList);
  const [rooms] = useState<RoomPlatformItem[]>(initialRoomsPlatforms);
  const [recurringRules, setRecurringRules] = useState<RecurringClassRule[]>(
    initialRecurringRules
  );

  // Calendar widget & header date state
  const [selectedDay, setSelectedDay] = useState<number>(17);
  const [weekLabel, setWeekLabel] = useState('Mar 17 – Mar 23, 2025');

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

  useEffect(() => {
    adminApi.getClasses()
      .then((res) => {
        if (res?.success && res.data && res.data.length > 0) {
          const mapped: ClassListItem[] = res.data.map((c: any, idx: number) => ({
            id: c.id || `cls-${idx}`,
            dateTimeLabel: `${c.scheduleDay || 'Mon, Wed'} ${c.scheduleTime || '08:00 - 09:30'}`,
            name: c.name,
            program: c.program,
            tutorName: c.tutor,
            tutorAvatar: c.tutorAvatar,
            mode: (c.mode as ClassMode) || 'Online',
            enrolledCount: c.enrolled || 0,
            capacity: c.capacity || 20,
            status: (c.status as ClassStatus) || 'Ongoing',
          }));
          setClassList(mapped);
        }
      })
      .catch(() => {
        // Offline fallback
      });
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const programOptions = useMemo(() => {
    const progs = Array.from(new Set(classList.map((c) => c.program)));
    return ['All Programs', ...progs];
  }, [classList]);

  const tutorOptions = useMemo(() => {
    const tutors = Array.from(new Set(classList.map((c) => c.tutorName)));
    return ['All Tutors', ...tutors];
  }, [classList]);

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

  const addClass = (input: NewClassInput) => {
    const endHour = input.startHour + 1.5;
    const formatHr = (hr: number) => {
      const h = Math.floor(hr);
      const m = hr % 1 >= 0.5 ? '30' : '00';
      return `${String(h).padStart(2, '0')}:${m}`;
    };
    const timeLabel = `${formatHr(input.startHour)}–${formatHr(endHour)}`;

    const newEvent: ScheduleEventItem = {
      id: `ev-${Date.now()}`,
      dayKey: input.dayKey,
      startHour: input.startHour,
      durationHours: 1.8,
      timeLabel,
      title: input.className,
      code: input.classCode,
      tutor: input.tutor,
      program: input.program,
      mode: input.mode,
      status: 'Scheduled',
      color: 'blue',
    };

    const dayDateMap: Record<ScheduleEventItem['dayKey'], string> = {
      Mon: 'Mar 17, 2025',
      Tue: 'Mar 18, 2025',
      Wed: 'Mar 19, 2025',
      Thu: 'Mar 20, 2025',
      Fri: 'Mar 21, 2025',
      Sat: 'Mar 22, 2025',
    };

    const parts = input.tutor.split(/\s+/);
    const tutorInitials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : input.tutor.slice(0, 2).toUpperCase();

    const newListItem: ClassListItem = {
      id: `cl-${Date.now()}`,
      dateLabel: dayDateMap[input.dayKey],
      timeRange: timeLabel.replace('–', ' – '),
      className: input.className,
      classCode: input.classCode,
      program: input.program,
      tutorName: input.tutor,
      tutorInitials,
      tutorBg: 'bg-emerald-100 text-emerald-700',
      mode: input.mode,
      enrolled: '14/20',
      status: 'Scheduled',
      roomOrPlatform: input.roomOrPlatform,
    };

    setEvents((prev) => [...prev, newEvent]);
    setClassList((prev) => [newListItem, ...prev]);
    setIsCreateModalOpen(false);
    showToast(`Scheduled "${input.className}" (${input.dayKey} ${timeLabel}).`);
  };

  const updateClassStatus = (id: string, status: ClassStatus) => {
    setClassList((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c))
    );
  };

  const deleteClassItem = (id: string) => {
    setClassList((prev) => prev.filter((c) => c.id !== id));
  };

  const toggleRecurringRule = (id: string) => {
    setRecurringRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    );
  };

  const addRecurringRule = (
    className: string,
    program: string,
    tutor: string,
    pattern: string,
    timeRange: string
  ) => {
    const newRule: RecurringClassRule = {
      id: `rec-${Date.now()}`,
      className,
      program,
      tutor,
      pattern,
      timeRange,
      active: true,
    };
    setRecurringRules((prev) => [newRule, ...prev]);
    setIsRecurringModalOpen(false);
    showToast(`Recurring rule created for "${className}".`);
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
    selectedDay,
    setSelectedDay,
    weekLabel,
    setWeekLabel,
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
    toggleRecurringRule,
    addRecurringRule,
  };
}

