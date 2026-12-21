import React, { useEffect } from 'react';
import { useMeetEling } from '../../controllers/useMeetEling';
import { MeetElingHero } from './MeetElingHero';
import { MeetElingTabs } from './MeetElingTabs';
import { ElingChatView } from './ElingChatView';
import { PracticeScenariosView } from './PracticeScenariosView';
import { SpeakingPracticeView } from './SpeakingPracticeView';
import { WritingAssistantView } from './WritingAssistantView';
import { LearningSupportView } from './LearningSupportView';
import { MyConversationsView } from './MyConversationsView';
import { MeetElingRightSidebar } from './MeetElingRightSidebar';
import { MeetElingTab } from '../../models/meetElingModel';

interface MeetElingViewProps {
  currentSubTab?: MeetElingTab;
  onSubTabChange?: (tab: MeetElingTab) => void;
}

export const MeetElingView: React.FC<MeetElingViewProps> = ({
  currentSubTab = 'chat',
  onSubTabChange,
}) => {
  const {
    activeTab,
    setActiveTab,
    messages,
    chatInput,
    setChatInput,
    isSendingChat,
    aiStatusMeta,
    handleSendMessage,
    handleQuickPrompt,
    scenarios,
    scenarioFilter,
    setScenarioFilter,
    handleStartScenario,
    isRecording,
    recordingSeconds,
    isPaused,
    setIsPaused,
    toggleRecording,
    writingTab,
    setWritingTab,
    writingText,
    setWritingText,
    isAnalyzing,
    setIsAnalyzing,
    writingFeedback,
    handleAnalyzeWriting,
    supportQuestion,
    setSupportQuestion,
    supportAnswer,
    handleAskSupport,
    selectedConvId,
    setSelectedConvId,
  } = useMeetEling(currentSubTab);

  useEffect(() => {
    if (currentSubTab && currentSubTab !== activeTab) {
      setActiveTab(currentSubTab);
    }
  }, [currentSubTab, activeTab, setActiveTab]);

  const handleTabChange = (tab: MeetElingTab) => {
    setActiveTab(tab);
    onSubTabChange?.(tab);
  };

  return (
    <div className="space-y-4 pb-12">
      {/* Top Banner on Chat overview */}
      {activeTab === 'chat' && <MeetElingHero />}

      {/* Tabs Bar */}
      <MeetElingTabs activeTab={activeTab} onSelect={handleTabChange} />

      {/* 1. Chat with Eling Tab */}
      {activeTab === 'chat' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          <div className="xl:col-span-8 flex flex-col">
            <ElingChatView
              messages={messages}
              chatInput={chatInput}
              setChatInput={setChatInput}
              onSendMessage={handleSendMessage}
              onQuickPrompt={handleQuickPrompt}
              onOpenScenario={() => handleTabChange('scenarios')}
              isSending={isSendingChat}
              aiStatusMeta={aiStatusMeta}
            />
          </div>

          <div className="xl:col-span-4">
            <MeetElingRightSidebar
              onSelectTab={handleTabChange}
              onSelectPrompt={(prompt) => {
                handleQuickPrompt(prompt);
                handleSendMessage();
              }}
            />
          </div>
        </div>
      )}

      {/* 2. Practice Scenarios Tab */}
      {activeTab === 'scenarios' && (
        <PracticeScenariosView
          scenarios={scenarios}
          filter={scenarioFilter}
          setFilter={setScenarioFilter}
          onStartScenario={handleStartScenario}
        />
      )}

      {/* 3. Speaking Practice Tab */}
      {activeTab === 'speaking' && (
        <SpeakingPracticeView
          isRecording={isRecording}
          onToggleRecording={toggleRecording}
          isPaused={isPaused}
          setIsPaused={setIsPaused}
          recordingSeconds={recordingSeconds}
        />
      )}

      {/* 4. Writing Assistant Tab */}
      {activeTab === 'writing' && (
        <WritingAssistantView
          writingTab={writingTab}
          setWritingTab={setWritingTab}
          text={writingText}
          setText={setWritingText}
          isAnalyzing={isAnalyzing}
          setIsAnalyzing={setIsAnalyzing}
          feedbackText={writingFeedback}
          onAnalyze={handleAnalyzeWriting}
        />
      )}

      {/* 5. Learning Support Tab */}
      {activeTab === 'support' && (
        <LearningSupportView
          question={supportQuestion}
          setQuestion={setSupportQuestion}
          answer={supportAnswer}
          onAsk={handleAskSupport}
        />
      )}

      {/* 6. My Conversation Tab */}
      {activeTab === 'conversations' && (
        <MyConversationsView
          selectedId={selectedConvId}
          onSelectId={setSelectedConvId}
          messages={messages}
        />
      )}
    </div>
  );
};
