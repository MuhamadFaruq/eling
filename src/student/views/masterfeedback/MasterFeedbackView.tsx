import React, { useEffect } from 'react';
import { useMasterFeedback } from '../../controllers/useMasterFeedback';
import { MasterFeedbackHero } from './MasterFeedbackHero';
import { MasterFeedbackTabs } from './MasterFeedbackTabs';
import { FeedbackOverviewView } from './FeedbackOverviewView';
import { MyFeedbackListView } from './MyFeedbackListView';
import { FeedbackBySkillView } from './FeedbackBySkillView';
import { TutorFeedbackView } from './TutorFeedbackView';
import { MasterFeedbackRightSidebar } from './MasterFeedbackRightSidebar';
import { MasterFeedbackTab } from '../../models/masterFeedbackModel';

interface MasterFeedbackViewProps {
  currentSubTab?: MasterFeedbackTab;
  onSubTabChange?: (tab: MasterFeedbackTab) => void;
}

export const MasterFeedbackView: React.FC<MasterFeedbackViewProps> = ({
  currentSubTab = 'overview',
  onSubTabChange,
}) => {
  const {
    activeTab,
    setActiveTab,
    selectedDetailTab,
    setSelectedDetailTab,
    recentFeedbacks,
    skillScores,
    detailedFeedback,
    tutors,
    selectedTutorId,
    setSelectedTutorId,
    isAlertDismissed,
    setIsAlertDismissed,
    audioPlaying,
    toggleAudio,
    chatInput,
    setChatInput,
    chatReplies,
    handleSendChat,
    tutorChatInput,
    setTutorChatInput,
    tutorMessages,
    handleSendTutorChat,
  } = useMasterFeedback(currentSubTab);

  useEffect(() => {
    if (currentSubTab && currentSubTab !== activeTab) {
      setActiveTab(currentSubTab);
    }
  }, [currentSubTab, activeTab, setActiveTab]);

  const handleTabChange = (tab: MasterFeedbackTab) => {
    setActiveTab(tab);
    onSubTabChange?.(tab);
  };

  return (
    <div className="space-y-4 pb-12">
      {/* Top Banner on main Overview */}
      {activeTab === 'overview' && <MasterFeedbackHero />}

      {/* MasterFeedback Tabs Bar */}
      <MasterFeedbackTabs activeTab={activeTab} onSelect={handleTabChange} />

      {/* 1. Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left 8 cols */}
          <div className="xl:col-span-8">
            <FeedbackOverviewView
              recentFeedbacks={recentFeedbacks}
              skillScores={skillScores}
              detailedFeedback={detailedFeedback}
              selectedDetailTab={selectedDetailTab}
              setSelectedDetailTab={setSelectedDetailTab}
              isAlertDismissed={isAlertDismissed}
              setIsAlertDismissed={setIsAlertDismissed}
              onViewAll={() => handleTabChange('my-feedback')}
            />
          </div>

          {/* Right 4 cols */}
          <div className="xl:col-span-4">
            <MasterFeedbackRightSidebar
              skillScores={skillScores}
              chatInput={chatInput}
              setChatInput={setChatInput}
              chatReplies={chatReplies}
              handleSendChat={handleSendChat}
            />
          </div>
        </div>
      )}

      {/* 2. My Feedback Tab */}
      {activeTab === 'my-feedback' && (
        <MyFeedbackListView feedbacks={recentFeedbacks} />
      )}

      {/* 3. Feedback by Skill Tab */}
      {activeTab === 'by-skill' && (
        <FeedbackBySkillView
          skillScores={skillScores}
          recentFeedbacks={recentFeedbacks}
        />
      )}

      {/* 4. Tutor Feedback Tab */}
      {activeTab === 'tutor-feedback' && (
        <TutorFeedbackView
          tutors={tutors}
          selectedTutorId={selectedTutorId}
          onSelectTutor={setSelectedTutorId}
          audioPlaying={audioPlaying}
          onToggleAudio={toggleAudio}
          tutorChatInput={tutorChatInput}
          setTutorChatInput={setTutorChatInput}
          tutorMessages={tutorMessages}
          onSendTutorChat={handleSendTutorChat}
        />
      )}

      {/* 5. AI Feedback (Eling AI) */}
      {activeTab === 'ai-feedback' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8">
            <FeedbackOverviewView
              recentFeedbacks={recentFeedbacks.filter((f) => f.isAI)}
              skillScores={skillScores}
              detailedFeedback={detailedFeedback}
              selectedDetailTab="ai"
              setSelectedDetailTab={setSelectedDetailTab}
              isAlertDismissed={isAlertDismissed}
              setIsAlertDismissed={setIsAlertDismissed}
            />
          </div>
          <div className="xl:col-span-4">
            <MasterFeedbackRightSidebar
              skillScores={skillScores}
              chatInput={chatInput}
              setChatInput={setChatInput}
              chatReplies={chatReplies}
              handleSendChat={handleSendChat}
            />
          </div>
        </div>
      )}
    </div>
  );
};
