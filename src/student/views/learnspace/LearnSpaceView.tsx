import React, { useEffect } from 'react';
import { useLearnSpace } from '../../controllers/useLearnSpace';
import { LearnSpaceHero } from './LearnSpaceHero';
import { LearnSpaceTabs } from './LearnSpaceTabs';
import { LearnSpaceRightSidebar } from './LearnSpaceRightSidebar';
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
    unitContents,
    markContentProgress,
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

  const lanes = [
    { id: 'watch-explore' as const, label: 'Watch & Explore', type: 'watch_explore' as const },
    { id: 'gamified' as const, label: 'Gamified Comprehension', type: 'gamified' as const },
    { id: 'smartbook' as const, label: 'SmartBook', type: 'smartbook' as const },
  ].map((lane) => {
    const items = unitContents.filter((item) => item.contentType === lane.type);
    return {
      id: lane.id,
      label: lane.label,
      done: items.filter((item) => item.progressStatus === 'completed').length,
      total: items.length,
    };
  });
  const completed = unitContents.filter((item) => item.progressStatus === 'completed').length;
  const inProgress = unitContents.filter((item) => item.progressStatus === 'in-progress').length;
  const nextItem = unitContents.find((item) => item.progressStatus !== 'completed');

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

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8 space-y-4">
              <UnitContentSection
                contentType="watch_explore"
                items={unitContents}
                onMarkProgress={markContentProgress}
              />
            </div>

            <div className="xl:col-span-4">
              <LearnSpaceRightSidebar
                onSwitchTab={handleTabChange}
                chatInput={chatInput}
                setChatInput={setChatInput}
                chatReplies={chatReplies}
                handleSendChat={handleSendChat}
                completed={completed}
                inProgress={inProgress}
                total={unitContents.length}
                lanes={lanes}
                nextTitle={nextItem ? nextItem.title : ''}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. Gamified Comprehension Tab Content */}
      {activeTab === 'gamified' && (
        <UnitContentSection
          contentType="gamified"
          items={unitContents}
          onMarkProgress={markContentProgress}
        />
      )}

      {activeTab === 'smartbook' && (
        <UnitContentSection
          contentType="smartbook"
          items={unitContents}
          onMarkProgress={markContentProgress}
        />
      )}
    </div>
  );
};
