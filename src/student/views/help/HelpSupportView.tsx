import React, { useEffect } from 'react';
import { useHelpSupport } from '../../controllers/useHelpSupport';
import { HelpSupportTab } from '../../models/helpSupportModel';
import { HelpSupportHero } from './HelpSupportHero';
import { HelpSupportTabs } from './HelpSupportTabs';
import { HelpCenterView } from './HelpCenterView';
import { HelpSupportRightSidebar } from './HelpSupportRightSidebar';
import { SubmitRequestView } from './SubmitRequestView';
import { LiveChatView } from './LiveChatView';
import { TutorialsGuidesView } from './TutorialsGuidesView';
import { FaqsView } from './FaqsView';

interface HelpSupportViewProps {
  currentSubTab?: HelpSupportTab;
  initialTab?: HelpSupportTab;
  onSubTabChange?: (tab: HelpSupportTab) => void;
  onTabChange?: (tab: HelpSupportTab) => void;
}

export const HelpSupportView: React.FC<HelpSupportViewProps> = ({
  currentSubTab,
  initialTab = 'help-center',
  onSubTabChange,
  onTabChange,
}) => {
  const effectiveInitial = currentSubTab || initialTab;
  const {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    categories,
    tickets,
    requestCategory,
    setRequestCategory,
    requestSubject,
    setRequestSubject,
    requestDescription,
    setRequestDescription,
    requestSuccess,
    handleSubmitRequest,
    chatMessages,
    newMessageText,
    setNewMessageText,
    handleSendMessage,
    tutorialCategoryFilter,
    setTutorialCategoryFilter,
    tutorials,
    faqCategoryFilter,
    setFaqCategoryFilter,
    faqs,
    expandedFaqId,
    toggleFaq,
  } = useHelpSupport(effectiveInitial);

  // Sync when subTab prop changes externally (e.g. clicked from sidebar)
  useEffect(() => {
    if (currentSubTab) {
      setActiveTab(currentSubTab);
    }
  }, [currentSubTab, setActiveTab]);

  const handleTabChange = (tab: HelpSupportTab) => {
    setActiveTab(tab);
    if (onTabChange) onTabChange(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Header Hero Banner */}
      <HelpSupportHero activeTab={activeTab} />

      {/* 2. Top Tabs */}
      <HelpSupportTabs activeTab={activeTab} onTabChange={handleTabChange} />

      {/* 3. Sub-tab Content */}
      {activeTab === 'help-center' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main (8 cols) */}
          <div className="lg:col-span-8">
            <HelpCenterView
              categories={categories}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSelectCategory={(cat) => {
                if (cat.title === 'Getting Started' || cat.title === 'Using the Platform') {
                  handleTabChange('tutorials-guides');
                } else {
                  handleTabChange('faqs');
                }
              }}
            />
          </div>

          {/* Right Sidebar (4 cols) */}
          <div className="lg:col-span-4">
            <HelpSupportRightSidebar
              onOpenLiveChat={() => handleTabChange('live-chat')}
              onOpenSubmitRequest={() => handleTabChange('submit-request')}
            />
          </div>
        </div>
      )}

      {activeTab === 'submit-request' && (
        <SubmitRequestView
          requestCategory={requestCategory}
          setRequestCategory={setRequestCategory}
          requestSubject={requestSubject}
          setRequestSubject={setRequestSubject}
          requestDescription={requestDescription}
          setRequestDescription={setRequestDescription}
          requestSuccess={requestSuccess}
          onSubmit={handleSubmitRequest}
          tickets={tickets}
          onNavigateToFaqs={() => handleTabChange('faqs')}
          onNavigateToHelpCenter={() => handleTabChange('help-center')}
        />
      )}

      {activeTab === 'live-chat' && (
        <LiveChatView
          chatMessages={chatMessages}
          newMessageText={newMessageText}
          setNewMessageText={setNewMessageText}
          onSendMessage={handleSendMessage}
          onNavigateToRequest={() => handleTabChange('submit-request')}
          onNavigateToFaqs={() => handleTabChange('faqs')}
          onNavigateToTutorials={() => handleTabChange('tutorials-guides')}
        />
      )}

      {activeTab === 'tutorials-guides' && (
        <TutorialsGuidesView
          tutorials={tutorials}
          categoryFilter={tutorialCategoryFilter}
          setCategoryFilter={setTutorialCategoryFilter}
        />
      )}

      {activeTab === 'faqs' && (
        <FaqsView
          faqs={faqs}
          selectedCategory={faqCategoryFilter}
          onSelectCategory={setFaqCategoryFilter}
          expandedFaqId={expandedFaqId}
          onToggleFaq={toggleFaq}
        />
      )}
    </div>
  );
};
