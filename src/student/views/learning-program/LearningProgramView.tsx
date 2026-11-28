import React from 'react';
import { useLearningProgram } from '../../controllers/useLearningProgram';
import { LearningProgramHero } from './LearningProgramHero';
import { EnrolledProgramCard } from './EnrolledProgramCard';
import { ProgramTabs } from './ProgramTabs';
import { LearningPathTimeline } from './LearningPathTimeline';
import { ProgramRightSidebar } from './ProgramRightSidebar';
import { ProgramOverviewTab } from './ProgramOverviewTab';
import { ProgramModulesTab } from './ProgramModulesTab';
import { ProgramAssessmentsTab } from './ProgramAssessmentsTab';
import { ProgramLiveSessionsTab } from './ProgramLiveSessionsTab';
import { ProgramAttendanceTab } from './ProgramAttendanceTab';
import { ProgramDiscussionsTab } from './ProgramDiscussionsTab';
import { ProgramResourcesTab } from './ProgramResourcesTab';

import { NavItemKey } from '../../../types';

interface LearningProgramViewProps {
  onNavigate?: (nav: NavItemKey) => void;
}

export const LearningProgramView: React.FC<LearningProgramViewProps> = ({ onNavigate }) => {
  const {
    activeTab,
    setActiveTab,
    enrolledProgram,
    steps,
    handleStepAction,
  } = useLearningProgram();

  const handleStepWithNav = (stepId: number) => {
    handleStepAction(stepId);
    if (stepId === 2 && onNavigate) {
      onNavigate('learnspace');
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-5">
      {/* Top Hero Banner */}
      <LearningProgramHero />

      {/* Main Content Grid: Left Main Section (8 cols) & Right Widgets (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Active Enrolled Course Card */}
          <EnrolledProgramCard
            program={enrolledProgram}
            onContinue={() => onNavigate && onNavigate('learnspace')}
          />

          {/* Program Tabs */}
          <ProgramTabs activeTab={activeTab} onSelect={setActiveTab} />

          {/* Tab Content */}
          {activeTab === 'overview' && <ProgramOverviewTab />}
          {activeTab === 'learning-path' && (
            <LearningPathTimeline steps={steps} onStepAction={handleStepWithNav} />
          )}
          {activeTab === 'modules' && (
            <ProgramModulesTab
              onNavigateToLearnSpace={() => onNavigate && onNavigate('learnspace')}
            />
          )}
          {activeTab === 'assessments' && (
            <ProgramAssessmentsTab
              onNavigateToAssessment={() => onNavigate && onNavigate('assessment')}
            />
          )}
          {activeTab === 'live-sessions' && <ProgramLiveSessionsTab />}
          {activeTab === 'attendance' && <ProgramAttendanceTab />}
          {activeTab === 'discussions' && <ProgramDiscussionsTab />}
          {activeTab === 'resources' && <ProgramResourcesTab />}
        </div>

        {/* Right Column: Progress, Goal, Upcoming, Support */}
        <div className="lg:col-span-4">
          <ProgramRightSidebar />
        </div>
      </div>
    </div>
  );
};
