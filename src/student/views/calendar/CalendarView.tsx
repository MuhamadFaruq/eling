import React, { useState, useEffect } from 'react';
import { useCalendar } from '../../controllers/useCalendar';
import { CalendarTab, CalendarEvent } from '../../models/calendarModel';
import { CalendarHero } from './CalendarHero';
import { CalendarTabs } from './CalendarTabs';
import { MonthlyCalendarView } from './MonthlyCalendarView';
import { WeeklyCalendarView } from './WeeklyCalendarView';
import { ListCalendarView } from './ListCalendarView';
import { MyDeadlinesView } from './MyDeadlinesView';
import { CalendarRightSidebar } from './CalendarRightSidebar';
import { SyncCalendarModal } from './SyncCalendarModal';

interface CalendarViewProps {
  currentSubTab?: CalendarTab;
  initialTab?: CalendarTab;
  onSubTabChange?: (tab: CalendarTab) => void;
  onTabChange?: (tab: CalendarTab) => void;
  onNavigateToQuiz?: () => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  currentSubTab,
  initialTab = 'monthly',
  onSubTabChange,
  onTabChange,
  onNavigateToQuiz,
}) => {
  const effectiveInitial = currentSubTab || initialTab;
  const {
    activeTab,
    setActiveTab,
    selectedCategory,
    setSelectedCategory,
    selectedDay,
    setSelectedDay,
    currentMonth,
    currentYear,
    events,
    selectedEvent,
    setSelectedEvent,
    markEventCompleted,
  } = useCalendar(effectiveInitial);

  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  useEffect(() => {
    if (currentSubTab) {
      setActiveTab(currentSubTab);
    }
  }, [currentSubTab, setActiveTab]);

  const handleTabChange = (tab: CalendarTab) => {
    setActiveTab(tab);
    if (onTabChange) onTabChange(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  const handleSelectEvent = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setSelectedDay(event.dayNumber);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Header Hero */}
      <CalendarHero activeTab={activeTab} />

      {/* 2. Top Tabs */}
      <CalendarTabs
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
      />

      {/* 3. Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols) */}
        <div className="lg:col-span-8">
          {activeTab === 'monthly' && (
            <MonthlyCalendarView
              currentMonth={currentMonth}
              currentYear={currentYear}
              events={events}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
              onSelectEvent={handleSelectEvent}
              onSwitchView={(v) => handleTabChange(v)}
            />
          )}

          {activeTab === 'weekly' && (
            <WeeklyCalendarView onSelectEvent={handleSelectEvent} />
          )}

          {activeTab === 'list' && (
            <ListCalendarView onSelectEvent={handleSelectEvent} />
          )}

          {activeTab === 'deadlines' && (
            <MyDeadlinesView onSelectEvent={handleSelectEvent} />
          )}
        </div>

        {/* Right Sidebar (4 cols) */}
        <div className="lg:col-span-4">
          <CalendarRightSidebar
            selectedEvent={selectedEvent}
            onMarkCompleted={markEventCompleted}
            onSelectEvent={handleSelectEvent}
            onGoToAction={onNavigateToQuiz}
          />
        </div>
      </div>

      {/* Sync Calendar Modal */}
      <SyncCalendarModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
      />
    </div>
  );
};
