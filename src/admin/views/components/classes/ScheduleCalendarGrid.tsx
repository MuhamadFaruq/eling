import React from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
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
}

const WEEK_DAY_KEYS: ScheduleEventItem['dayKey'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function buildWeekColumns(selectedDate: Date) {
  const d = new Date(selectedDate);
  const dayOfWeek = d.getDay();
  const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const mon = new Date(d);
  mon.setDate(d.getDate() + diffToMon);

  return WEEK_DAY_KEYS.map((key, idx) => {
    const cur = new Date(mon);
    cur.setDate(mon.getDate() + idx);
    return {
      key,
      label: key,
      dateText: cur.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      dayNum: cur.getDate(),
      fullDate: cur,
    };
  });
}

const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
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
}) => {
  const daysColumns = buildWeekColumns(selectedDate);
  const selectedDay = selectedDate.getDate();
  const activeDayCol =
    daysColumns.find((d) => d.dayNum === selectedDay) ?? daysColumns[0];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onShiftDays(viewMode === 'day' ? -1 : -7)}
              className="w-7 h-7 rounded-lg border border-slate-200/80 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
              aria-label="Previous"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onShiftDays(viewMode === 'day' ? 1 : 7)}
              className="w-7 h-7 rounded-lg border border-slate-200/80 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
              aria-label="Next"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="text-xs sm:text-sm font-extrabold text-slate-800 ml-1">
            {weekLabel}
          </span>

          <button
            type="button"
            onClick={() => {
              onGoToToday();
              onViewModeChange('week');
            }}
            className="px-2.5 py-1 rounded-lg border border-slate-200/80 bg-slate-50/70 hover:bg-slate-100 text-[11px] font-bold text-slate-600 cursor-pointer transition-colors"
          >
            This Week
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Segmented Switch */}
          <div className="inline-flex items-center rounded-xl border border-slate-200/80 bg-slate-50 p-0.5">
            {(['day', 'week', 'month'] as ScheduleViewMode[]).map((mode) => {
              const isActive = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onViewModeChange(mode)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold capitalize transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#10B981] text-white shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>

          {/* Create Class CTA */}
          <button
            type="button"
            onClick={onOpenCreateClass}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Create Class</span>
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
                const isWed = day.key === 'Wed';
                return (
                  <div
                    key={day.key}
                    onClick={() => onSelectDate(day.fullDate)}
                    className={`text-center py-1.5 rounded-t-xl cursor-pointer transition-colors ${
                      isWed ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <p
                      className={`text-xs font-extrabold ${
                        isWed ? 'text-blue-700' : 'text-slate-700'
                      }`}
                    >
                      {day.label}
                    </p>
                    <p
                      className={`text-[10px] font-semibold ${
                        isWed ? 'text-blue-500' : 'text-slate-400'
                      }`}
                    >
                      {day.dateText}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Hourly Timeline & Events */}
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
                const dayEvents = events.filter((ev) => ev.dayKey === day.key);
                const isWed = day.key === 'Wed';

                return (
                  <div
                    key={day.key}
                    className={`relative border-l border-slate-100 ${
                      isWed ? 'bg-blue-50/35' : ''
                    }`}
                  >
                    {/* Horizontal hour lines */}
                    {hours.map((hr) => (
                      <div
                        key={hr}
                        style={{ height: `${HOUR_HEIGHT}px` }}
                        className="border-b border-slate-100/70"
                      />
                    ))}

                    {/* Positioned Event Blocks */}
                    {dayEvents.map((ev) => {
                      const topPx = (ev.startHour - 8) * HOUR_HEIGHT + 2;
                      const heightPx = ev.durationHours * HOUR_HEIGHT - 4;

                      return (
                        <div
                          key={ev.id}
                          style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                          className={`absolute left-1 right-1 rounded-xl border-l-[3px] px-2 py-1.5 shadow-2xs overflow-hidden flex flex-col justify-center ${cardColorMap[ev.color]}`}
                        >
                          <span className="text-[9px] font-semibold text-slate-500 leading-tight truncate">
                            {ev.timeLabel}
                          </span>
                          <p className="text-[10.5px] font-extrabold leading-tight truncate mt-0.5">
                            {ev.title}
                          </p>
                          <p className="text-[9.5px] font-semibold text-slate-600 leading-tight truncate">
                            {ev.code}
                          </p>
                          <p className="text-[9.5px] font-medium text-slate-500 leading-tight truncate">
                            {ev.tutor}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Day View */}
      {viewMode === 'day' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-blue-50/60 border border-blue-100">
            <span className="text-xs font-extrabold text-blue-800">
              {activeDayCol.label}, {activeDayCol.dateText}, 2025
            </span>
            <span className="text-[11px] font-semibold text-blue-600">
              {events.filter((e) => e.dayKey === activeDayCol.key).length}{' '}
              sessions scheduled
            </span>
          </div>

          <div className="space-y-2.5">
            {events
              .filter((e) => e.dayKey === activeDayCol.key)
              .map((ev) => (
                <div
                  key={ev.id}
                  className={`p-3.5 rounded-xl border-l-4 flex items-center justify-between ${cardColorMap[ev.color]}`}
                >
                  <div>
                    <p className="text-xs font-extrabold">{ev.title}</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {ev.code} &bull; Tutor: {ev.tutor} &bull; {ev.mode}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-slate-700">
                    {ev.timeLabel}
                  </span>
                </div>
              ))}
          </div>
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
          {Array.from(
            { length: new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0).getDate() },
            (_, i) => i + 1
          ).map((day) => {
            const cellDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), day);
            const hasSession = events.length > 0 && cellDate.getDay() !== 0;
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
                {hasSession && (
                  <span className="mt-1 inline-block px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[9px] font-bold">
                    2–3 classes
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

