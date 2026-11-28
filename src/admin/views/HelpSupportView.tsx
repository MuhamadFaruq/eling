import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useHelpSupport } from '../controllers/useHelpSupport';
import { HelpHero } from './components/help/HelpHero';
import { HelpSearchSection } from './components/help/HelpSearchSection';
import { HelpCategoriesGrid } from './components/help/HelpCategoriesGrid';
import { RecommendedArticlesCard } from './components/help/RecommendedArticlesCard';
import { SupportTicketsCard } from './components/help/SupportTicketsCard';
import { HelpResourcesRow } from './components/help/HelpResourcesRow';
import { HelpRightSidebar } from './components/help/HelpRightSidebar';
import {
  ArticleReaderModal,
  LiveChatModal,
  NewTicketModal,
  TicketDetailModal,
} from './components/help/HelpModals';

export const HelpSupportView: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    selectedCategory,
    toggleCategory,
    categories,
    articles,
    tickets,
    videos,
    guides,
    faqs,
    services,
    expandedFaqId,
    toggleFaq,
    activeArticle,
    setActiveArticle,
    activeTicket,
    setActiveTicket,
    isNewTicketModalOpen,
    setIsNewTicketModalOpen,
    isLiveChatOpen,
    setIsLiveChatOpen,
    toastMessage,
    showToast,
    addTicket,
  } = useHelpSupport();

  const resetSearchAndCategory = () => {
    setSearchQuery('');
    if (selectedCategory) toggleCategory(selectedCategory);
  };

  return (
    <div className="p-4 sm:p-5 lg:p-6 bg-[#F8FAFC] relative">
      {/* Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main Left/Center Column (9 cols) */}
        <div className="xl:col-span-9 space-y-5 min-w-0">
          {/* 1. Hero Banner with hero_laptop.jpg */}
          <HelpHero />

          {/* 2. Search Bar & Popular Searches */}
          <HelpSearchSection
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSearchSubmit={() =>
              searchQuery &&
              showToast(`Showing help articles for "${searchQuery}"`)
            }
          />

          {/* 3. Help Categories (7 Cards) */}
          <HelpCategoriesGrid
            categories={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={toggleCategory}
            onViewAllArticles={resetSearchAndCategory}
          />

          {/* 4. Middle 2-Column Section: Recommended Articles & Support Tickets */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-6">
              <RecommendedArticlesCard
                articles={articles}
                onOpenArticle={setActiveArticle}
                onResetFilters={resetSearchAndCategory}
              />
            </div>
            <div className="lg:col-span-6">
              <SupportTicketsCard
                tickets={tickets}
                onOpenNewTicket={() => setIsNewTicketModalOpen(true)}
                onSelectTicket={setActiveTicket}
              />
            </div>
          </div>

          {/* 5. Bottom 2-Column Section: Video Tutorials & User Guides */}
          <HelpResourcesRow
            videos={videos}
            guides={guides}
            onPlayVideo={(title) => showToast(`"${title}" has no video file.`)}
            onDownloadGuide={(title) => showToast(`"${title}" has no downloadable file.`)}
          />
        </div>

        {/* Right Sidebar Column (3 cols) */}
        <div className="xl:col-span-3">
          <HelpRightSidebar
            faqs={faqs}
            expandedFaqId={expandedFaqId}
            onToggleFaq={toggleFaq}
            services={services}
            onOpenLiveChat={() => setIsLiveChatOpen(true)}
            onEmailSupport={() => {
              const email = 'support@elingway.id';
              void navigator.clipboard?.writeText(email).catch(() => undefined);
              window.location.href = `mailto:${email}`;
            }}
            onPhoneSupport={() =>
              showToast('A support phone number is not stored.')
            }
            onViewStatusDetails={() =>
              showToast('These labels are not a live status check.')
            }
          />
        </div>
      </div>

      {/* Modals */}
      <NewTicketModal
        isOpen={isNewTicketModalOpen}
        onClose={() => setIsNewTicketModalOpen(false)}
        onCreate={addTicket}
      />

      <ArticleReaderModal
        article={activeArticle}
        onClose={() => setActiveArticle(null)}
      />

      <TicketDetailModal
        ticket={activeTicket}
        onClose={() => setActiveTicket(null)}
      />

      <LiveChatModal
        isOpen={isLiveChatOpen}
        onClose={() => setIsLiveChatOpen(false)}
      />
    </div>
  );
};

