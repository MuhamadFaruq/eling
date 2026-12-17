import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Layers, Plus, Video, X } from 'lucide-react';
import {
  ScheduleCardColor,
  ScheduleEventItem,
  ScheduleViewMode,
} from '../../../models/classesModel';

interface ScheduleCalendarGridProps {
  events: ScheduleEventItem[];
  viewMode: ScheduleViewMode;
  onViewModeChange: (mode: ScheduleViewMode) => void;
  weekLabel: string;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onShiftDays: (delta: number) => void;
  onGoToToday: () => void;
  onOpenCreateClass: () => void;
  onSelectEvent?: (ev: ScheduleEventItem) => void;
  onClickEmptySlot?: (dateIso: string, startHour: number) => void;
}

const WEEK_DAY_KEYS: ScheduleEventItem['dayKey'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatDateIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function matchesDay(
  ev: ScheduleEventItem,
  dayIso: string,
  dayKey: ScheduleEventItem['dayKey'] | 'Sun',
): boolean {
  if (ev.scheduleDate) return ev.scheduleDate === dayIso;
  if (dayKey === 'Sun') return false;
  return ev.dayKey === dayKey;
}

function groupOverlapClusters(dayEvents: ScheduleEventItem[]): ScheduleEventItem[][] {
  const sorted = [...dayEvents].sort((a, b) => a.startHour - b.startHour);
  const clusters: ScheduleEventItem[][] = [];
  let current: ScheduleEventItem[] = [];
  let clusterEnd = -1;

  for (const ev of sorted) {
    const start = Math.max(7, Math.min(20, ev.startHour));
    const end = start + Math.max(0.75, ev.durationHours);
    if (current.length === 0) {
      current = [ev];
      clusterEnd = end;
    } else if (start < clusterEnd) {
      current.push(ev);
      clusterEnd = Math.max(clusterEnd, end);
    } else {
      clusters.push(current);
      current = [ev];
      clusterEnd = end;
    }
  }
  if (current.length > 0) clusters.push(current);
  return clusters;
}

function buildWeekColumns(selectedDate: Date) {
  const d = new Date(selectedDate);
  const dayOfWeek = d.getDay();
  const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const mon = new Date(d);
  mon.setDate(d.getDate() + diffToMon);
  const todayIso = formatDateIso(new Date());

  return WEEK_DAY_KEYS.map((key, idx) => {
    const cur = new Date(mon);
    cur.setDate(mon.getDate() + idx);
    const iso = formatDateIso(cur);
    return {
      key,
      label: key,
      dateText: cur.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      dayNum: cur.getDate(),
      fullDate: cur,
      iso,
      isToday: iso === todayIso,
    };
  });
}

const hours = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const HOUR_HEIGHT = 44;

const cardColorMap: Record<ScheduleCardColor, string> = {
  blue: 'bg-[#E3F2FD] border-l-blue-500 text-slate-800',
  emerald: 'bg-[#DCFCE7] border-l-emerald-500 text-slate-800',
  amber: 'bg-[#FEF3C7] border-l-amber-500 text-slate-800',
  pink: 'bg-[#FCE7F3] border-l-pink-500 text-slate-800',
  purple: 'bg-[#EDE9FE] border-l-purple-500 text-slate-800',
  sky: 'bg-[#E0F2FE] border-l-sky-500 text-slate-800',
};

export const ScheduleCalendarGrid: React.FC<ScheduleCalendarGridProps> = ({
  events,
  viewMode,
  onViewModeChange,
  weekLabel,
  selectedDate,
  onSelectDate,
  onShiftDays,
  onGoToToday,
  onOpenCreateClass,
  onSelectEvent,
  onClickEmptySlot,
}) => {
  const [overflowSlot, setOverflowSlot] = useState<{
    dayLabel: string;
    events: ScheduleEventItem[];
  } | null>(null);

  useEffect(() => {
    if (!overflowSlot) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverflowSlot(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overflowSlot]);

  const daysColumns = buildWeekColumns(selectedDate);
  const selectedIso = formatDateIso(selectedDate);
  const selectedDay = selectedDate.getDate();
  const activeDayCol =
    daysColumns.find((d) => d.iso === selectedIso) ??
    daysColumns.find((d) => d.dayNum === selectedDay) ??
    daysColumns[0];

  const dayViewEvents = events
    .filter((ev) => matchesDay(ev, activeDayCol.iso, activeDayCol.key))
    .sort((a, b) => a.startHour - b.startHour);

  const monthYear = selectedDate.getFullYear();
  const monthIndex = selectedDate.getMonth();
  const firstWeekdayOfMonth = new Date(monthYear, monthIndex, 1).getDay();
  const daysInMonth = new Date(monthYear, monthIndex + 1, 0).getDate();

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onShiftDays(viewMode === 'day' ? -1 : -7)}
              className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer transition-colors"
              aria-label="Previous"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onShiftDays(viewMode === 'day' ? 1 : 7)}
              className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer transition-colors"
              aria-label="Next"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="text-xs sm:text-sm font-bold text-slate-900 ml-1 tabular-nums">
            {weekLabel}
          </span>

          <button
            type="button"
            onClick={() => {
              onGoToToday();
              onViewModeChange('week');
            }}
            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-600 cursor-pointer transition-colors"
          >
            Today
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Segmented Switch (Notion/Linear style) */}
          <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5">
            {(['day', 'week', 'month'] as ScheduleViewMode[]).map((mode) => {
              const isActive = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onViewModeChange(mode)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>

          {/* Create Class CTA (visible on smaller viewports where right sidebar stacks below) */}
          <button
            type="button"
            onClick={onOpenCreateClass}
            className="xl:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>New Class</span>
          </button>
        </div>
      </div>

      {/* Week View Grid */}
      {viewMode === 'week' && (
        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            {/* Day Header Row */}
            <div className="grid grid-cols-[54px_repeat(6,minmax(0,1fr))] border-b border-slate-100 pb-2">
              <div />
              {daysColumns.map((day) => {
                const isHighlighted = day.isToday;
                const count = events.filter((ev) => matchesDay(ev, day.iso, day.key)).length;
                return (
                  <div
                    key={day.key}
                    onClick={() => {
                      onSelectDate(day.fullDate);
                      onViewModeChange('day');
                    }}
                    title="Click to inspect full day schedule"
                    className={`text-center py-1.5 rounded-t-xl cursor-pointer transition-colors ${
                      isHighlighted ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <p
                      className={`text-xs font-extrabold ${
                        isHighlighted ? 'text-blue-700' : 'text-slate-700'
                      }`}
                    >
                      {day.label}
                    </p>
                    <p
                      className={`text-[10px] font-semibold ${
                        isHighlighted ? 'text-blue-500' : 'text-slate-400'
                      }`}
                    >
                      {day.dateText}
                      {count > 0 ? ` · ${count}` : ''}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Hourly Timeline & Events */}
            <div className="max-h-[460px] overflow-y-auto">
              <div
                className="grid grid-cols-[54px_repeat(6,minmax(0,1fr))] relative"
                style={{ height: `${hours.length * HOUR_HEIGHT}px` }}
              >
                {/* Left Hour Axis */}
                <div className="relative">
                  {hours.map((hr, idx) => (
                    <div
                      key={hr}
                      style={{ height: `${HOUR_HEIGHT}px` }}
                      className="text-[10px] font-semibold text-slate-400 pr-2 text-right leading-none pt-1"
                    >
                      {idx >= 0 ? `${String(hr).padStart(2, '0')}:00` : ''}
                    </div>
                  ))}
                </div>

                {/* 6 Day Columns */}
                {daysColumns.map((day) => {
                  const dayEvents = events.filter((ev) => matchesDay(ev, day.iso, day.key));
                  const clusters = groupOverlapClusters(dayEvents);
                  const isHighlighted = day.isToday;

                  return (
                    <div
                      key={day.key}
                      className={`relative border-l border-slate-100 ${
                        isHighlighted ? 'bg-blue-50/35' : ''
                      }`}
                    >
                      {/* Clickable empty hour slots */}
                      {hours.map((hr) => (
                        <div
                          key={hr}
                          onClick={() => onClickEmptySlot?.(day.iso, hr)}
                          title={`Click to schedule class on ${day.dateText} at ${String(hr).padStart(2, '0')}:00`}
                          style={{ height: `${HOUR_HEIGHT}px` }}
                          className="border-b border-slate-100/70 hover:bg-emerald-50/40 cursor-pointer transition-colors"
                        />
                      ))}

                      {/* Positioned Event Clusters (Side-by-side up to 2, +N more overflow for 3+) */}
                      {clusters.map((cluster) => {
                        if (cluster.length === 1) {
                          const ev = cluster[0]!;
                          const clampedStart = Math.max(7, Math.min(20, ev.startHour));
                          const topPx = (clampedStart - 7) * HOUR_HEIGHT + 2;
                          const heightPx = Math.max(40, ev.durationHours * HOUR_HEIGHT - 4);
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectEvent?.(ev);
                              }}
                              title={
                                ev.meetingUrl
                                  ? `${ev.title} (${ev.timeLabel}) • Meeting: ${ev.meetingUrl}`
                                  : `${ev.title} (${ev.timeLabel})`
                              }
                              style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                              className={`absolute left-1 right-1 rounded-xl border-l-[3px] px-2 py-1.5 shadow-2xs hover:shadow-md hover:brightness-95 transition-all overflow-hidden flex flex-col justify-center text-left cursor-pointer ${cardColorMap[ev.color]}`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] font-semibold text-slate-500 leading-tight truncate">
                                  {ev.timeLabel}
                                </span>
                                {ev.meetingUrl && (
                                  <Video className="w-2.5 h-2.5 text-blue-600 shrink-0" />
                                )}
                              </div>
                              <p className="text-[10.5px] font-extrabold leading-tight truncate mt-0.5">
                                {ev.title}
                              </p>
                              <p className="text-[9.5px] font-semibold text-slate-600 leading-tight truncate">
                                {ev.code}
                              </p>
                              <p className="text-[9.5px] font-medium text-slate-500 leading-tight truncate">
                                {ev.tutor}
                              </p>
                            </button>
                          );
                        }

                        if (cluster.length === 2) {
                          return cluster.map((ev, idx) => {
                            const clampedStart = Math.max(7, Math.min(20, ev.startHour));
                            const topPx = (clampedStart - 7) * HOUR_HEIGHT + 2;
                            const heightPx = Math.max(40, ev.durationHours * HOUR_HEIGHT - 4);
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectEvent?.(ev);
                                }}
                                title={`${ev.title} (${ev.timeLabel}) • ${ev.tutor}`}
                                style={{
                                  top: `${topPx}px`,
                                  height: `${heightPx}px`,
                                  left: idx === 0 ? '3px' : 'calc(50% + 1px)',
                                  width: 'calc(50% - 4px)',
                                }}
                                className={`absolute rounded-lg border-l-[3px] px-1.5 py-1 shadow-2xs hover:shadow-md hover:brightness-95 transition-all overflow-hidden flex flex-col justify-center text-left cursor-pointer ${cardColorMap[ev.color]}`}
                              >
                                <span className="text-[8.5px] font-semibold text-slate-500 leading-tight truncate">
                                  {ev.timeLabel}
                                </span>
                                <p className="text-[9.5px] font-extrabold leading-tight truncate">
                                  {ev.title}
                                </p>
                                <p className="text-[8.5px] font-medium text-slate-500 leading-tight truncate">
                                  {ev.code}
                                </p>
                              </button>
                            );
                          });
                        }

                        // 3+ overlapping classes -> show first class + "+N more" trigger
                        const primary = cluster[0]!;
                        const extraCount = cluster.length - 1;
                        const clampedStart = Math.max(7, Math.min(20, primary.startHour));
                        const topPx = (clampedStart - 7) * HOUR_HEIGHT + 2;
                        const heightPx = Math.max(40, primary.durationHours * HOUR_HEIGHT - 4);

                        return (
                          <React.Fragment key={`cluster-${primary.id}`}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectEvent?.(primary);
                              }}
                              title={`${primary.title} (${primary.timeLabel}) • ${primary.tutor}`}
                              style={{
                                top: `${topPx}px`,
                                height: `${heightPx}px`,
                                left: '3px',
                                width: 'calc(54% - 4px)',
                              }}
                              className={`absolute rounded-lg border-l-[3px] px-1.5 py-1 shadow-2xs hover:shadow-md hover:brightness-95 transition-all overflow-hidden flex flex-col justify-center text-left cursor-pointer ${cardColorMap[primary.color]}`}
                            >
                              <span className="text-[8.5px] font-semibold text-slate-500 leading-tight truncate">
                                {primary.timeLabel}
                              </span>
                              <p className="text-[9.5px] font-extrabold leading-tight truncate">
                                {primary.title}
                              </p>
                              <p className="text-[8.5px] font-medium text-slate-500 leading-tight truncate">
                                {primary.code}
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOverflowSlot({
                                  dayLabel: `${day.label}, ${day.dateText}`,
                                  events: cluster,
                                });
                              }}
                              title={`View all ${cluster.length} parallel classes in this slot`}
                              style={{
                                top: `${topPx}px`,
                                height: `${Math.min(heightPx, 42)}px`,
                                left: 'calc(54% + 1px)',
                                width: 'calc(46% - 4px)',
                              }}
                              className="absolute rounded-lg bg-[#111C4E] hover:bg-blue-700 text-white px-1.5 py-1 shadow-xs flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
                            >
                              <span className="text-[10px] font-extrabold leading-none">
                                +{extraCount}
                              </span>
                              <span className="text-[8px] font-semibold text-blue-100 leading-tight mt-0.5">
                                more
                              </span>
                            </button>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Day View */}
      {viewMode === 'day' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-blue-50/60 border border-blue-100">
            <span className="text-xs font-extrabold text-blue-800">
              {activeDayCol.label}, {activeDayCol.dateText}, {selectedDate.getFullYear()}
            </span>
            <span className="text-[11px] font-semibold text-blue-600">
              {dayViewEvents.length} {dayViewEvents.length === 1 ? 'session' : 'sessions'} scheduled
            </span>
          </div>

          {dayViewEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-8 text-center">
              <p className="text-xs font-bold text-slate-600">No classes scheduled on this day</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Click &ldquo;Create Class&rdquo; above to add a session for {activeDayCol.dateText}.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {dayViewEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectEvent?.(ev)}
                  className={`w-full text-left p-3.5 rounded-xl border-l-4 flex items-center justify-between gap-3 cursor-pointer hover:brightness-95 transition-all ${cardColorMap[ev.color]}`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">{ev.title}</p>
                    <p className="text-[11px] text-slate-600 mt-0.5 truncate">
                      {ev.code} &bull; Teacher: {ev.tutor} &bull; {ev.mode}
                      {ev.institutionName ? ` • ${ev.institutionName}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {ev.meetingUrl && (
                      <a
                        href={ev.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10.5px] font-bold"
                      >
                        <Video className="w-3 h-3" />
                        <span>Join</span>
                      </a>
                    )}
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      {ev.timeLabel}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Month View */}
      {viewMode === 'month' && (
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div
              key={d}
              className="py-1.5 text-[10.5px] font-bold text-slate-400"
            >
              {d}
            </div>
          ))}
          {Array.from({ length: firstWeekdayOfMonth }, (_, i) => (
            <div key={`blank-${i}`} className="min-h-[56px] rounded-xl bg-slate-50/40" />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
            const cellDate = new Date(monthYear, monthIndex, day);
            const dayNames: Array<'Sun' | ScheduleEventItem['dayKey']> = [
              'Sun',
              'Mon',
              'Tue',
              'Wed',
              'Thu',
              'Fri',
              'Sat',
            ];
            const cellDayKey = dayNames[cellDate.getDay()]!;
            const cellIso = formatDateIso(cellDate);
            const dayCount = events.filter((ev) => matchesDay(ev, cellIso, cellDayKey)).length;
            const isSelected = day === selectedDay;
            return (
              <div
                key={day}
                onClick={() => {
                  onSelectDate(cellDate);
                  onViewModeChange('day');
                }}
                className={`p-2 rounded-xl border text-left min-h-[56px] cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-emerald-400 bg-emerald-50/50'
                    : 'border-slate-100 hover:bg-slate-50'
                }`}
              >
                <span className="text-[11px] font-bold text-slate-700 block">
                  {day}
                </span>
                {dayCount > 0 && (
                  <span className="mt-1 inline-block px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[9px] font-bold">
                    {dayCount} {dayCount === 1 ? 'class' : 'classes'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Parallel Classes Slot Overflow Modal */}
      {overflowSlot ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="slot-overflow-title"
          onClick={() => setOverflowSlot(null)}
          className="fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col"
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" />
                <div>
                  <h3 id="slot-overflow-title" className="text-sm font-extrabold text-[#111C4E]">
                    Parallel Classes · {overflowSlot.dayLabel}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {overflowSlot.events.length} classes scheduled in overlapping time slots
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close parallel classes list"
                onClick={() => setOverflowSlot(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5">
              {overflowSlot.events.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    setOverflowSlot(null);
                    onSelectEvent?.(ev);
                  }}
                  className={`w-full text-left p-3 rounded-xl border-l-4 flex items-center justify-between gap-3 hover:brightness-95 transition-all cursor-pointer ${cardColorMap[ev.color]}`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">{ev.title}</p>
                    <p className="text-[11px] text-slate-600 mt-0.5 truncate">
                      {ev.code} &bull; {ev.tutor} &bull; {ev.mode}
                    </p>
                    {ev.institutionName && (
                      <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                        {ev.institutionName}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-bold text-slate-700 whitespace-nowrap shrink-0">
                    {ev.timeLabel}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex justify-end px-5 py-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setOverflowSlot(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

