import React from 'react';
import { useLearningProgram } from '../controllers/useLearningProgram';
import { LearningProgramHero } from './components/LearningProgramHero';
import { EnrolledProgramCard } from './components/EnrolledProgramCard';
import { ProgramTabs } from './components/ProgramTabs';
import { LearningPathTimeline } from './components/LearningPathTimeline';
import { ProgramRightSidebar } from './components/ProgramRightSidebar';

export const LearningProgramView: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    enrolledProgram,
    steps,
    handleStepAction,
  } = useLearningProgram();

  return (
    <div className="p-4 lg:p-6 space-y-5">
      {/* Top Hero Banner */}
      <LearningProgramHero />

      {/* Main Content Grid: Left Main Section (8 cols) & Right Widgets (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Active Enrolled Course Card */}
          <EnrolledProgramCard program={enrolledProgram} />

          {/* Program Tabs */}
          <ProgramTabs activeTab={activeTab} onSelect={setActiveTab} />

          {/* Tab Content */}
          {activeTab === 'learning-path' ? (
            <LearningPathTimeline steps={steps} onStepAction={handleStepAction} />
          ) : (
            <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center shadow-2xs">
              <p className="text-sm font-semibold text-slate-700">
                Konten tab <span className="text-emerald-600 capitalize">&ldquo;{activeTab.replace('-', ' ')}&rdquo;</span>
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Silakan beralih kembali ke tab &ldquo;Learning Path&rdquo; untuk melihat alur materi terstruktur.
              </p>
            </div>
          )}
        </div>

        {/* Right Column: Progress, Goal, Upcoming, Support */}
        <div className="lg:col-span-4">
          <ProgramRightSidebar />
        </div>
      </div>
    </div>
  );
};
