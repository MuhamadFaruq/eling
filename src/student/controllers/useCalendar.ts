import { useState, useEffect } from 'react';
import { CalendarTab, EventCategory, CalendarEvent } from '../models/calendarModel';
import { studentApi } from '../services/studentApi';

export const useCalendar = (initialTab: CalendarTab = 'monthly') => {
  const [activeTab, setActiveTab] = useState<CalendarTab>(initialTab);
  const [selectedCategory, setSelectedCategory] = useState<EventCategory>('all');
  const [selectedDay, setSelectedDay] = useState<number>(14);
  const [deadlineFilter, setDeadlineFilter] = useState<string>('all');

  // Month navigation: March 2025
  const [currentMonth] = useState('March');
  const [currentYear] = useState(2025);

  // Full Events List matching Slide 13 & 14
  const [events, setEvents] = useState<CalendarEvent[]>([
    {
      id: 'ev-1',
      title: 'Grammar Quiz',
      category: 'quiz',
      categoryLabel: 'Quiz',
      unit: 'Unit 2',
      date: '2025-02-27',
      dayNumber: 27,
      month: 1, // Feb
      year: 2025,
      timeText: 'Due 11:59 PM',
      duration: '20 minutes',
      description: 'Past tenses and irregular verbs assessment.',
      status: 'completed',
    },
    {
      id: 'ev-2',
      title: 'Unit 3 Assignment',
      category: 'assignment',
      categoryLabel: 'Assignment',
      unit: 'Unit 3',
      date: '2025-03-03',
      dayNumber: 3,
      month: 2, // March
      year: 2025,
      timeText: 'Due 11:59 PM',
      duration: '1 hour',
      description: 'Paragraph writing about everyday lifestyle.',
      status: 'completed',
    },
    {
      id: 'ev-3',
      title: 'Meet Eling Speaking Practice',
      category: 'meet-eling',
      categoryLabel: 'Meet Eling',
      unit: 'Speaking Skill',
      date: '2025-03-04',
      dayNumber: 4,
      month: 2,
      year: 2025,
      timeText: '2:00 - 3:00 PM',
      duration: '60 minutes',
      description: 'AI speaking simulation for campus routines.',
      status: 'completed',
    },
    {
      id: 'ev-4',
      title: 'Group Project Discussion',
      category: 'group-work',
      categoryLabel: 'Group Work',
      unit: 'Unit 3',
      date: '2025-03-06',
      dayNumber: 6,
      month: 2,
      year: 2025,
      timeText: '1:00 - 2:00 PM',
      duration: '60 minutes',
      description: 'Group sync on campus observations presentation.',
      status: 'completed',
    },
    {
      id: 'ev-5',
      title: 'Achievement Test 1',
      category: 'achievement',
      categoryLabel: 'Achievement Test',
      unit: 'Unit 1-3',
      date: '2025-03-10',
      dayNumber: 10,
      month: 2,
      year: 2025,
      timeText: '8:00 - 10:00 AM',
      duration: '120 minutes',
      description: 'Midterm milestone assessment testing grammar, vocabulary, and reading.',
      status: 'completed',
      actionText: 'Review Test',
    },
    {
      id: 'ev-6',
      title: 'Writing Assignment',
      category: 'assignment',
      categoryLabel: 'Assignment',
      unit: 'Unit 4',
      date: '2025-03-12',
      dayNumber: 12,
      month: 2,
      year: 2025,
      timeText: 'Due 11:59 PM',
      duration: '45 minutes',
      description: 'Submit descriptive essay on travel experience.',
      status: 'completed',
    },
    {
      id: 'ev-7',
      title: 'Listening Quiz',
      category: 'quiz',
      categoryLabel: 'Quiz',
      unit: 'Unit 3: Daily Life',
      date: '2025-03-14',
      dayNumber: 14,
      month: 2,
      year: 2025,
      timeText: 'Due 11:59 PM',
      duration: '30 minutes',
      description:
        'This quiz covers listening comprehension on daily routines and activities.',
      topics: ['Daily activities', 'Time expressions', 'Short conversations'],
      relatedMaterials: 'Unit 3 – Listening Practice',
      status: 'upcoming',
      actionText: 'Go to Quiz',
    },
    {
      id: 'ev-8',
      title: 'Review Session (Meet Eling)',
      category: 'meet-eling',
      categoryLabel: 'Meet Eling',
      unit: 'Speaking Practice',
      date: '2025-03-18',
      dayNumber: 18,
      month: 2,
      year: 2025,
      timeText: '3:00 - 4:00 PM',
      duration: '60 minutes',
      description: 'Personalized voice practice addressing pronunciation errors.',
      status: 'upcoming',
    },
    {
      id: 'ev-9',
      title: 'Group Presentation',
      category: 'group-work',
      categoryLabel: 'Group Work',
      unit: 'Unit 3: Campus Life',
      date: '2025-03-20',
      dayNumber: 20,
      month: 2,
      year: 2025,
      timeText: 'Due 11:59 PM',
      duration: '90 minutes',
      description: 'Submit video recording of campus facilities presentation.',
      status: 'upcoming',
    },
    {
      id: 'ev-10',
      title: 'Unit 4 Quiz',
      category: 'quiz',
      categoryLabel: 'Quiz',
      unit: 'Unit 4: Mobility & Transport',
      date: '2025-03-26',
      dayNumber: 26,
      month: 2,
      year: 2025,
      timeText: 'Due 11:59 PM',
      duration: '25 minutes',
      description: 'Transportation terms and future intention structures.',
      status: 'upcoming',
    },
    {
      id: 'ev-11',
      title: 'Speaking Test',
      category: 'achievement',
      categoryLabel: 'Achievement Test',
      unit: 'Unit 4',
      date: '2025-03-28',
      dayNumber: 28,
      month: 2,
      year: 2025,
      timeText: '2:00 - 3:00 PM',
      duration: '60 minutes',
      description: 'One-on-one simulated dialogue assessment.',
      status: 'upcoming',
    },
    {
      id: 'ev-12',
      title: 'Monthly Review',
      category: 'other',
      categoryLabel: 'Other',
      unit: 'Progress Review',
      date: '2025-03-31',
      dayNumber: 31,
      month: 2,
      year: 2025,
      timeText: '1:00 - 2:00 PM',
      duration: '60 minutes',
      description: 'End-of-month progress evaluation and goal adjustments.',
      status: 'upcoming',
    },
    {
      id: 'ev-13',
      title: 'Vocabulary Quiz',
      category: 'quiz',
      categoryLabel: 'Quiz',
      unit: 'Unit 4',
      date: '2025-03-15',
      dayNumber: 15,
      month: 2,
      year: 2025,
      timeText: '10:00 - 11:00 AM',
      duration: '30 minutes',
      description: 'Weekly academic vocabulary retention check.',
      status: 'upcoming',
    },
    {
      id: 'ev-overdue',
      title: 'Unit 2 Quiz',
      category: 'quiz',
      categoryLabel: 'Quiz',
      unit: 'Unit 2',
      date: '2025-03-10',
      dayNumber: 10,
      month: 2,
      year: 2025,
      timeText: 'Due 11:59 PM',
      duration: '20 minutes',
      description: 'Past simple comprehension checkpoint.',
      status: 'overdue',
    },
  ]);

  // Selected event (default to Listening Quiz on Mar 14)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent>(
    events.find((e) => e.id === 'ev-7') || events[0]
  );

  useEffect(() => {
    studentApi
      .getCalendar()
      .then((res) => {
        if (res?.success && Array.isArray(res.data?.events) && res.data.events.length > 0) {
          setEvents((prev) => {
            const existingIds = new Set(prev.map((e) => e.id));
            const dbEvents: CalendarEvent[] = res.data.events.filter(
              (ev: CalendarEvent) => !existingIds.has(ev.id)
            );
            return [...dbEvents, ...prev];
          });
        }
      })
      .catch(() => {
        // Offline fallback
      });
  }, []);

  const selectEventById = (id: string) => {
    const found = events.find((e) => e.id === id);
    if (found) {
      setSelectedEvent(found);
      setSelectedDay(found.dayNumber);
    }
  };

  const markEventCompleted = (id: string) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, status: 'completed' } : e))
    );
    if (selectedEvent.id === id) {
      setSelectedEvent((prev) => ({ ...prev, status: 'completed' }));
    }
    studentApi.updateStepProgress(1, { status: 'Completed', progress: 100 }).catch(() => {});
  };

  const filteredEvents = events.filter((e) => {
    if (selectedCategory === 'all') return true;
    return e.category === selectedCategory;
  });

  return {
    activeTab,
    setActiveTab,
    selectedCategory,
    setSelectedCategory,
    selectedDay,
    setSelectedDay,
    currentMonth,
    currentYear,
    events,
    filteredEvents,
    selectedEvent,
    setSelectedEvent,
    selectEventById,
    markEventCompleted,
    deadlineFilter,
    setDeadlineFilter,
  };
};
