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
    currentMonth,
    currentYear,
    cursor,
    filteredEvents,
    selectedIso,
    setSelectedIso,
    selectedEvent,
    setSelectedEvent,
    shiftMonth,
    shiftWeek,
    goToday,
    markEventCompleted,
    loading,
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
    setSelectedIso(event.date);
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
              cursor={cursor}
              events={filteredEvents}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              selectedIso={selectedIso}
              onSelectIso={setSelectedIso}
              onSelectEvent={handleSelectEvent}
              onShiftMonth={shiftMonth}
              onToday={goToday}
              onSwitchView={(v) => handleTabChange(v)}
            />
          )}

          {activeTab === 'weekly' && (
            <WeeklyCalendarView
              cursor={cursor}
              events={filteredEvents}
              onShiftWeek={shiftWeek}
              onToday={goToday}
              onSelectEvent={handleSelectEvent}
            />
          )}

          {activeTab === 'list' && (
            <ListCalendarView events={loading ? [] : filteredEvents} onSelectEvent={handleSelectEvent} />
          )}

          {activeTab === 'deadlines' && (
            <MyDeadlinesView events={filteredEvents} onSelectEvent={handleSelectEvent} />
          )}
        </div>

        {/* Right Sidebar (4 cols) */}
        <div className="lg:col-span-4">
          <CalendarRightSidebar
            events={filteredEvents}
            selectedEvent={selectedEvent}
            onMarkCompleted={markEventCompleted}
            onSelectEvent={handleSelectEvent}
            onGoToAction={onNavigateToQuiz}
            onViewAll={() => handleTabChange('list')}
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
