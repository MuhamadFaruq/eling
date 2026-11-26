import { useEffect, useMemo, useState } from 'react';
import {
  FaqItem,
  HelpCategoryItem,
  RecommendedArticleItem,
  SupportTicketItem,
  SystemServiceStatus,
  UserGuideItem,
  VideoTutorialItem,
  initialFaqs,
  initialHelpCategories,
  initialRecommendedArticles,
  initialSupportTickets,
  initialSystemServices,
  initialUserGuides,
  initialVideoTutorials,
} from '../models/helpSupportModel';
import { adminApi } from '../services/adminApi';

export function useHelpSupport() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [categories] = useState<HelpCategoryItem[]>(initialHelpCategories);
  const [articles] = useState<RecommendedArticleItem[]>(
    initialRecommendedArticles
  );
  const [tickets, setTickets] = useState<SupportTicketItem[]>(
    initialSupportTickets
  );
  const [videos] = useState<VideoTutorialItem[]>(initialVideoTutorials);
  const [guides] = useState<UserGuideItem[]>(initialUserGuides);
  const [faqs] = useState<FaqItem[]>(initialFaqs);
  const [services] = useState<SystemServiceStatus[]>(initialSystemServices);

  // Interactive UI states
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(null);
  const [activeArticle, setActiveArticle] =
    useState<RecommendedArticleItem | null>(null);
  const [activeTicket, setActiveTicket] = useState<SupportTicketItem | null>(
    null
  );
  const [isNewTicketModalOpen, setIsNewTicketModalOpen] = useState(false);
  const [isLiveChatOpen, setIsLiveChatOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .getSupport()
      .then((res) => {
        if (!active || !res.success || !Array.isArray(res.data?.tickets)) return;
        const mapped: SupportTicketItem[] = res.data.tickets.map((t: any) => ({
          id: String(t.id),
          ticketCode: t.ticketId || `#ELW-${t.id}`,
          subject: t.subject,
          status: (t.status as SupportTicketItem['status']) || 'Open',
          lastUpdated: t.lastUpdated || 'Recently',
          description: t.description || t.category || 'Support request',
        }));
        setTickets(mapped);
      })
      .catch(() => {
        // Keep fallback tickets gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((art) => {
      if (selectedCategory && art.category !== selectedCategory) return false;
      if (q) {
        const hay = `${art.title} ${art.summary} ${art.category} ${art.content}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, searchQuery, selectedCategory]);

  const toggleCategory = (catTitle: string) => {
    setSelectedCategory((prev) => (prev === catTitle ? null : catTitle));
  };

  const addTicket = async (subject: string, description: string) => {
    try {
      const res = await adminApi.createSupportTicket({
        subject: subject.trim(),
        category: 'General',
        priority: 'Medium',
        description: description.trim(),
      });
      if (res.success && res.data) {
        const created: SupportTicketItem = {
          id: String(res.data.id),
          ticketCode: res.data.ticketId || `#ELW-${res.data.id}`,
          subject: res.data.subject || subject.trim(),
          status: (res.data.status as SupportTicketItem['status']) || 'Open',
          lastUpdated: res.data.lastUpdated || 'Just now',
          description: res.data.description || description.trim(),
        };
        setTickets((prev) => [created, ...prev]);
        setIsNewTicketModalOpen(false);
        showToast(`Support ticket ${created.ticketCode} submitted.`);
        return;
      }
    } catch {
      // Fallback below if offline
    }

    const nextNum = 422 + tickets.length;
    const newTicket: SupportTicketItem = {
      id: `tk-${Date.now()}`,
      ticketCode: `#ELW-0${nextNum}`,
      subject: subject.trim(),
      status: 'Open',
      lastUpdated: 'Just now',
      description: description.trim(),
    };
    setTickets((prev) => [newTicket, ...prev]);
    setIsNewTicketModalOpen(false);
    showToast(`Support ticket ${newTicket.ticketCode} submitted.`);
  };

  const toggleFaq = (id: string) => {
    setExpandedFaqId((prev) => (prev === id ? null : id));
  };

  return {
    searchQuery,
    setSearchQuery,
    selectedCategory,
    toggleCategory,
    categories,
    articles: filteredArticles,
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
  };
}
