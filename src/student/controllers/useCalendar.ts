import { useEffect, useState } from 'react';
import { CalendarTab, EventCategory, CalendarEvent } from '../models/calendarModel';
import { studentApi } from '../services/studentApi';

function isoFromDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const useCalendar = (initialTab: CalendarTab = 'monthly') => {
  const [activeTab, setActiveTab] = useState<CalendarTab>(initialTab);
  const [selectedCategory, setSelectedCategory] = useState<EventCategory>('all');
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedIso, setSelectedIso] = useState(() => isoFromDate(new Date()));
  const [deadlineFilter, setDeadlineFilter] = useState<string>('all');
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    studentApi
      .getCalendar()
      .then((res) => {
        if (!active) return;
        const next = res?.success && Array.isArray(res.data?.events) ? res.data.events : [];
        setEvents(next);
        const today = isoFromDate(new Date());
        setSelectedEvent(next.find((event: CalendarEvent) => event.date === today) || next[0] || null);
      })
      .catch(() => {
        if (active) setEvents([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const shiftMonth = (direction: -1 | 1) => {
    setCursor((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1));
  };

  const shiftWeek = (direction: -1 | 1) => {
    setCursor((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + direction * 7);
      return next;
    });
  };

  const goToday = () => {
    const today = new Date();
    setCursor(today);
    setSelectedIso(isoFromDate(today));
  };

  const selectEventById = (id: string) => {
    const found = events.find((event) => event.id === id);
    if (!found) return;
    setSelectedEvent(found);
    setSelectedIso(found.date);
    const parsed = new Date(`${found.date}T12:00:00`);
    if (!Number.isNaN(parsed.getTime())) setCursor(parsed);
  };

  const markEventCompleted = (id: string) => {
    setEvents((prev) => prev.map((event) => (event.id === id ? { ...event, status: 'completed' } : event)));
    setSelectedEvent((prev) => (prev?.id === id ? { ...prev, status: 'completed' } : prev));
  };

  const filteredEvents = events.filter((event) => selectedCategory === 'all' || event.category === selectedCategory);

  return {
    activeTab,
    setActiveTab,
    selectedCategory,
    setSelectedCategory,
    selectedDay: Number(selectedIso.slice(8, 10)),
    selectedIso,
    setSelectedIso,
    setSelectedDay: (day: number) => {
      const next = new Date(cursor.getFullYear(), cursor.getMonth(), day);
      setSelectedIso(isoFromDate(next));
    },
    cursor,
    currentMonth: cursor.toLocaleDateString('en-US', { month: 'long' }),
    currentYear: cursor.getFullYear(),
    shiftMonth,
    shiftWeek,
    goToday,
    events,
    filteredEvents,
    selectedEvent,
    setSelectedEvent,
    selectEventById,
    markEventCompleted,
    deadlineFilter,
    setDeadlineFilter,
    loading,
  };
};
