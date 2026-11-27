import React, { useEffect } from 'react';
import { useLearnSpace } from '../../controllers/useLearnSpace';
import { LearnSpaceHero } from './LearnSpaceHero';
import { LearnSpaceTabs } from './LearnSpaceTabs';
import { LearnSpaceAlert } from './LearnSpaceAlert';
import { VideoPlayerCard } from './VideoPlayerCard';
import { MoreVideosGrid } from './MoreVideosGrid';
import { LearnSpaceRightSidebar } from './LearnSpaceRightSidebar';
import { GamifiedComprehensionView } from './GamifiedComprehensionView';
import { SmartBookView } from './SmartBookView';
import { UnitContentSection } from './UnitContentSection';
import { LearnSpaceTab } from '../../models/learnSpaceModel';

interface LearnSpaceViewProps {
  currentSubTab?: LearnSpaceTab;
  onSubTabChange?: (tab: LearnSpaceTab) => void;
}

export const LearnSpaceView: React.FC<LearnSpaceViewProps> = ({
  currentSubTab = 'watch-explore',
  onSubTabChange,
}) => {
  const {
    activeTab,
    setActiveTab,
    unitInfo,
    aboutVideo,
    moreVideos,
    unitContents,
    markContentProgress,
    selectedVideoId,
    setSelectedVideoId,
    activeInfoTab,
    setActiveInfoTab,
    isPlaying,
    togglePlay,
    prevUnit,
    nextUnit,
    chatInput,
    setChatInput,
    chatReplies,
    handleSendChat,
  } = useLearnSpace(currentSubTab);

  // Sync external tab if parent changes it
  useEffect(() => {
    if (currentSubTab && currentSubTab !== activeTab) {
      setActiveTab(currentSubTab);
    }
  }, [currentSubTab, activeTab, setActiveTab]);

  const handleTabChange = (tab: LearnSpaceTab) => {
    setActiveTab(tab);
    onSubTabChange?.(tab);
  };

  return (
    <div className="space-y-4 pb-12">
      {/* Tab Switcher Bar - Available across all sub-views */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <LearnSpaceTabs activeTab={activeTab} onSelect={handleTabChange} />
      </div>

      {/* 1. Watch & Explore Tab Content */}
      {activeTab === 'watch-explore' && (
        <div className="space-y-4">
          {/* Main LearnSpace Hero Banner */}
          <LearnSpaceHero />

          {/* Announcement Alert */}
          <LearnSpaceAlert />

          {/* 2-Column Responsive Layout matching Slide 3 */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left 8 cols: Video Player & About Video Card + More Videos in Unit */}
            <div className="xl:col-span-8 space-y-4">
              <VideoPlayerCard
                unitInfo={unitInfo}
                aboutVideo={aboutVideo}
                activeInfoTab={activeInfoTab}
                onSelectInfoTab={setActiveInfoTab}
                isPlaying={isPlaying}
                onTogglePlay={togglePlay}
                onPrevUnit={prevUnit}
                onNextUnit={nextUnit}
              />

              <MoreVideosGrid
                videos={moreVideos}
                selectedVideoId={selectedVideoId}
                onSelectVideo={setSelectedVideoId}
              />

              <UnitContentSection
                contentType="watch_explore"
                items={unitContents}
                onMarkProgress={markContentProgress}
              />
            </div>

            {/* Right 4 cols: Progress Donut, In This Unit, Next Activity, Meet Eling */}
            <div className="xl:col-span-4">
              <LearnSpaceRightSidebar
                onSwitchTab={handleTabChange}
                chatInput={chatInput}
                setChatInput={setChatInput}
                chatReplies={chatReplies}
                handleSendChat={handleSendChat}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. Gamified Comprehension Tab Content */}
      {activeTab === 'gamified' && (
        <div className="space-y-4">
          <UnitContentSection
            contentType="gamified"
            items={unitContents}
            onMarkProgress={markContentProgress}
          />
          <GamifiedComprehensionView />
        </div>
      )}

      {/* 3. SmartBook Tab Content */}
      {activeTab === 'smartbook' && (
        <div className="space-y-4">
          <UnitContentSection
            contentType="smartbook"
            items={unitContents}
            onMarkProgress={markContentProgress}
          />
          <SmartBookView />
        </div>
      )}
    </div>
  );
};
