import type { TeachingScheduleItem } from '../models/teacherModel';

export interface PlacedSession {
  id: string;
  sourceId: string;
  className: string;
  classCode: string;
  program: string;
  topic: string;
  time: string;
  day: string;
  roomPlatform: string;
  meetingLink?: string;
  enrolledStudents: number;
  status: TeachingScheduleItem['status'];
  pendingCount: number;
  dateIso: string;
  startHour: number;
  durationHours: number;
}

const WEEKDAY_KEYS: { index: number; pattern: RegExp }[] = [
  { index: 0, pattern: /\b(mon|monday|senin)\b/i },
  { index: 1, pattern: /\b(tue|tues|tuesday|selasa)\b/i },
  { index: 2, pattern: /\b(wed|wednesday|rabu)\b/i },
  { index: 3, pattern: /\b(thu|thur|thurs|thursday|kamis)\b/i },
  { index: 4, pattern: /\b(fri|friday|jumat|jum['’]?at)\b/i },
  { index: 5, pattern: /\b(sat|saturday|sabtu)\b/i },
  { index: 6, pattern: /\b(sun|sunday|minggu)\b/i },
];

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

export function formatIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function startOfWeek(date: Date): Date {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function specificDateFromLabel(label: string): string | null {
  const iso = label.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const named = label.match(/\b([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})\b/);
  if (!named) return null;
  const month = MONTHS[named[1].slice(0, 3).toLowerCase()];
  if (month == null) return null;
  const day = Number(named[2]);
  const year = Number(named[3]);
  const dt = new Date(year, month, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month || dt.getDate() !== day) return null;
  return formatIso(dt);
}

function weekdayIndexes(label: string): number[] {
  return WEEKDAY_KEYS.filter((day) => day.pattern.test(label)).map((day) => day.index);
}

function parseTimeRange(value: string): { startHour: number; durationHours: number } {
  const matches = [...String(value || '').matchAll(/(\d{1,2}):(\d{2})/g)];
  if (matches.length === 0) return { startHour: 8, durationHours: 1.5 };
  const startH = Number(matches[0][1]);
  const startM = Number(matches[0][2]);
  const startHour = startH + startM / 60;
  if (matches[1]) {
    const end = Number(matches[1][1]) * 60 + Number(matches[1][2]);
    const start = startH * 60 + startM;
    const diff = end - start;
    if (diff > 0 && diff <= 360) return { startHour, durationHours: diff / 60 };
  }
  return { startHour, durationHours: 1.5 };
}

export function occursOn(session: TeachingScheduleItem, date: Date): boolean {
  const labeled = specificDateFromLabel(session.day || '');
  if (labeled) return labeled === formatIso(date);
  const weekdays = weekdayIndexes(session.day || '');
  if (weekdays.length > 0) return weekdays.includes((date.getDay() + 6) % 7);
  const stored = session.scheduleDate ? String(session.scheduleDate).slice(0, 10) : '';
  return stored === formatIso(date);
}

export function sessionsOnDate(sessions: TeachingScheduleItem[], date: Date): PlacedSession[] {
  const iso = formatIso(date);
  return sessions
    .filter((session) => occursOn(session, date))
    .map((session) => {
      const time = parseTimeRange(session.time);
      return {
        id: `${session.id}-${iso}`,
        sourceId: session.id,
        className: session.className,
        classCode: session.classCode,
        program: session.program,
        topic: session.topic,
        time: session.time,
        day: session.day,
        roomPlatform: session.roomPlatform,
        meetingLink: session.meetingLink,
        enrolledStudents: Number(session.enrolledStudents || 0),
        status: session.status,
        pendingCount: Number(session.pendingCount || 0),
        dateIso: iso,
        startHour: time.startHour,
        durationHours: time.durationHours,
      };
    })
    .sort((a, b) => a.startHour - b.startHour || a.className.localeCompare(b.className));
}
