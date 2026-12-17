import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Globe,
  Info,
  Search,
  Users,
  X,
} from 'lucide-react';
import { superadminApi } from '../../superadmin/services/superadminApi';
import { useClassesScheduling } from '../controllers/useClassesScheduling';
import { ClassesHero } from './components/classes/ClassesHero';
import { ClassesStats } from './components/classes/ClassesStats';
import { ClassesTabs } from './components/classes/ClassesTabs';
import { ScheduleCalendarGrid } from './components/classes/ScheduleCalendarGrid';
import { ClassListTable } from './components/classes/ClassListTable';
import { ClassesRightSidebar } from './components/classes/ClassesRightSidebar';
import { AcademicOpsPanel } from './components/classes/AcademicOpsPanel';
import {
  RecurringClassesTabView,
  RoomPlatformTabView,
  TutorAssignmentTabView,
} from './components/classes/ClassesSubTabs';
import {
  AssignClassTutorModal,
  ClassDetailModal,
  ConfirmDeleteClassModal,
  CreateClassModal,
  CreateRecurringModal,
} from './components/classes/ClassesModals';

export const ClassesSchedulingView: React.FC<{
  canManageTeachers?: boolean;
}> = ({ canManageTeachers = false }) => {
  const {
    activeTab,
    setActiveTab,
    viewMode,
    setViewMode,
    stats,
    events,
    classList,
    allClassList,
    rooms,
    recurringRules,
    selectedDate,
    setSelectedDate,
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
  } = useClassesScheduling();

  // Superadmin Institution Cards Hub (Opsi 2): select an institution card before drilling into schedule
  const [selectedInstitutionKey, setSelectedInstitutionKey] = useState<string | null>(
    canManageTeachers ? null : 'all',
  );
  const [scheduleSearch, setScheduleSearch] = useState('');
  const [showAllUnscheduled, setShowAllUnscheduled] = useState(false);
  const [tenantDirectory, setTenantDirectory] = useState<
    Array<{ id: number; name: string; type?: string; logo?: string }>
  >([]);

  useEffect(() => {
    if (!canManageTeachers) {
      setSelectedInstitutionKey('all');
      return;
    }
    let active = true;
    superadminApi
      .getTenantUsersSummary()
      .then((res) => {
        if (!active || !res?.success || !Array.isArray(res.data)) return;
        setTenantDirectory(
          res.data
            .filter((t: any) => t?.institutionId || t?.id)
            .map((t: any) => ({
              id: Number(t.institutionId ?? t.id),
              name: String(t.institutionName || t.name || `Institution #${t.institutionId ?? t.id}`),
              type: String(t.institutionType || t.type || 'Partner Institution'),
              logo: t.logoUrl || t.logo || undefined,
            })),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [canManageTeachers]);

  const institutionCards = useMemo(() => {
    const map = new Map<
      number,
      {
        id: number;
        name: string;
        type: string;
        logo?: string;
        totalClasses: number;
        activeClasses: number;
        scheduledSessions: number;
        totalLearners: number;
        pendingTutorCount: number;
      }
    >();

    for (const t of tenantDirectory) {
      map.set(t.id, {
        id: t.id,
        name: t.name,
        type: t.type || 'Partner Institution',
        logo: t.logo,
        totalClasses: 0,
        activeClasses: 0,
        scheduledSessions: 0,
        totalLearners: 0,
        pendingTutorCount: 0,
      });
    }

    for (const cls of allClassList) {
      const instId = Number(cls.institutionId || 1);
      const existing = map.get(instId) ?? {
        id: instId,
        name: cls.institutionName || `Institution #${instId}`,
        type: 'Partner Institution',
        totalClasses: 0,
        activeClasses: 0,
        scheduledSessions: 0,
        totalLearners: 0,
        pendingTutorCount: 0,
      };
      existing.totalClasses += 1;
      if (cls.status === 'Ongoing' || cls.status === 'Scheduled') {
        existing.activeClasses += 1;
      }
      if (cls.status === 'Scheduled') {
        existing.scheduledSessions += 1;
      }
      existing.totalLearners += Number(cls.enrolledCount ?? 0);
      if (
        !cls.tutorName ||
        /pending|tba|unassigned/i.test(cls.tutorName)
      ) {
        existing.pendingTutorCount += 1;
      }
      map.set(instId, existing);
    }

    return Array.from(map.values()).sort((a, b) => b.totalClasses - a.totalClasses || a.id - b.id);
  }, [tenantDirectory, allClassList]);

  const activeInstitutionMeta = useMemo(() => {
    if (!selectedInstitutionKey || selectedInstitutionKey === 'all') return null;
    return institutionCards.find((c) => String(c.id) === selectedInstitutionKey) ?? null;
  }, [selectedInstitutionKey, institutionCards]);

  const institutionProgramPills = useMemo(() => {
    const base =
      !selectedInstitutionKey || selectedInstitutionKey === 'all'
        ? allClassList
        : allClassList.filter((cls) => String(cls.institutionId || 1) === selectedInstitutionKey);
    const counts = new Map<string, number>();
    for (const cls of base) {
      const prog = String(cls.program || '').trim();
      if (!prog) continue;
      counts.set(prog, (counts.get(prog) ?? 0) + 1);
    }
    return {
      total: base.length,
      items: Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([name, count]) => ({ name, count })),
    };
  }, [allClassList, selectedInstitutionKey]);

  const scopedEvents = useMemo(() => {
    const q = scheduleSearch.trim().toLowerCase();
    return events.filter((ev) => {
      if (selectedInstitutionKey && selectedInstitutionKey !== 'all') {
        if (String(ev.institutionId || 1) !== selectedInstitutionKey) return false;
      }
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.code.toLowerCase().includes(q) ||
        ev.tutor.toLowerCase().includes(q) ||
        ev.program.toLowerCase().includes(q)
      );
    });
  }, [events, selectedInstitutionKey, scheduleSearch]);

  const scopedClassList = useMemo(() => {
    const q = scheduleSearch.trim().toLowerCase();
    return classList.filter((cls) => {
      if (selectedInstitutionKey && selectedInstitutionKey !== 'all') {
        if (String(cls.institutionId || 1) !== selectedInstitutionKey) return false;
      }
      if (!q) return true;
      return (
        cls.className.toLowerCase().includes(q) ||
        cls.classCode.toLowerCase().includes(q) ||
        cls.tutorName.toLowerCase().includes(q) ||
        cls.program.toLowerCase().includes(q)
      );
    });
  }, [classList, selectedInstitutionKey, scheduleSearch]);

  const unscheduledClasses = useMemo(() => {
    return scopedClassList.filter((cls) => {
      const d = String(cls.dateLabel || '').trim();
      const t = String(cls.timeRange || '').trim();
      return (
        !d ||
        /^(tba|unscheduled|pending|-)$/i.test(d) ||
        !t ||
        /^(tba|unscheduled|pending|-)$/i.test(t) ||
        !/\d{1,2}:\d{2}/.test(t)
      );
    });
  }, [scopedClassList]);

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] relative">
      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-[95] flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg border ${
            toast.tone === 'error'
              ? 'bg-rose-950 text-rose-50 border-rose-800'
              : toast.tone === 'info'
                ? 'bg-slate-900 text-white border-slate-700'
                : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : toast.tone === 'info' ? (
            <Info className="w-4 h-4 text-blue-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Left/Center Column (9 cols) */}
        <div className="xl:col-span-9 space-y-4 min-w-0">
          {/* 1. Hero Banner with hero_laptop.jpg */}
          <ClassesHero />

          {/* 2. Top 4 Stat Cards */}
          <ClassesStats stats={stats} />

          {/* 3. Navigation Sub-Tabs */}
          <ClassesTabs activeTab={activeTab} onChange={setActiveTab} />

          {/* 4. Tab Content */}
          {activeTab === 'schedule-view' && (
            <div className="space-y-4">
              {canManageTeachers && selectedInstitutionKey === null ? (
                <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">
                        Select Institution Schedule
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Pick a campus to open its calendar. Any class you schedule automatically syncs to the assigned Tutor and enrolled Learners.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedInstitutionKey('all')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shrink-0 transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5 text-indigo-600" />
                      All Schedules ({allClassList.length})
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Global All Institutions Card */}
                    <button
                      type="button"
                      onClick={() => setSelectedInstitutionKey('all')}
                      className="group text-left p-4 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-white hover:border-indigo-400 transition-all cursor-pointer flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                            <Globe className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                              All Institutions
                            </h3>
                            <p className="text-[11px] text-slate-500 truncate">
                              Combined view · {institutionCards.length} campus(es)
                            </p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-[10.5px] font-semibold tabular-nums shrink-0">
                          {allClassList.length} classes
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-200/70 text-[11px] tabular-nums">
                        <div>
                          <p className="text-slate-400 text-[10px] font-medium">Active</p>
                          <p className="font-bold text-slate-900 mt-0.5">
                            {allClassList.filter((c) => c.status !== 'Completed').length}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-[10px] font-medium">Scheduled</p>
                          <p className="font-bold text-slate-900 mt-0.5">
                            {allClassList.filter((c) => c.status === 'Scheduled').length}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-[10px] font-medium">Learners</p>
                          <p className="font-bold text-slate-900 mt-0.5">
                            {allClassList.reduce((acc, c) => acc + (c.enrolledCount ?? 0), 0)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-600 pt-0.5">
                        <span>Open global calendar</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* Individual Institution Cards */}
                    {institutionCards.map((inst) => (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() => setSelectedInstitutionKey(String(inst.id))}
                        className="group text-left p-4 rounded-xl border border-slate-200/80 bg-white hover:border-indigo-400 transition-all cursor-pointer flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {inst.logo ? (
                              <img
                                src={inst.logo}
                                alt={inst.name}
                                className="w-9 h-9 rounded-lg object-contain bg-slate-50 border border-slate-200/70 p-1 shrink-0"
                              />
                            ) : (
                              <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                                <Building2 className="w-4 h-4" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                {inst.name}
                              </h3>
                              <p className="text-[11px] text-slate-500 truncate">{inst.type}</p>
                            </div>
                          </div>
                          {inst.pendingTutorCount > 0 ? (
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveTab('tutor-assignment');
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setActiveTab('tutor-assignment');
                                }
                              }}
                              title="Click to assign a tutor to pending classes"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-amber-800 text-[10px] font-semibold shrink-0 transition-colors"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              {inst.pendingTutorCount} needs tutor →
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200/80 text-slate-600 text-[10.5px] font-semibold tabular-nums shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              {inst.totalClasses} {inst.totalClasses === 1 ? 'class' : 'classes'}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-100 text-[11px] tabular-nums">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <div>
                              <p className="text-slate-400 text-[10px] font-medium">Active</p>
                              <p className="font-bold text-slate-900">{inst.activeClasses}</p>
                            </div>
                          </div>
                          <div>
                            <p className="text-slate-400 text-[10px] font-medium">Scheduled</p>
                            <p className="font-bold text-slate-900">{inst.scheduledSessions}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <div>
                              <p className="text-slate-400 text-[10px] font-medium">Learners</p>
                              <p className="font-bold text-slate-900">{inst.totalLearners}</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 group-hover:text-indigo-600 pt-0.5 transition-colors">
                          <span>Open schedule</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {canManageTeachers && (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-4 py-2.5">
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => setSelectedInstitutionKey(null)}
                          className="inline-flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-900 cursor-pointer transition-colors"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          All Institutions
                        </button>
                        <span className="text-slate-300">/</span>
                        <span className="font-bold text-slate-900">
                          {activeInstitutionMeta
                            ? activeInstitutionMeta.name
                            : 'All Institutions (Global)'}
                        </span>
                      </div>
                      {activeInstitutionMeta ? (
                        <button
                          type="button"
                          onClick={() => setSelectedInstitutionKey('all')}
                          className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                        >
                          Show all institutions ({allClassList.length})
                        </button>
                      ) : null}
                    </div>
                  )}

                  {/* Quick Search & Program Pills Bar (handles 30-100+ classes per institution smoothly) */}
                  <div className="bg-white rounded-xl border border-slate-200/80 p-3 space-y-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={scheduleSearch}
                        onChange={(e) => setScheduleSearch(e.target.value)}
                        placeholder="Quick search by class name, code, tutor, or program..."
                        className="w-full pl-8 pr-8 py-1.5 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                      {scheduleSearch ? (
                        <button
                          type="button"
                          aria-label="Clear search"
                          onClick={() => setScheduleSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>

                    {institutionProgramPills.items.length > 1 && (
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        <button
                          type="button"
                          onClick={() => setDraftProgram('All Programs')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                            draftProgram === 'All Programs'
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                          }`}
                        >
                          All ({institutionProgramPills.total})
                        </button>
                        {institutionProgramPills.items.map((pill) => {
                          const isActive = draftProgram === pill.name;
                          return (
                            <button
                              key={pill.name}
                              type="button"
                              onClick={() =>
                                setDraftProgram(isActive ? 'All Programs' : pill.name)
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                              }`}
                            >
                              {pill.name} ({pill.count})
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {unscheduledClasses.length > 0 && (
                    <div className="bg-white rounded-xl border border-amber-200/90 p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                          <div>
                            <h3 className="text-xs font-bold text-slate-900">
                              Needs Schedule ({unscheduledClasses.length})
                            </h3>
                            <p className="text-[11px] text-slate-500">
                              Cohorts created without a day/time yet. Set their schedule so they appear on the calendar.
                            </p>
                          </div>
                        </div>
                        {unscheduledClasses.length > 4 && (
                          <button
                            type="button"
                            onClick={() => setShowAllUnscheduled((prev) => !prev)}
                            className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer shrink-0 self-start sm:self-center"
                          >
                            {showAllUnscheduled
                              ? 'Show less'
                              : `Show all (${unscheduledClasses.length})`}
                          </button>
                        )}
                      </div>

                      <div
                        className={`grid grid-cols-1 md:grid-cols-2 gap-2.5 ${
                          showAllUnscheduled ? 'max-h-[260px] overflow-y-auto pr-1' : ''
                        }`}
                      >
                        {(showAllUnscheduled
                          ? unscheduledClasses
                          : unscheduledClasses.slice(0, 4)
                        ).map((cls) => (
                          <div
                            key={cls.id}
                            onClick={() => setDetailClassId(cls.id)}
                            className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border border-slate-200/80 bg-slate-50/60 hover:bg-white hover:border-indigo-300 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                                  {cls.classCode}
                                </span>
                                <p className="text-xs font-bold text-slate-900 truncate">
                                  {cls.className}
                                </p>
                              </div>
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                {cls.program} · {cls.enrolledCount ?? 0} learners
                                {cls.tutorName ? ` · ${cls.tutorName}` : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingClass(cls);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
                            >
                              Set Schedule
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <ScheduleCalendarGrid
                    events={scopedEvents}
                    viewMode={viewMode}
                    onViewModeChange={setViewMode}
                    weekLabel={weekLabel}
                    selectedDate={selectedDate}
                    onSelectDate={setSelectedDate}
                    onShiftDays={shiftDays}
                    onGoToToday={goToToday}
                    onOpenCreateClass={() => {
                      setEditingClass(null);
                      setPrefillSlot(null);
                      setIsCreateModalOpen(true);
                    }}
                    onSelectEvent={(ev) => {
                      if (ev.classId) setDetailClassId(ev.classId);
                    }}
                    onClickEmptySlot={(dateIso, startHour) => {
                      setEditingClass(null);
                      setPrefillSlot({ date: dateIso, startHour });
                      setIsCreateModalOpen(true);
                    }}
                  />

                  <ClassListTable
                    items={scopedClassList.slice(0, 5)}
                    titleSuffix={
                      activeInstitutionMeta
                        ? `(${activeInstitutionMeta.name})`
                        : '(This Week)'
                    }
                    showViewAll={true}
                    onViewAll={() => setActiveTab('class-list')}
                    onSelectClass={(cls) => setDetailClassId(cls.id)}
                    onEditClass={(cls) => setEditingClass(cls)}
                    onStatusChange={updateClassStatus}
                    onDelete={requestDeleteClass}
                  />
                </>
              )}
            </div>
          )}

          {activeTab === 'class-list' && (
            <ClassListTable
              items={classList}
              titleSuffix="(All Scheduled Sessions)"
              showViewAll={false}
              onSelectClass={(cls) => setDetailClassId(cls.id)}
              onEditClass={(cls) => setEditingClass(cls)}
              onStatusChange={updateClassStatus}
              onDelete={requestDeleteClass}
            />
          )}

          {activeTab === 'tutor-assignment' && (
            <TutorAssignmentTabView
              classes={allClassList}
              canManageTeachers={canManageTeachers}
              tutorOptions={tutorOptions}
              onAssignTeacher={assignTeacherToClass}
            />
          )}

          {activeTab === 'room-platform' && (
            <RoomPlatformTabView
              rooms={rooms}
              onScheduleInRoom={(roomName) => {
                setEditingClass(null);
                setPrefillSlot({ date: '', startHour: 10, room: roomName });
                setIsCreateModalOpen(true);
              }}
            />
          )}

          {activeTab === 'recurring-classes' && (
            <RecurringClassesTabView
              rules={recurringRules}
              onToggleRule={toggleRecurringRule}
              onAddRule={() => setIsRecurringModalOpen(true)}
            />
          )}

          {activeTab === 'calendar-sync' && <AcademicOpsPanel onNotify={showToast} />}
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <ClassesRightSidebar
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPrevMonth={prevMonth}
            onNextMonth={nextMonth}
            programOptions={programOptions}
            tutorOptions={tutorOptions}
            draftProgram={draftProgram}
            onDraftProgramChange={setDraftProgram}
            draftStatus={draftStatus}
            onDraftStatusChange={setDraftStatus}
            draftTutor={draftTutor}
            onDraftTutorChange={setDraftTutor}
            draftType={draftType}
            onDraftTypeChange={setDraftType}
            onApplyFilters={applyFilters}
            onClearAllFilters={clearAllFilters}
            onOpenScheduleClass={() => {
              setEditingClass(null);
              setPrefillSlot(null);
              setIsCreateModalOpen(true);
            }}
            onOpenAssignTutor={() => setIsAssignTutorModalOpen(true)}
            onOpenRecurringClass={() => setIsRecurringModalOpen(true)}
            canManageTeachers={canManageTeachers}
          />
        </div>
      </div>

      {/* Modals */}
      <CreateClassModal
        isOpen={isCreateModalOpen || Boolean(editingClass)}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingClass(null);
          setPrefillSlot(null);
        }}
        onCreate={addClass}
        onUpdate={updateClass}
        editingClass={editingClass}
        prefillSlot={prefillSlot}
        existingClasses={allClassList}
        learners={learnersRoster}
        rooms={rooms}
        programOptions={programOptions}
        tutorOptions={tutorOptions}
        startHourOptions={startHourOptions}
        durationOptions={durationOptions}
        skillOptions={skillOptions}
        canManageTeachers={canManageTeachers}
      />

      <ClassDetailModal
        classItem={detailClass}
        learners={learnersRoster}
        tutorOptions={tutorOptions}
        canManageTeachers={canManageTeachers}
        onClose={() => setDetailClassId(null)}
        onEdit={(cls) => setEditingClass(cls)}
        onStatusChange={updateClassStatus}
        onAssignTeacher={assignTeacherToClass}
      />

      <ConfirmDeleteClassModal
        classItem={deleteTargetClass}
        isDeleting={isDeletingClass}
        onClose={() => {
          if (!isDeletingClass) setDeleteTargetClass(null);
        }}
        onConfirm={confirmDeleteClass}
      />

      <AssignClassTutorModal
        isOpen={isAssignTutorModalOpen}
        onClose={() => setIsAssignTutorModalOpen(false)}
        classes={allClassList}
        tutorOptions={tutorOptions}
        onAssign={assignTeacherToClass}
      />

      <CreateRecurringModal
        isOpen={isRecurringModalOpen}
        onClose={() => setIsRecurringModalOpen(false)}
        programOptions={programOptions}
        tutorOptions={tutorOptions}
        canManageTeachers={canManageTeachers}
        onCreate={addRecurringRule}
      />
    </div>
  );
};

