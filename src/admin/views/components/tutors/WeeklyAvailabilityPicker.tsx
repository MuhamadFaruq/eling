import React, { useMemo } from 'react';
import { Clock } from 'lucide-react';

export const DAY_CODES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type DayCode = (typeof DAY_CODES)[number];

export interface ParsedAvailability {
  days: DayCode[];
  start: string;
  end: string;
}

const DAY_INDEX = new Map<DayCode, number>(DAY_CODES.map((d, i) => [d, i]));

const PRESETS: { label: string; days: DayCode[] }[] = [
  { label: 'Weekdays', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
  { label: 'Mon–Sat', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
  { label: 'Weekend', days: ['Sat', 'Sun'] },
];

export function parseAvailabilityString(value?: string): ParsedAvailability {
  const raw = String(value || '').trim();
  const timeMatch = raw.match(/(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})/);
  const padTime = (t: string) => {
    const [h, m] = t.split(':');
    return `${String(Number(h) || 0).padStart(2, '0')}:${String(Number(m) || 0).padStart(2, '0')}`;
  };
  const start = timeMatch ? padTime(timeMatch[1]!) : '09:00';
  const end = timeMatch ? padTime(timeMatch[2]!) : '17:00';

  const daySet = new Set<DayCode>();
  // Match day ranges like "Mon–Fri" or "Tue-Sat"
  const rangeRegex = /\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*[–—-]\s*(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = rangeRegex.exec(raw)) !== null) {
    const fromCode = (match[1]![0]!.toUpperCase() + match[1]!.slice(1, 3).toLowerCase()) as DayCode;
    const toCode = (match[2]![0]!.toUpperCase() + match[2]!.slice(1, 3).toLowerCase()) as DayCode;
    const fromIdx = DAY_INDEX.get(fromCode);
    const toIdx = DAY_INDEX.get(toCode);
    if (fromIdx !== undefined && toIdx !== undefined) {
      if (fromIdx <= toIdx) {
        for (let i = fromIdx; i <= toIdx; i++) daySet.add(DAY_CODES[i]!);
      } else {
        for (let i = fromIdx; i < DAY_CODES.length; i++) daySet.add(DAY_CODES[i]!);
        for (let i = 0; i <= toIdx; i++) daySet.add(DAY_CODES[i]!);
      }
    }
  }

  // Match standalone day tokens like "Mon, Wed, Fri"
  const tokenRegex = /\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/gi;
  while ((match = tokenRegex.exec(raw)) !== null) {
    const code = (match[1]![0]!.toUpperCase() + match[1]!.slice(1, 3).toLowerCase()) as DayCode;
    if (DAY_INDEX.has(code)) daySet.add(code);
  }

  const days =
    daySet.size > 0
      ? DAY_CODES.filter((d) => daySet.has(d))
      : (['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as DayCode[]);

  return { days, start, end };
}

export function formatAvailabilityString(days: DayCode[], start: string, end: string): string {
  const ordered = DAY_CODES.filter((d) => days.includes(d));
  const safeDays: DayCode[] = ordered.length > 0 ? ordered : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

  const parts: string[] = [];
  let i = 0;
  while (i < safeDays.length) {
    const startIdx = DAY_INDEX.get(safeDays[i]!)!;
    let j = i;
    while (
      j + 1 < safeDays.length &&
      DAY_INDEX.get(safeDays[j + 1]!) === DAY_INDEX.get(safeDays[j]!)! + 1
    ) {
      j++;
    }
    const runLen = j - i + 1;
    if (runLen >= 3) {
      parts.push(`${DAY_CODES[startIdx]}–${safeDays[j]}`);
    } else {
      for (let k = i; k <= j; k++) parts.push(safeDays[k]!);
    }
    i = j + 1;
  }

  return `${parts.join(', ')}, ${start}–${end}`;
}

export function isAvailabilityValid(value: string): boolean {
  const { days, start, end } = parseAvailabilityString(value);
  return days.length > 0 && start < end;
}

interface WeeklyAvailabilityPickerProps {
  value: string;
  onChange: (nextValue: string) => void;
  compact?: boolean;
  accent?: 'emerald' | 'blue' | 'amber';
}

export const WeeklyAvailabilityPicker: React.FC<WeeklyAvailabilityPickerProps> = ({
  value,
  onChange,
  compact = false,
  accent = 'emerald',
}) => {
  const parsed = useMemo(() => parseAvailabilityString(value), [value]);
  const timeInvalid = parsed.start >= parsed.end;

  const activePillClass =
    accent === 'blue'
      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
      : accent === 'amber'
        ? 'bg-amber-500 text-white border-amber-500 shadow-2xs'
        : 'bg-emerald-600 text-white border-emerald-600 shadow-2xs';

  const toggleDay = (day: DayCode) => {
    const exists = parsed.days.includes(day);
    if (exists && parsed.days.length === 1) return; // Keep at least 1 day selected
    const nextDays = exists
      ? parsed.days.filter((d) => d !== day)
      : [...parsed.days, day];
    onChange(formatAvailabilityString(nextDays, parsed.start, parsed.end));
  };

  const applyPreset = (days: DayCode[]) => {
    onChange(formatAvailabilityString(days, parsed.start, parsed.end));
  };

  const updateStart = (nextStart: string) => {
    if (!nextStart) return;
    onChange(formatAvailabilityString(parsed.days, nextStart, parsed.end));
  };

  const updateEnd = (nextEnd: string) => {
    if (!nextEnd) return;
    onChange(formatAvailabilityString(parsed.days, parsed.start, nextEnd));
  };

  return (
    <div
      className={`rounded-xl border border-slate-200/90 bg-slate-50/70 ${
        compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'
      }`}
    >
      {/* Presets & Live Formatted Preview */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          {PRESETS.map((preset) => {
            const isMatch =
              preset.days.length === parsed.days.length &&
              preset.days.every((d) => parsed.days.includes(d));
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset.days)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                  isMatch
                    ? 'bg-slate-800 text-white'
                    : 'bg-white text-slate-500 border border-slate-200 hover:text-slate-700'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-600">
          <Clock className="w-3 h-3 text-slate-400" />
          <span>{formatAvailabilityString(parsed.days, parsed.start, parsed.end)}</span>
        </span>
      </div>

      {/* 7 Day Pills */}
      <div className="grid grid-cols-7 gap-1">
        {DAY_CODES.map((day) => {
          const active = parsed.days.includes(day);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={active}
              onClick={() => toggleDay(day)}
              className={`py-1.5 rounded-lg border text-[11px] font-bold transition-all cursor-pointer ${
                active
                  ? activePillClass
                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* Start & End Time Range */}
      <div className="grid grid-cols-2 gap-2">
        <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px]">
          <span className="font-bold text-slate-500">Start</span>
          <input
            type="time"
            value={parsed.start}
            onChange={(e) => updateStart(e.target.value)}
            className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px]">
          <span className="font-bold text-slate-500">End</span>
          <input
            type="time"
            value={parsed.end}
            onChange={(e) => updateEnd(e.target.value)}
            className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
          />
        </label>
      </div>

      {timeInvalid && (
        <p className="text-[10.5px] font-semibold text-rose-600">
          End time must be later than start time.
        </p>
      )}
    </div>
  );
};
