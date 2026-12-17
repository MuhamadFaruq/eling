import React, { useEffect } from 'react';
import { useMyProgress } from '../../controllers/useMyProgress';
import { MyProgressTab } from '../../models/myProgressModel';
import { MyProgressHero } from './MyProgressHero';
import { StudentCredentialsCard } from './StudentCredentialsCard';
import { MyProgressTabs } from './MyProgressTabs';
import { ProgressOverviewView } from './ProgressOverviewView';
import { SkillsProgressView } from './SkillsProgressView';
import { AssessmentResultsView } from './AssessmentResultsView';
import { LearningAnalyticsView } from './LearningAnalyticsView';
import { GoalsPlanView } from './GoalsPlanView';
import { MyProgressRightSidebar } from './MyProgressRightSidebar';
import { SmfReflectionSection } from './SmfReflectionSection';

interface MyProgressViewProps {
  currentSubTab?: MyProgressTab;
  initialTab?: MyProgressTab;
  onSubTabChange?: (tab: MyProgressTab) => void;
  onTabChange?: (tab: MyProgressTab) => void;
  onNavigateToCalendar?: () => void;
  onStartSpeakingPractice?: () => void;
}

export const MyProgressView: React.FC<MyProgressViewProps> = ({
  currentSubTab,
  initialTab = 'overview',
  onSubTabChange,
  onTabChange,
  onNavigateToCalendar,
  onStartSpeakingPractice,
}) => {
  const effectiveInitial = currentSubTab || initialTab;
  const {
    activeTab,
    setActiveTab,
    overallPercentage,
    completedActivities,
    totalActivities,
    streakDays,
    components,
    activities,
    trendPoints,
    assessmentPerformance,
    goals,
    recommendations,
    badges,
    classSkillFocus,
    skillDetails,
    assessmentRecords,
    timeSpentData,
    learningPlanTasks,
    toggleTaskCompleted,
    addNewGoal,
  } = useMyProgress(effectiveInitial);

  // Sync when subTab prop changes externally (e.g. clicked from sidebar)
  useEffect(() => {
    if (currentSubTab) {
      setActiveTab(currentSubTab);
    }
  }, [currentSubTab, setActiveTab]);

  // Sync external tab change if provided
  const handleTabChange = (tab: MyProgressTab) => {
    setActiveTab(tab);
    if (onTabChange) onTabChange(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Hero Header Banner */}
      <MyProgressHero activeTab={activeTab} />

      {/* 2. Sub Tabs */}
      <MyProgressTabs activeTab={activeTab} onTabChange={handleTabChange} />

      {/* Official Dual-Logo Raport & Certificate Card */}
      <StudentCredentialsCard />

      {/* 3. Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Content (8 cols) */}
          <div className="lg:col-span-8">
            <ProgressOverviewView
              overallPercentage={overallPercentage}
              completedActivities={completedActivities}
              totalActivities={totalActivities}
              components={components}
              activities={activities}
              trendPoints={trendPoints}
              goals={goals}
              recommendations={recommendations}
              onNavigateToGoals={() => handleTabChange('goals-plan')}
              onNavigateToSkills={() => handleTabChange('skills')}
            />
          </div>

          {/* Right Sidebar (4 cols) */}
          <div className="lg:col-span-4">
            <MyProgressRightSidebar
              streakDays={streakDays}
              assessmentPerformance={assessmentPerformance}
              badges={badges}
              onNavigateToCalendar={onNavigateToCalendar}
              onNavigateToResults={() => handleTabChange('assessment-results')}
            />
          </div>
        </div>
      )}

      {activeTab === 'skills' && (
        <SkillsProgressView
          skillDetails={skillDetails}
          classSkillFocus={classSkillFocus}
          onStartPractice={onStartSpeakingPractice}
        />
      )}

      {activeTab === 'assessment-results' && (
        <AssessmentResultsView records={assessmentRecords} />
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <LearningAnalyticsView timeSpentData={timeSpentData} />
          <SmfReflectionSection />
        </div>
      )}

      {activeTab === 'goals-plan' && (
        <GoalsPlanView
          goals={goals}
          learningPlanTasks={learningPlanTasks}
          onToggleTask={toggleTaskCompleted}
          onAddNewGoal={addNewGoal}
          onNavigateToCalendar={onNavigateToCalendar}
        />
      )}
    </div>
  );
};
